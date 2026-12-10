import type { MetadataRoute } from "next";
import { LOCALES } from "@/lib/locale";
import { PATHS, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(PATHS).flatMap((path) =>
    LOCALES.map((l) => ({
      url: `${SITE_URL}/${l}${path}`,
      alternates: { languages: { en: `${SITE_URL}/en${path}`, ar: `${SITE_URL}/ar${path}` } },
    })),
  );
}