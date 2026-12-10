import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { fieldErrors } from "../schemas";
import { formSecret } from "./env";
import { intakeStore, Unavailable, type Store } from "./store";

const MIN_FILL_MS = 2500;
const MAX_AGE_MS = 12 * 3600_000;

const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");
export const safeEqual = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest(), y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};

export function issueToken(): string | null {
  const secret = formSecret();
  if (!secret) return null;
  const ts = Date.now().toString(36);
  return `${ts}.${sign("form:" + ts, secret)}`;
}
function tokenOk(token: unknown): boolean {
  const secret = formSecret();
  if (!secret || typeof token !== "string") return false;
  const [ts, mac] = token.split(".");
  if (!ts || !mac || !safeEqual(mac, sign("form:" + ts, secret))) return false;
  const age = Date.now() - parseInt(ts, 36);
  return age >= MIN_FILL_MS && age <= MAX_AGE_MS;
}

/** On Vercel x-real-ip is set by the platform and cannot be supplied by the client. */
export function clientKey(headers: Headers, scope: string): string {
  const ip = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  return createHash("sha256").update(`${scope}|${ip}|${formSecret() ?? ""}`).digest("hex");
}

async function turnstileOk(token: unknown): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(6000),
    });
    return ((await r.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

const bad = (status: number, error: string, fields?: Record<string, string>) => NextResponse.json({ ok: false, error, fields }, { status });

/**
 * The single entry point for public submissions: origin → size → rate limit →
 * spam checks → schema → save. No attachments. Error details stay in server logs.
 */
export const sameOrigin = (req: NextRequest) => {
  const origin = req.headers.get("origin");
  try {
    return !!origin && new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
};

export async function handleIntake<S extends z.ZodType>(
  req: NextRequest, scope: string, schema: S,
  save: (store: Store, data: z.output<S>) => Promise<string>,
) {
  try {
    if (!sameOrigin(req)) return bad(403, "spam");
    if (Number(req.headers.get("content-length") ?? Infinity) > 64 * 1024) return bad(413, "server");

    const store = intakeStore();
    if (!formSecret()) throw new Unavailable("FORM_SECRET is missing");
    if (!(await store.hitRateLimit(clientKey(req.headers, scope), 12, 3600))) return bad(429, "rate");

    let form: FormData, payload: unknown;
    try {
      form = await req.formData();
      payload = JSON.parse(String(form.get("payload")));
    } catch {
      return bad(400, "server");
    }
    if (form.get("website") || !tokenOk(form.get("token"))) return bad(400, "spam");
    if (!(await turnstileOk(form.get("turnstile")))) return bad(400, "spam");

    const parsed = schema.safeParse(payload);
    if (!parsed.success) return bad(422, "fix", fieldErrors(parsed.error));

    if (form.getAll("file").length) return bad(422, "server");

    const id = await save(store, parsed.data);
    return NextResponse.json({ ok: true, ref: id.slice(0, 8).toUpperCase() });
  } catch (e) {
    if (e instanceof Unavailable) return bad(503, "unavailable");
    console.error(`[intake:${scope}]`, e instanceof Error ? e.message : "unknown error");
    return bad(500, "server");
  }
}
