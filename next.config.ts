import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// Pages are statically rendered, so inline bootstrap scripts cannot carry a
// per-request nonce. Everything else is locked to this origin; Cloudflare
// Turnstile is the only permitted third party.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: { root: __dirname },
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
  // Pages from the earlier café-membership site.
  async redirects() {
    const moved: [string, string][] = [["for-cafes", "cafes"], ["join", "request"], ["for-suppliers", ""], ["become-a-supplier", ""]];
    return [
      ...moved.map(([from, to]) => ({ source: `/:locale(en|ar)/${from}`, destination: `/:locale${to ? `/${to}` : ""}`, permanent: true })),
      ...["pipeline", "cafes", "demand", "messages"].map((x) => ({ source: `/admin/${x}/:rest*`, destination: "/admin/customers", permanent: false })),
      ...["suppliers", "quotations", "agreements", "commissions"].map((x) => ({ source: `/admin/${x}/:rest*`, destination: "/admin", permanent: false })),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default config;
