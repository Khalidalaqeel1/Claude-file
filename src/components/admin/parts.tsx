import { Download, MessageCircle } from "lucide-react";
import { pick } from "@/lib/admin/i18n";
import type { Locale } from "@/lib/locale";

export function Head({ title, lead, locale, exports, children }: { title: string; lead?: string; locale: Locale; exports?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="t-2">{title}</h1>
        {lead && <p className="t-body mt-1 max-w-[70ch] text-ink/75">{lead}</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        {exports && <a href={`/admin/export/${exports}`} className="btn btn-sm btn-line"><Download size={16} aria-hidden="true" />{pick(locale)(["Export CSV", "تصدير CSV"])}</a>}
        {children}
      </div>
    </header>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="t-body border border-dashed border-ink/30 px-6 py-10 text-center text-ink/75">{children}</p>;

/** Estimated is always hatched, confirmed always solid, and both always say which they are. */
export function Kind({ kind, locale }: { kind: "estimated" | "confirmed"; locale: Locale }) {
  const t = pick(locale);
  return (
    <span className="t-small inline-flex items-center gap-2 whitespace-nowrap text-ink/80">
      <span className={`inline-block size-3.5 ${kind === "estimated" ? "hatch" : "solid"}`} aria-hidden="true" />
      {kind === "estimated" ? t(["Estimated", "تقديري"]) : t(["Confirmed", "مؤكد"])}
    </span>
  );
}

export function Bar({ value, max, kind }: { value: number; max: number; kind: "estimated" | "confirmed" }) {
  const w = max > 0 ? Math.max((value / max) * 100, value > 0 ? 1.5 : 0) : 0;
  return <div className={`h-3.5 rounded-e-[4px] ${kind === "estimated" ? "hatch" : "solid"}`} style={{ width: `${w}%` }} aria-hidden="true" />;
}

export const Tag = ({ children }: { children: React.ReactNode }) => <span className="t-small inline-block rounded-[3px] bg-paper-2 px-2 py-0.5 whitespace-nowrap">{children}</span>;

/** A number staff can act on in one tap: call it, or open a WhatsApp chat with it. */
export function Phone({ number, locale }: { number?: string | null; locale: Locale }) {
  if (!number) return null;
  const t = pick(locale);
  const digits = number.replace(/\D/g, "").replace(/^00/, "");
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <a className="link" dir="ltr" href={`tel:${number}`}>{number}</a>
      <a className="t-small inline-flex items-center gap-1 rounded-[3px] bg-[#25D366] px-2 py-0.5 font-semibold text-forest" href={`https://wa.me/${digits}`} target="_blank" rel="noopener">
        <MessageCircle size={13} aria-hidden="true" />{t(["WhatsApp", "واتساب"])}
      </a>
    </span>
  );
}

/** Opens the list behind a number. */
export function Stat({ href, n, label, tone = "plain" }: { href: string; n: number | string; label: string; tone?: "plain" | "warn" | "good" }) {
  const c = tone === "warn" ? "border-danger/40" : tone === "good" ? "border-forest" : "border-ink/15";
  return (
    <a href={href} className={`block rounded-[4px] border-s-4 ${c} bg-white px-5 py-4 transition-colors hover:bg-paper-2`}>
      <span className="num block text-[2rem] leading-tight font-bold">{n}</span>
      <span className="t-small text-ink/75">{label}</span>
    </a>
  );
}
