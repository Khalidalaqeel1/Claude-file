"use server";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isLocale, LOCALE_COOKIE } from "@/lib/locale";
import { riyadhToday, suggestInterval } from "@/lib/metrics";
import { CATEGORIES, CITIES, INQUIRY_STATUSES, normalizeMobile, ORDER_STATUSES, SECTORS, UNITS } from "@/lib/schemas";
import { requireAdmin, signIn, signOut } from "@/lib/server/auth";
import { clientKey } from "@/lib/server/guard";
import { findOrCreateCustomer } from "@/lib/server/intake";
import { intakeStore, sessionStore, Unavailable, type Store } from "@/lib/server/store";

const uuid = z.uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);
const orNull = (s: string) => s || null;
const done = () => revalidatePath("/admin", "layout");

export async function login(_: string | null, form: FormData): Promise<string | null> {
  try {
    if (!(await intakeStore().hitRateLimit(clientKey(await headers(), "login"), 8, 900))) return "rate";
  } catch (e) {
    if (!(e instanceof Unavailable)) console.error("[login]", e instanceof Error ? e.message : "unknown error");
    return "unavailable";
  }
  if (!(await signIn(str(form, "email", 254), String(form.get("password") ?? "").slice(0, 200)))) return "invalid";
  redirect("/admin");
}

export async function logout() {
  await signOut();
  redirect("/admin/login");
}

export async function setLanguage(form: FormData) {
  const l = form.get("locale");
  if (isLocale(l)) (await cookies()).set(LOCALE_COOKIE, l, { path: "/", maxAge: 31536000, sameSite: "lax" });
  done();
}

/* ── Customers ─────────────────────────────────────────── */

export async function addCustomer(_: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const phone = normalizeMobile(str(form, "phone", 30));
  if (!phone) return "phone";
  const type = z.enum(SECTORS).safeParse(form.get("business_type"));
  const city = z.enum(CITIES).safeParse(form.get("city"));
  const db = await sessionStore();
  const c = await findOrCreateCustomer(db, {
    phone, business_name: orNull(str(form, "business_name", 160)), business_type: type.success ? type.data : null,
    city: city.success ? city.data : null, channel: "manual", campaign: null,
  });
  done();
  redirect(`/admin/customers/${c.id}`);
}

export async function updateCustomer(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  if (!uuid.safeParse(id).success) return;
  const phone = normalizeMobile(str(form, "phone", 30));
  const type = z.enum(SECTORS).safeParse(form.get("business_type"));
  const city = z.enum(CITIES).safeParse(form.get("city"));
  await (await sessionStore()).update("customers", id, {
    business_name: orNull(str(form, "business_name", 160)),
    business_type: type.success ? type.data : null,
    city: city.success ? city.data : null,
    notes: orNull(str(form, "notes", 4000)),
    ...(phone ? { phone } : {}),
  });
  done();
}

export async function setArchived(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  if (!uuid.safeParse(id).success) return;
  await (await sessionStore()).update("customers", id, { archived: form.get("archived") === "true" });
  done();
}

/** A phone shared by several businesses: keep them apart, or merge one into another. */
export async function resolveShared(form: FormData) {
  await requireAdmin();
  const phone = str(form, "phone", 30);
  const db = await sessionStore();
  const group = await db.list("customers", { eq: { phone } });
  if (group.length < 2) return;
  const target = str(form, "target");
  if (form.get("mode") === "merge" && group.some((c) => c.id === target)) {
    for (const c of group.filter((x) => x.id !== target)) await merge(db, c.id, target);
  } else {
    for (const c of group) await db.update("customers", c.id, { phone_reviewed: true });
  }
  done();
  if (target) redirect(`/admin/customers/${target}`);
}

async function merge(db: Store, from: string, to: string) {
  const [a, b] = await Promise.all([db.get("customers", from), db.get("customers", to)]);
  if (!a || !b) return;
  for (const t of ["inquiries", "wa_messages", "customer_orders", "order_items", "events"] as const)
    for (const row of await db.list(t, { eq: { customer_id: from } })) await db.update(t, row.id, { customer_id: to });
  const kept = await db.list("replenishments", { eq: { customer_id: to } });
  for (const r of await db.list("replenishments", { eq: { customer_id: from } })) {
    if (kept.some((k) => k.product_name === r.product_name)) await db.remove("replenishments", r.id);
    else await db.update("replenishments", r.id, { customer_id: to });
  }
  await db.update("customers", to, {
    business_name: b.business_name ?? a.business_name, business_type: b.business_type ?? a.business_type, city: b.city ?? a.city,
    notes: [b.notes, a.notes].filter(Boolean).join("\n\n") || null, phone_reviewed: true,
  });
  await db.remove("customers", from);
}

export async function setInquiryStatus(form: FormData) {
  await requireAdmin();
  const id = str(form, "id"), s = z.enum(INQUIRY_STATUSES).safeParse(form.get("status"));
  if (!uuid.safeParse(id).success || !s.success) return;
  await (await sessionStore()).update("inquiries", id, { status: s.data });
  done();
}

/* ── Confirmed orders ──────────────────────────────────── */

const itemSchema = z.object({
  category: z.enum(CATEGORIES), product_name: z.string().trim().min(1).max(120),
  quantity: z.coerce.number().positive().max(1_000_000), unit: z.enum(UNITS),
});
export type OrderState = { error?: string } | null;

export async function createOrder(customerId: string, _: OrderState, form: FormData): Promise<OrderState> {
  await requireAdmin();
  if (!uuid.safeParse(customerId).success) return { error: "invalid" };
  let items: z.infer<typeof itemSchema>[];
  try {
    items = z.array(itemSchema).min(1).max(50).parse(JSON.parse(String(form.get("items") ?? "[]")));
  } catch {
    return { error: "items" };
  }
  const total = Number(str(form, "total_sar", 20).replace(/,/g, ""));
  if (!Number.isFinite(total) || total < 0) return { error: "total" };
  const delivery = str(form, "delivery_date", 10);
  const db = await sessionStore();
  const reference = `BY-${riyadhToday().replace(/-/g, "").slice(2)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const [order] = await db.insert("customer_orders", [{
    customer_id: customerId, reference, status: "confirmed", total_sar: total,
    delivery_date: date.safeParse(delivery).success ? delivery : null, notes: orNull(str(form, "notes", 2000)),
  }]);
  await db.insert("order_items", items.map((i) => ({ ...i, order_id: order.id, customer_id: customerId })));
  await db.insert("events", [{ kind: "order_confirmed", customer_id: customerId, order_id: order.id }]);
  for (const i of await db.list("inquiries", { eq: { customer_id: customerId } }))
    if (i.status !== "won" && i.status !== "lost") await db.update("inquiries", i.id, { status: "won" });
  done();
  redirect(`/admin/customers/${customerId}#orders`);
}

/** Delivering an order feeds replenishment: last delivery, and a suggested interval from history. */
export async function setOrderStatus(form: FormData) {
  await requireAdmin();
  const id = str(form, "id"), s = z.enum(ORDER_STATUSES).safeParse(form.get("status"));
  if (!uuid.safeParse(id).success || !s.success) return;
  const db = await sessionStore();
  const order = await db.get("customer_orders", id);
  if (!order) return;
  const delivery = order.delivery_date ?? riyadhToday();
  await db.update("customer_orders", id, { status: s.data, ...(s.data === "delivered" ? { delivery_date: delivery } : {}) });
  if (s.data === "delivered") await feedReplenishment(db, order.customer_id);
  done();
}

async function feedReplenishment(db: Store, customerId: string) {
  const orders = (await db.list("customer_orders", { eq: { customer_id: customerId } })).filter((o) => o.status === "delivered" && o.delivery_date);
  const items = await db.list("order_items", { eq: { customer_id: customerId } });
  const plans = await db.list("replenishments", { eq: { customer_id: customerId } });
  const byProduct = new Map<string, { category: (typeof items)[number]["category"]; dates: string[] }>();
  for (const i of items) {
    const o = orders.find((x) => x.id === i.order_id);
    if (!o) continue;
    const e = byProduct.get(i.product_name) ?? { category: i.category, dates: [] };
    e.dates.push(o.delivery_date!);
    byProduct.set(i.product_name, e);
  }
  for (const [name, { category, dates }] of byProduct) {
    const last = dates.sort().at(-1)!;
    const plan = plans.find((p) => p.product_name === name);
    if (!plan) await db.insert("replenishments", [{ customer_id: customerId, category, product_name: name, last_delivery: last, interval_days: suggestInterval(dates), active: true }]);
    else await db.update("replenishments", plan.id, { last_delivery: last, interval_days: plan.interval_days ?? suggestInterval(dates), manual_date: plan.manual_date && plan.manual_date <= last ? null : plan.manual_date });
  }
}

/* ── Replenishment ─────────────────────────────────────── */

export async function saveReplenishment(form: FormData) {
  await requireAdmin();
  const id = str(form, "id"), customer = str(form, "customer_id");
  const interval = Number(str(form, "interval_days", 4));
  const manual = str(form, "manual_date", 10);
  const patch = {
    interval_days: Number.isInteger(interval) && interval >= 1 && interval <= 365 ? interval : null,
    manual_date: date.safeParse(manual).success ? manual : null,
    active: form.get("active") !== "false",
  };
  const db = await sessionStore();
  if (uuid.safeParse(id).success) await db.update("replenishments", id, patch);
  else if (uuid.safeParse(customer).success) {
    const cat = z.enum(CATEGORIES).safeParse(form.get("category"));
    const name = str(form, "product_name", 120);
    if (!cat.success || !name) return;
    const last = str(form, "last_delivery", 10);
    await db.insert("replenishments", [{ ...patch, customer_id: customer, category: cat.data, product_name: name, last_delivery: date.safeParse(last).success ? last : null }]);
  }
  done();
}

export async function markContacted(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  if (!uuid.safeParse(id).success) return;
  await (await sessionStore()).update("replenishments", id, { last_contacted_on: riyadhToday() });
  done();
}

export async function deleteReplenishment(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  if (!uuid.safeParse(id).success) return;
  await (await sessionStore()).remove("replenishments", id);
  done();
}
