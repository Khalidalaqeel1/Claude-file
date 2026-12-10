import type { Product, Stage } from "./schemas";

type Base = { id: string; created_at: string };
type Category = Product | "other";
type Unit = "kg" | "litre" | "piece" | "carton";
type Consent = { locale: "en" | "ar"; consent_at: string; consent_version: string };

export type Cafe = Base & Consent & {
  cafe_name: string; contact_name: string; mobile: string; email: string; city: string; branches: number; monthly_spend: number;
  current_supplier: string | null; stage: Stage; archived: boolean; next_action: string | null; next_action_on: string | null;
};
export type Requirement = Base & { cafe_id: string; product: Product; brand: string; monthly_qty: number; unit: Unit };
export type Supplier = Base & Consent & {
  company_name: string; contact_name: string; phone: string; email: string; categories: Category[]; brands: string; coverage: string;
  delivery: string; moq: string; payment_terms: string; status: "new" | "in_review" | "approved" | "declined";
};
export type Message = Base & Consent & { name: string; email: string; phone: string | null; topic: string; message: string; status: "new" | "handled" };
export type Doc = Base & { cafe_id: string | null; supplier_id: string | null; bucket: "invoices" | "catalogues"; path: string; filename: string; mime: string; size: number };
export type Activity = Base & { cafe_id: string; kind: "note" | "stage"; body: string; author: string };
export type Quotation = Base & { supplier_id: string; product: Category; brand: string; unit: Unit; unit_price: number; min_qty: number | null; payment_terms: string | null; valid_until: string | null; status: string; notes: string | null };
export type Agreement = Base & { supplier_id: string; quotation_id: string | null; title: string; product: Category; brand: string; unit: Unit; unit_price: number; commission_pct: number; starts_on: string; ends_on: string | null; status: string; notes: string | null };
export type Order = Base & { cafe_id: string | null; supplier_id: string; agreement_id: string | null; product: Category; brand: string; quantity: number; unit: Unit; amount: number; ordered_on: string; reference: string | null; status: "confirmed" | "delivered" | "cancelled" };
export type Commission = Base & { supplier_id: string; agreement_id: string | null; period_start: string; period_end: string; base_amount: number; rate_pct: number; amount: number; status: "expected" | "invoiced" | "paid"; notes: string | null };

export type Tables = {
  cafes: Cafe; cafe_requirements: Requirement; suppliers: Supplier; contact_messages: Message; documents: Doc; activities: Activity;
  quotations: Quotation; agreements: Agreement; orders: Order; commissions: Commission;
};
