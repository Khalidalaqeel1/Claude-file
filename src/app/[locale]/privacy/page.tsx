import Link from "next/link";
import { CONTACT_EMAIL, metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("privacy");

export default async function Page({ params }: PageProps) {
  const { d, locale } = await pageLocale(params);
  const p = d.privacy;
  return (
    <article className="wrap section">
      <div className="max-w-[46rem]">
        <h1 className="t-1">{p.title}</h1>
        <p className="t-small mt-4 text-ink/70">{p.updated}</p>
        <p className="t-lead mt-8">{p.intro}</p>
        {p.sections.map((s) => (
          <section key={s.t} className="mt-10 border-t border-ink/20 pt-6">
            <h2 className="t-3">{s.t}</h2>
            <p className="t-body mt-2 text-ink/85">{s.d}</p>
          </section>
        ))}
        <p className="t-body mt-4">
          <Link href={`/${locale}/contact`} className="link font-semibold">{d.common.nav.contact}</Link>
          {CONTACT_EMAIL && <> · <a className="link font-semibold" href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</a></>}
        </p>
      </div>
    </article>
  );
}