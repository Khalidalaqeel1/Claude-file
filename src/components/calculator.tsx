"use client";
import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import { calcSavings, toNumber } from "@/lib/calc";
import { fmtNumber, fmtSar, type Locale } from "@/lib/locale";

function Rolling({ value, locale }: { value: number; locale: Locale }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) { setShown(value); from.current = value; return; }
    const c = animate(from.current, value, { duration: 0.45, ease: "easeOut", onUpdate: (v) => { from.current = v; setShown(v); } });
    return () => c.stop();
  }, [value, reduce]);
  return <>{fmtSar(Math.round(shown), locale)}</>;
}

function Control({ label, value, set, min, max, step, sliderMax, suffix, locale }: {
  label: string; value: number; set: (n: number) => void; min: number; max: number; step: number; sliderMax: number; suffix: string; locale: Locale;
}) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className="border-b border-forest/25 py-6 first:pt-0 last:border-0">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="t-body font-semibold">{label}</label>
        <span className="flex items-center gap-2">
          <input
            id={id}
            inputMode="decimal"
            dir="ltr"
            className="num w-28 border-b border-forest/50 bg-transparent py-2 text-end text-xl font-semibold focus:border-forest focus:outline-2 focus:outline-offset-2"
            value={text ?? fmtNumber(value, locale, 1)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setText(e.target.value);
              const n = toNumber(e.target.value);
              if (Number.isFinite(n)) set(clamp(n));
            }}
            onBlur={() => setText(null)}
          />
          {suffix && <span className="t-small w-8 opacity-80">{suffix}</span>}
        </span>
      </div>
      <input
        type="range"
        className="range mt-3"
        aria-label={label}
        min={min} max={sliderMax} step={step}
        value={Math.min(value, sliderMax)}
        onChange={(e) => { setText(null); set(Number(e.target.value)); }}
      />
    </div>
  );
}

export function Calculator({ c, locale }: { c: Dict["home"]["calc"]; locale: Locale }) {
  const [branches, setBranches] = useState(1);
  const [spend, setSpend] = useState(10000);
  const [rate, setRate] = useState(5);
  const r = calcSavings(branches, spend, rate);
  const sar = locale === "ar" ? "ر.س" : "SAR";

  return (
    <section id="calculator" className="section bg-white text-forest">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
          <h2 className="t-1 lg:col-span-8">{c.title}</h2>
          <p className="t-lead self-end lg:col-span-4">{c.lead}</p>
        </div>
        <div className="mt-[clamp(2.5rem,5vw,4.5rem)] grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Control label={c.branches} value={branches} set={(n) => setBranches(Math.max(1, Math.round(n)))} min={1} max={500} step={1} sliderMax={30} suffix="" locale={locale} />
            <Control label={c.spend} value={spend} set={setSpend} min={0} max={5000000} step={500} sliderMax={60000} suffix={sar} locale={locale} />
            <Control label={c.rate} value={rate} set={setRate} min={0} max={30} step={0.5} sliderMax={30} suffix="%" locale={locale} />
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <dl className="bg-forest text-white">
              <div className="p-7 md:p-10">
                <dt className="t-body text-white/85">{c.annual}</dt>
                <dd className="num mt-2 text-[clamp(2.4rem,5.4vw,4.4rem)] leading-tight font-semibold text-lime ltr:tracking-[-0.04em]"><Rolling value={r.annual} locale={locale} /></dd>
              </div>
              <div className="grid border-t border-white/20 sm:grid-cols-2">
                <div className="p-7 md:px-10">
                  <dt className="t-small text-white/85">{c.monthly}</dt>
                  <dd className="num t-2 mt-1"><Rolling value={r.monthly} locale={locale} /></dd>
                </div>
                <div className="border-white/20 p-7 max-sm:border-t sm:border-s md:px-10">
                  <dt className="t-small text-white/85">{c.total}</dt>
                  <dd className="num t-2 mt-1"><Rolling value={r.total} locale={locale} /></dd>
                </div>
              </div>
            </dl>
            <p className="t-small mt-4 font-medium">{c.disclaimer}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
