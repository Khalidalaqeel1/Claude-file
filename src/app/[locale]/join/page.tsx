import { QuickForm } from "@/components/forms/quick-form";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("join");

export default async function Page({ params }: PageProps) {
  const { d, locale } = await pageLocale(params);
  return <QuickForm kind="cafe" locale={locale} f={d.form} />;
}
