import { z } from "zod";
import { latinDigits, toNumber } from "./calc";

// Shared by the browser (early feedback) and the server (the authority).
// Messages are keys into form.errors in the content files.

export const CONSENT_VERSION = "1.0";
export const PRODUCTS = ["coffee_beans", "cups", "dairy", "sweets_bakery"] as const;
export const CATEGORIES = [...PRODUCTS, "other"] as const;
export const UNITS = ["kg", "litre", "piece", "carton"] as const;
/** Units that make sense for each product, default first. */
export const PRODUCT_UNITS = { coffee_beans: ["kg", "carton"], cups: ["piece", "carton"], dairy: ["litre", "kg", "carton"], sweets_bakery: ["piece", "kg", "carton"] } as const;
export const CITIES = ["riyadh", "jeddah", "makkah", "madinah", "dammam", "khobar", "other"] as const;
export const STAGES = ["new_lead", "contacted", "qualified", "invoice_received", "offer_presented", "active_member"] as const;
export type Product = (typeof PRODUCTS)[number];
export type Stage = (typeof STAGES)[number];

/** Strips control characters and collapses whitespace on single-line text. */
const clean = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").replace(/[ \t]+/g, " ").trim() : v);

export const text = (max: number) =>
  z.preprocess(clean, z.string({ error: "required" }).min(1, "required").max(max, "tooLong"));
export const optionalText = (max: number) =>
  z.preprocess((v) => clean(v) || undefined, z.string().max(max, "tooLong").optional());

const email = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().toLowerCase() : v),
  z.string({ error: "required" }).min(1, "required").max(254, "email").regex(/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/, "email"),
);

/** 05XXXXXXXX, 5XXXXXXXX, 9665…, 009665… or +9665…, in any digits → +9665XXXXXXXX */
export function normalizeMobile(v: string): string | null {
  const m = /^(?:\+?966|00966|0)?(5\d{8})$/.exec(latinDigits(v).replace(/[\s\-().]/g, ""));
  return m ? `+966${m[1]}` : null;
}
const mobile = z.string({ error: "required" }).trim().min(1, "required").transform((v, ctx) => {
  const n = normalizeMobile(v);
  if (!n) ctx.addIssue({ code: "custom", message: "mobile" });
  return n ?? "";
});

/** Any plausible phone: landline, unified 9200, or international. */
const phone = z.string({ error: "required" }).trim().min(1, "required").transform((v, ctx) => {
  const n = latinDigits(v).replace(/[\s\-().]/g, "");
  if (!/^\+?\d{8,15}$/.test(n)) ctx.addIssue({ code: "custom", message: "phone" });
  return normalizeMobile(n) ?? n;
});

const num = (min: number, max: number, int = false) =>
  z.preprocess(
    (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? toNumber(v) : undefined),
    z.number({ error: (i) => (i.input === undefined ? "required" : "number") })
      .min(min, "number").max(max, "number")
      .refine((n) => !int || Number.isInteger(n), "number"),
  );

const consent = z.literal(true, { error: "consent" });
const locale = z.enum(["en", "ar"]).catch("ar");

const requirement = z.object({
  product: z.enum(PRODUCTS),
  brand: text(120),
  monthly_qty: num(0.01, 10_000_000),
  unit: z.enum(UNITS, { error: "required" }),
}).refine((r) => (PRODUCT_UNITS[r.product] as readonly string[]).includes(r.unit), { path: ["unit"], message: "invalid" });

/** The short sign-up: four fields. Saved as a new café lead; the rest is gathered on the call. */
export const quickJoinSchema = z.object({
  contact_name: text(160),
  mobile,
  cafe_name: text(160),
  branches: num(1, 1000, true),
  locale,
});

export const supplierQuickSchema = z.object({
  contact_name: text(160),
  mobile,
  company_name: text(160),
  brands: text(600),
  locale,
});

export const contactQuickSchema = z.object({
  name: text(160),
  mobile,
  message: text(4000),
  locale,
});

export const cafeSchema = z.object({
  cafe_name: text(160),
  contact_name: text(160),
  mobile,
  email,
  city: z.enum(CITIES, { error: "required" }),
  branches: num(1, 1000, true),
  monthly_spend: num(1, 50_000_000),
  current_supplier: text(300),
  requirements: z.array(requirement).min(1, "pickOne").max(PRODUCTS.length)
    .refine((r) => new Set(r.map((x) => x.product)).size === r.length, "invalid"),
  consent,
  locale,
});

export const supplierSchema = z.object({
  company_name: text(160),
  contact_name: text(160),
  phone,
  email,
  categories: z.array(z.enum(CATEGORIES)).min(1, "pickOne").transform((a) => [...new Set(a)]),
  brands: text(600),
  coverage: text(600),
  delivery: text(1000),
  moq: text(600),
  payment_terms: text(600),
  consent,
  locale,
});

export const contactSchema = z.object({
  name: text(160),
  email,
  phone: z.preprocess((v) => (typeof v === "string" && v.trim() ? v : undefined), phone.optional()),
  topic: z.enum(["cafe", "supplier", "press", "other"], { error: "required" }),
  message: text(4000),
  consent,
  locale,
});

export type FieldErrors = Record<string, string>;
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of error.issues) out[i.path.join(".")] ??= /^[a-zA-Z]+$/.test(i.message) ? i.message : "invalid";
  return out;
}

export const MAX_FILE = 4 * 1024 * 1024;
export const MAX_FILES = 5;
/** Accepted file endings; the server decides the real type from the bytes. */
export const FILE_EXTS = ["pdf", "jpg", "jpeg", "png", "webp", "xlsx", "csv"];
