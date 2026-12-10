import { Ctas, PageHeader } from "@/components/sections";
import { waProps } from "@/lib/server/wa-props";
import { CONTACT_EMAIL, metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("contact");

export default async function Page({ params }: PageProps) {
  const { d, locale } = await pageLocale(params);
  const c = d.contact;
  const wa = await waProps(locale, d);
  return (
    <>
      <PageHeader title={c.title} lead={c.lead}>
        <Ctas d={d} locale={locale} wa={wa} />
      </PageHeader>
      <section className="section">
        <div className="wrap grid gap-8 md:grid-cols-2">
          <p className="t-3 border-t-2 border-forest pt-5">{c.location}</p>
          {CONTACT_EMAIL && (
            <p className="t-body border-t-2 border-forest pt-5">
              <span className="text-ink/70">{c.emailLabel}</span><br />
              <a className="link font-semibold" href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</a>
            </p>
          )}
        </div>
      </section>
    </>
  );
}
