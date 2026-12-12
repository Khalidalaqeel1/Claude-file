import { z } from "zod";
import { latinDigits } from "./calc";

// Shared by the browser (early feedback) and the server (the authority).
// Messages are keys into form.errors in the content files.

export const CONSENT_VERSION = "2.0";
export const CATEGORIES = ["coffee", "dairy", "eggs", "poultry"] as const;
export const SECTORS = ["restaurant", "cafe", "factory"] as const;
export const SPEND_BANDS = ["lt5k", "5k_20k", "gt20k", "unknown"] as const;
export const UNITS = ["tray", "carton", "litre", "kg", "piece", "pack"] as const;
export const CITIES = ["riyadh", "jeddah", "makkah", "madinah", "dammam", "khobar", "other"] as const;
export const INQUIRY_STATUSES = ["new", "contacted", "qualified", "won", "lost"] as const;
export const ORDER_STATUSES = ["confirmed", "delivered", "cancelled"] as const;
export const EVENT_KINDS = ["whatsapp_click", "whatsapp_inbound", "website_submission", "order_confirmed"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Sector = (typeof SECTORS)[number];
export type SpendBand = (typeof SPEND_BANDS)[number];
export type Unit = (typeof UNITS)[number];

export const isCategory = (v: unknown): v is Category => (CATEGORIES as readonly unknown[]).includes(v);
export const isSector = (v: unknown): v is Sector => (SECTORS as readonly unknown[]).includes(v);

/** What each kind of business buys from us: cafés coffee and milk, kitchens and production dairy, eggs and poultry. */
export const SECTOR_CATEGORIES: Record<Sector, readonly Category[]> = {
  cafe: ["coffee", "dairy"],
  restaurant: ["dairy", "eggs", "poultry"],
  factory: ["dairy", "eggs", "poultry"],
};

/** Strips control characters and collapses whitespace on single-line text. */
const clean = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").replace(/[ \t]+/g, " ").trim() : v);

export const text = (max: number) =>
  z.preprocess(clean, z.string({ error: "required" }).min(1, "required").max(max, "tooLong"));
export const optionalText = (max: number) =>
  z.preprocess((v) => clean(v) || undefined, z.string().max(max, "tooLong").optional());

/** 05XXXXXXXX, 5XXXXXXXX, 9665…, 009665… or +9665…, in any digits → +9665XXXXXXXX */
export function normalizeMobile(v: string): string | null {
  const m = /^(?:\+?966|00966|0)?(5\d{8})$/.exec(latinDigits(v).replace(/[\s\-().]/g, ""));
  return m ? `+966${m[1]}` : null;
}

/** A WhatsApp sender id (digits, country code first) in the same form as stored phones. */
export function normalizeWaId(v: string): string | null {
  const d = latinDigits(v).replace(/\D/g, "");
  return normalizeMobile(d) ?? (/^\d{8,15}$/.test(d) ? `+${d}` : null);
}

const mobile = z.string({ error: "required" }).trim().min(1, "required").transform((v, ctx) => {
  const n = normalizeMobile(v);
  if (!n) ctx.addIssue({ code: "custom", message: "mobile" });
  return n ?? "";
});

const locale = z.enum(["en", "ar"]).catch("ar");
const tag = optionalText(200);

/** Where a visitor came from. Bad values are dropped rather than failing a lead. */
export const attribution = {
  page: optionalText(300).catch(undefined),
  product: z.enum(CATEGORIES).optional().catch(undefined),
  sector: z.enum(SECTORS).optional().catch(undefined),
  utm_source: tag.catch(undefined),
  utm_medium: tag.catch(undefined),
  utm_campaign: tag.catch(undefined),
};

/** The short website form. No account, no attachments. */
export const leadSchema = z.object({
  business_name: text(160),
  mobile,
  business_type: z.enum(SECTORS, { error: "required" }),
  categories: z.array(z.enum(CATEGORIES), { error: "pickOne" }).min(1, "pickOne").transform((a) => [...new Set(a)]),
  city: z.enum(CITIES, { error: "required" }),
  quantity: optionalText(200),
  locale,
  ...attribution,
});
export type Lead = z.output<typeof leadSchema>;

export const clickSchema = z.object({
  kind: z.literal("whatsapp_click"),
  referrer: optionalText(300).catch(undefined),
  session_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/).optional().catch(undefined),
  ...attribution,
});

export type FieldErrors = Record<string, string>;
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of error.issues) out[i.path.join(".")] ??= /^[a-zA-Z]+$/.test(i.message) ? i.message : "invalid";
  return out;
}
