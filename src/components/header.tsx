"use client";
import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import { LOCALE_COOKIE, type Locale } from "@/lib/locale";
import { CATEGORIES } from "@/lib/schemas";
import { Logo } from "./logo";
import { WaButton, type Wa } from "./site/wa-cta";

export function Header({ locale, c, wa }: { locale: Locale; c: Dict["common"]; wa: Wa }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const products = useRef<HTMLDetailsElement>(null);
  const other: Locale = locale === "en" ? "ar" : "en";
  const rest = path.replace(/^\/(en|ar)(?=\/|$)/, "");
  const sectors: [string, string][] = [["/restaurants", c.nav.restaurants], ["/cafes", c.nav.cafes], ["/food-production", c.nav.factories]];
  const productLinks: [string, string][] = CATEGORIES.map((x) => [`/products/${x}`, c.categories[x]]);
  const after: [string, string][] = [["/how-it-works", c.nav.how]];

  useEffect(() => { setOpen(false); if (products.current) products.current.open = false; }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const item = (href: string, label: string) => (
    <Link key={href} href={`/${locale}${href}`} aria-current={rest === href ? "page" : undefined}
      className={`rounded-full px-3 py-2 text-[0.875rem] font-medium whitespace-nowrap transition-colors hover:bg-ink/5 hover:text-ink ${rest === href ? "bg-ink/6 text-ink" : "text-ink/70"}`}>
      {label}
    </Link>
  );

  // A full navigation, so <html lang dir> and the font stack switch together.
  const language = (
    <a
      href={`/${other}${rest}`}
      lang={other}
      aria-label={c.switchLabel}
      onClick={() => { document.cookie = `${LOCALE_COOKIE}=${other};path=/;max-age=31536000;samesite=lax`; }}
      className="inline-flex min-h-11 items-center rounded-full px-3 text-[0.875rem] font-medium text-ink/70 transition-colors hover:text-ink"
    >
      {c.switchTo}
    </a>
  );

  return (
    <header className="glass-white sticky top-0 z-50 text-ink shadow-[0_0.5px_0_rgb(0_0_0/0.1)]">
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <Link href={`/${locale}`} aria-label={locale === "ar" ? "بايورا" : "BUYORA"} className="py-2">
          <Logo accent="var(--color-forest-3)" className="text-[1.35rem]" />
        </Link>
        <nav aria-label={c.menu} className="hidden flex-1 items-center justify-center gap-1 lg:flex">
          {sectors.map(([h, l]) => item(h, l))}
          <details ref={products} className="relative">
            <summary className={`flex items-center gap-1 rounded-full px-3 py-2 text-[0.875rem] font-medium transition-colors hover:bg-ink/5 hover:text-ink ${rest.startsWith("/products") ? "bg-ink/6 text-ink" : "text-ink/70"}`}>
              {c.nav.products}<ChevronDown size={16} aria-hidden="true" />
            </summary>
            <div className="glass-light absolute start-0 top-full mt-3 w-60 rounded-[1.25rem] p-2 text-ink">
              {productLinks.map(([h, l]) => (
                <Link key={h} href={`/${locale}${h}`} className="block rounded-xl px-3 py-2.5 font-medium hover:bg-black/5">{l}</Link>
              ))}
            </div>
          </details>
          {after.map(([h, l]) => item(h, l))}
        </nav>
        <div className="flex items-center gap-1">
          {language}
          <WaButton wa={wa} label={c.cta.whatsapp} className="btn btn-forest btn-sm hidden sm:inline-flex" />
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? c.close : c.menu}
            onClick={() => setOpen(!open)}
            className="-me-2 grid size-11 place-items-center lg:hidden"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
      <div id="mobile-menu" hidden={!open} className="fixed inset-x-0 top-16 bottom-0 overflow-y-auto bg-white lg:hidden">
        <nav aria-label={c.menu} className="wrap flex min-h-full flex-col pt-2 pb-8">
          {[...sectors, ...productLinks, ...after, ["/about", c.nav.about] as [string, string], ["/contact", c.nav.contact] as [string, string]].map(([href, label]) => (
            <Link key={href} href={`/${locale}${href}`} aria-current={rest === href ? "page" : undefined} className="t-3 border-b border-ink/10 py-4 aria-[current=page]:text-forest-3">
              {label}
            </Link>
          ))}
          <WaButton wa={wa} label={c.cta.whatsapp} className="btn btn-forest mt-8" />
        </nav>
      </div>
    </header>
  );
}
