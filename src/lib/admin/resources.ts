import { z } from "zod";
import { toNumber } from "../calc";
import { CATEGORIES, UNITS } from "../schemas";
import type { L } from "./i18n";

// Quotations, agreements, orders, and commissions share one list/edit screen.
export type ResourceKey = "quotations" | "agreements" | "orders" | "commissions";
export type FieldDef = {
  name: string; label: L; type: "text" | "number" | "date" | "select" | "ref" | "area";
  required?: boolean; options?: readonly string[]; ref?: "suppliers" | "cafes" | "quotations" | "agreements";
  min?: number; max?: number; money?: boolean; hideInTable?: boolean;
};
type Resource = { title: L; lead: L; addLabel: L; fields: FieldDef[]; extra?: FieldDef[] };

const supplier: FieldDef = { name: "supplier_id", label: ["Supplier", "المورّد"], type: "ref", ref: "suppliers", required: true };
const product: FieldDef = { name: "product", label: ["Product", "المنتج"], type: "select", options: CATEGORIES, required: true };
const brand: FieldDef = { name: "brand", label: ["Brand", "العلامة"], type: "text", required: true };
const unit: FieldDef = { name: "unit", label: ["Unit", "الوحدة"], type: "select", options: UNITS, required: true };
const unitPrice: FieldDef = { name: "unit_price", label: ["Unit price (SAR)", "سعر الوحدة (ر.س)"], type: "number", required: true, min: 0, max: 1e8 };
const notes: FieldDef = { name: "notes", label: ["Notes", "ملاحظات"], type: "area", hideInTable: true };
const status = (...options: string[]): FieldDef => ({ name: "status", label: ["Status", "الحالة"], type: "select", options, required: true });

export const RESOURCES: Record<ResourceKey, Resource> = {
  quotations: {
    title: ["Supplier quotations", "عروض أسعار الموردين"],
    lead: ["Prices received from suppliers. Confidential, and not yet agreed.", "أسعار واردة من الموردين. سرية ولم يُتفق عليها بعد."],
    addLabel: ["Add quotation", "إضافة عرض سعر"],
    fields: [supplier, product, brand, unit, unitPrice,
      { name: "min_qty", label: ["Minimum quantity", "الحد الأدنى للكمية"], type: "number", min: 0, max: 1e9 },
      { name: "payment_terms", label: ["Payment terms", "شروط السداد"], type: "text", hideInTable: true },
      { name: "valid_until", label: ["Valid until", "صالح حتى"], type: "date" },
      status("received", "negotiating", "accepted", "rejected", "expired"), notes],
  },
  agreements: {
    title: ["Negotiated agreements", "الاتفاقيات المتفاوض عليها"],
    lead: ["Record an agreement as signed only once both parties have signed it.", "لا تُسجَّل الاتفاقية موقّعة إلا بعد توقيع الطرفين."],
    addLabel: ["Add agreement", "إضافة اتفاقية"],
    fields: [{ name: "title", label: ["Title", "العنوان"], type: "text", required: true }, supplier,
      { name: "quotation_id", label: ["From quotation", "من عرض السعر"], type: "ref", ref: "quotations", hideInTable: true },
      product, brand, unit, unitPrice,
      { name: "commission_pct", label: ["Commission %", "العمولة %"], type: "number", required: true, min: 0, max: 100 },
      { name: "starts_on", label: ["Starts", "البداية"], type: "date", required: true },
      { name: "ends_on", label: ["Ends", "النهاية"], type: "date" },
      status("draft", "signed", "ended"), notes],
  },
  orders: {
    title: ["Confirmed orders", "الطلبات المؤكدة"],
    lead: ["Only orders confirmed by the café or supplier. Estimates belong in Demand.", "الطلبات التي أكدها المقهى أو المورّد فقط. التقديرات مكانها صفحة الطلب."],
    addLabel: ["Record order", "تسجيل طلب"],
    fields: [{ name: "ordered_on", label: ["Order date", "تاريخ الطلب"], type: "date", required: true },
      { name: "cafe_id", label: ["Café", "المقهى"], type: "ref", ref: "cafes", required: true }, supplier,
      { name: "agreement_id", label: ["Agreement", "الاتفاقية"], type: "ref", ref: "agreements", hideInTable: true },
      product, brand,
      { name: "quantity", label: ["Quantity", "الكمية"], type: "number", required: true, min: 0.01, max: 1e9 }, unit,
      { name: "amount", label: ["Amount (SAR)", "المبلغ (ر.س)"], type: "number", required: true, min: 0, max: 1e9, money: true },
      { name: "reference", label: ["Supplier invoice no.", "رقم فاتورة المورّد"], type: "text" },
      status("confirmed", "delivered", "cancelled")],
  },
  commissions: {
    title: ["Commission tracking", "متابعة العمولات"],
    lead: ["Commission is calculated from the base amount and rate.", "تُحسب العمولة من المبلغ الأساسي والنسبة."],
    addLabel: ["Add commission", "إضافة عمولة"],
    fields: [supplier,
      { name: "agreement_id", label: ["Agreement", "الاتفاقية"], type: "ref", ref: "agreements", hideInTable: true },
      { name: "period_start", label: ["From", "من"], type: "date", required: true },
      { name: "period_end", label: ["To", "إلى"], type: "date", required: true },
      { name: "base_amount", label: ["Base amount (SAR)", "المبلغ الأساسي (ر.س)"], type: "number", required: true, min: 0, max: 1e9, money: true },
      { name: "rate_pct", label: ["Rate %", "النسبة %"], type: "number", required: true, min: 0, max: 100 },
      status("expected", "invoiced", "paid"), notes],
    extra: [{ name: "amount", label: ["Commission (SAR)", "العمولة (ر.س)"], type: "number", money: true }],
  },
};
export const isResource = (v: string): v is ResourceKey => Object.hasOwn(RESOURCES, v);

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export function parseResource(key: ResourceKey, raw: Record<string, unknown>): { data?: Record<string, unknown>; errors?: Record<string, true> } {
  const shape: Record<string, z.ZodType> = {};
  for (const f of RESOURCES[key].fields) {
    const s = z.string();
    const base: z.ZodType =
      f.type === "number" ? s.transform(toNumber).pipe(z.number().min(f.min ?? 0).max(f.max ?? 1e9))
      : f.type === "date" ? s.refine(isDate)
      : f.type === "select" ? s.refine((v) => f.options!.includes(v))
      : f.type === "ref" ? z.uuid()
      : s.max(f.type === "area" ? 2000 : 300);
    shape[f.name] = z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim() : null), f.required ? base : base.nullable());
  }
  const r = z.object(shape).safeParse(raw);
  if (!r.success) return { errors: Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), true as const])) };
  const d = r.data as Record<string, string | null>;
  for (const [a, b] of [["starts_on", "ends_on"], ["period_start", "period_end"]])
    if (d[a] && d[b] && d[b]! < d[a]!) return { errors: { [b]: true } };
  return { data: r.data };
}
