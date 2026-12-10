import Link from "next/link";
import { Calculator } from "@/components/calculator";
import { Arrow, Benefits, Faq, FinalCta, PageHeader, Products } from "@/components/sections";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("cafes");

export default async function Page({ params }: PageProps) {
  const p = await pageLocale(params);
  const c = p.d.cafes;
  return (
    <>
      <PageHeader title={c.title} lead={c.lead}>
        <Link href={`/${p.locale}/join`} className="btn btn-lime">{p.d.common.joinFree}<Arrow /></Link>
      </PageHeader>
      <Benefits {...p} />
      <Calculator c={p.d.home.calc} locale={p.locale} />
      <Products {...p} />
      <section className="section">
        <div className="wrap grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="t-2">{c.needTitle}</h2>
            <Link href={`/${p.locale}/join`} className="btn btn-forest mt-8">{p.d.common.join}<Arrow /></Link>
          </div>
          <ul className="border-t border-ink/25 lg:col-span-7">
            {c.need.map((x) => <li key={x} className="t-lead border-b border-ink/25 py-5">{x}</li>)}
          </ul>
        </div>
      </section>
      <Faq title={c.faqTitle} items={c.faq} />
      <FinalCta {...p} />
    </>
  );
}