import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Tables } from "../types";
import type { Bucket, Store, TableName } from "./store";

// Development stand-in for Supabase, so the product runs before a project exists.
const ROOT = join(process.cwd(), ".local-data");
const FILE = join(ROOT, "db.json");
type Data = Partial<Record<TableName, Record<string, unknown>[]>>;

const DEFAULTS: Partial<Record<TableName, object>> = {
  cafes: { stage: "new_lead", archived: false, next_action: null, next_action_on: null },
  suppliers: { status: "new" },
  contact_messages: { status: "new" },
};
const CASCADE: Partial<Record<TableName, [TableName, string][]>> = {
  cafes: [["cafe_requirements", "cafe_id"], ["documents", "cafe_id"], ["activities", "cafe_id"]],
  suppliers: [["documents", "supplier_id"]],
};
const RESTRICT: Partial<Record<TableName, [TableName, string][]>> = {
  suppliers: [["quotations", "supplier_id"], ["agreements", "supplier_id"], ["orders", "supplier_id"], ["commissions", "supplier_id"]],
};
const SET_NULL: Partial<Record<TableName, [TableName, string][]>> = {
  cafes: [["orders", "cafe_id"]],
  quotations: [["agreements", "quotation_id"]],
  agreements: [["orders", "agreement_id"], ["commissions", "agreement_id"]],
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
export const localFilePath = (bucket: Bucket, path: string) => join(ROOT, bucket, path);
const hits = new Map<string, { start: number; n: number }>();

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
      const made = rows.map((r) => {
        const row: Record<string, unknown> = { id: randomUUID(), created_at: now, updated_at: now, ...DEFAULTS[table], ...r };
        if (table === "commissions") {
          const c = row as unknown as Tables["commissions"];
          row.amount = Math.round(c.base_amount * c.rate_pct) / 100;
        }
        return row;
      });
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
      if (table === "commissions") row.amount = Math.round(Number(row.base_amount) * Number(row.rate_pct)) / 100;
      await save(d);
    }),
  remove: (table, id) =>
    locked(async () => {
      const d = await load();
      for (const [t, k] of RESTRICT[table] ?? [])
        if ((d[t] ?? []).some((r) => r[k] === id)) throw Object.assign(new Error("in use"), { code: "23503" });
      for (const [t, k] of CASCADE[table] ?? []) d[t] = (d[t] ?? []).filter((r) => r[k] !== id);
      for (const [t, k] of SET_NULL[table] ?? []) for (const r of d[t] ?? []) if (r[k] === id) r[k] = null;
      d[table] = (d[table] ?? []).filter((r) => r.id !== id);
      await save(d);
    }),
  async putFile(bucket, path, bytes) {
    const p = localFilePath(bucket, path);
    await mkdir(dirname(p), { recursive: true });
    await writeFile(p, bytes, { flag: "wx" });
  },
  async removeFiles(bucket, paths) {
    await Promise.all(paths.map((p) => rm(localFilePath(bucket, p), { force: true })));
  },
  async signedUrl() {
    return null;
  },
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
