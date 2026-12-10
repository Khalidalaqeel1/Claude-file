import { existsSync } from "node:fs";
import { join } from "node:path";
import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { CATEGORIES, SECTORS, type Category, type Sector } from "@/lib/schemas";
import { PRODUCT_PATH, requestHref, SECTOR_PATH } from "@/lib/site";
import { HeroViz } from "./hero-viz";
import { Reveal } from "./motion";
import { WaButton, type Wa } from "./site/wa-cta";

type P = { d: Dict; locale: Locale };

export const Arrow = () => <ArrowRight size={18} strokeWidth={2.2} className="shrink-0 rtl:-scale-x-100" aria-hidden="true" />;

/** Primary and secondary actions with the helper line. On phones the helper sits under the WhatsApp button. */
export function Ctas({ d, locale, wa, ctx = {}, dark = true, waLabel, formLabel }: P & {
  wa: Wa; ctx?: { product?: Category; sector?: Sector }; dark?: boolean; waLabel?: string; formLabel?: string;
}) {
  const c = d.common.cta;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <WaButton wa={wa} label={waLabel ?? c.whatsapp} className={`btn ${dark ? "btn-lime" : "btn-forest"} order-1 min-h-14 text-[1.0625rem] font-bold`} />
      <p className={`t-small order-2 text-center sm:order-3 sm:basis-full sm:text-start ${dark ? "text-white/70" : "text-ink/70"}`}>{c.helper}</p>
      <Link href={requestHref(locale, ctx)} className={`btn btn-line order-3 sm:order-2 ${dark ? "text-white" : "text-forest"}`}>{formLabel ?? c.form}</Link>
    </div>
  );
}

export function Hero({ d, locale, wa }: P & { wa: Wa }) {
  const h = d.home.hero;
  return (
    <section id="hero" className="overflow-hidden bg-forest text-white">
      <div className="wrap grid gap-10 pt-6 pb-10 md:pt-12 lg:grid-cols-2 lg:items-center lg:gap-14 lg:pt-16 lg:pb-20">
        <div>
          <p className="t-small font-semibold text-lime">{h.eyebrow}</p>
          <h1 className="mt-3 text-[2rem] leading-[1.35] font-bold text-balance md:text-[2.75rem] lg:text-[3.25rem] xl:text-[3.6rem]">{h.title}</h1>
          <p className="t-body mt-3 max-w-[44ch] text-white/85 md:t-lead md:mt-5">{h.lead}</p>
          <div className="mt-5 md:mt-8"><Ctas d={d} locale={locale} wa={wa} /></div>
        </div>
        <div className="rounded-[4px] border border-lime/15 bg-forest-2 p-4 md:p-6"><HeroViz v={d.home.viz} rtl={locale === "ar"} /></div>
      </div>
    </section>
  );
}

export function PageHeader({ title, lead, eyebrow, children }: { title: string; lead?: string; eyebrow?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section id="hero" className="bg-forest text-white">
      <div className="wrap pt-8 pb-12 md:pt-14 md:pb-16">
        {eyebrow && <div className="t-small mb-4 text-white/70">{eyebrow}</div>}
        <h1 className="t-1 max-w-[22ch]">{title}</h1>
        {lead && <p className="t-lead mt-4 max-w-[52ch] text-white/85">{lead}</p>}
        {children && <div className="mt-7">{children}</div>}
      </div>
    </section>
  );
}

/** A real photo when one is in public/images/products, otherwise the brand's product drawing. */
export function ProductVisual({ c, alt, className = "" }: { c: Category; alt: string; className?: string }) {
  const file = ["webp", "jpg", "png"].map((x) => `${c}.${x}`).find((f) => existsSync(join(process.cwd(), "public", "images", "products", f)));
  if (file)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/images/products/${file}`} alt={alt} loading="lazy" decoding="async" className={`aspect-[4/3] w-full object-cover ${className}`} />;
  const icon = {
    dairy: "M52 26H76V34L82 44V98H46V44L52 34ZM52 34H76M46 58H82M56 74H72",
    eggs: "M64 22C78 22 88 48 88 64C88 82 77 94 64 94C51 94 40 82 40 64C40 48 50 22 64 22Z",
    poultry: "M34 82C34 58 48 40 70 40C86 40 96 52 96 66C86 66 82 62 78 58C68 66 54 72 46 82ZM46 82 36 92M42 76 30 80",
  }[c];
  return (
    <svg viewBox="0 0 160 120" role="img" aria-label={alt} className={`aspect-[4/3] w-full bg-paper-2 ${className}`}>
      <path d="M96 0H160V64A56 56 0 0 1 104 120H96Z" fill="var(--color-lime)" opacity="0.65" />
      <g fill="none" stroke="var(--color-forest)" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round" transform="translate(39 21) scale(0.65)"><path d={icon} /></g>
    </svg>
  );
}

export function Categories({ d, locale }: P) {
  const k = d.home.categories;
  return (
    <section className="section pb-0">
      <div className="wrap">
        <Reveal>
          <h2 className="t-1">{k.title}</h2>
          <p className="t-lead mt-3 max-w-[50ch] text-ink/75">{k.lead}</p>
        </Reveal>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {CATEGORIES.map((c) => {
            const p = d.product[c];
            return (
              <li key={c}>
                <Link href={`/${locale}${PRODUCT_PATH(c)}`} className="group flex h-full gap-4 overflow-hidden rounded-[4px] border border-ink/12 bg-white transition-colors hover:border-forest md:flex-col md:gap-0">
                  <div className="w-28 shrink-0 md:w-auto"><ProductVisual c={c} alt={p.photoAlt} className="h-full md:h-auto" /></div>
                  <div className="py-4 pe-4 md:p-6">
                    <h3 className="t-3">{d.common.categories[c]}</h3>
                    <p className="t-small mt-1.5 text-ink/70">{p.lead}</p>
                    <span className="t-small mt-3 inline-flex items-center gap-2 font-semibold text-forest">{k.more}<Arrow /></span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Sectors({ d, locale }: P) {
  const s = d.home.sectors;
  return (
    <section className="section">
      <div className="wrap">
        <h2 className="t-1">{s.title}</h2>
        <ul className="mt-10 grid gap-8 md:grid-cols-3">
          {SECTORS.map((x) => (
            <li key={x} className="border-t-[3px] border-forest pt-5">
              <h3 className="t-3">{d.sector[x].title}</h3>
              <p className="t-body mt-2 text-ink/75">{s[x]}</p>
              <Link href={`/${locale}${SECTOR_PATH[x]}`} className="t-small mt-3 inline-flex items-center gap-2 font-semibold text-forest">{d.home.categories.more}<Arrow /></Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HowSteps({ d }: P) {
  const h = d.home.how;
  return (
    <section className="section bg-paper-2">
      <div className="wrap">
        <h2 className="t-1">{h.title}</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {h.steps.map((x, i) => (
            <li key={x.t}>
              <span className="num block text-[2.75rem] leading-none font-bold text-forest-3">{i + 1}</span>
              <h3 className="t-3 mt-4">{x.t}</h3>
              <p className="t-body mt-2 text-ink/75">{x.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Coverage({ d }: P) {
  const c = d.home.coverage;
  return (
    <section className="section">
      <div className="wrap grid gap-6 md:grid-cols-12 md:items-end">
        <h2 className="t-1 md:col-span-5">{c.title}</h2>
        <p className="t-lead text-ink/80 md:col-span-7">{c.body}</p>
      </div>
    </section>
  );
}

export function FinalCta({ d, locale, wa, ctx }: P & { wa: Wa; ctx?: { product?: Category; sector?: Sector } }) {
  return (
    <section className="bg-forest text-white">
      <div className="wrap grid gap-8 py-14 md:py-20 lg:grid-cols-2 lg:items-center">
        <h2 className="t-1">{d.home.final.title}</h2>
        <Ctas d={d} locale={locale} wa={wa} ctx={ctx} />
      </div>
    </section>
  );
}

export function Faq({ title, items }: { title: string; items: { q: string; a: string }[] }) {
  return (
    <section className="section">
      <div className="wrap grid gap-10 lg:grid-cols-12">
        <h2 className="t-1 lg:col-span-4">{title}</h2>
        <div className="border-t border-ink/25 lg:col-span-8">
          {items.map((x) => (
            <details key={x.q} className="group border-b border-ink/25">
              <summary className="flex min-h-16 items-center justify-between gap-6 py-4 t-3">
                {x.q}
                <Plus size={22} className="shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="t-body max-w-[62ch] pb-6 text-ink/80">{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
