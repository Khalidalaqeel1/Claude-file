import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { fieldErrors, MAX_FILE, MAX_FILES } from "../schemas";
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

/** Decides a file's type from its bytes; the declared type and name are not trusted. */
export function sniff(b: Uint8Array, name = ""): { mime: string; ext: string } | null {
  const at = (i: number, ...s: number[]) => s.every((v, k) => b[i + k] === v);
  if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return { mime: "application/pdf", ext: "pdf" };
  if (at(0, 0xff, 0xd8, 0xff)) return { mime: "image/jpeg", ext: "jpg" };
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { mime: "image/png", ext: "png" };
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { mime: "image/webp", ext: "webp" };
  if (at(0, 0x50, 0x4b, 0x03, 0x04)) {
    // A zip is only accepted when it carries a workbook and no macros.
    const raw = Buffer.from(b).toString("latin1");
    return raw.includes("xl/workbook.xml") && !raw.includes("vbaProject") ? { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ext: "xlsx" } : null;
  }
  // CSV has no signature: require the name, and text without control bytes or markup.
  if (/\.csv$/i.test(name) && b.length > 0 && !b.some((c) => c < 9 || (c > 13 && c < 32)) && !/^\s*</.test(Buffer.from(b.subarray(0, 64)).toString("utf8").replace(/^\uFEFF/, "")))
    return { mime: "text/csv", ext: "csv" };
  return null;
}

export type Upload = { bytes: Uint8Array; mime: string; ext: string; filename: string };
const bad = (status: number, error: string, fields?: Record<string, string>) => NextResponse.json({ ok: false, error, fields }, { status });

/**
 * The single entry point for public submissions: origin → size → rate limit →
 * spam checks → file checks → schema → save. Error details stay in server logs.
 */
export async function handleIntake<S extends z.ZodType>(
  req: NextRequest, scope: string, schema: S,
  save: (store: Store, data: z.output<S>, files: Upload[]) => Promise<string>,
) {
  try {
    const origin = req.headers.get("origin");
    if (!origin || new URL(origin).host !== req.headers.get("host")) return bad(403, "spam");
    if (Number(req.headers.get("content-length") ?? Infinity) > MAX_FILE + 256 * 1024) return bad(413, "fileSize");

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

    const files = form.getAll("file").filter((x): x is File => x instanceof File && x.size > 0);
    if (files.length > MAX_FILES) return bad(422, "fix", { file: "fileCount" });
    if (files.reduce((n, x) => n + x.size, 0) > MAX_FILE) return bad(422, "fix", { file: "fileSize" });
    const uploads: Upload[] = [];
    for (const file of files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = sniff(bytes, file.name);
      if (!kind) return bad(422, "fix", { file: "fileType" });
      const base = file.name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 100) || "document";
      uploads.push({ bytes, ...kind, filename: `${base}.${kind.ext}` });
    }

    const id = await save(store, parsed.data, uploads);
    return NextResponse.json({ ok: true, ref: id.slice(0, 8).toUpperCase() });
  } catch (e) {
    if (e instanceof Unavailable) return bad(503, "unavailable");
    console.error(`[intake:${scope}]`, e instanceof Error ? e.message : "unknown error");
    return bad(500, "server");
  }
}
