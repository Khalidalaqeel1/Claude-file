"use client";
import { MessageCircle, Monitor, QrCode, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import type { Category, Sector } from "@/lib/schemas";
import { waLink, waWebLink } from "@/lib/wa";
import { captureAttribution, trackClick } from "./track";

/** Everything a WhatsApp button needs, worked out once per page on the server. */
export type Wa = { text: string; qr: string | null; fallback: string; product?: Category; sector?: Sector; h: Dict["common"]["handoff"] };

/** Phones and tablets go straight to the app; a computer gets the choice of WhatsApp Web or a QR code. */
const isHandheld = () => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;

export function WaButton({ wa, label, className = "btn btn-lime", icon = true }: { wa: Wa; label: string; className?: string; icon?: boolean }) {
  const [open, setOpen] = useState(false);
  const href = waLink(wa.text);
  // Until a WhatsApp number is configured, the button opens the request form instead of a dead link.
  if (!href)
    return <Link href={wa.fallback} className={className}>{icon && <MessageCircle size={20} aria-hidden="true" />}{label}</Link>;
  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className={className}
        onClick={(e) => {
          trackClick({ product: wa.product, sector: wa.sector });
          if (!isHandheld()) { e.preventDefault(); setOpen(true); }
        }}
      >
        {icon && <MessageCircle size={20} aria-hidden="true" />}{label}
      </a>
      {open && <Handoff wa={wa} onClose={() => setOpen(false)} />}
    </>
  );
}

function Handoff({ wa, onClose }: { wa: Wa; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const h = wa.h;
  // No close() on cleanup: it fires "close", which would unmount the dialog straight after a remount.
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="handoff-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-[2rem] bg-white p-0 text-ink shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <div className="p-7 md:p-9">
        <div className="flex items-start justify-between gap-6">
          <h2 id="handoff-title" className="t-2">{h.title}</h2>
          <button type="button" onClick={onClose} aria-label={h.close} className="grid size-11 shrink-0 place-items-center rounded-full bg-paper hover:bg-paper-2"><X size={20} /></button>
        </div>
        <p className="t-body mt-3 text-ink/75">{h.body}</p>
        <p className="t-small mt-3 rounded-2xl bg-paper px-4 py-3"><span className="text-ink/60">{h.tracked}: </span>«{wa.text}»</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col items-start gap-3 rounded-[1.5rem] bg-paper p-5">
            <Monitor size={22} className="text-forest" aria-hidden="true" />
            <p className="t-3">{h.web}</p>
            <p className="t-small text-ink/70">{h.webHint}</p>
            <a href={waWebLink(wa.text) ?? "#"} target="_blank" rel="noopener" className="btn btn-forest btn-sm mt-auto" onClick={onClose}>{h.web}</a>
          </div>
          <div className="flex flex-col items-center gap-3 rounded-[1.5rem] bg-paper p-5 text-center">
            <p className="t-3 inline-flex items-center gap-2"><QrCode size={20} className="text-forest" aria-hidden="true" />{h.scan}</p>
            {wa.qr && <div role="img" aria-label={h.scan} className="size-40 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: wa.qr }} />}
            <p className="t-small text-ink/70">{h.scanHint}</p>
          </div>
        </div>
      </div>
    </dialog>
  );
}

/** A compact WhatsApp bar on phones, shown only after the hero has scrolled away. */
export function StickyWa({ wa, text, cta }: { wa: Wa; text: string; cta: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return (
    <>
      {/* The footer keeps 5rem free at the bottom on phones, so the bar never covers it. */}
      <div className={`fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 glass-dark rounded-full py-2 ps-5 pe-2 text-white shadow-[0_10px_30px_rgba(0,0,0,.25)] transition-[transform,opacity] duration-300 md:hidden ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-24 opacity-0"}`} inert={!show}>
        <p className="t-small flex-1">{text}</p>
        <WaButton wa={wa} label={cta} className="btn btn-lime btn-sm" />
      </div>
      {/* On larger screens, a floating WhatsApp capsule in the corner once the hero is gone. */}
      <div className={`fixed end-6 bottom-6 z-40 hidden transition-[transform,opacity] duration-300 md:block ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-24 opacity-0"}`} inert={!show}>
        <WaButton wa={wa} label={cta} className="btn btn-lime shadow-[0_12px_32px_rgba(0,0,0,.25)]" />
      </div>
    </>
  );
}

/** Stores the campaign the visitor arrived with. */
export function Attribution() {
  useEffect(captureAttribution, []);
  return null;
}
