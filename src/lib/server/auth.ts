import "server-only";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isLocalMode } from "./env";
import { safeEqual } from "./guard";
import { cookieOptions, sessionClient } from "./store";

export type Admin = { email: string };
export const LOCAL_COOKIE = "buyora_local_admin";
const LOCAL_TTL = 8 * 3600;

const localPassword = () => {
  const p = process.env.LOCAL_ADMIN_PASSWORD ?? "";
  return isLocalMode() && p.length >= 12 ? p : null;
};
const localMac = (exp: string, pw: string) => createHmac("sha256", pw).update(`local-admin:${exp}`).digest("base64url");

export const currentAdmin = cache(async (): Promise<Admin | null> => {
  if (isLocalMode()) {
    const pw = localPassword();
    const [exp, mac] = ((await cookies()).get(LOCAL_COOKIE)?.value ?? "").split(".");
    return pw && exp && mac && safeEqual(mac, localMac(exp, pw)) && Number(exp) > Date.now() / 1000 ? { email: "local-admin" } : null;
  }
  const sb = await sessionClient();
  if (!sb) return null;
  // getUser() verifies the token with Supabase rather than trusting the cookie.
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: staff } = await sb.from("admin_users").select("email").eq("user_id", data.user.id).maybeSingle();
  return staff ? { email: staff.email as string } : null;
});

/** Call first in every admin page, action, and route. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function signIn(email: string, password: string): Promise<boolean> {
  if (isLocalMode()) {
    const pw = localPassword();
    if (!pw || !safeEqual(password, pw)) return false;
    const exp = String(Math.floor(Date.now() / 1000) + LOCAL_TTL);
    (await cookies()).set(LOCAL_COOKIE, `${exp}.${localMac(exp, pw)}`, { ...cookieOptions, sameSite: "strict", maxAge: LOCAL_TTL });
    return true;
  }
  const sb = await sessionClient();
  if (!sb) return false;
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.user) return false;
  const { data: staff } = await sb.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!staff) {
    await sb.auth.signOut();
    return false;
  }
  return true;
}

export async function signOut() {
  if (isLocalMode()) (await cookies()).delete(LOCAL_COOKIE);
  else await (await sessionClient())?.auth.signOut();
}
