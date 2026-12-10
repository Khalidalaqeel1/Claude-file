import type { Metadata } from "next";
import { getDict, type Dict } from "./dict";
import { isLocale, type Locale } from "./locale";
import { notFound } from "next/navigation";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3240").replace(/\/$/, "");
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
/** International format, digits only, e.g. 9665XXXXXXXX. */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, "");

export const PATHS: Record<keyof Dict["meta"], string> = {
  home: "",
  how: "/how-it-works",
  cafes: "/for-cafes",
  suppliers: "/for-suppliers",
  about: "/about",
  contact: "/contact",
  join: "/join",
  apply: "/become-a-supplier",
  privacy: "/privacy",
};

export type PageProps = { params: Promise<{ locale: string }> };

export async function pageLocale(params: PageProps["params"]): Promise<{ locale: Locale; d: Dict }> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { locale, d: getDict(locale) };
}

export const metaFor = (key: keyof Dict["meta"]) => async ({ params }: PageProps): Promise<Metadata> => {
  const { locale, d } = await pageLocale(params);
  const m = d.meta[key];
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
};
