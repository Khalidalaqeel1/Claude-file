import { existsSync } from "node:fs";
import { join } from "node:path";
import { ArrowRight, Check, Plus } from "lucide-react";
import Link from "next/link";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { CATEGORIES, SECTORS, type Category, type Sector } from "@/lib/schemas";
import { PRODUCT_PATH, requestHref, SECTOR_PATH } from "@/lib/site";
import { CREDENTIALS } from "@/lib/credentials";
import { CountUp } from "./count-up";
import { HeroViz } from "./hero-viz";
import { HowTimeline } from "./how-steps";
import { Reveal, Words } from "./motion";
import { WaButton, type Wa } from "./site/wa-cta";

type P = { d: Dict; locale: Locale };

export const Arrow = () => <ArrowRight size={18} strokeWidth={2.2} className="shrink-0 rtl:-scale-x-100" aria-hidden="true" />;

/** Primary and secondary actions with the helper line. On phones the helper sits under the WhatsApp button. */
export function Ctas({ d, locale, wa, ctx = {}, dark = true, waLabel, formLabel, center = false }: P & {
  wa: Wa; ctx?: { product?: Category; sector?: Sector }; dark?: boolean; waLabel?: string; formLabel?: string; center?: boolean;
}) {
  const c = d.common.cta;
  // Same size, different style: the filled capsule is the likely action, the tinted one the alternative.
  return (
    <div className={`flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center ${center ? "sm:justify-center" : ""}`}>
      <WaButton wa={wa} label={waLabel ?? c.whatsapp} className={`btn ${dark ? "btn-lime" : "btn-forest"} order-1`} />
      <Link href={requestHref(locale, ctx)} className={`btn btn-line order-3 sm:order-2 ${dark ? "text-white" : "text-forest"}`}>{formLabel ?? c.form}</Link>
      <p className={`t-small order-2 text-center sm:order-3 sm:basis-full ${center ? "" : "sm:text-start"} ${dark ? "text-white/65" : "muted"}`}>{c.helper}</p>
    </div>
  );
}

export function Hero({ d, locale, wa }: P & { wa: Wa }) {
  const h = d.home.hero;
  return (
    <section id="hero" className="bg-white px-3 pt-3 md:px-5 md:pt-5">
      <div className="relative overflow-hidden rounded-[2rem] bg-paper md:rounded-[2.75rem]">
        <div aria-hidden="true" className="blob-drift pointer-events-none absolute -end-40 -top-40 size-[34rem] rounded-full bg-lime/45 blur-3xl" />
        <div className="wrap relative grid items-center gap-12 py-12 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:py-20">
          <div>
            <p className="eyebrow text-forest-3">{h.eyebrow}</p>
            <h1 className="t-hero mt-4 max-w-[15ch] text-ink"><Words text={h.title} onLoad delay={0.1} /></h1>
            <p className="t-lead muted mt-5 max-w-[42ch]">{h.lead}</p>
            <ul className="mt-7 grid gap-3">
              {h.points.map((x) => (
                <li key={x} className="t-body flex items-center gap-3 font-medium">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-forest text-lime"><Check size={15} strokeWidth={3} aria-hidden="true" /></span>{x}
                </li>
              ))}
            </ul>
            <div className="mt-9"><Ctas d={d} locale={locale} wa={wa} dark={false} /></div>
            <nav aria-label={h.segments.label} className="mt-7 flex flex-wrap gap-2">
              {SECTORS.map((x) => (
                <Link key={x} href={`/${locale}${SECTOR_PATH[x]}`} className="btn btn-sm bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-ink/8 hover:bg-white hover:ring-forest/40">{h.segments[x]}<Arrow /></Link>
              ))}
            </nav>
          </div>
          <PhoneChat d={d} />
        </div>
      </div>
    </section>
  );
}

/** A phone showing how a request starts on WhatsApp, with the three categories floating around it. */
function PhoneChat({ d }: { d: Dict }) {
  const c = d.home.chat;
  const float = ["-start-20 top-[12%]", "-end-20 top-[16%]", "-start-16 top-[52%]", "-end-16 bottom-[14%]"];
  const cards = [
    { img: "coffee", label: d.home.hero.coffee },
    ...CATEGORIES.map((x) => ({ img: x, label: d.common.categories[x] })),
  ];
  return (
    <figure className="relative mx-auto w-full max-w-[26rem]">
      <figcaption className="sr-only">{c.label}</figcaption>
      <div className="mx-auto w-[17.5rem] rounded-[2.9rem] bg-ink p-2.5 shadow-[0_50px_100px_-30px_rgb(16_45_37/0.55)] md:w-[19rem]">
        <div className="overflow-hidden rounded-[2.4rem] bg-[#efeae2]">
          <div className="flex items-center gap-3 bg-forest px-4 pt-7 pb-3 text-white">
            <span className="grid size-9 place-items-center rounded-full bg-lime text-sm font-bold text-forest">b</span>
            <span className="leading-tight"><span className="block text-[0.9rem] font-semibold">{c.name}</span><span className="block text-[0.7rem] text-white/70">{c.status}</span></span>
          </div>
          <ol className="flex min-h-[25rem] flex-col gap-2 px-3 py-4 text-[0.8rem] leading-snug">
            {c.msgs.map((m, i) => (
              <li key={i} className={`chat-in max-w-[82%] rounded-2xl px-3 py-2 shadow-[0_1px_1px_rgb(0_0_0/0.08)] ${m.me ? "self-end rounded-se-md bg-[#d9fdd3]" : "self-start rounded-ss-md bg-white"}`} style={{ animationDelay: `${0.3 + i * 0.45}s` }}>
                {m.t}
              </li>
            ))}
          </ol>
        </div>
      </div>
      {cards.map((x, i) => (
        <div key={x.img} aria-hidden="true" className={`float-y absolute hidden items-center gap-2.5 rounded-2xl bg-white/90 p-2 pe-4 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.3)] ring-1 ring-black/5 backdrop-blur xl:flex ${float[i]}`} style={{ animationDelay: `${i * 1.2}s` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/images/products/${x.img}.webp`} alt="" className="size-11 rounded-xl object-cover" />
          <span className="text-[0.85rem] font-semibold">{x.label}</span>
        </div>
      ))}
    </figure>
  );
}

/** Big numbers right under the hero, then any licence that has a real value on file. */
/** A slow strip of what we supply and how, under the hero. */
export function Ticker({ d }: P) {
  const items = [...CATEGORIES.map((c) => d.common.categories[c]), ...d.home.hero.points];
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-10 pe-10" aria-hidden={hidden || undefined}>
      {items.map((x) => <li key={x} className="t-3 flex items-center gap-10 whitespace-nowrap text-ink/80">{x}<span className="size-2 rounded-full bg-lime" aria-hidden="true" /></li>)}
    </ul>
  );
  return (
    <div className="overflow-hidden bg-white py-8 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
      <div className="marquee flex w-max">{row(false)}{row(true)}</div>
    </div>
  );
}

export function TrustBand({ d }: P) {
  const t = d.home.trust;
  const creds = (["halal", "sfda", "cr"] as const).filter((k) => CREDENTIALS[k]);
  return (
    <section aria-label={t.label} className="bg-white px-3 pt-3 pb-3 md:px-5 md:pb-5">
      <div className="relative overflow-hidden rounded-[2rem] bg-paper md:rounded-[2.75rem]">
        <div aria-hidden="true" className="blob-drift-2 pointer-events-none absolute -bottom-40 -start-40 size-[30rem] rounded-full bg-lime/40 blur-3xl" />
        <div className="wrap relative py-12 md:py-16">
          <p className="eyebrow text-forest-3">{t.label}</p>
          <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {t.stats.map((x, i) => (
              <Reveal key={x.l} delay={i * 0.08} className={`flex flex-col justify-between gap-8 rounded-[1.75rem] p-6 md:min-h-56 md:p-8 ${i === 0 ? "bg-forest text-white" : "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.04)]"}`}>
                <dt className={`t-small font-medium ${i === 0 ? "text-white/75" : "muted"}`}>{x.l}</dt>
                <dd className={`num text-[3rem] leading-none font-bold tracking-[-0.03em] md:text-[4.5rem] ${i === 0 ? "text-lime" : ""}`}>
                  <CountUp value={x.v} plus={x.plus} />
                </dd>
              </Reveal>
            ))}
          </dl>
          {creds.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-3">
              {creds.map((k) => (
                <li key={k} className="t-small inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold">
                  <Check size={16} strokeWidth={2.6} className="text-forest-3" aria-hidden="true" />{t[k]}<span className="num muted font-normal" dir="ltr">{CREDENTIALS[k]}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export function PageHeader({ title, lead, eyebrow, children }: { title: string; lead?: string; eyebrow?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section id="hero" className="bg-forest text-white">
      <div className="wrap pt-12 pb-14 text-center md:pt-20 md:pb-20">
        {eyebrow && <div className="eyebrow mb-4 text-lime">{eyebrow}</div>}
        <h1 className="t-1 mx-auto max-w-[22ch]">{title}</h1>
        {lead && <p className="t-lead mx-auto mt-4 max-w-[52ch] text-white/75">{lead}</p>}
        {children && <div className="mt-8 flex justify-center">{children}</div>}
      </div>
    </section>
  );
}

/** A decorative photo that fills its card's top edge and eases in on hover. */
function Photo({ src }: { src: string }) {
  if (!existsSync(join(process.cwd(), "public", src))) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="overflow-hidden"><img src={src} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]" /></div>;
}

/** A real photo when one is in public/images/products, otherwise the brand's product drawing. */
export function ProductVisual({ c, alt, className = "" }: { c: Category; alt: string; className?: string }) {
  const file = ["webp", "jpg", "png"].map((x) => `${c}.${x}`).find((f) => existsSync(join(process.cwd(), "public", "images", "products", f)));
  if (file)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/images/products/${file}`} alt={alt} loading="lazy" decoding="async" className={`aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.04] ${className}`} />;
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
        <Reveal className="text-center">
          <h2 className="t-1"><Words text={k.title} /></h2>
          <p className="t-lead muted mx-auto mt-3 max-w-[50ch]">{k.lead}</p>
        </Reveal>
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {CATEGORIES.map((c, i) => {
            const p = d.product[c];
            return (
              <li key={c}>
                <Reveal delay={i * 0.08} className="h-full">
                <Link href={`/${locale}${PRODUCT_PATH(c)}`} className="card group flex h-full gap-4 overflow-hidden md:flex-col md:gap-0">
                  <div className="w-28 shrink-0 md:w-auto"><ProductVisual c={c} alt={p.photoAlt} className="h-full md:h-auto" /></div>
                  <div className="py-5 pe-5 md:p-7">
                    <h3 className="t-3">{d.common.categories[c]}</h3>
                    <p className="t-small muted mt-1.5">{p.lead}</p>
                    <span className="t-small mt-4 inline-flex items-center gap-1.5 font-semibold text-forest-3 group-hover:underline">{k.more}<Arrow /></span>
                  </div>
                </Link>
                </Reveal>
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
        <h2 className="t-1 text-center"><Words text={s.title} /></h2>
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {SECTORS.map((x, i) => (
            <li key={x}>
              <Reveal delay={i * 0.08} className="h-full">
              <Link href={`/${locale}${SECTOR_PATH[x]}`} className="card group flex h-full flex-col overflow-hidden">
                <Photo src={`/images/sectors/${x}.webp`} />
                <div className="flex flex-1 flex-col p-7 md:p-8">
                  <h3 className="t-3 text-[1.4rem]">{d.sector[x].title}</h3>
                  <p className="t-body muted mt-2">{s[x]}</p>
                  <span className="t-small mt-auto inline-flex items-center gap-1.5 pt-5 font-semibold text-forest-3 group-hover:underline">{d.home.categories.more}<Arrow /></span>
                </div>
              </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HowSteps({ d, locale }: P) {
  const h = d.home.how;
  return (
    <section id="how" className="section bg-white">
      <div className="wrap">
        <h2 className="t-1 text-center"><Words text={h.title} /></h2>
        <HowTimeline steps={h.steps} />
        <Reveal className="mx-auto mt-10 max-w-4xl rounded-[2rem] bg-forest p-5 text-white md:p-8">
          <HeroViz v={d.home.viz} rtl={locale === "ar"} />
        </Reveal>
      </div>
    </section>
  );
}

export function Coverage({ d }: P) {
  const c = d.home.coverage;
  return (
    <section className="section">
      <Reveal className="wrap text-center">
        <h2 className="t-1"><Words text={c.title} /></h2>
        <p className="t-lead muted mx-auto mt-4 max-w-[48ch]">{c.body}</p>
      </Reveal>
    </section>
  );
}

export function FinalCta({ d, locale, wa, ctx }: P & { wa: Wa; ctx?: { product?: Category; sector?: Sector } }) {
  return (
    <section className="wrap pb-16 md:pb-24">
      <div className="relative overflow-hidden rounded-[2rem] bg-forest px-6 py-14 text-center text-white md:py-20">
        <div aria-hidden="true" className="blob-drift pointer-events-none absolute -top-32 start-1/4 size-[26rem] rounded-full bg-lime/20 blur-3xl" />
        <h2 className="t-1 relative"><Words text={d.home.final.title} /></h2>
        <div className="relative mt-8"><Ctas d={d} locale={locale} wa={wa} ctx={ctx} center /></div>
      </div>
    </section>
  );
}

export function Faq({ title, items }: { title: string; items: { q: string; a: string }[] }) {
  return (
    <section className="section">
      <div className="wrap grid gap-10 lg:grid-cols-12">
        <h2 className="t-1 lg:col-span-4">{title}</h2>
        <div className="card divide-y divide-ink/10 px-6 md:px-8 lg:col-span-8">
          {items.map((x) => (
            <details key={x.q} className="group">
              <summary className="flex min-h-16 items-center justify-between gap-6 py-5 t-3">
                {x.q}
                <Plus size={22} className="shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="t-body muted max-w-[62ch] pb-6">{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
