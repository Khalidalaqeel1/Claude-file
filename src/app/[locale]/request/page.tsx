import { LeadForm } from "@/components/forms/lead-form";
import { isCategory, isSector } from "@/lib/schemas";
import { waProps } from "@/lib/server/wa-props";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("request");

export default async function Page({ params, searchParams }: PageProps & { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { d, locale } = await pageLocale(params);
  const q = await searchParams;
  const product = isCategory(q.product) ? q.product : undefined;
  const sector = isSector(q.sector) ? q.sector : undefined;
  const wa = await waProps(locale, d, { product, sector });
  return <LeadForm d={d} locale={locale} wa={wa} product={product} sector={sector} />;
}