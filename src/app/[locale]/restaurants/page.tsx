import { SectorPage } from "@/components/sector-page";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("restaurants");

export default async function Page({ params }: PageProps) {
  const { d, locale } = await pageLocale(params);
  return <SectorPage d={d} locale={locale} sector="restaurant" />;
}