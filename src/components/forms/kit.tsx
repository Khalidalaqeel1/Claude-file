"use client";
import { ArrowLeft, Check, LoaderCircle, Paperclip, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { FILE_EXTS, MAX_FILE, MAX_FILES, type FieldErrors } from "@/lib/schemas";
import { Symbol } from "../logo";
import { Arrow } from "../sections";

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

  const submit = async (payload: unknown, files: File[] = []): Promise<{ ref?: string; fields?: FieldErrors }> => {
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
      files.forEach((x) => body.append("file", x));
      const res = await fetch(endpoint, { method: "POST", body });
      const data = (await res.json().catch(() => ({ ok: false, error: res.status === 413 ? "fileSize" : "server" }))) as { ok: boolean; ref?: string; error?: string; fields?: FieldErrors };
      if (data.ok) return { ref: data.ref };
      setFailure(data.error ?? "server");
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

export function FileField({ label, hint, f, files, setFiles, error, setError }: {
  label: string; hint: string; f: F; files: File[]; setFiles: (f: File[]) => void; error?: string; setError: (k?: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const take = (list: FileList | null) => {
    if (!list?.length) return;
    const next = [...files, ...[...list].filter((x) => !files.some((y) => y.name === x.name && y.size === x.size))];
    if (next.some((x) => !FILE_EXTS.includes(x.name.split(".").pop()!.toLowerCase()))) return setError("fileType");
    if (next.length > MAX_FILES) return setError("fileCount");
    if (next.reduce((n, x) => n + x.size, 0) > MAX_FILE) return setError("fileSize");
    setError(undefined);
    setFiles(next);
  };
  return (
    <div>
      <p id={`${id}l`} className="field-label">{label} <span className="font-normal text-ink/65">({f.optional})</span></p>
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-3 border border-dashed border-ink/40 bg-white p-4"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files); }}
      >
        <input ref={input} id={id} type="file" multiple accept={FILE_EXTS.map((x) => `.${x}`).join(",")} className="sr-only" tabIndex={-1} aria-hidden="true"
          onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
        <button type="button" className="btn btn-sm btn-line text-forest" aria-describedby={`${id}l ${id}h`} onClick={() => input.current?.click()}>
          <Paperclip size={16} aria-hidden="true" />{files.length ? f.addFile : f.chooseFile}
        </button>
        <span className="t-small text-ink/70">{f.fileHint}</span>
        {files.length > 0 && (
          <ul className="w-full border-t border-ink/15">
            {files.map((x) => (
              <li key={x.name + x.size} className="t-small flex items-center justify-between gap-2 border-b border-ink/15">
                <bdi className="truncate font-medium">{x.name}</bdi>
                <button type="button" className="grid size-10 shrink-0 place-items-center" aria-label={`${f.removeFile}: ${x.name}`} onClick={() => setFiles(files.filter((y) => y !== x))}><X size={17} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p id={`${id}h`} className="t-small mt-1.5 text-ink/70">{hint}</p>
      {error && <p role="alert" className="t-small mt-1.5 font-medium text-danger">{errText(f, error)}</p>}
    </div>
  );
}

export function Consent({ checked, set, text, linkText, locale, error }: { checked: boolean; set: (b: boolean) => void; text: string; linkText: string; locale: Locale; error?: string }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-start gap-3">
        <input id={id} name="consent" type="checkbox" checked={checked} onChange={(e) => set(e.target.checked)} aria-invalid={!!error} aria-describedby={error ? `${id}e` : undefined} className="mt-1 size-5 shrink-0 accent-forest" />
        <label htmlFor={id} className="t-body">
          {text} <Link href={`/${locale}/privacy`} target="_blank" className="link font-semibold">{linkText}</Link>.
        </label>
      </div>
      {error && <p id={`${id}e`} className="t-small mt-1.5 ms-8 font-medium text-danger">{error}</p>}
    </div>
  );
}

export function Failure({ f, code }: { f: F; code?: string }) {
  if (!code) return null;
  return <p role="alert" className="t-body mt-6 border-s-4 border-danger bg-white px-4 py-3 font-medium text-danger">{errText(f, code)}</p>;
}

export function SubmitButton({ busy, label, f }: { busy: boolean; label: string; f: F }) {
  return (
    <button type="submit" className="btn btn-forest" disabled={busy} aria-busy={busy}>
      {busy ? <><LoaderCircle size={18} className="animate-spin" aria-hidden="true" />{f.sending}</> : <>{label}<Arrow /></>}
    </button>
  );
}

/** Focuses the first field marked invalid after React has rendered the errors. */
export const focusInvalid = (root: HTMLElement | null) =>
  requestAnimationFrame(() => requestAnimationFrame(() => root?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()));

/* ── Multi-step shell ───────────────────────────────────── */

export function Stepper({ title, lead, steps, stepLeads, step, f, submitLabel, intake, locale, onBack, onSubmit, formRef, children }: {
  title: string; lead: string; steps: string[]; stepLeads: string[]; step: number; f: F; submitLabel: string; intake: Intake; locale: Locale;
  onBack: () => void; onSubmit: () => void; formRef: React.RefObject<HTMLFormElement | null>; children: React.ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);
  const last = step === steps.length - 1;
  return (
    <div className="grid lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[minmax(19rem,30%)_1fr]">
      <aside className="bg-forest text-white">
        <div className="px-[clamp(1.25rem,4vw,3rem)] py-8 lg:sticky lg:top-[4.5rem] lg:py-16">
          <h1 className="t-2">{title}</h1>
          <p className="t-body mt-3 text-white/80">{lead}</p>
          <ol className="mt-10 hidden border-t border-white/20 lg:block">
            {steps.map((s, i) => (
              <li key={s} aria-current={i === step ? "step" : undefined} className={`flex items-center gap-4 border-b border-white/20 py-4 transition-colors ${i === step ? "text-lime" : i < step ? "text-white" : "text-white/60"}`}>
                <span className={`num grid size-7 shrink-0 place-items-center rounded-full rounded-se-none text-sm font-semibold ${i < step ? "bg-lime text-forest" : "border border-current"}`}>
                  {i < step ? <Check size={15} strokeWidth={3} aria-hidden="true" /> : i + 1}
                </span>
                <span className="font-medium">{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="h-1 bg-forest-3 lg:hidden" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1} aria-label={title}>
          <div className="h-full bg-lime transition-[width] duration-500" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
        </div>
      </aside>
      <div className="px-[clamp(1.25rem,5vw,5.5rem)] py-[clamp(2.25rem,5vw,4.5rem)]">
        <form ref={formRef} noValidate className="max-w-[44rem]" onSubmit={(e) => { e.preventDefault(); if (!intake.busy) onSubmit(); }}>
          <p className="t-small num text-ink/70">{f.step.replace("{n}", String(step + 1)).replace("{total}", String(steps.length))}</p>
          <h2 ref={heading} tabIndex={-1} className="t-2 mt-1 outline-none">{steps[step]}</h2>
          <p className="t-body mt-2 text-ink/75">{stepLeads[step]}</p>
          <div className="mt-9 space-y-6">{children}</div>
          <SpamGuard intake={intake} f={f} locale={locale} />
          <Failure f={f} code={intake.failure} />
          <div className="mt-10 flex flex-wrap items-center gap-4">
            {step > 0 && (
              <button type="button" className="btn btn-line text-forest" onClick={onBack} disabled={intake.busy}>
                <ArrowLeft size={18} className="rtl:-scale-x-100" aria-hidden="true" />{f.back}
              </button>
            )}
            {last ? <SubmitButton busy={intake.busy} label={submitLabel} f={f} /> : <button type="submit" className="btn btn-forest">{f.next}<Arrow /></button>}
          </div>
        </form>
      </div>
    </div>
  );
}

export function Done({ title, body, refLabel, refCode, note, home, locale, children }: {
  title: string; body: string; refLabel: string; refCode: string; note: string; home: string; locale: Locale; children?: React.ReactNode;
}) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); window.scrollTo({ top: 0 }); }, []);
  return (
    <section className="bg-forest text-white">
      <div className="wrap grid min-h-[calc(100dvh-4.5rem)] content-center gap-12 py-20 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Symbol className="size-20" accent="var(--color-lime)" />
          <h1 ref={h} tabIndex={-1} className="t-1 mt-8 outline-none">{title}</h1>
          <p className="t-lead mt-5 max-w-[46ch] text-white/85">{body}</p>
          <p className="t-body mt-6">{refLabel}: <strong dir="ltr" className="num text-lime">{refCode}</strong></p>
          <p className="t-small mt-2 text-white/70">{note}</p>
          <Link href={`/${locale}`} className="btn btn-lime mt-9">{home}</Link>
        </div>
        {children && <div className="lg:col-span-5">{children}</div>}
      </div>
    </section>
  );
}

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
