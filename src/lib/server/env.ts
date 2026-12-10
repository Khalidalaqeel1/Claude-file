import "server-only";

export const supabaseEnv = () => {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publishable, SUPABASE_SECRET_KEY: secret } = process.env;
  return url && publishable && secret ? { url, publishable, secret } : null;
};

/** File-backed development store. Never available in a production build. */
export const isLocalMode = () => process.env.NODE_ENV === "development" && !supabaseEnv();

export function formSecret(): string | null {
  const s = process.env.FORM_SECRET;
  if (s && s.length >= 32) return s;
  return process.env.NODE_ENV === "development" ? "development-only-form-secret-not-for-production" : null;
}
