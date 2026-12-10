import "../globals.css";
import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { MotionRoot } from "@/components/motion";
import { fontVars } from "@/lib/fonts";
import { dirOf, LOCALES } from "@/lib/locale";
import { pageLocale, SITE_URL } from "@/lib/site";

export const metadata: Metadata = { metadataBase: new URL(SITE_URL) };
export const viewport: Viewport = { themeColor: "#102D25" };
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale, d } = await pageLocale(params);
  const c = d.common;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BUYORA",
    alternateName: "بايورا",
    url: SITE_URL,
    slogan: c.tagline,
    description: d.meta.home.description,
    areaServed: "Riyadh, Saudi Arabia",
  };
  return (
    <html lang={locale} dir={dirOf(locale)} className={fontVars}>
      <body className="flex min-h-dvh flex-col">
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <a href="#main" className="btn btn-lime btn-sm fixed start-4 top-4 z-[100] -translate-y-24 focus:translate-y-0">
          {c.skip}
        </a>
        <MotionRoot>
          <Header locale={locale} c={c} />
          <main id="main" className="flex-1">{children}</main>
          <Footer locale={locale} c={c} />
        </MotionRoot>
      </body>
    </html>
  );
}
