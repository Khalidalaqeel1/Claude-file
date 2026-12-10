import { Calculator } from "@/components/calculator";
import { Benefits, Core, FinalCta, Hero, How, Problem, Products, SupplierBenefits } from "@/components/sections";
import { metaFor, pageLocale, type PageProps } from "@/lib/site";

export const generateMetadata = metaFor("home");

export default async function Page({ params }: PageProps) {
  const p = await pageLocale(params);
  return (
    <>
      <Hero {...p} />
      <Core {...p} />
      <Products {...p} />
      <How {...p} />
      <Problem {...p} />
      <Benefits {...p} />
      <Calculator c={p.d.home.calc} locale={p.locale} />
      <SupplierBenefits {...p} />
      <FinalCta {...p} />
    </>
  );
}