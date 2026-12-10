import "../globals.css";
import type { Metadata } from "next";
import { fontVars } from "@/lib/fonts";
import { dirOf } from "@/lib/locale";
import { adminLocale } from "@/lib/server/admin-locale";

export const metadata: Metadata = { title: "BUYORA Admin", robots: { index: false, follow: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const locale = await adminLocale();
  return (
    <html lang={locale} dir={dirOf(locale)} className={fontVars}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
