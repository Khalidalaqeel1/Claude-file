"use client";
import { LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import type { FieldErrors } from "@/lib/schemas";

export type F = Dict["form"];
export const errText = (f: F, key?: string) => (key ? (f.errors as Record<string, string>)[key] ?? f.errors.invalid : undefined);

/* ── Submission ─────────────────────────────────────────── */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
type TurnstileApi = { render: (el: HTMLElement, o: object) => string; reset: (id: string) => void; remove: (id: string) => void };

export function useIntake(endpoint: string) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const token = useRef<string | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const challenge = useRef<string>("");
  const resetChallenge = useRef<() => void>(() => {});

  const loadToken = useCallback(async () => {
    try {
      token.current = ((await (await fetch("/api/form-token", { cache: "no-store" })).json()) as { token: string }).token;
    } catch { /* Retried on submit. */ }
  }, []);
  useEffect(() => { void loadToken(); }, [loadToken]);

  const submit = async (payload: unknown): Promise<{ ref?: string; fields?: FieldErrors }> => {
    setBusy(true);
    setFailure(undefined);
    try {
      if (!token.current) {
        await loadToken();
        await new Promise((r) => setTimeout(r, 2600));
      }
      const body = new FormData();
      body.set("payload", JSON.stringify(payload));
      body.set("token", token.current ?? "");
      body.set("website", honeypot.current?.value ?? "");
      body.set("turnstile", challenge.current);
      const res = await fetch(endpoint, { method: "POST", body });
      const data = (await res.json().catch(() => ({ ok: false, error: "server" }))) as { ok: boolean; ref?: string; error?: string; fields?: FieldErrors };
      if (data.ok) return { ref: data.ref };
      setFailure(data.error === "invalid" ? "fix" : data.error ?? "server");
      if (data.error === "spam") { token.current = null; void loadToken(); }
      return { fields: data.fields };
    } catch {
      setFailure("network");
      return {};
    } finally {
      setBusy(false);
      challenge.current = "";
      resetChallenge.current();
    }
  };

  return { busy, failure, setFailure, submit, honeypot, challenge, resetChallenge };
}
export type Intake = ReturnType<typeof useIntake>;

export function SpamGuard({ intake, f, locale }: { intake: Intake; f: F; locale: Locale }) {
  const box = useRef<HTMLDivElement>(null);
  const { challenge, resetChallenge } = intake;
  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    const w = window as unknown as { turnstile?: TurnstileApi };
    let id: string | undefined, gone = false;
    const start = () => {
      if (gone || !w.turnstile || !box.current) return;
      id = w.turnstile.render(box.current, { sitekey: SITE_KEY, language: locale, callback: (t: string) => { challenge.current = t; } });
      resetChallenge.current = () => id && w.turnstile?.reset(id);
    };
    if (w.turnstile) start();
    else {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = start;
      document.head.appendChild(s);
    }
    return () => { gone = true; if (id) w.turnstile?.remove(id); };
  }, [locale, challenge, resetChallenge]);
  return (
    <>
      <div className="absolute -start-[9999px] size-px overflow-hidden" aria-hidden="true">
        <label>{f.website}<input ref={intake.honeypot} name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {SITE_KEY && <div ref={box} className="mt-6" />}
    </>
  );
}

/* ── Fields ─────────────────────────────────────────────── */

type Common = { label: string; name: string; error?: string; hint?: string; optional?: string };

export function Field({ label, name, error, hint, optional, className = "", as = "input", children, ...rest }: Common & {
  as?: "input" | "textarea" | "select"; className?: string; children?: React.ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">) {
  const id = useId();
  const Tag = as as "input";
  const described = [hint && `${id}h`, error && `${id}e`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label} {optional && <span className="font-normal text-ink/65">({optional})</span>}
      </label>
      <Tag id={id} name={name} className="field" aria-invalid={!!error} aria-describedby={described} aria-required={!optional} {...rest}>
        {children}
      </Tag>
      {hint && <p id={`${id}h`} className="t-small mt-1.5 text-ink/70">{hint}</p>}
      {error && <p id={`${id}e`} className="t-small mt-1.5 font-medium text-danger">{error}</p>}
    </div>
  );
}

export function Failure({ f, code }: { f: F; code?: string }) {
  if (!code) return null;
  return <p role="alert" className="t-body mt-6 border-s-4 border-danger bg-white px-4 py-3 font-medium text-danger">{errText(f, code)}</p>;
}

export function SubmitButton({ busy, label, f, className = "btn btn-forest" }: { busy: boolean; label: string; f: F; className?: string }) {
  return (
    <button type="submit" className={className} disabled={busy} aria-busy={busy}>
      {busy ? <><LoaderCircle size={18} className="animate-spin" aria-hidden="true" />{f.sending}</> : label}
    </button>
  );
}

/** Focuses the first field marked invalid after React has rendered the errors. */
export const focusInvalid = (root: HTMLElement | null) =>
  requestAnimationFrame(() => requestAnimationFrame(() => root?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()));

/** Keeps a draft for this tab only, so switching language does not lose work. */
export function useDraft<T extends object>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  const ready = useRef(false);
  useEffect(() => {
    try {
      const s = sessionStorage.getItem(key);
      if (s) setV((cur) => ({ ...cur, ...(JSON.parse(s) as Partial<T>) }));
    } catch { /* Storage unavailable. */ }
    ready.current = true;
  }, [key]);
  useEffect(() => {
    if (!ready.current || v === initial) return;
    try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* Storage unavailable. */ }
  }, [key, v, initial]);
  const clear = () => { try { sessionStorage.removeItem(key); } catch { /* Storage unavailable. */ } };
  return [v, setV, clear] as const;
}
