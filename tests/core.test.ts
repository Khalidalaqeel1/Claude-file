import assert from "node:assert/strict";
import { test } from "node:test";
import { ar } from "../src/content/ar";
import { en } from "../src/content/en";
import { parseResource } from "../src/lib/admin/resources";
import { calcSavings, toNumber } from "../src/lib/calc";
import { toCsv } from "../src/lib/csv";
import { brandKey, demand, overview } from "../src/lib/metrics";
import { cafeSchema, fieldErrors, normalizeMobile, supplierSchema } from "../src/lib/schemas";
import type { Cafe, Order, Requirement } from "../src/lib/types";

const cafe = {
  cafe_name: "Test", contact_name: "Test", mobile: "0500000000", email: "A@Example.test", city: "riyadh", branches: "2", monthly_spend: "١٢٬٠٠٠",
  current_supplier: "Someone", requirements: [{ product: "cups", brand: "Plain", monthly_qty: "5000", unit: "piece" }], consent: true, locale: "ar",
};

test("calculator", () => {
  assert.deepEqual(calcSavings(2, 10000, 5), { monthly: 1000, annual: 12000, total: 240000 });
  assert.equal(calcSavings(1, 0, 5).annual, 0);
});

test("numbers in Arabic digits and grouped form", () => {
  assert.equal(toNumber("١٢٬٥٠٠٫٥"), 12500.5);
  assert.equal(toNumber("12,500"), 12500);
  for (const s of ["", "abc", "-5", "1e9", "1.2.3"]) assert.ok(Number.isNaN(toNumber(s)), s);
});

test("Saudi mobile normalisation", () => {
  for (const s of ["0500000000", "500000000", "966500000000", "+966 50 000 0000", "00966500000000", "٠٥٠٠٠٠٠٠٠٠"]) assert.equal(normalizeMobile(s), "+966500000000", s);
  for (const s of ["0400000000", "05000", "+971500000000", "05000000000"]) assert.equal(normalizeMobile(s), null, s);
});

test("café registration accepts good input and cleans it", () => {
  const d = cafeSchema.parse(cafe);
  assert.equal(d.mobile, "+966500000000");
  assert.equal(d.email, "a@example.test");
  assert.equal(d.monthly_spend, 12000);
});

test("café registration rejects bad input with usable keys", () => {
  const bad = cafeSchema.safeParse({ ...cafe, cafe_name: " ", mobile: "1", branches: "1.5", consent: false, requirements: [{ ...cafe.requirements[0], brand: "" }] });
  assert.ok(!bad.success);
  assert.deepEqual(fieldErrors(bad.error), { cafe_name: "required", mobile: "mobile", branches: "number", "requirements.0.brand": "required", consent: "consent" });
  const unit = cafeSchema.safeParse({ ...cafe, requirements: [{ ...cafe.requirements[0], unit: "kg" }] });
  assert.ok(!unit.success && fieldErrors(unit.error)["requirements.0.unit"] === "invalid");
  const dup = cafeSchema.safeParse({ ...cafe, requirements: [cafe.requirements[0], cafe.requirements[0]] });
  assert.ok(!dup.success);
  const none = cafeSchema.safeParse({ ...cafe, requirements: [] });
  assert.ok(!none.success && fieldErrors(none.error).requirements === "pickOne");
});

test("unknown keys cannot be injected", () => {
  const d = cafeSchema.parse({ ...cafe, stage: "active_member", archived: true, id: "x" });
  assert.ok(!("stage" in d) && !("archived" in d) && !("id" in d));
});

test("supplier phone accepts landline and unified numbers", () => {
  const base = { company_name: "T", contact_name: "T", email: "a@example.test", categories: ["cups"], brands: "b", coverage: "c", delivery: "d", moq: "m", payment_terms: "p", consent: true, locale: "en" };
  for (const phone of ["011 000 0000", "920000000", "+966110000000"]) assert.ok(supplierSchema.safeParse({ ...base, phone }).success, phone);
  assert.ok(!supplierSchema.safeParse({ ...base, phone: "call me" }).success);
});

test("CSV neutralises formulas, quotes, and keeps phone numbers", () => {
  const out = toCsv([{ a: "=HYPERLINK(1)", b: 'x,"y"', c: "+966500000000", d: ["p", "q"] }], ["a", "b", "c", "d"]);
  assert.equal(out, '﻿a,b,c,d\r\n\'=HYPERLINK(1),"x,""y""",+966500000000,p; q');
});

test("brand spellings group together", () => {
  assert.equal(brandKey("Brand One"), brandKey(" brand-one "));
  assert.equal(brandKey("أكواب ورقية"), brandKey("اكواب ورقيه"));
  assert.notEqual(brandKey("A"), brandKey("B"));
});

test("estimated and confirmed demand stay separate", () => {
  const now = Date.parse("2026-06-30T12:00:00Z");
  const c = (id: string, archived = false) => ({ id, branches: 2, monthly_spend: 100, archived, stage: "new_lead" }) as Cafe;
  const r = (cafe_id: string, brand: string) => ({ cafe_id, product: "cups", brand, unit: "piece", monthly_qty: 10 }) as Requirement;
  const o = (ordered_on: string, status = "confirmed") => ({ product: "cups", brand: "X", unit: "piece", quantity: 3, amount: 9, ordered_on, status }) as Order;
  const orders = [o("2026-06-20"), o("2026-01-01"), o("2026-06-20", "cancelled")];
  const cafes = [c("1"), c("2"), c("3", true)];
  const rows = demand(cafes, [r("1", "X"), r("2", "x "), r("3", "X")], orders, now);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].estimated, 20);
  assert.equal(rows[0].confirmed, 3);
  const v = overview(cafes, orders, [], now);
  assert.deepEqual([v.cafes, v.branches, v.estimatedSpend, v.confirmedSpend], [2, 4, 200, 9]);
});

test("admin records are validated", () => {
  const good = { supplier_id: "0b8f7c1e-7a51-4a52-9a37-0f3c6d1c9a10", period_start: "2026-01-01", period_end: "2026-01-31", base_amount: "1,000", rate_pct: "2.5", status: "expected" };
  assert.equal(parseResource("commissions", good).data?.base_amount, 1000);
  assert.deepEqual(parseResource("commissions", { ...good, period_end: "2025-01-01" }).errors, { period_end: true });
  assert.deepEqual(parseResource("commissions", { ...good, rate_pct: "200", status: "won" }).errors, { rate_pct: true, status: true });
});

test("both languages have the same content shape", () => {
  const shape = (v: unknown): unknown => (Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : "s");
  assert.deepEqual(shape(ar), shape(en));
});

test("public copy does not describe how orders are routed", () => {
  assert.ok(!/order(s)? direct|directly from suppliers|pass through us/i.test(JSON.stringify(en)));
  assert.ok(!/اطلب مباشرة|لا تمر عبرنا|من المورّد مباشرة/.test(JSON.stringify(ar)));
});
