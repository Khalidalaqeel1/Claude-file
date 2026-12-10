import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow, Ctas, FinalCta, ProductVisual } from "@/components/sections";
import { StickyWa } from "@/components/site/wa-cta";
import { LOCALES } from "@/lib/locale";
import { CATEGORIES, isCategory, SECTORS } from "@/lib/schemas";
import { waProps } from "@/lib/server/wa-props";
import { metaOf, pageLocale, PRODUCT_PATH, SECTOR_PATH } from "@/lib/site";

type Props = { params: Promise<{ locale: string; product: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.flatMap((locale) => CATEGORIES.map((product) => ({ locale, product })));

export async function generateMetadata({ params }: Props) {
  const { product } = await params;
  const { locale } = await pageLocale(params);
  if (!isCategory(product)) notFound();
  return metaOf(locale, product);
}

export default async function Page({ params }: Props) {
  const { product } = await params;
  const p = await pageLocale(params);
  if (!isCategory(product)) notFound();
  const { d, locale } = p;
  const x = d.product[product];
  const k = d.product;
  const wa = await waProps(locale, d, { product });
  const name = (s: string) => s.replace("{name}", x.name);
  return (
    <>
      <section id="hero" className="bg-paper">
        <div className="wrap grid gap-8 pt-6 pb-12 md:pt-10 lg:grid-cols-2 lg:items-center lg:gap-14 lg:pb-16">
          <div>
            <p className="t-small text-ink/65"><Link href={`/${locale}`} className="link">{locale === "ar" ? "الرئيسية" : "Home"}</Link> / {k.crumbs} / {x.name}</p>
            <h1 className="t-1 mt-4">{x.title}</h1>
            <p className="t-lead mt-4 max-w-[46ch] text-ink/80">{x.lead}</p>
            <div className="mt-7"><Ctas d={d} locale={locale} wa={wa} ctx={{ product }} dark={false} waLabel={name(k.whatsapp)} formLabel={name(k.form)} /></div>
          </div>
          <ProductVisual c={product} alt={x.photoAlt} className="rounded-[4px]" />
        </div>
      </section>

      <section className="section bg-white">
        <div className="wrap">
          <h2 className="t-2">{k.formatsTitle}</h2>
          {x.formats.length ? (
            <>
              <p className="t-body mt-2 text-ink/70">{k.formatsLead}</p>
              <div className="mt-6 hidden md:block">
                <table className="table text-base">
                  <thead><tr><th>{k.cols.item}</th><th>{k.cols.pack}</th><th>{k.cols.size}</th><th>{k.cols.delivery}</th></tr></thead>
                  <tbody>{x.formats.map((f) => <tr key={f.item + f.size}><td>{f.item}</td><td>{f.pack}</td><td>{f.size}</td><td>{f.delivery}</td></tr>)}</tbody>
                </table>
              </div>
              <ul className="mt-6 space-y-3 md:hidden">
                {x.formats.map((f) => <li key={f.item + f.size} className="rounded-[4px] border border-ink/15 p-4"><p className="font-semibold">{f.item}</p><p className="t-small mt-1 text-ink/70">{f.pack} · {f.size} · {f.delivery}</p></li>)}
              </ul>
            </>
          ) : (
            <p className="t-lead mt-4 max-w-[56ch] text-ink/80">{k.formatsPending}</p>
          )}
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="t-2">{k.whoTitle}</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {SECTORS.map((s) => (
              <li key={s}>
                <Link href={`/${locale}${SECTOR_PATH[s]}`} className="block h-full rounded-[4px] border border-ink/12 bg-white p-6 transition-colors hover:border-forest">
                  <h3 className="t-3">{d.sector[s].title}</h3>
                  <p className="t-body mt-2 text-ink/75">{x.who[s]}</p>
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="t-3 mt-14">{k.others}</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {CATEGORIES.filter((c) => c !== product).map((c) => (
              <li key={c}><Link href={`/${locale}${PRODUCT_PATH(c)}`} className="btn btn-line text-forest">{d.common.categories[c]}<Arrow /></Link></li>
            ))}
          </ul>
        </div>
      </section>
      <FinalCta {...p} wa={wa} ctx={{ product }} />
      <StickyWa wa={wa} text={d.common.sticky.text} cta={d.common.sticky.cta} />
    </>
  );
}
