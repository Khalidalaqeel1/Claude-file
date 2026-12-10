"use client";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import { LOCALE_COOKIE, type Locale } from "@/lib/locale";
import { Logo } from "./logo";

export function Header({ locale, c }: { locale: Locale; c: Dict["common"] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const other: Locale = locale === "en" ? "ar" : "en";
  const rest = path.replace(/^\/(en|ar)(?=\/|$)/, "");
  const items: [string, string][] = [
    ["", c.nav.home],
    ["/how-it-works", c.nav.how],
    ["/for-cafes", c.nav.cafes],
    ["/for-suppliers", c.nav.suppliers],
    ["/about", c.nav.about],
    ["/contact", c.nav.contact],
  ];

  useEffect(() => setOpen(false), [path]);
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

  // A full navigation, so <html lang dir> and the font stack switch together.
  const language = (
    <a
      href={`/${other}${rest}`}
      lang={other}
      aria-label={c.switchLabel}
      onClick={() => { document.cookie = `${LOCALE_COOKIE}=${other};path=/;max-age=31536000;samesite=lax`; }}
      className="inline-flex min-h-11 items-center px-3 text-[0.9375rem] font-medium text-white/80 transition-colors hover:text-lime"
    >
      {c.switchTo}
    </a>
  );

  return (
    <header className="sticky top-0 z-50 bg-forest text-white">
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <Link href={`/${locale}`} aria-label={locale === "ar" ? "بايورا" : "BUYORA"} className="py-2">
          <Logo accent="var(--color-lime)" />
        </Link>
        <nav aria-label={c.menu} className="hidden items-center gap-1 lg:flex">
          {items.map(([href, label]) => {
            const on = rest === href;
            return (
              <Link
                key={href}
                href={`/${locale}${href}`}
                aria-current={on ? "page" : undefined}
                className={`relative px-3 py-2 text-[0.9375rem] font-medium whitespace-nowrap transition-colors hover:text-lime ${on ? "text-lime" : "text-white/80"}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-1">
          {language}
          <Link href={`/${locale}/join`} className="btn btn-lime btn-sm hidden sm:inline-flex">{c.join}</Link>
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
      <div id="mobile-menu" hidden={!open} className="fixed inset-x-0 top-[4.5rem] bottom-0 overflow-y-auto bg-forest lg:hidden">
        <nav aria-label={c.menu} className="wrap flex min-h-full flex-col pt-4 pb-8">
          {items.map(([href, label]) => (
            <Link key={href} href={`/${locale}${href}`} aria-current={rest === href ? "page" : undefined} className="t-2 border-b border-white/15 py-4 aria-[current=page]:text-lime">
              {label}
            </Link>
          ))}
          <Link href={`/${locale}/join`} className="btn btn-lime mt-8">{c.join}</Link>
        </nav>
      </div>
    </header>
  );
}
