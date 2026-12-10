import type { Category, EVENT_KINDS, INQUIRY_STATUSES, ORDER_STATUSES, Sector, SpendBand, Unit } from "./schemas";

type Base = { id: string; created_at: string };
type Touched = { updated_at: string };
type Attribution = { page: string | null; product: Category | null; sector: Sector | null; utm_source: string | null; utm_medium: string | null; utm_campaign: string | null };
export type Channel = "website" | "whatsapp" | "manual";
export type WaStep = "type" | "categories" | "quantity" | "city" | "done" | "human";

export type Customer = Base & Touched & {
  business_name: string | null; business_type: Sector | null; phone: string; city: string | null;
  first_channel: Channel; first_campaign: string | null; phone_reviewed: boolean; archived: boolean; notes: string | null;
};
export type Inquiry = Base & Touched & Attribution & {
  customer_id: string; channel: Channel; status: (typeof INQUIRY_STATUSES)[number]; business_type: Sector | null; categories: Category[];
  spend_band: SpendBand | null; quantity_note: string | null; city: string | null; complete: boolean; wa_step: WaStep | null; handoff: boolean;
  locale: "en" | "ar"; consent_version: string | null;
};
export type WaMessage = Base & { inquiry_id: string; customer_id: string; direction: "in" | "out"; body: string; wa_id: string | null };
export type CustomerOrder = Base & Touched & {
  customer_id: string; reference: string; status: (typeof ORDER_STATUSES)[number]; delivery_date: string | null; total_sar: number; notes: string | null;
};
export type OrderItem = Base & { order_id: string; customer_id: string; category: Category; product_name: string; quantity: number; unit: Unit };
export type Replenishment = Base & Touched & {
  customer_id: string; category: Category; product_name: string; interval_days: number | null; manual_date: string | null;
  last_delivery: string | null; last_contacted_on: string | null; active: boolean;
};
export type EventRow = Base & Attribution & {
  kind: (typeof EVENT_KINDS)[number]; customer_id: string | null; inquiry_id: string | null; order_id: string | null; referrer: string | null; session_id: string | null;
};

export type Tables = {
  customers: Customer; inquiries: Inquiry; wa_messages: WaMessage; customer_orders: CustomerOrder; order_items: OrderItem;
  replenishments: Replenishment; events: EventRow;
};
