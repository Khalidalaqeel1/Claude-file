import Link from "next/link";
import { QuickForm } from "@/components/forms/quick-form";
import { PageHeader } from "@/components/sections";
import { CONTACT_EMAIL, metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("contact");

export default async function Page({ params }: PageProps) {
  const { d, locale } = await pageLocale(params);
  const c = d.contact;
  return (
    <>
      <PageHeader title={c.title} lead={c.lead} />
      <section className="section">
        <div className="wrap grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <QuickForm kind="contact" bare locale={locale} f={d.form} />
          </div>
          <aside className="lg:col-span-4 lg:col-start-9">
            <p className="t-3 border-t-2 border-forest pt-5">{c.location}</p>
            {CONTACT_EMAIL && (
              <p className="t-body mt-3">
                <span className="text-ink/70">{c.emailLabel}</span><br />
                <a className="link font-semibold" href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</a>
              </p>
            )}
            <h2 className="t-3 mt-12 border-t border-ink/25 pt-5">{c.routesTitle}</h2>
            <ul className="t-body mt-3 space-y-2">
              <li><Link className="link font-semibold" href={`/${locale}/join`}>{d.join.title}</Link></li>
              <li><Link className="link font-semibold" href={`/${locale}/become-a-supplier`}>{d.apply.title}</Link></li>
            </ul>
          </aside>
        </div>
      </section>
    </>
  );
}