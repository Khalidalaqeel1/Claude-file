import Link from "next/link";
import { Arrow, Core, Faq, FinalCta, How, PageHeader } from "@/components/sections";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("how");

export default async function Page({ params }: PageProps) {
  const p = await pageLocale(params);
  return (
    <>
      <PageHeader title={p.d.how.title} lead={p.d.how.lead}>
        <Link href={`/${p.locale}/join`} className="btn btn-lime">{p.d.common.joinFree}<Arrow /></Link>
      </PageHeader>
      <How {...p} full />
      <Core {...p} />
      <Faq title={p.d.how.faqTitle} items={p.d.how.faq} />
      <FinalCta {...p} />
    </>
  );
}