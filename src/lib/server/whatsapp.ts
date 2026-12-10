import "server-only";
import { createHmac } from "node:crypto";
import { normalizeWaId } from "../schemas";
import type { Inquiry } from "../types";
import { advance, replyText, start, type FlowState, type Input, type Reply } from "../wa-flow";
import { whatsappEnv } from "./env";
import { safeEqual } from "./guard";
import { findOrCreateCustomer } from "./intake";
import type { Store } from "./store";

const GRAPH = "https://graph.facebook.com/v21.0";
/** A conversation idle this long starts a new inquiry. */
const FRESH_MS = 7 * 86400_000;

export const verifySignature = (raw: string, header: string | null) => {
  const { appSecret } = whatsappEnv();
  if (!appSecret || !header?.startsWith("sha256=")) return false;
  return safeEqual(header.slice(7), createHmac("sha256", appSecret).update(raw).digest("hex"));
};

async function send(to: string, r: Reply) {
  const { token, phoneId } = whatsappEnv();
  if (!token || !phoneId) return null;
  const body = r.kind === "text"
    ? { type: "text", text: { body: r.body } }
    : { type: "interactive", interactive: { type: "list", body: { text: r.body }, action: { button: r.button, sections: [{ title: r.button, rows: r.rows.map((x) => ({ id: x.id, title: x.title.slice(0, 24) })) }] } } };
  const res = await fetch(`${GRAPH}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...body }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    console.error("[whatsapp] send failed", res.status);
    return null;
  }
  return ((await res.json()) as { messages?: { id: string }[] }).messages?.[0]?.id ?? null;
}

type Incoming = { from: string; id: string; text?: string; replyId?: string; replyTitle?: string };

/** Pulls the customer messages out of a webhook payload; statuses and other events are ignored. */
export function incoming(payload: unknown): Incoming[] {
  const out: Incoming[] = [];
  const entries = (payload as { entry?: { changes?: { value?: { messages?: unknown[] } }[] }[] })?.entry ?? [];
  for (const e of entries)
    for (const c of e.changes ?? [])
      for (const m of (c.value?.messages ?? []) as Record<string, any>[]) {
        if (typeof m?.from !== "string" || typeof m?.id !== "string") continue;
        const ir = m.interactive?.list_reply ?? m.interactive?.button_reply;
        out.push({
          from: m.from, id: m.id,
          text: typeof m.text?.body === "string" ? m.text.body.slice(0, 4000) : typeof m.button?.text === "string" ? m.button.text : undefined,
          replyId: typeof ir?.id === "string" ? ir.id : undefined,
          replyTitle: typeof ir?.title === "string" ? ir.title : undefined,
        });
      }
  return out;
}

const stateOf = (i: Inquiry): FlowState => ({
  step: i.wa_step ?? "type", business_type: i.business_type ?? undefined, categories: i.categories?.length ? i.categories : undefined,
  spend_band: i.spend_band ?? undefined, quantity_note: i.quantity_note ?? undefined, city: i.city ?? undefined, product: i.product ?? undefined,
});

/** One inbound message: record it, move the conversation on, reply, record the reply. */
export async function handleMessage(store: Store, m: Incoming) {
  const phone = normalizeWaId(m.from);
  if (!phone) return;
  if ((await store.list("wa_messages", { eq: { wa_id: m.id } })).length) return; // Meta retries deliveries.

  const customer = await findOrCreateCustomer(store, { phone, channel: "whatsapp" });
  const recent = (await store.list("inquiries", { eq: { customer_id: customer.id, channel: "whatsapp" } }))[0];
  const live = recent && Date.now() - Date.parse(recent.updated_at) < FRESH_MS ? recent : null;
  const shown = m.replyTitle ?? m.text ?? "";

  let inquiry: Inquiry, state: FlowState, replies: Reply[];
  if (!live) {
    ({ state, replies } = start(m.text, !!customer.city));
    [inquiry] = await store.insert("inquiries", [{
      customer_id: customer.id, channel: "whatsapp", wa_step: state.step, business_type: state.business_type ?? null,
      product: state.product ?? null, handoff: state.step === "human", complete: state.step === "done", locale: "ar",
    }]);
    await store.insert("events", [{ kind: "whatsapp_inbound", customer_id: customer.id, inquiry_id: inquiry.id, product: state.product ?? null, sector: state.business_type ?? null }]);
  } else {
    inquiry = live;
    ({ state, replies } = advance(stateOf(live), { id: m.replyId, text: m.text } satisfies Input, !!customer.city));
  }
  await store.insert("wa_messages", [{ inquiry_id: inquiry.id, customer_id: customer.id, direction: "in", body: shown.slice(0, 4096) || "—", wa_id: m.id }]);

  const done = state.step === "done";
  await store.update("inquiries", inquiry.id, {
    wa_step: state.step, business_type: state.business_type ?? null, categories: state.categories ?? [], spend_band: state.spend_band ?? null,
    quantity_note: state.quantity_note ?? null, city: state.city ?? null, complete: done || inquiry.complete, handoff: state.step === "human" || inquiry.handoff,
  });
  if (state.business_type && !customer.business_type) await store.update("customers", customer.id, { business_type: state.business_type });
  if (state.city && !customer.city) await store.update("customers", customer.id, { city: state.city });

  for (const r of replies) {
    const wa_id = await send(m.from, r);
    await store.insert("wa_messages", [{ inquiry_id: inquiry.id, customer_id: customer.id, direction: "out", body: replyText(r).slice(0, 4096), wa_id }]);
  }
}
