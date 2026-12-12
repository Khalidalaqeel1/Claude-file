"use client";
import { m, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import { MarkPaths } from "./logo";

type V = Dict["home"]["viz"];
type Pt = [number, number];
type Kind = "cafe" | "restaurant" | "factory";
const EASE = [0.65, 0, 0.15, 1] as const;

/** One business: the same footprint, with a frontage that says what it is. */
function Buyer({ x, y, kind, label, small }: { x: number; y: number; kind: Kind; label?: string; small: boolean }) {
  const w = small ? 34 : 40, h = small ? 30 : 34;
  return (
    <g transform={`translate(${x - w / 2} ${y - h / 2})`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <rect width={w} height={h} fill="var(--color-forest)" stroke="none" />
      {kind === "cafe" && <path d={`M2 ${h * 0.35}H${w - 2}L${w - 5} 2H5ZM4 ${h * 0.35}V${h}H${w - 4}V${h * 0.35}M${w * 0.3} ${h}V${h * 0.6}H${w * 0.5}V${h}`} />}
      {kind === "restaurant" && <path d={`M3 ${h * 0.42}L${w / 2} 3L${w - 3} ${h * 0.42}M6 ${h * 0.42}V${h}H${w - 6}V${h * 0.42}M${w * 0.38} ${h}V${h * 0.66}H${w * 0.62}V${h}`} />}
      {kind === "factory" && <path d={`M2 ${h}V${h * 0.4}L${w * 0.32} ${h * 0.58}V${h * 0.4}L${w * 0.62} ${h * 0.58}V4H${w - 3}V${h}ZM${w * 0.22} ${h * 0.8}H${w * 0.36}M${w * 0.5} ${h * 0.8}H${w * 0.64}`} />}
      {label && <text x={w / 2} y={h + (small ? 14 : 16)} textAnchor="middle" fontSize={small ? 11 : 12} fill="#fff" stroke="none" opacity="0.8">{label}</text>}
    </g>
  );
}

function Product({ kind, x, y, label, small }: { kind: number; x: number; y: number; label: string; small: boolean }) {
  const s = small ? 40 : 48, k = s / 48;
  return (
    <g transform={`translate(${x - s / 2} ${y - s / 2})`}>
      <path d={`M0 0H${s}V${s / 2}A${s / 2} ${s / 2} 0 0 1 ${s / 2} ${s}H0Z`} fill="var(--color-lime)" />
      <g transform={`scale(${k})`} fill="none" stroke="var(--color-forest)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        {kind === 0 && <path d="M18 14H30V18L33 23V38H15V23L18 18ZM18 18H30M15 27H33" />}
        {kind === 1 && <path d="M24 12C30 12 34 22 34 28C34 34 29.5 38 24 38C18.5 38 14 34 14 28C14 22 18 12 24 12Z" />}
        {kind === 2 && <path d="M13 34C13 24 19 16 28 16C35 16 39 21 39 27C35 27 33 25 31 23C27 27 21 29 18 34ZM18 34 14 38M17 31 12 33" />}
      </g>
      <text x={s / 2} y={s + (small ? 15 : 18)} textAnchor="middle" fontSize={small ? 11.5 : 13} fill="#fff" fontWeight="500">{label}</text>
    </g>
  );
}

function Flow({ together, vertical, rtl, v, animate }: { together: boolean; vertical: boolean; rtl: boolean; v: V; animate: boolean }) {
  const A = vertical ? 470 : 620; // along the direction of travel
  const C = vertical ? 340 : 420; // across it
  const kinds: Kind[] = vertical ? ["cafe", "restaurant", "factory"] : ["cafe", "restaurant", "factory", "cafe", "restaurant", "factory"];
  const n = kinds.length;
  const start = vertical ? 46 : 52;
  const end = vertical ? 410 : 566;
  const mid = A / 2;
  const hub = vertical ? 30 : 38;
  const P = (a: number, c: number): Pt => (vertical ? [rtl ? C - c : c, a] : [rtl ? A - a : a, c]);
  const s = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const buyerC = (i: number) => (vertical ? 60 + (i * (C - 120)) / (n - 1) : 34 + (i * (C - 68)) / (n - 1));
  const prodC = (j: number) => (vertical ? 60 + j * ((C - 120) / 2) : 70 + j * 140);
  const total = n * 3;
  const gap = vertical ? 2.4 : 2.6;

  const paths = Array.from({ length: total }, (_, k) => {
    const i = Math.floor(k / 3), j = k % 3;
    const a0 = start + (vertical ? 18 : 22), a1 = end - (vertical ? 24 : 28);
    const c0 = buyerC(i), c1 = prodC(j);
    const build = (cL: number, cR: number) => {
      const m0 = mid - hub, m1 = mid + hub;
      const k0 = (m0 - a0) * 0.55, k1 = (a1 - m1) * 0.55;
      return `M${s(P(a0, c0))} C${s(P(a0 + k0, c0))} ${s(P(m0 - k0, cL))} ${s(P(m0, cL))} L${s(P(m1, cR))} C${s(P(m1 + k1, cR))} ${s(P(a1 - k1, c1))} ${s(P(a1, c1))}`;
    };
    const t = (mid - a0) / (a1 - a0);
    const wander = Math.sin(k * 2.7) * C * 0.16;
    const at = (f: number) => c0 + (c1 - c0) * f + wander;
    return {
      key: k,
      alone: build(at(t - 0.08), at(t + 0.08)),
      together: build(C / 2 + (i * 3 + j - (total - 1) / 2) * gap, C / 2 + (j * n + i - (total - 1) / 2) * gap),
    };
  });

  const [hx, hy] = P(mid, C / 2);
  const tile = vertical ? 64 : 80;
  const names = [v.dairy, v.eggs, v.poultry];
  const labels: Record<Kind, string> = { cafe: v.cafe, restaurant: v.restaurant, factory: v.factory };

  return (
    <svg viewBox={vertical ? `0 0 ${C} ${A}` : `0 0 ${A} ${C}`} className="block h-auto w-full overflow-visible text-white" role="img" aria-label={v.alt}>
      <g fill="none" strokeWidth={vertical ? 1.1 : 1.3}>
        {paths.map((p) => (
          <m.path
            key={p.key}
            initial={false}
            animate={{ d: together ? p.together : p.alone, stroke: together ? "#D6F5A3" : "#8FA79B", opacity: together ? 0.85 : 0.5 }}
            transition={{ duration: animate ? 1.5 : 0, ease: EASE, delay: animate ? (p.key % 6) * 0.04 : 0 }}
          />
        ))}
      </g>
      {/* Orders on the move: many dots run from each kitchen to its products, through Buyora when together. */}
      {animate && (
        <g key={together ? "together" : "alone"}>
          {paths.flatMap((p) => {
            const route = together ? p.together : p.alone;
            const per = vertical ? 7 : 8;
            const dur = together ? 3 : 4.2;
            return Array.from({ length: per }, (_, q) => {
              const begin = `${((p.key * 0.37 + (q * dur) / per) % dur).toFixed(2)}s`;
              const lime = (p.key + q) % 3 === 0;
              return (
                <circle key={`${p.key}-${q}`} r={lime ? (vertical ? 2.6 : 3.2) : vertical ? 1.8 : 2.2} fill={lime ? "#D6F5A3" : "#F5F4EC"} opacity="0">
                  <animateMotion path={route} dur={`${dur}s`} begin={begin} repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.6 1" />
                  <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.06;0.9;1" dur={`${dur}s`} begin={begin} repeatCount="indefinite" />
                </circle>
              );
            });
          })}
        </g>
      )}
      <m.g
        initial={false}
        animate={{ opacity: together ? 1 : 0, scale: together ? 1 : 0.7 }}
        transition={{ duration: animate ? 0.8 : 0, delay: together && animate ? 0.6 : 0, ease: EASE }}
        style={{ transformOrigin: `${hx}px ${hy}px`, transformBox: "view-box" }}
      >
        <rect x={hx - tile / 2} y={hy - tile / 2} width={tile} height={tile} fill="#0B221B" stroke="#D6F5A3" strokeWidth="1.25" />
        <g transform={`translate(${hx - tile * 0.27} ${hy - tile * 0.27}) scale(${(tile * 0.54) / 24})`}>
          <MarkPaths body="#F5F4EC" core="#D6F5A3" />
        </g>
      </m.g>
      {kinds.map((kind, i) => {
        const [x, y] = P(start, buyerC(i));
        return <Buyer key={i} x={x} y={y} kind={kind} small={vertical} label={vertical || i < 3 ? labels[kind] : undefined} />;
      })}
      {names.map((name, j) => {
        const [x, y] = P(end, prodC(j));
        return <Product key={j} kind={j} x={x} y={y} label={name} small={vertical} />;
      })}
    </svg>
  );
}

export function HeroViz({ v, rtl }: { v: V; rtl: boolean }) {
  const reduce = useReducedMotion();
  const [together, setTogether] = useState(false);
  // The motion setting is only known in the browser: render the server's version first, then switch after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const still = mounted && !!reduce;
  const touched = useRef(false);

  useEffect(() => {
    if (reduce) { setTogether(true); return; }
    const t = setTimeout(() => { if (!touched.current) setTogether(true); }, 1500);
    return () => clearTimeout(t);
  }, [reduce]);

  const pick = (x: boolean) => { touched.current = true; setTogether(x); };
  const tab = (on: boolean) => `min-h-11 rounded-full px-4 text-[0.875rem] font-semibold transition-colors ${on ? "bg-lime text-forest" : "text-white/75 hover:text-white"}`;

  return (
    <div>
      <div className="hidden md:block"><Flow together={together} vertical={false} rtl={rtl} v={v} animate={!still} /></div>
      <div className="mx-auto max-w-[22rem] md:hidden"><Flow together={together} vertical rtl={rtl} v={v} animate={!still} /></div>
      <div className="mt-5 flex flex-col gap-3 border-t border-white/15 pt-4 lg:flex-row lg:items-center lg:gap-5">
        <div role="group" aria-label={v.toggleLabel} className="flex self-start overflow-hidden rounded-full bg-white/10 p-1">
          <button type="button" aria-pressed={!together} onClick={() => pick(false)} className={tab(!together)}>{v.alone}</button>
          <button type="button" aria-pressed={together} onClick={() => pick(true)} className={tab(together)}>{v.together}</button>
        </div>
        <p className="t-small flex-1 text-white/80" aria-live="polite">{together ? v.captionTogether : v.captionAlone}</p>
      </div>
    </div>
  );
}
