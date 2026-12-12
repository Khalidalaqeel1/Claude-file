"use client";
import Link from "next/link";
import { createContext, useContext, useState } from "react";
import { CATEGORIES, SECTOR_CATEGORIES, SECTORS, type Category, type Sector } from "@/lib/schemas";

/** The business type picked in the hero. Nothing picked shows every product. */
const Picked = createContext<[Sector | null, (s: Sector | null) => void]>([null, () => {}]);
const productsFor = (s: Sector | null) => (s ? SECTOR_CATEGORIES[s] : CATEGORIES);

export function HeroPick({ children }: { children: React.ReactNode }) {
  const state = useState<Sector | null>(null);
  return <Picked.Provider value={state}>{children}</Picked.Provider>;
}

/** Business type buttons; the products for the picked type show under them, with a link to its page. */
export function SectorToggles({ label, names, links, linkLabels, products }: {
  label: string; names: Record<Sector, string>; links: Record<Sector, string>; linkLabels: Record<Sector, string>; products: Record<Category, string>;
}) {
  const [picked, pick] = useContext(Picked);
  return (
    <div className="mt-7">
      <p className="t-small font-semibold text-ink/70">{label}</p>
      <div role="group" aria-label={label} className="mt-2.5 flex flex-wrap gap-2">
        {SECTORS.map((x) => (
          <button key={x} type="button" aria-pressed={picked === x} onClick={() => pick(picked === x ? null : x)}
            className={`btn btn-sm ring-1 transition-colors ${picked === x ? "bg-forest text-white ring-forest" : "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-ink/8 hover:ring-forest/40"}`}>
            {names[x]}
          </button>
        ))}
      </div>
      {picked && (
        <div key={picked} aria-live="polite" className="chat-in mt-4 flex flex-wrap items-center gap-2">
          {SECTOR_CATEGORIES[picked].map((c) => (
            <span key={c} className="inline-flex items-center gap-2 rounded-full bg-white p-1 pe-3.5 text-[0.9rem] font-semibold ring-1 ring-ink/8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/products/${c}.webp`} alt="" className="size-8 rounded-full object-cover" />
              {products[c]}
            </span>
          ))}
          <Link href={links[picked]} className="t-small ms-1 font-semibold text-forest-3 underline-offset-4 hover:underline">{linkLabels[picked]}</Link>
        </div>
      )}
    </div>
  );
}

/** Product cards floating around the phone, following the picked type. */
export function FloatCards({ labels }: { labels: Record<Category, string> }) {
  const [picked] = useContext(Picked);
  const float = ["-start-20 top-[12%]", "-end-20 top-[16%]", "-start-16 top-[52%]", "-end-16 bottom-[14%]"];
  return productsFor(picked).map((c, i) => (
    <div key={`${picked}-${c}`} aria-hidden="true" className={`float-y absolute hidden items-center gap-2.5 rounded-2xl bg-white/90 p-2 pe-4 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.3)] ring-1 ring-black/5 backdrop-blur xl:flex ${float[i]}`} style={{ animationDelay: `${i * 1.2}s` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/products/${c}.webp`} alt="" className="chat-in size-11 rounded-xl object-cover" />
      <span className="chat-in text-[0.85rem] font-semibold">{labels[c]}</span>
    </div>
  ));
}
