import Link from "next/link";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { CATEGORIES } from "@/lib/schemas";
import { Logo } from "./logo";

export function Footer({ locale, c }: { locale: Locale; c: Dict["common"] }) {
  const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <li>
      <Link href={`/${locale}${href}`} className="inline-block py-1.5 text-white/75 transition-colors hover:text-lime">{children}</Link>
    </li>
  );
  return (
    <footer className="bg-forest text-white">
      <div className="wrap">
        <div className="grid gap-12 border-t border-white/15 py-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo accent="var(--color-lime)" className="text-[2rem]" />
            <p className="t-3 mt-6 text-lime">{c.tagline}</p>
            <p className="t-body mt-2 max-w-[38ch] text-white/75">{c.footerBlurb}</p>
          </div>
          <nav aria-label={c.browse} className="md:col-span-4">
            <p className="t-small mb-3 font-semibold">{c.browse}</p>
            <ul className="grid grid-cols-2 gap-x-6">
              <L href="/restaurants">{c.nav.restaurants}</L>
              {CATEGORIES.slice(0, 1).map((x) => <L key={x} href={`/products/${x}`}>{c.categories[x]}</L>)}
              <L href="/cafes">{c.nav.cafes}</L>
              {CATEGORIES.slice(1, 2).map((x) => <L key={x} href={`/products/${x}`}>{c.categories[x]}</L>)}
              <L href="/food-production">{c.nav.factories}</L>
              {CATEGORIES.slice(2).map((x) => <L key={x} href={`/products/${x}`}>{c.categories[x]}</L>)}
            </ul>
          </nav>
          <nav aria-label={c.company} className="md:col-span-3">
            <p className="t-small mb-3 font-semibold">{c.company}</p>
            <ul>
              <L href="/how-it-works">{c.nav.how}</L>
              <L href="/about">{c.nav.about}</L>
              <L href="/contact">{c.nav.contact}</L>
              <L href="/privacy">{c.privacy}</L>
            </ul>
          </nav>
        </div>
        <div className="t-small flex flex-col gap-3 border-t border-white/15 pt-8 pb-28 text-white/65 md:pb-8 md:flex-row md:items-end md:justify-between md:gap-12">
          <p className="max-w-[78ch]">{c.footerNote}</p>
          <p className="shrink-0">© {new Date().getFullYear()} <span dir="ltr">BUYORA</span>. {c.rights}</p>
        </div>
      </div>
    </footer>
  );
}
