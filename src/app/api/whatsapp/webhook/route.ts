import { NextResponse, type NextRequest } from "next/server";
import { whatsappEnv } from "@/lib/server/env";
import { safeEqual } from "@/lib/server/guard";
import { intakeStore, Unavailable } from "@/lib/server/store";
import { handleMessage, incoming, verifySignature } from "@/lib/server/whatsapp";

export const dynamic = "force-dynamic";

/** Meta's subscription check. */
export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const { verify } = whatsappEnv();
  if (verify && q.get("hub.mode") === "subscribe" && safeEqual(q.get("hub.verify_token") ?? "", verify))
    return new NextResponse(q.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain" } });
  return new NextResponse("Forbidden", { status: 403 });
}

/** Inbound messages from the WhatsApp Business Platform, signed with the app secret. */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > 512 * 1024 || !verifySignature(raw, req.headers.get("x-hub-signature-256"))) return new NextResponse("Forbidden", { status: 403 });
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad request", { status: 400 });
  }
  try {
    const store = intakeStore();
    for (const m of incoming(payload)) await handleMessage(store, m);
  } catch (e) {
    // Meta retries on failure; a missing data store would only fill its queue.
    if (e instanceof Unavailable) return NextResponse.json({ ok: false });
    console.error("[whatsapp]", e instanceof Error ? e.message : "unknown error");
    return new NextResponse("Error", { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
