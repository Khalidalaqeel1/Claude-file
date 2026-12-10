import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Tables } from "../types";
import type { Store, TableName } from "./store";

// Development stand-in for Supabase, so the product runs before a project exists.
const ROOT = join(process.cwd(), ".local-data");
const FILE = join(ROOT, "db.json");
type Data = Partial<Record<TableName, Record<string, unknown>[]>>;

const DEFAULTS: Partial<Record<TableName, object>> = {
  customers: { business_name: null, business_type: null, city: null, first_channel: "website", first_campaign: null, phone_reviewed: false, archived: false, notes: null },
  inquiries: { status: "new", categories: [], complete: false, handoff: false, wa_step: null, spend_band: null, quantity_note: null, city: null, business_type: null, locale: "ar" },
  customer_orders: { status: "confirmed", total_sar: 0, notes: null, delivery_date: null },
  replenishments: { active: true, interval_days: null, manual_date: null, last_delivery: null, last_contacted_on: null },
};
// Mirrors the foreign keys in the migration.
const CASCADE: Partial<Record<TableName, [TableName, string][]>> = {
  customers: [["inquiries", "customer_id"], ["wa_messages", "customer_id"], ["customer_orders", "customer_id"], ["order_items", "customer_id"], ["replenishments", "customer_id"]],
  inquiries: [["wa_messages", "inquiry_id"]],
  customer_orders: [["order_items", "order_id"]],
};
const SET_NULL: Partial<Record<TableName, [TableName, string][]>> = {
  customers: [["events", "customer_id"]],
  inquiries: [["events", "inquiry_id"]],
  customer_orders: [["events", "order_id"]],
};

let chain: Promise<unknown> = Promise.resolve();
const locked = <T>(fn: () => Promise<T>): Promise<T> => {
  const next = chain.then(fn, fn);
  chain = next.catch(() => {});
  return next;
};
async function load(): Promise<Data> {
  try {
    return JSON.parse(await readFile(FILE, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw e;
  }
}
async function save(d: Data) {
  await mkdir(ROOT, { recursive: true });
  await writeFile(FILE + ".tmp", JSON.stringify(d, null, 2));
  await rename(FILE + ".tmp", FILE);
}
const hits = new Map<string, { start: number; n: number }>();

function drop(d: Data, table: TableName, ids: Set<string>) {
  for (const [t, k] of CASCADE[table] ?? []) {
    const gone = new Set((d[t] ?? []).filter((r) => ids.has(r[k] as string)).map((r) => r.id as string));
    if (gone.size) drop(d, t, gone);
  }
  for (const [t, k] of SET_NULL[table] ?? []) for (const r of d[t] ?? []) if (ids.has(r[k] as string)) r[k] = null;
  d[table] = (d[table] ?? []).filter((r) => !ids.has(r.id as string));
}

export const localStore: Store = {
  async list(table, opts = {}) {
    const rows = ((await load())[table] ?? []) as Record<string, unknown>[];
    const key = opts.order ?? "created_at";
    const sign = opts.asc ? 1 : -1;
    return rows
      .filter((r) => Object.entries(opts.eq ?? {}).every(([k, v]) => r[k] === v))
      .sort((a, b) => (String(a[key] ?? "") < String(b[key] ?? "") ? -sign : sign)) as never;
  },
  async get(table, id) {
    return (((await load())[table] ?? []).find((r) => r.id === id) ?? null) as never;
  },
  insert: (table, rows) =>
    locked(async () => {
      const d = await load();
      const now = new Date().toISOString();
      const made = rows.map((r) => ({ id: randomUUID(), created_at: now, updated_at: now, ...DEFAULTS[table], ...r }));
      for (const m of made as Partial<Tables["replenishments"]>[])
        if (table === "replenishments" && (d.replenishments ?? []).some((r) => r.customer_id === m.customer_id && r.product_name === m.product_name))
          throw Object.assign(new Error("duplicate"), { code: "23505" });
      d[table] = [...(d[table] ?? []), ...made] as never;
      await save(d);
      return made as never;
    }),
  update: (table, id, patch) =>
    locked(async () => {
      const d = await load();
      const row = (d[table] ?? []).find((r) => r.id === id);
      if (!row) throw new Error(`update ${table}: no row`);
      Object.assign(row, patch, { updated_at: new Date().toISOString() });
      await save(d);
    }),
  remove: (table, id) =>
    locked(async () => {
      const d = await load();
      drop(d, table, new Set([id]));
      await save(d);
    }),
  async hitRateLimit(key, limit, windowSeconds) {
    const now = Date.now();
    const h = hits.get(key);
    if (!h || now - h.start > windowSeconds * 1000) {
      hits.set(key, { start: now, n: 1 });
      return true;
    }
    return ++h.n <= limit;
  },
};
