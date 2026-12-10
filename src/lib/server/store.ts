import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Tables } from "../types";
import { isLocalMode, supabaseEnv } from "./env";
import { localStore } from "./local-store";

export type TableName = keyof Tables;
export type Bucket = "invoices" | "catalogues";

export interface Store {
  list<T extends TableName>(table: T, opts?: { eq?: Partial<Tables[T]>; order?: keyof Tables[T] & string; asc?: boolean }): Promise<Tables[T][]>;
  get<T extends TableName>(table: T, id: string): Promise<Tables[T] | null>;
  insert<T extends TableName>(table: T, rows: Partial<Tables[T]>[]): Promise<Tables[T][]>;
  update<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>): Promise<void>;
  remove<T extends TableName>(table: T, id: string): Promise<void>;
  putFile(bucket: Bucket, path: string, bytes: Uint8Array, mime: string): Promise<void>;
  removeFiles(bucket: Bucket, paths: string[]): Promise<void>;
  /** Short-lived link, or null in local mode where bytes are streamed instead. */
  signedUrl(bucket: Bucket, path: string, filename: string): Promise<string | null>;
  hitRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean>;
}

export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

function fromSupabase(sb: SupabaseClient): Store {
  const fail = (where: string, error: { message: string; code?: string } | null) => {
    if (error) throw Object.assign(new Error(`${where}: ${error.message}`), { code: error.code });
  };
  return {
    async list(table, opts = {}) {
      const size = 1000;
      const out: unknown[] = [];
      for (let from = 0; ; from += size) {
        let q = sb.from(table).select("*");
        for (const [k, v] of Object.entries(opts.eq ?? {})) q = q.eq(k, v as string);
        // The id tiebreak keeps page boundaries stable.
        const { data, error } = await q.order(opts.order ?? "created_at", { ascending: opts.asc ?? false }).order("id").range(from, from + size - 1);
        fail(`list ${table}`, error);
        out.push(...(data ?? []));
        if ((data?.length ?? 0) < size) return out as never;
      }
    },
    async get(table, id) {
      const { data, error } = await sb.from(table).select("*").eq("id", id).maybeSingle();
      fail(`get ${table}`, error);
      return data as never;
    },
    async insert(table, rows) {
      if (!rows.length) return [];
      const { data, error } = await sb.from(table).insert(rows as never).select("*");
      fail(`insert ${table}`, error);
      return data as never;
    },
    async update(table, id, patch) {
      const { data, error } = await sb.from(table).update(patch as never).eq("id", id).select("id");
      fail(`update ${table}`, error);
      if (!data?.length) throw new Error(`update ${table}: no row`);
    },
    async remove(table, id) {
      const { error } = await sb.from(table).delete().eq("id", id);
      fail(`remove ${table}`, error);
    },
    async putFile(bucket, path, bytes, mime) {
      const { error } = await sb.storage.from(bucket).upload(path, bytes, { contentType: mime, upsert: false });
      fail("upload", error);
    },
    async removeFiles(bucket, paths) {
      if (!paths.length) return;
      const { error } = await sb.storage.from(bucket).remove(paths);
      fail("remove files", error);
    },
    async signedUrl(bucket, path, filename) {
      const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 60, { download: filename });
      fail("sign", error);
      return data!.signedUrl;
    },
    async hitRateLimit(key, limit, windowSeconds) {
      const { data, error } = await sb.rpc("hit_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: windowSeconds });
      fail("rate limit", error);
      return data === true;
    },
  };
}

export class Unavailable extends Error {}

/** Service-role store for public form intake. Never use it to serve reads. */
export function intakeStore(): Store {
  if (isLocalMode()) return localStore;
  const env = supabaseEnv();
  if (!env) throw new Unavailable("Supabase is not configured");
  return fromSupabase(createClient(env.url, env.secret, { auth: { persistSession: false, autoRefreshToken: false } }));
}

/** Supabase client bound to the signed-in user's session; RLS applies. */
export async function sessionClient() {
  const env = supabaseEnv();
  if (!env) return null;
  const jar = await cookies();
  return createServerClient(env.url, env.publishable, {
    cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes them.
        }
      },
    },
  });
}

export async function sessionStore(): Promise<Store> {
  if (isLocalMode()) return localStore;
  const sb = await sessionClient();
  if (!sb) throw new Unavailable("Supabase is not configured");
  return fromSupabase(sb as unknown as SupabaseClient);
}
