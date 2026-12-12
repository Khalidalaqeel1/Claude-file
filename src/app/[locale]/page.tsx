import { Categories, Coverage, FinalCta, Hero, HowSteps, Sectors, Ticker, TrustBand } from "@/components/sections";
import { StickyWa } from "@/components/site/wa-cta";
import { waProps } from "@/lib/server/wa-props";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("home");

export default async function Page({ params }: PageProps) {
  const p = await pageLocale(params);
  const wa = await waProps(p.locale, p.d);
  return (
    <>
      <Hero {...p} wa={wa} />
      <Ticker {...p} />
      <TrustBand {...p} />
      <HowSteps {...p} />
      <Categories {...p} />
      <Sectors {...p} />
      <Coverage {...p} />
      <FinalCta {...p} wa={wa} />
      <StickyWa wa={wa} text={p.d.common.sticky.text} cta={p.d.common.sticky.cta} />
    </>
  );
}
