"use client";
import { domAnimation, LazyMotion, m, MotionConfig } from "framer-motion";

export function MotionRoot({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user" transition={{ ease: [0.2, 0.7, 0.1, 1], duration: 0.7 }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <m.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y: 28, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ delay }}
    >
      {children}
    </m.div>
  );
}

/** A title whose words rise in one after another: on load for the hero, on scroll for the rest. */
export function Words({ text, onLoad = false, delay = 0 }: { text: string; onLoad?: boolean; delay?: number }) {
  const words = text.split(" ");
  const show = { opacity: 1, y: "0em", filter: "blur(0px)" };
  return (
    <m.span
      className="inline"
      initial="hide"
      {...(onLoad ? { animate: "show" } : { whileInView: "show", viewport: { once: true, margin: "0px 0px -10% 0px" } })}
      transition={{ staggerChildren: 0.07, delayChildren: delay }}
    >
      {words.map((w, i) => (
        <span key={i}>
          <m.span
            className="inline-block"
            variants={{ hide: { opacity: 0, y: "0.45em", filter: "blur(8px)" }, show }}
            transition={{ duration: 0.75, ease: [0.2, 0.7, 0.1, 1] }}
          >
            {w}
          </m.span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </m.span>
  );
}
