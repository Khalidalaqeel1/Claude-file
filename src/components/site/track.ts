"use client";
import type { Category, Sector } from "@/lib/schemas";

/** First touch of the visit's campaign, kept for 30 days so a later form or click still carries it. */
const KEY = "buyora_attr";
const SID = "buyora_sid";
const TTL = 30 * 86400_000;
type Attr = { utm_source?: string; utm_medium?: string; utm_campaign?: string; ts: number };

export function captureAttribution() {
  try {
    const q = new URLSearchParams(location.search);
    const pick = (k: string) => q.get(k)?.slice(0, 200) || undefined;
    const next = { utm_source: pick("utm_source") ?? (q.get("gclid") ? "google" : q.get("fbclid") ? "meta" : undefined), utm_medium: pick("utm_medium"), utm_campaign: pick("utm_campaign") };
    if (next.utm_source || next.utm_campaign) localStorage.setItem(KEY, JSON.stringify({ ...next, ts: Date.now() }));
    if (!sessionStorage.getItem(SID)) sessionStorage.setItem(SID, crypto.randomUUID().replace(/-/g, ""));
  } catch { /* Storage unavailable. */ }
}

export function attribution(): Omit<Attr, "ts"> {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? "null") as Attr | null;
    if (a && Date.now() - a.ts < TTL) return { utm_source: a.utm_source, utm_medium: a.utm_medium, utm_campaign: a.utm_campaign };
  } catch { /* Storage unavailable. */ }
  return {};
}

/** Records a WhatsApp click. Fire and forget; it must never delay the visitor. */
export function trackClick(ctx: { product?: Category; sector?: Sector }) {
  try {
    const body = JSON.stringify({
      kind: "whatsapp_click", page: location.pathname, product: ctx.product, sector: ctx.sector,
      referrer: document.referrer ? new URL(document.referrer).host : undefined,
      session_id: sessionStorage.getItem(SID) ?? undefined, ...attribution(),
    });
    void fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  } catch { /* Never block the click. */ }
}
