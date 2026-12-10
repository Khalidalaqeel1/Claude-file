import { STAGES, type Product, type Stage } from "./schemas";
import type { Cafe, Commission, Order, Requirement } from "./types";

/** Groups spelling variants of the same brand: case, spacing, tatweel, diacritics, alef and ta-marbuta forms. */
export const brandKey = (s: string) =>
  s.normalize("NFKC").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, "");

export type DemandRow = { product: string; brand: string; unit: string; cafes: number; branches: number; estimated: number; confirmed: number };

const DAY = 86400_000;
export const isLive = (o: Order) => o.status !== "cancelled";
export const lastDays = (orders: Order[], days: number, now = Date.now()) =>
  orders.filter((o) => isLive(o) && Date.parse(o.ordered_on) > now - days * DAY && Date.parse(o.ordered_on) <= now + DAY);

/**
 * Estimated monthly demand comes only from café registrations; confirmed volume
 * comes only from recorded orders in the last 30 days. They are never summed.
 */
export function demand(cafes: Cafe[], reqs: Requirement[], orders: Order[], now = Date.now()): DemandRow[] {
  const active = new Map(cafes.filter((c) => !c.archived).map((c) => [c.id, c]));
  const rows = new Map<string, DemandRow>();
  const row = (product: string, brand: string, unit: string) => {
    const k = `${product}|${brandKey(brand)}|${unit}`;
    let r = rows.get(k);
    if (!r) rows.set(k, (r = { product, brand: brand.trim(), unit, cafes: 0, branches: 0, estimated: 0, confirmed: 0 }));
    return r;
  };
  for (const q of reqs) {
    const c = active.get(q.cafe_id);
    if (!c) continue;
    const r = row(q.product, q.brand, q.unit);
    r.cafes++;
    r.branches += c.branches;
    r.estimated += Number(q.monthly_qty);
  }
  for (const o of lastDays(orders, 30, now)) row(o.product, o.brand, o.unit).confirmed += Number(o.quantity);
  return [...rows.values()].sort((a, b) => a.product.localeCompare(b.product) || a.unit.localeCompare(b.unit) || b.estimated - a.estimated || b.confirmed - a.confirmed);
}

/** One line per product and unit; unlike units are never added together. */
export function demandByProduct(rows: DemandRow[]) {
  const out = new Map<string, { product: Product | "other"; unit: string; cafes: number; estimated: number; confirmed: number }>();
  for (const r of rows) {
    const k = `${r.product}|${r.unit}`;
    const o = out.get(k) ?? { product: r.product as Product, unit: r.unit, cafes: 0, estimated: 0, confirmed: 0 };
    o.cafes += r.cafes;
    o.estimated += r.estimated;
    o.confirmed += r.confirmed;
    out.set(k, o);
  }
  return [...out.values()];
}

export function overview(cafes: Cafe[], orders: Order[], commissions: Commission[], now = Date.now()) {
  const active = cafes.filter((c) => !c.archived);
  const recent = lastDays(orders, 30, now);
  const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((n, x) => n + Number(f(x)), 0);
  return {
    cafes: active.length,
    branches: sum(active, (c) => c.branches),
    estimatedSpend: sum(active, (c) => c.monthly_spend),
    confirmedSpend: sum(recent, (o) => o.amount),
    confirmedCount: recent.length,
    commission: {
      expected: sum(commissions.filter((c) => c.status === "expected"), (c) => c.amount),
      invoiced: sum(commissions.filter((c) => c.status === "invoiced"), (c) => c.amount),
      paid: sum(commissions.filter((c) => c.status === "paid"), (c) => c.amount),
    },
    stages: STAGES.map((s) => ({ stage: s as Stage, count: active.filter((c) => c.stage === s).length })),
  };
}
