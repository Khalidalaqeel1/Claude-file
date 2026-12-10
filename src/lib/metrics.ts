import type { Customer, CustomerOrder, EventRow, Inquiry, Replenishment } from "./types";

/** Groups spelling variants of one name: case, spacing, tatweel, diacritics, alef and ta-marbuta forms. */
export const nameKey = (s: string | null | undefined) =>
  (s ?? "").normalize("NFKC").toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, "");

/* ── Dates in Riyadh ───────────────────────────────────── */

const DAY = 86400_000;
/** Today's calendar date in Asia/Riyadh, as YYYY-MM-DD. */
export const riyadhToday = (now = Date.now()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

/* ── Replenishment ─────────────────────────────────────── */

export type Due = "overdue" | "today" | "upcoming" | "later" | "none" | "handled";
export const UPCOMING_DAYS = 14;

/** Staff-set date wins; otherwise last delivery plus the interval, which is an estimate. */
export function nextDate(r: Pick<Replenishment, "manual_date" | "last_delivery" | "interval_days">): { date: string | null; estimate: boolean } {
  if (r.manual_date) return { date: r.manual_date, estimate: false };
  if (r.last_delivery && r.interval_days) return { date: addDays(r.last_delivery, r.interval_days), estimate: true };
  return { date: null, estimate: true };
}

export function dueState(r: Replenishment, today: string): { due: Due; date: string | null; estimate: boolean; days: number | null } {
  const { date, estimate } = nextDate(r);
  if (!r.active || !date) return { due: "none", date, estimate, days: null };
  const days = daysBetween(today, date);
  // Contacting the customer on or after the due date closes this cycle until the next delivery.
  if (r.last_contacted_on && days <= 0 && r.last_contacted_on >= date) return { due: "handled", date, estimate, days };
  return { due: days < 0 ? "overdue" : days === 0 ? "today" : days <= UPCOMING_DAYS ? "upcoming" : "later", date, estimate, days };
}

/** Median gap between deliveries, when there are at least two. */
export function suggestInterval(dates: string[]): number | null {
  const d = [...new Set(dates)].sort();
  if (d.length < 2) return null;
  const gaps = d.slice(1).map((x, i) => daysBetween(d[i], x)).filter((g) => g > 0).sort((a, b) => a - b);
  if (!gaps.length) return null;
  const m = gaps.length >> 1;
  return gaps.length % 2 ? gaps[m] : Math.round((gaps[m - 1] + gaps[m]) / 2);
}

/* ── Customers ─────────────────────────────────────────── */

/** Phones used by more than one business that staff have not yet looked at. */
export function sharedPhones(customers: Customer[]): Map<string, Customer[]> {
  const by = new Map<string, Customer[]>();
  for (const c of customers) by.set(c.phone, [...(by.get(c.phone) ?? []), c]);
  for (const [k, v] of by) if (v.length < 2 || v.every((c) => c.phone_reviewed)) by.delete(k);
  return by;
}

/**
 * Which existing customer a new request belongs to. Same phone and same (or no)
 * business name links; a different name on a known phone becomes its own record,
 * which staff then merge or keep separate.
 */
export function pickCustomer(candidates: Customer[], businessName?: string | null): Customer | null {
  const live = candidates.filter((c) => !c.archived);
  if (!live.length) return null;
  const key = nameKey(businessName);
  if (key) return live.find((c) => nameKey(c.business_name) === key) ?? live.find((c) => !c.business_name) ?? null;
  return live.length === 1 ? live[0] : [...live].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
}

/* ── Overview ──────────────────────────────────────────── */

export function funnel(events: EventRow[], since: number) {
  const recent = events.filter((e) => Date.parse(e.created_at) >= since);
  const count = (k: EventRow["kind"]) => recent.filter((e) => e.kind === k).length;
  const campaigns = new Map<string, Record<EventRow["kind"], number>>();
  for (const e of recent) {
    const k = e.utm_campaign || e.utm_source || "";
    const row = campaigns.get(k) ?? { whatsapp_click: 0, whatsapp_inbound: 0, website_submission: 0, order_confirmed: 0 };
    row[e.kind]++;
    campaigns.set(k, row);
  }
  return {
    clicks: count("whatsapp_click"), inbound: count("whatsapp_inbound"), submissions: count("website_submission"), orders: count("order_confirmed"),
    campaigns: [...campaigns.entries()].sort((a, b) => Object.values(b[1]).reduce((x, y) => x + y) - Object.values(a[1]).reduce((x, y) => x + y)),
  };
}

export const confirmedTotal = (orders: CustomerOrder[], since: string) =>
  orders.filter((o) => o.status !== "cancelled" && (o.delivery_date ?? o.created_at.slice(0, 10)) >= since).reduce((n, o) => n + Number(o.total_sar), 0);

export const openInquiry = (i: Inquiry) => i.status === "new" || i.status === "contacted" || i.status === "qualified";
