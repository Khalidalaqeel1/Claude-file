import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE, type Locale } from "@/lib/locale";

const YEAR = 31536000;

/** Everyone lands on the Arabic home page first; English only once a visitor has chosen it. */
function preferred(req: NextRequest): Locale {
  const saved = req.cookies.get(LOCALE_COOKIE)?.value;
  return isLocale(saved) ? saved : "ar";
}

/** Keeps the admin session fresh. Authorization itself is enforced in requireAdmin() and by RLS. */
async function refreshAdmin(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  if (!url || !key) return res;
  const sb = createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  await sb.auth.getUser();
  return res;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return refreshAdmin(req);

  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    const res = NextResponse.next();
    // Prefetches of the other language must not overwrite the visitor's choice.
    const isPage = req.headers.get("sec-fetch-dest") === "document";
    if (isPage && req.cookies.get(LOCALE_COOKIE)?.value !== first)
      res.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: YEAR, sameSite: "lax" });
    return res;
  }
  const url = req.nextUrl.clone();
  url.pathname = `/${preferred(req)}${pathname === "/" ? "" : pathname}`;
  const res = NextResponse.redirect(url, 307);
  res.headers.set("Vary", "Cookie");
  return res;
}

export const config = { matcher: ["/((?!api/|_next/|images/|icon|robots.txt|sitemap.xml|favicon.ico).*)"] };