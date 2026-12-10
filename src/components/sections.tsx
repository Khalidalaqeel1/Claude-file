import { ArrowRight, Plus, Wallet } from "lucide-react";
import Link from "next/link";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { HeroViz } from "./hero-viz";
import { BeansArt, CupsArt, DairyArt, SweetsArt } from "./illustrations";
import { QuarterPattern } from "./logo";
import { Reveal } from "./motion";

type P = { d: Dict; locale: Locale };

export const Arrow = () => <ArrowRight size={18} strokeWidth={2.2} className="shrink-0 rtl:-scale-x-100" aria-hidden="true" />;

export function Hero({ d, locale }: P) {
  const h = d.home.hero;
  return (
    <section className="overflow-hidden bg-forest text-white">
      <div className="wrap pt-[clamp(2.5rem,5vw,4.5rem)] pb-[clamp(2.5rem,5vw,4rem)]">
        <div className="grid gap-y-8 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <h1 className="t-hero lg:col-span-8">
            <span className="block">{h.line1}</span>
            <span className="block text-lime">{h.line2}</span>
          </h1>
          <div className="lg:col-span-4 lg:pb-2">
            <p className="t-body max-w-[46ch] text-white/85">{h.body}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/${locale}/join`} className="btn btn-lime"><Wallet size={18} aria-hidden="true" />{d.common.upload}</Link>
              <Link href={`/${locale}/become-a-supplier`} className="btn btn-line">{d.common.supplier}</Link>
            </div>
            <p className="t-small mt-5 text-white/70">{d.common.prelaunch}</p>
          </div>
        </div>
        <div className="mt-[clamp(2.5rem,4vw,3.5rem)]"><HeroViz v={d.home.viz} rtl={locale === "ar"} /></div>
      </div>
    </section>
  );
}

export function Problem({ d }: P) {
  const p = d.home.problem;
  return (
    <section className="section">
      <div className="wrap">
        <Reveal className="grid gap-6 lg:grid-cols-12 lg:gap-10">
          <h2 className="t-1 lg:col-span-8">{p.title}</h2>
          <p className="t-lead self-end text-ink/75 lg:col-span-4">{p.lead}</p>
        </Reveal>
        <ul className="mt-[clamp(3rem,6vw,5rem)] border-t border-ink/25">
          {p.items.map((x) => (
            <li key={x.t} className="group grid gap-x-10 gap-y-2 border-b border-ink/25 py-6 md:grid-cols-12 md:items-baseline md:py-7">
              <h3 className="t-2 transition-transform duration-500 ease-out-soft md:col-span-7 md:group-hover:translate-x-3 md:rtl:group-hover:-translate-x-3">{x.t}</h3>
              <p className="t-body text-ink/75 md:col-span-5">{x.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function StepMark({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 64 64" className="size-16" aria-hidden="true">
      {[16, 30, 46, 64].map((h, i) => (
        <path key={h} d={`M${i * 17} ${64 - h + 6} ${i * 17 + 12} ${64 - h}V64H${i * 17}Z`} fill={i > n ? "none" : i === 3 ? "#7FA83A" : "#102D25"} stroke="#102D25" strokeWidth={i <= n ? 0 : 1.2} strokeOpacity=".4" />
      ))}
    </svg>
  );
}

export function How({ d, full = false }: P & { full?: boolean }) {
  const h = d.home.how;
  const steps = full ? d.how.details : h.steps;
  return (
    <section className="section">
      <div className="wrap">
        {!full && <Reveal><h2 className="t-1 max-w-[18ch]">{h.title}</h2></Reveal>}
        <ol className={`grid gap-x-8 gap-y-12 ${full ? "md:grid-cols-2 md:gap-x-16 md:gap-y-16" : "mt-[clamp(2.5rem,5vw,4.5rem)] sm:grid-cols-2 lg:grid-cols-4"}`}>
          {steps.map((s, i) => (
            <li key={s.t}>
              <StepMark n={i} />
              <h3 className="t-3 mt-6">{s.t}</h3>
              <p className="t-body mt-2 max-w-[46ch] text-ink/75">{s.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Products({ d }: P) {
  const p = d.home.products;
  const look = [
    { bg: "bg-forest text-white", Art: BeansArt },
    { bg: "bg-lime text-forest", Art: CupsArt },
    { bg: "bg-paper-2 text-forest", Art: DairyArt },
    { bg: "bg-ink text-white", Art: SweetsArt },
  ];
  return (
    <section className="bg-white">
      <div className="wrap section !pb-[clamp(2.5rem,5vw,4rem)]">
        <Reveal className="grid gap-6 lg:grid-cols-12 lg:gap-10">
          <h2 className="t-1 lg:col-span-8">{p.title}</h2>
          <p className="t-lead self-end text-ink/75 lg:col-span-4">{p.lead}</p>
        </Reveal>
      </div>
      <div className="grid md:grid-cols-2">
        {p.items.map((x, i) => {
          const { bg, Art } = look[i];
          return (
            <article key={x.t} className={`${bg} group flex flex-col overflow-hidden px-[clamp(1.25rem,4vw,3rem)] pt-[clamp(2rem,3.5vw,3rem)] ${i % 2 === 0 ? "md:ps-[max(clamp(1.25rem,4vw,3rem),calc((100vw-84rem)/2+3rem))]" : "md:pe-[max(clamp(1.25rem,4vw,3rem),calc((100vw-84rem)/2+3rem))]"}`}>
              <h3 className="t-2">{x.t}</h3>
              <p className="t-body mt-3 max-w-[46ch] opacity-85 md:min-h-[5.5rem]">{x.d}</p>
              <div className="mt-8 h-[clamp(13rem,20vw,18rem)] transition-transform duration-700 ease-out-soft group-hover:-translate-y-2"><Art /></div>
            </article>
          );
        })}
      </div>
      <p className="wrap t-small py-5 text-ink/75">{p.note}</p>
    </section>
  );
}

export function Benefits({ d }: P) {
  const b = d.home.benefits;
  return (
    <section className="section">
      <div className="wrap">
        <Reveal><h2 className="t-1 max-w-[20ch]">{b.title}</h2></Reveal>
        <ul className="mt-[clamp(2.5rem,5vw,4.5rem)] grid border-s border-t border-ink/20 sm:grid-cols-2 lg:grid-cols-3">
          {b.items.map((x) => (
            <li key={x.t} className="border-e border-b border-ink/20 p-7 transition-colors duration-300 hover:bg-white md:p-9">
              <h3 className="t-3">{x.t}</h3>
              <p className="t-body mt-3 text-ink/75">{x.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function SupplierBenefits({ d, locale, cta = true }: P & { cta?: boolean }) {
  const s = d.home.suppliers;
  return (
    <section className="section bg-ink text-white">
      <div className="wrap grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <h2 className="t-1">{s.title}</h2>
            <p className="t-lead mt-6 max-w-[42ch] text-white/80">{s.lead}</p>
            {cta && <Link href={`/${locale}/become-a-supplier`} className="btn btn-lime mt-9">{d.common.supplier}<Arrow /></Link>}
          </div>
        </div>
        <ul className="border-t border-white/25 lg:col-span-6 lg:col-start-7">
          {s.items.map((x) => (
            <li key={x.t} className="border-b border-white/25 py-6">
              <h3 className="t-3 text-lime">{x.t}</h3>
              <p className="t-body mt-1.5 text-white/80">{x.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function FinalCta({ d, locale, supplier = false }: P & { supplier?: boolean }) {
  return (
    <section className="relative overflow-hidden bg-forest text-white">
      <QuarterPattern cols={8} rows={6} className="absolute inset-y-0 end-0 h-full w-[42%] text-forest-3 max-md:opacity-30 rtl:-scale-x-100" seed={3} />
      <div className="wrap relative py-[clamp(5rem,10vw,9rem)]">
        <h2 className="t-1 max-w-[15ch]">{d.home.final.title}</h2>
        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link href={supplier ? `/${locale}/become-a-supplier` : `/${locale}/join`} className="btn btn-lime">
            {supplier ? d.common.supplier : d.home.final.cta}<Arrow />
          </Link>
          {!supplier && <p className="t-body text-white/80">{d.home.final.note}</p>}
        </div>
      </div>
    </section>
  );
}

export function PageHeader({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-forest text-white">
      <QuarterPattern cols={5} rows={5} className="absolute inset-y-0 end-0 hidden h-full w-[30%] text-forest-3 lg:block rtl:-scale-x-100" seed={5} />
      <div className="wrap relative py-[clamp(3.5rem,8vw,7rem)]">
        <h1 className="t-1 max-w-[19ch]">{title}</h1>
        {lead && <p className="t-lead mt-6 max-w-[56ch] text-white/85">{lead}</p>}
        {children && <div className="mt-9 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}

export function Faq({ title, items }: { title: string; items: { q: string; a: string }[] }) {
  return (
    <section className="section bg-white">
      <div className="wrap grid gap-10 lg:grid-cols-12">
        <h2 className="t-2 lg:col-span-4">{title}</h2>
        <div className="border-t border-ink/25 lg:col-span-8">
          {items.map((x) => (
            <details key={x.q} className="group border-b border-ink/25">
              <summary className="t-3 flex list-none items-center justify-between gap-6 py-6">
                {x.q}
                <Plus size={20} className="shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="t-body max-w-[62ch] pb-7 text-ink/80">{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The core offer: bring your invoices, we negotiate with the group's volume. */
export function Core({ d, locale }: P) {
  const c = d.home.core;
  return (
    <section className="section bg-lime text-forest">
      <div className="wrap grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <h2 className="t-1">{c.title}</h2>
          <p className="t-lead mt-6 max-w-[52ch]">{c.lead}</p>
          <Link href={`/${locale}/join`} className="btn btn-forest mt-9"><Wallet size={18} aria-hidden="true" />{d.common.upload}</Link>
          <p className="t-small mt-4">{c.note}</p>
        </div>
        <dl className="border-t-2 border-forest lg:col-span-5 lg:col-start-8">
          {c.points.map((x) => (
            <div key={x.t} className="border-b border-forest/30 py-6">
              <dt className="text-[clamp(1.9rem,3.6vw,3.1rem)] leading-[1.25] font-semibold ltr:tracking-[-0.035em]">{x.t}</dt>
              <dd className="t-body mt-1">{x.d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
