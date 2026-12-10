import { Ctas, Faq, FinalCta, PageHeader } from "@/components/sections";
import { waProps } from "@/lib/server/wa-props";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("how");

export default async function Page({ params }: PageProps) {
  const p = await pageLocale(params);
  const h = p.d.how;
  const wa = await waProps(p.locale, p.d);
  return (
    <>
      <PageHeader title={h.title} lead={h.lead}>
        <Ctas {...p} wa={wa} />
      </PageHeader>
      <section className="section">
        <ol className="wrap grid gap-10">
          {h.details.map((x, i) => (
            <li key={x.t} className="grid gap-3 border-t border-ink/20 pt-6 md:grid-cols-12">
              <span className="num text-[2.75rem] leading-none font-bold text-forest-3 md:col-span-2">{i + 1}</span>
              <h2 className="t-2 md:col-span-4">{x.t}</h2>
              <p className="t-body text-ink/80 md:col-span-6">{x.d}</p>
            </li>
          ))}
        </ol>
      </section>
      <Faq title={h.faqTitle} items={h.faq} />
      <FinalCta {...p} wa={wa} />
    </>
  );
}
