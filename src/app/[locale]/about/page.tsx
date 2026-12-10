import { Check, X } from "lucide-react";
import { FinalCta, PageHeader } from "@/components/sections";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("about");

export default async function Page({ params }: PageProps) {
  const p = await pageLocale(params);
  const a = p.d.about;
  return (
    <>
      <PageHeader title={a.title} lead={a.lead} />
      <section className="section">
        <div className="wrap">
          <h2 className="t-1">{a.modelTitle}</h2>
          <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-16">
            {[{ t: a.isTitle, l: a.is, I: Check }, { t: a.notTitle, l: a.not, I: X }].map(({ t, l, I }) => (
              <div key={t}>
                <h3 className="t-3 border-b-2 border-forest pb-4">{t}</h3>
                <ul>
                  {l.map((x) => (
                    <li key={x} className="t-lead flex items-center gap-4 border-b border-ink/20 py-4">
                      <I size={19} className="shrink-0 text-forest" aria-hidden="true" />{x}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section bg-white">
        <div className="wrap grid gap-10 lg:grid-cols-12">
          <h2 className="t-2 lg:col-span-4">{a.principlesTitle}</h2>
          <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:col-span-8">
            {a.principles.map((x) => (
              <div key={x.t}>
                <dt className="t-3">{x.t}</dt>
                <dd className="t-body mt-2 text-ink/75">{x.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section className="section bg-lime text-forest">
        <div className="wrap">
          <h2 className="t-1">{a.visionTitle}</h2>
          <ol className="mt-12 border-t border-forest">
            {a.vision.map((x) => (
              <li key={x.t} className="grid gap-2 border-b border-forest/30 py-7 md:grid-cols-12 md:items-baseline">
                <h3 className="t-3 md:col-span-3">{x.t}</h3>
                <p className="t-2 md:col-span-9">{x.d}</p>
              </li>
            ))}
          </ol>
          <p className="t-small mt-5">{a.visionNote}</p>
        </div>
      </section>
      <FinalCta {...p} />
    </>
  );
}