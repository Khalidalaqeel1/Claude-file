import assert from "node:assert/strict";
import { test } from "node:test";
import { ar } from "../src/content/ar";
import { en } from "../src/content/en";
import { toNumber } from "../src/lib/calc";
import { toCsv } from "../src/lib/csv";
import { addDays, dueState, funnel, nameKey, pickCustomer, riyadhToday, sharedPhones, suggestInterval } from "../src/lib/metrics";
import { clickSchema, fieldErrors, leadSchema, normalizeMobile, normalizeWaId } from "../src/lib/schemas";
import type { Customer, EventRow, Replenishment } from "../src/lib/types";
import { advance, parseCategories, start, T } from "../src/lib/wa-flow";

const lead = { business_name: "مطعم الورد", mobile: "٠٥٠٠٠٠٠٠٠٠", business_type: "restaurant", categories: ["eggs", "eggs", "poultry"], city: "riyadh", locale: "ar" };

test("numbers in Arabic digits and grouped form", () => {
  assert.equal(toNumber("١٢٬٥٠٠٫٥"), 12500.5);
  assert.equal(toNumber("12,500"), 12500);
});

test("Saudi mobile normalisation", () => {
  for (const s of ["0500000000", "500000000", "966500000000", "+966 50 000 0000", "00966500000000", "٠٥٠٠٠٠٠٠٠٠"]) assert.equal(normalizeMobile(s), "+966500000000", s);
  for (const s of ["0400000000", "05000", "+971500000000", "05000000000"]) assert.equal(normalizeMobile(s), null, s);
  assert.equal(normalizeWaId("966500000000"), "+966500000000");
  assert.equal(normalizeWaId("971501234567"), "+971501234567");
});

test("website lead: accepts, normalises and de-duplicates", () => {
  const d = leadSchema.parse({ ...lead, product: "eggs", utm_source: "google", page: "/ar/products/eggs" });
  assert.equal(d.mobile, "+966500000000");
  assert.deepEqual(d.categories, ["eggs", "poultry"]);
  assert.equal(d.product, "eggs");
  assert.equal(d.quantity, undefined);
});

test("website lead: rejects with keys the form can show", () => {
  const r = leadSchema.safeParse({ ...lead, business_name: " ", mobile: "123", categories: [], business_type: "" });
  assert.ok(!r.success);
  const e = fieldErrors(r.error);
  assert.equal(e.business_name, "required");
  assert.equal(e.mobile, "mobile");
  assert.equal(e.categories, "pickOne");
  assert.ok(e.business_type);
  for (const k of Object.values(e)) assert.ok(k in en.form.errors, k);
});

test("bad attribution is dropped, never fails a lead", () => {
  const d = leadSchema.parse({ ...lead, product: "caviar", sector: 7, utm_campaign: "x".repeat(500) });
  assert.equal(d.product, undefined);
  assert.equal(d.sector, undefined);
  assert.equal(d.utm_campaign, undefined);
  assert.ok(clickSchema.safeParse({ kind: "whatsapp_click", page: "/ar" }).success);
  assert.ok(!clickSchema.safeParse({ kind: "website_submission" }).success);
});

test("WhatsApp flow: full qualification with the closing text", () => {
  let r = start("هلا، أبي أعرف خيارات توريد البيض من بايورا.");
  assert.equal(r.state.product, "eggs");
  assert.equal(r.state.step, "type");
  r = advance(r.state, { id: "type:cafe" });
  assert.equal(r.state.step, "categories");
  // A café is offered coffee and milk only.
  const rows = r.replies[0].kind === "list" ? r.replies[0].rows.map((x) => x.id) : [];
  assert.deepEqual(rows, ["cat:coffee", "cat:dairy", "cat:coffee+dairy", "human"]);
  r = advance(r.state, { id: "cat:coffee+dairy" });
  assert.deepEqual(r.state.categories, ["coffee", "dairy"]);
  assert.equal(r.state.step, "quantity");
  r = advance(r.state, { id: "qty:unknown" });
  assert.equal(r.state.spend_band, "unknown");
  assert.equal(r.state.step, "city");
  r = advance(r.state, { text: "الرياض - حي الملقا" });
  assert.equal(r.state.step, "done");
  assert.deepEqual(r.replies, [{ kind: "text", body: T.done }]);
  assert.deepEqual(advance(r.state, { text: "شكرا" }).replies, []);
});

test("WhatsApp flow: prefill skips known activity, typed answers, city skipped when known, person on request", () => {
  let r = start("هلا، أبي أعرف خيارات التوريد من بايورا لمطعمي.", true);
  assert.equal(r.state.business_type, "restaurant");
  assert.equal(r.state.step, "categories");
  r = advance(r.state, { text: "بيض ودجاج" }, true);
  assert.deepEqual(r.state.categories, ["eggs", "poultry"]);
  assert.deepEqual(parseCategories("ألبان وبيض"), ["dairy", "eggs"]);
  assert.deepEqual(parseCategories("قهوة وحليب"), ["coffee", "dairy"]);
  assert.deepEqual(parseCategories("كلها", "cafe"), ["coffee", "dairy"]);
  r = advance(r.state, { text: "٢٠ طبق بالأسبوع" }, true);
  assert.equal(r.state.quantity_note, "٢٠ طبق بالأسبوع");
  assert.equal(r.state.step, "done");
  const bad = advance({ step: "type" }, { text: "؟؟" });
  assert.equal(bad.state.step, "type");
  assert.equal(bad.replies[0].kind, "text");
  assert.equal(advance({ step: "quantity" }, { id: "human" }).state.step, "human");
  assert.equal(start("ابي اكلم شخص").state.step, "human");
});

test("WhatsApp list rows stay within the 24-character limit", () => {
  const rows = [start(undefined).replies[1], advance({ step: "type" }, { id: "type:cafe" }).replies[0], advance({ step: "categories" }, { id: "cat:eggs" }).replies[0]];
  for (const r of rows) if (r.kind === "list") for (const x of r.rows) assert.ok(x.title.length <= 24, x.title);
});

const plan = (p: Partial<Replenishment>): Replenishment => ({
  id: "r", created_at: "", updated_at: "", customer_id: "c", category: "eggs", product_name: "Eggs 30", interval_days: null, manual_date: null,
  last_delivery: null, last_contacted_on: null, active: true, ...p,
});

test("replenishment: estimates, manual dates and Riyadh day boundaries", () => {
  assert.equal(riyadhToday(Date.parse("2026-12-09T21:30:00Z")), "2026-12-10");
  assert.equal(riyadhToday(Date.parse("2026-12-09T20:30:00Z")), "2026-12-09");
  const today = "2026-12-10";
  assert.deepEqual(dueState(plan({ last_delivery: "2026-12-03", interval_days: 7 }), today), { due: "today", date: today, estimate: true, days: 0 });
  assert.equal(dueState(plan({ last_delivery: "2026-12-01", interval_days: 7 }), today).due, "overdue");
  assert.equal(dueState(plan({ last_delivery: "2026-12-01", interval_days: 7, last_contacted_on: today }), today).due, "handled");
  const m = dueState(plan({ manual_date: addDays(today, 5), last_delivery: "2026-12-01", interval_days: 7 }), today);
  assert.equal(m.due, "upcoming");
  assert.equal(m.estimate, false);
  assert.equal(dueState(plan({}), today).due, "none");
  assert.equal(dueState(plan({ last_delivery: "2026-12-09", interval_days: 7, active: false }), today).due, "none");
  assert.equal(suggestInterval(["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-29"]), 7);
  assert.equal(suggestInterval(["2026-11-01"]), null);
});

const cust = (p: Partial<Customer>): Customer => ({
  id: "x", created_at: "2026-01-01", updated_at: "", business_name: null, business_type: null, phone: "+966500000000", city: null,
  first_channel: "website", first_campaign: null, phone_reviewed: false, archived: false, notes: null, ...p,
});

test("customers: matching by phone and name, shared phones", () => {
  const a = cust({ id: "a", business_name: "مقهى الريم" }), b = cust({ id: "b", business_name: "Bakery One" });
  assert.equal(nameKey("مقهـى  الرِيم"), nameKey("مقهى الريم"));
  assert.equal(pickCustomer([a], "مقهى الريم ")?.id, "a");
  assert.equal(pickCustomer([a], "مطعم آخر"), null);
  assert.equal(pickCustomer([a, cust({ id: "n" })], "مطعم آخر")?.id, "n");
  assert.equal(pickCustomer([a], null)?.id, "a");
  assert.equal(sharedPhones([a, b]).size, 1);
  assert.equal(sharedPhones([{ ...a, phone_reviewed: true }, { ...b, phone_reviewed: true }]).size, 0);
});

test("funnel keeps clicks, conversations, submissions and orders apart", () => {
  const ev = (kind: EventRow["kind"], utm_campaign: string | null = null): EventRow => ({
    id: "e", created_at: "2026-12-01T00:00:00Z", kind, customer_id: null, inquiry_id: null, order_id: null, referrer: null, session_id: null,
    page: null, product: null, sector: null, utm_source: null, utm_medium: null, utm_campaign,
  });
  const f = funnel([ev("whatsapp_click", "eid"), ev("whatsapp_click", "eid"), ev("whatsapp_inbound"), ev("website_submission", "eid"), ev("order_confirmed")], 0);
  assert.deepEqual([f.clicks, f.inbound, f.submissions, f.orders], [2, 1, 1, 1]);
  assert.equal(f.campaigns[0][0], "eid");
  assert.equal(f.campaigns[0][1].whatsapp_click, 2);
});

test("CSV neutralises formulas and keeps Arabic", () => {
  const s = toCsv([{ a: "=1+1", b: "مرحبا", c: ["x", "y"] }], ["a", "b", "c"]);
  assert.ok(s.startsWith("﻿"));
  assert.ok(s.includes("'=1+1"));
  assert.ok(s.includes("مرحبا"));
  assert.ok(s.includes("x; y"));
});

test("Arabic and English copy have the same shape", () => {
  const shape = (o: unknown): unknown => (Array.isArray(o) ? o.map(shape) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o);
  assert.deepEqual(shape(ar), shape(en));
  assert.equal(ar.home.hero.title, "توريد الحليب والقهوة والبيض والدواجن للمطاعم والمقاهي والمعامل");
  assert.equal(ar.common.cta.whatsapp, "ابدأ على واتساب");
  assert.equal(ar.common.cta.form, "أرسل طلبك من الموقع");
  assert.equal(ar.common.wa.general, "هلا، أبي أعرف خيارات التوريد من بايورا.");
  assert.equal(ar.request.submit, "إرسال الطلب");
});
