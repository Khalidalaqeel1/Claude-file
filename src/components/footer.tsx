import Link from "next/link";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { CATEGORIES } from "@/lib/schemas";
import { CONTACT_EMAIL } from "@/lib/site";
import { Logo } from "./logo";

export function Footer({ locale, c }: { locale: Locale; c: Dict["common"] }) {
  const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <li>
      <Link href={`/${locale}${href}`} className="inline-block py-1.5 text-secondary transition-colors hover:text-ink hover:underline">{children}</Link>
    </li>
  );
  return (
    <footer className="border-t border-ink/10 bg-paper text-ink text-[0.875rem]">
      <div className="wrap">
        <div className="grid gap-12 py-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo accent="var(--color-forest-3)" className="text-[1.6rem]" />
            <p className="t-3 mt-5 text-forest">{c.tagline}</p>
            <p className="mt-2 max-w-[38ch] text-secondary">{c.footerBlurb}</p>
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
            {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="mt-3 inline-block py-1.5 text-forest-3 hover:underline">{CONTACT_EMAIL}</a>}
          </nav>
        </div>
        <div className="t-small flex flex-col gap-3 border-t border-ink/10 pt-6 pb-28 text-secondary md:pb-8 md:flex-row md:items-end md:justify-between md:gap-12">
          <p className="max-w-[78ch]">{c.footerNote}</p>
          <p className="shrink-0">© {new Date().getFullYear()} <span dir="ltr">BUYORA</span>. {c.rights}</p>
        </div>
      </div>
    </footer>
  );
}
