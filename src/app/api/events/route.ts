import { NextResponse, type NextRequest } from "next/server";
import { clickSchema } from "@/lib/schemas";
import { clientKey, sameOrigin } from "@/lib/server/guard";
import { attr } from "@/lib/server/intake";
import { intakeStore, Unavailable } from "@/lib/server/store";

const none = () => new NextResponse(null, { status: 204 });

/** Records a click on a WhatsApp button. Best effort: never blocks the visitor. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req) || Number(req.headers.get("content-length") ?? 0) > 4096) return none();
  try {
    const parsed = clickSchema.safeParse(JSON.parse(await req.text()));
    if (!parsed.success) return none();
    const store = intakeStore();
    if (!(await store.hitRateLimit(clientKey(req.headers, "click"), 60, 3600))) return none();
    const d = parsed.data;
    await store.insert("events", [{ kind: "whatsapp_click", ...attr(d), referrer: d.referrer ?? null, session_id: d.session_id ?? null }]);
  } catch (e) {
    if (!(e instanceof Unavailable) && !(e instanceof SyntaxError)) console.error("[events]", e instanceof Error ? e.message : "unknown error");
  }
  return none();
}
