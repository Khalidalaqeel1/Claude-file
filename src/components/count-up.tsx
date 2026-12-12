"use client";
import { useEffect, useRef, useState } from "react";

/** Counts up to a whole number the first time it scrolls into view. Text that is not a number shows as is. */
export function CountUp({ value, plus = false }: { value: string; plus?: boolean }) {
  const target = /^\d+$/.test(value) ? Number(value) : null;
  const [n, setN] = useState(target);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (target === null || !el || target < 10 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setN(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 1600);
        setN(Math.round(target * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [target]);

  return (
    <span ref={ref} dir="ltr" className="inline-flex items-start">
      {plus && <span className="me-0.5 text-[0.55em] leading-[1.2]">+</span>}
      {target === null ? value : n}
    </span>
  );
}
