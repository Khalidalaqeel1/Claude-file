"use client";
import { m, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/** Looping drawing for each step; it only moves once its step is reached. */
function StepIcon({ i }: { i: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (i === 0)
    return (
      <svg viewBox="0 0 64 48" className="h-12 w-16" aria-hidden="true">
        <path {...common} d="M10 6H54A6 6 0 0 1 60 12V30A6 6 0 0 1 54 36H26L14 44V36H10A6 6 0 0 1 4 30V12A6 6 0 0 1 10 6Z" />
        {[20, 32, 44].map((x, k) => <circle key={x} cx={x} cy="21" r="3.2" fill="currentColor" className="typing-dot" style={{ animationDelay: `${k * 0.18}s` }} />)}
      </svg>
    );
  if (i === 1)
    return (
      <svg viewBox="0 0 64 48" className="h-12 w-16" aria-hidden="true">
        {[8, 22, 36].map((y, k) => (
          <g key={y}>
            <rect {...common} x="4" y={y - 4} width="10" height="10" rx="3" />
            <path {...common} d={`M6.5 ${y + 1}L8.5 ${y + 3}L12 ${y - 1}`} className="tick-draw" style={{ animationDelay: `${k * 0.45}s` }} pathLength={1} />
            <path {...common} d={`M22 ${y + 1}H${k === 1 ? 50 : 58}`} opacity="0.45" />
          </g>
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 64 48" className="h-12 w-16 rtl:-scale-x-100" aria-hidden="true">
      <g className="truck-drive">
        <path {...common} d="M4 12H38V34H4ZM38 20H50L58 28V34H38" />
        <circle {...common} cx="14" cy="36" r="4.5" fill="var(--color-paper)" />
        <circle {...common} cx="48" cy="36" r="4.5" fill="var(--color-paper)" />
      </g>
      <path {...common} d="M0 45H64" strokeDasharray="6 6" opacity="0.4" className="road-move" />
    </svg>
  );
}

/** The three steps, joined by a line that fills as the visitor scrolls through them. */
export function HowTimeline({ steps }: { steps: { t: string; d: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  // Read the motion setting only after mount, so the server and first client render match.
  const prefersReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = mounted && !!prefersReduced;
  const n = steps.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 60%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 110, damping: 28 });
  const [reached, setReached] = useState(-1);
  useMotionValueEvent(scrollYProgress, "change", (v) => setReached(v < 0.02 ? -1 : Math.min(n - 1, Math.floor(v * (n - 1) + 0.15))));
  const at = reduce ? n - 1 : reached;

  return (
    <ol ref={ref} className="relative mt-14 grid gap-6 md:grid-cols-3 md:gap-5">
      {/* track: down the side on phones, across the numbers on wider screens */}
      <div aria-hidden="true" className="absolute start-[21px] top-6 bottom-6 w-[3px] rounded-full bg-ink/10 md:hidden">
        <m.div className="h-full w-full origin-top rounded-full bg-forest" style={{ scaleY: reduce ? 1 : fill }} />
      </div>
      <div aria-hidden="true" className="absolute start-[16.66%] end-[16.66%] top-[21px] hidden h-[3px] rounded-full bg-ink/10 md:block">
        <m.div className="h-full w-full origin-left rounded-full bg-forest rtl:origin-right" style={{ scaleX: reduce ? 1 : fill }} />
      </div>
      {steps.map((x, i) => {
        const on = i <= at;
        return (
          <li key={x.t} className={`relative flex gap-4 md:flex-col md:items-center md:gap-0 ${on ? "is-on" : ""}`}>
            <m.span
              className="num relative z-10 grid size-11 shrink-0 place-items-center rounded-full text-lg font-bold"
              initial={false}
              animate={{ scale: on ? 1 : 0.82, backgroundColor: on ? "#102d25" : "#FFFFFF", color: on ? "#D6F5A3" : "#9aa59f" }}
              transition={{ type: "spring", stiffness: 380, damping: 22 }}
              style={{ boxShadow: "0 0 0 6px #fff, 0 0 0 7px rgb(0 0 0 / 0.08)" }}
            >
              {i + 1}
            </m.span>
            <m.div
              className="flex-1 rounded-[1.75rem] bg-paper p-7 md:mt-6 md:w-full md:p-8 md:text-center"
              initial={false}
              animate={{ opacity: on ? 1 : 0.4, y: on ? 0 : 14 }}
              transition={{ duration: 0.6 }}
            >
              <div className={`transition-colors duration-500 md:flex md:justify-center ${on ? "text-forest-3" : "text-ink/30"}`}><StepIcon i={i} /></div>
              <h3 className="t-3 mt-5">{x.t}</h3>
              <p className="t-body muted mt-2">{x.d}</p>
            </m.div>
          </li>
        );
      })}
    </ol>
  );
}
