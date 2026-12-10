import Link from "next/link";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import type { Category, Sector } from "@/lib/schemas";
import { waProps } from "@/lib/server/wa-props";
import { PRODUCT_PATH } from "@/lib/site";
import { Arrow, Ctas, FinalCta, HowSteps, PageHeader, ProductVisual } from "./sections";
import { StickyWa } from "./site/wa-cta";

export async function SectorPage({ d, locale, sector }: { d: Dict; locale: Locale; sector: Sector }) {
  const s = d.sector[sector];
  const wa = await waProps(locale, d, { sector });
  const order = Object.keys(s.needs) as Category[];
  return (
    <>
      <PageHeader title={s.title} lead={s.lead}>
        <Ctas d={d} locale={locale} wa={wa} ctx={{ sector }} />
      </PageHeader>
      <section className="section">
        <div className="wrap">
          <h2 className="t-1">{d.sector.needsTitle}</h2>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {order.map((c) => (
              <li key={c}>
                <Link href={`/${locale}${PRODUCT_PATH(c)}`} className="group flex h-full flex-col overflow-hidden rounded-[4px] border border-ink/12 bg-white transition-colors hover:border-forest">
                  <ProductVisual c={c} alt={d.product[c].photoAlt} />
                  <div className="p-6">
                    <h3 className="t-3">{d.common.categories[c]}</h3>
                    <p className="t-body mt-2 text-ink/75">{s.needs[c as keyof typeof s.needs]}</p>
                    <span className="t-small mt-3 inline-flex items-center gap-2 font-semibold text-forest">{d.home.categories.more}<Arrow /></span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <HowSteps d={d} locale={locale} />
      <FinalCta d={d} locale={locale} wa={wa} ctx={{ sector }} />
      <StickyWa wa={wa} text={d.common.sticky.text} cta={d.common.sticky.cta} />
    </>
  );
}
