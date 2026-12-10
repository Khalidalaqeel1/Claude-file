import Link from "next/link";
import { Arrow, Faq, FinalCta, PageHeader, SupplierBenefits } from "@/components/sections";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("suppliers");

export default async function Page({ params }: PageProps) {
  const p = await pageLocale(params);
  const s = p.d.suppliers;
  return (
    <>
      <PageHeader title={s.title} lead={s.lead}>
        <Link href={`/${p.locale}/become-a-supplier`} className="btn btn-lime">{p.d.common.supplier}<Arrow /></Link>
      </PageHeader>
      <section className="section">
        <div className="wrap">
          <h2 className="t-2">{s.processTitle}</h2>
          <ol className="mt-12 grid gap-y-10 md:grid-cols-5">
            {s.process.map((x, i) => (
              <li key={x.t} className="border-t-2 border-forest pt-5 md:pe-6">
                <p className="num t-small font-semibold text-forest">{i + 1}</p>
                <h3 className="t-3 mt-2">{x.t}</h3>
                <p className="t-body mt-2 max-w-[40ch] text-ink/75">{x.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <SupplierBenefits {...p} cta={false} />
      <Faq title={s.faqTitle} items={s.faq} />
      <FinalCta {...p} supplier />
    </>
  );
}