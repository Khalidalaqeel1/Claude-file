"use client";
import { m, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import { MarkPaths } from "./logo";

type V = Dict["home"]["viz"];
type Pt = [number, number];
const EASE = [0.65, 0, 0.15, 1] as const;

function Shop({ x, y, n }: { x: number; y: number; n: number }) {
  // Each café is the same footprint with its own frontage.
  const door = [4, 22, 13, 4, 22, 13, 4, 22][n % 8];
  const win = door === 4 ? 17 : 4;
  return (
    <g transform={`translate(${x - 19} ${y - 18})`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <rect width="38" height="36" y="0" fill="var(--color-forest)" stroke="none" />
      <path d="M3 13V34H35V13" />
      <path d="M1 8 4 1H34L37 8V10A4.5 4.5 0 0 1 28 10A4.5 4.5 0 0 1 19 10A4.5 4.5 0 0 1 10 10A4.5 4.5 0 0 1 1 10Z" fill={n % 3 === 0 ? "currentColor" : "var(--color-forest)"} />
      <path d={`M${door + 2} 34V20H${door + 10}V34`} />
      {door !== 13 && <path d={`M${win + 1} 20H${win + 14}V28H${win + 1}Z`} />}
    </g>
  );
}

function Product({ kind, x, y }: { kind: number; x: number; y: number }) {
  return (
    <g transform={`translate(${x - 24} ${y - 24})`}>
      <path d="M0 0H48V24A24 24 0 0 1 24 48H0Z" fill="var(--color-lime)" />
      <g fill="none" stroke="var(--color-forest)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        {kind === 0 && <g transform="rotate(38 24 24)"><ellipse cx="24" cy="24" rx="9" ry="13" /><path d="M24 11C19.500 17 28.500 20 24 24C19.500 28 28.500 31 24 37" /></g>}
        {kind === 1 && <path d="M14 15H34M16 15 18.5 38H29.5L32 15M17.5 11H30.5L34 15H14ZM16.8 22H31.2M17.9 31H30.1" />}
        {kind === 2 && <path d="M16 38V19L20 11H28L32 19V38ZM16 19H32M20 11V8H28V11M16 27C21 24 27 30 32 27" />}
        {kind === 3 && <path d="M8 33C8 22 15 14 24 14C33 14 40 22 40 33C35 33 33 30 32 27C29 24 19 24 16 27C15 30 13 33 8 33ZM19 15 16 27M29 15 32 27M24 14V24.500" />}
      </g>
    </g>
  );
}

function Flow({ together, vertical, rtl, v, animate }: { together: boolean; vertical: boolean; rtl: boolean; v: V; animate: boolean }) {
  const A = vertical ? 600 : 1200; // along the direction of travel
  const C = vertical ? 360 : 430; // across it
  const cafes = vertical ? 6 : 8;
  const start = vertical ? 66 : 130;
  const end = vertical ? 500 : 1020;
  const mid = A / 2 - (vertical ? 18 : 25);
  const P = (a: number, c: number): Pt => (vertical ? [rtl ? C - c : c, a] : [rtl ? A - a : a, c]);
  const s = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const cafeC = (i: number) => (vertical ? 28 + (i * (C - 56)) / (cafes - 1) : 24 + (i * (C - 48)) / (cafes - 1));
  const supC = (j: number) => (vertical ? 48 + j * 88 : 64 + j * 101);
  const gap = vertical ? 2.2 : 2.5;
  const total = cafes * 4;
  const hub = vertical ? 46 : 58;

  const paths = Array.from({ length: total }, (_, k) => {
    const i = Math.floor(k / 4), j = k % 4;
    const a0 = start + (vertical ? 20 : 24), a1 = end - (vertical ? 26 : 30);
    const c0 = cafeC(i), c1 = supC(j);
    const build = (cL: number, cR: number) => {
      const m0 = mid - hub, m1 = mid + hub;
      const k0 = (m0 - a0) * 0.55, k1 = (a1 - m1) * 0.55;
      return `M${s(P(a0, c0))} C${s(P(a0 + k0, c0))} ${s(P(m0 - k0, cL))} ${s(P(m0, cL))} L${s(P(m1, cR))} C${s(P(m1 + k1, cR))} ${s(P(a1 - k1, c1))} ${s(P(a1, c1))}`;
    };
    const t = (mid - a0) / (a1 - a0);
    const wander = Math.sin(k * 2.7) * C * 0.13;
    const at = (f: number) => c0 + (c1 - c0) * f + wander;
    return {
      key: k,
      alone: build(at(t - 0.07), at(t + 0.07)),
      together: build(C / 2 + (i * 4 + j - (total - 1) / 2) * gap, C / 2 + (j * cafes + i - (total - 1) / 2) * gap),
    };
  });

  const [hx, hy] = P(mid, C / 2);
  const tile = vertical ? 92 : 118;
  const names = [v.beans, v.cups, v.dairy, v.sweets];

  return (
    <svg viewBox={vertical ? `0 0 ${C} ${A}` : `0 0 ${A} ${C}`} className="block h-auto w-full overflow-visible text-white" role="img" aria-label={v.alt}>
      <g fill="none" strokeWidth={vertical ? 1 : 1.25}>
        {paths.map((p) => (
          <m.path
            key={p.key}
            initial={false}
            animate={{ d: together ? p.together : p.alone, stroke: together ? "#D6F5A3" : "#8FA79B", opacity: together ? 0.8 : 0.5 }}
            transition={{ duration: animate ? 1.5 : 0, ease: EASE, delay: animate ? (p.key % 8) * 0.03 : 0 }}
          />
        ))}
      </g>
      {together && animate && (
        <g fill="#F5F4EC">
          {paths.filter((p) => p.key % 5 === 1).map((p, n) => (
            <circle key={p.key} r={vertical ? 2.2 : 3} opacity="0">
              <animateMotion path={p.together} dur="4.2s" begin={`${1.5 + n * 0.55}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.4 1" />
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.92;1" dur="4.2s" begin={`${1.5 + n * 0.55}s`} repeatCount="indefinite" />
            </circle>
          ))}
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
      {Array.from({ length: cafes }, (_, i) => {
        const [x, y] = P(start, cafeC(i));
        return <Shop key={i} x={x} y={y} n={i} />;
      })}
      {names.map((name, j) => {
        const [x, y] = P(end, supC(j));
        return (
          <g key={j}>
            <Product kind={j} x={x} y={y} />
            {vertical ? (
              <text x={x} y={y + 46} textAnchor="middle" fontSize="11.5" fill="#fff" fontWeight="500">{name}</text>
            ) : (
              // In an RTL text run, "start" is the right-hand edge, so the label grows away from the tile in both languages.
              <text x={rtl ? x - 38 : x + 38} y={y + 6} textAnchor="start" fontSize="17" fill="#fff" fontWeight="500">{name}</text>
            )}
          </g>
        );
      })}
      {vertical ? (
        <>
          <text x={C / 2} y={26} textAnchor="middle" fontSize="12.5" fill="#fff" opacity="0.7">{v.cafes}</text>
          <text x={C / 2} y={578} textAnchor="middle" fontSize="12.5" fill="#fff" opacity="0.7">{v.suppliers}</text>
        </>
      ) : (
        <>
          <text x={0} y={0} fontSize="15" fill="#fff" opacity="0.72" textAnchor="middle" transform={`translate(${rtl ? A - 70 : 70} ${C / 2}) rotate(-90)`}>{v.cafes}</text>
          <text x={rtl ? A - end - 38 : end + 38} y={18} fontSize="15" fill="#fff" opacity="0.72" textAnchor="start">{v.suppliers}</text>
        </>
      )}
    </svg>
  );
}

export function HeroViz({ v, rtl }: { v: V; rtl: boolean }) {
  const reduce = useReducedMotion();
  const [together, setTogether] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    if (reduce) { setTogether(true); return; }
    const t = setTimeout(() => { if (!touched.current) setTogether(true); }, 1500);
    return () => clearTimeout(t);
  }, [reduce]);

  const pick = (x: boolean) => { touched.current = true; setTogether(x); };
  const tab = (on: boolean) => `min-h-11 px-4 text-[0.9375rem] font-semibold transition-colors ${on ? "bg-lime text-forest" : "text-white/75 hover:text-white"}`;

  return (
    <div>
      <div className="hidden md:block"><Flow together={together} vertical={false} rtl={rtl} v={v} animate={!reduce} /></div>
      <div className="mx-auto max-w-[26rem] md:hidden"><Flow together={together} vertical rtl={rtl} v={v} animate={!reduce} /></div>
      <div className="mt-8 flex flex-col gap-4 border-t border-white/15 pt-5 md:flex-row md:items-center md:gap-8">
        <div role="group" aria-label={v.toggleLabel} className="flex self-start overflow-hidden rounded-[4px] border border-white/25">
          <button type="button" aria-pressed={!together} onClick={() => pick(false)} className={tab(!together)}>{v.alone}</button>
          <button type="button" aria-pressed={together} onClick={() => pick(true)} className={tab(together)}>{v.together}</button>
        </div>
        <p className="t-body flex-1 text-white/80" aria-live="polite">{together ? v.captionTogether : v.captionAlone}</p>
        <p className="t-small text-white/60">{v.note}</p>
      </div>
    </div>
  );
}
