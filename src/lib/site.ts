import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, type Dict } from "./dict";
import { isLocale, type Locale } from "./locale";
import type { Category, Sector } from "./schemas";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3240").replace(/\/$/, "");
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "buyora.food@gmail.com";
export { WHATSAPP_NUMBER, waLink, waWebLink } from "./wa";

export const SECTOR_PATH: Record<Sector, string> = { restaurant: "/restaurants", cafe: "/cafes", factory: "/food-production" };
export const PRODUCT_PATH = (c: Category) => `/products/${c}`;

export const PATHS: Record<keyof Dict["meta"], string> = {
  home: "",
  restaurants: SECTOR_PATH.restaurant,
  cafes: SECTOR_PATH.cafe,
  factories: SECTOR_PATH.factory,
  coffee: PRODUCT_PATH("coffee"),
  dairy: PRODUCT_PATH("dairy"),
  eggs: PRODUCT_PATH("eggs"),
  poultry: PRODUCT_PATH("poultry"),
  how: "/how-it-works",
  about: "/about",
  contact: "/contact",
  request: "/request",
  privacy: "/privacy",
};

/** The form link, carrying the product or sector the visitor came from. */
export const requestHref = (locale: Locale, ctx: { product?: Category; sector?: Sector } = {}) => {
  const q = new URLSearchParams();
  if (ctx.product) q.set("product", ctx.product);
  if (ctx.sector) q.set("sector", ctx.sector);
  const s = q.toString();
  return `/${locale}/request${s ? `?${s}` : ""}`;
};

/** The prefilled WhatsApp text for a page. */
export const waText = (d: Dict, ctx: { product?: Category; sector?: Sector } = {}) =>
  ctx.product ? d.common.wa.product[ctx.product] : ctx.sector ? d.common.wa.sector[ctx.sector] : d.common.wa.general;

export type PageProps = { params: Promise<{ locale: string }> };

export async function pageLocale(params: PageProps["params"]): Promise<{ locale: Locale; d: Dict }> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { locale, d: getDict(locale) };
}

export async function metaOf(locale: Locale, key: keyof Dict["meta"]): Promise<Metadata> {
  const m = getDict(locale).meta[key];
  const path = PATHS[key];
  return {
    title: m.title,
    description: m.description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: { en: `/en${path}`, ar: `/ar${path}`, "x-default": `/ar${path}` },
    },
    openGraph: {
      title: m.title,
      description: m.description,
      url: `/${locale}${path}`,
      siteName: locale === "ar" ? "بايورا" : "BUYORA",
      locale: locale === "ar" ? "ar_SA" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_SA",
      type: "website",
      images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: "BUYORA" }],
    },
    twitter: { card: "summary_large_image", title: m.title, description: m.description },
  };
}

export const metaFor = (key: keyof Dict["meta"]) => async ({ params }: PageProps): Promise<Metadata> => {
  const { locale } = await pageLocale(params);
  return metaOf(locale, key);
};
