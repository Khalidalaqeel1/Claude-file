import { Check } from "lucide-react";
import { FinalCta, PageHeader } from "@/components/sections";
import { waProps } from "@/lib/server/wa-props";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("about");

export default async function Page({ params }: PageProps) {
  const p = await pageLocale(params);
  const a = p.d.about;
  const wa = await waProps(p.locale, p.d);
  return (
    <>
      <PageHeader title={a.title} lead={a.lead} />
      <section className="section">
        <div className="wrap grid gap-10 lg:grid-cols-12">
          <h2 className="t-1 lg:col-span-4">{a.isTitle}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {a.is.map((x) => (
              <li key={x} className="t-3 flex items-start gap-3 border-t border-ink/20 pt-4">
                <Check size={22} className="mt-1 shrink-0 text-forest" aria-hidden="true" />{x}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="section bg-paper-2">
        <div className="wrap">
          <h2 className="t-1">{a.principlesTitle}</h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {a.principles.map((x) => (
              <li key={x.t} className="border-t-[3px] border-forest pt-5">
                <h3 className="t-3">{x.t}</h3>
                <p className="t-body mt-2 text-ink/75">{x.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <FinalCta {...p} wa={wa} />
    </>
  );
}
