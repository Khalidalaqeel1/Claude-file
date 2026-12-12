"use client";
import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { CATEGORIES, CITIES, leadSchema, normalizeMobile, SECTOR_CATEGORIES, SECTORS, type Category, type FieldErrors, type Sector } from "@/lib/schemas";
import { Symbol } from "../logo";
import { attribution } from "../site/track";
import { WaButton, type Wa } from "../site/wa-cta";
import { errText, Failure, Field, focusInvalid, SpamGuard, SubmitButton, useDraft, useIntake } from "./kit";

type City = (typeof CITIES)[number];
type V = { business_name: string; mobile: string; business_type: Sector | ""; categories: Category[]; city: City; quantity: string };
const EMPTY: V = { business_name: "", mobile: "", business_type: "", categories: [], city: "riyadh", quantity: "" };

/** One field's error, checked the same way the server checks it. */
function check(k: keyof V, v: V): string | undefined {
  switch (k) {
    case "business_name": return v.business_name.trim() ? undefined : "required";
    case "mobile": return !v.mobile.trim() ? "required" : normalizeMobile(v.mobile) ? undefined : "mobile";
    case "business_type": return v.business_type ? undefined : "required";
    case "categories": return v.categories.length ? undefined : "pickOne";
    default: return undefined;
  }
}
const KEYS: (keyof V)[] = ["business_name", "mobile", "business_type", "categories"];

function Chip({ on, children, ...rest }: { on: boolean; children: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border px-4 font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest ${on ? "border-forest bg-forest text-white" : "border-ink/25 bg-white hover:border-forest"}`}>
      <input className="sr-only" checked={on} {...rest} />
      {on && <Check size={16} strokeWidth={3} className="text-lime" aria-hidden="true" />}
      {children}
    </label>
  );
}

export function LeadForm({ d, locale, wa, product, sector }: { d: Dict; locale: Locale; wa: Wa; product?: Category; sector?: Sector }) {
  const r = d.request, f = d.form, c = d.common;
  const [v, setV, clear] = useDraft<V>("buyora_lead", EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState<{ ref: string; v: V } | null>(null);
  const intake = useIntake("/api/lead");
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // The product or sector of the page the visitor came from is preselected.
  useEffect(() => {
    setV((cur) => ({
      ...cur,
      categories: product && !cur.categories.includes(product) ? [...cur.categories, product] : cur.categories,
      business_type: sector && !cur.business_type ? sector : cur.business_type,
    }));
  }, [product, sector, setV]);
  useEffect(() => { if (done) { heading.current?.focus(); window.scrollTo({ top: 0 }); } }, [done]);

  const set = <K extends keyof V>(k: K, x: V[K]) => {
    const next = { ...v, [k]: x };
    setV(next);
    if (errors[k]) setErrors((e) => ({ ...e, [k]: check(k, next) ?? "" }));
  };
  // The products on offer follow the business type: a café sees coffee and milk.
  const shown = v.business_type ? SECTOR_CATEGORIES[v.business_type] : CATEGORIES;
  const setType = (s: Sector) => {
    const next = { ...v, business_type: s, categories: v.categories.filter((x) => SECTOR_CATEGORIES[s].includes(x)) };
    setV(next);
    if (errors.business_type) setErrors((e) => ({ ...e, business_type: check("business_type", next) ?? "" }));
  };
  const blur = (k: keyof V) => setErrors((e) => ({ ...e, [k]: check(k, v) ?? "" }));
  const err = (k: keyof V) => errText(f, errors[k] || undefined);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (intake.busy) return;
    const local: FieldErrors = {};
    for (const k of KEYS) { const x = check(k, v); if (x) local[k] = x; }
    setErrors(local);
    if (Object.keys(local).length) { intake.setFailure("fix"); focusInvalid(form.current); return; }
    const payload = { ...v, locale, page: location.pathname, product, sector, ...attribution() };
    if (!leadSchema.safeParse(payload).success) { intake.setFailure("fix"); return; }
    const res = await intake.submit(payload);
    if (res.ref) { clear(); setDone({ ref: res.ref, v }); return; }
    if (res.fields) { setErrors(res.fields); focusInvalid(form.current); }
  };

  if (done) {
    const phone = normalizeMobile(done.v.mobile) ?? done.v.mobile;
    const rows: [string, string][] = [
      [r.business_name, done.v.business_name],
      [r.business_type, done.v.business_type ? c.sectors[done.v.business_type] : ""],
      [r.categories, done.v.categories.map((x) => c.categories[x]).join("، ")],
      [r.city, r.cities[done.v.city]],
      ...(done.v.quantity ? [[r.quantityLabel, done.v.quantity] as [string, string]] : []),
      [r.ref, done.ref],
    ];
    return (
      <section className="bg-forest text-white">
        <div className="wrap grid gap-10 py-14 md:py-20 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Symbol className="size-16" accent="var(--color-lime)" />
            <h1 ref={heading} tabIndex={-1} className="t-1 mt-6 outline-none">{r.doneTitle}</h1>
            <p className="t-lead mt-4 max-w-[44ch] text-white/85">{r.doneBody.split("{phone}")[0]}<bdi dir="ltr">{phone}</bdi>{r.doneBody.split("{phone}")[1]}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <WaButton wa={wa} label={r.faster} className="btn btn-lime" />
              <Link href={`/${locale}`} className="btn btn-line text-white">{r.home}</Link>
            </div>
          </div>
          <div className="rounded-[1.75rem] bg-white p-6 text-ink lg:col-span-6">
            <h2 className="t-3">{r.summary}</h2>
            <dl className="mt-4 divide-y divide-ink/10">
              {rows.map(([k, x]) => (
                <div key={k} className="flex justify-between gap-6 py-3">
                  <dt className="text-ink/65">{k}</dt>
                  <dd className="text-end font-semibold">{k === r.ref ? <span dir="ltr" className="num">{x}</span> : x}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section bg-paper">
      <div className="wrap grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h1 className="t-1">{r.title}</h1>
          <p className="t-lead mt-3 text-ink/75">{r.lead}</p>
          <div className="mt-6 hidden lg:block">
            <WaButton wa={wa} label={c.cta.whatsapp} className="btn btn-line text-forest" />
          </div>
        </div>
        <form ref={form} noValidate onSubmit={onSubmit} className="rounded-[1.75rem] bg-white p-5 md:p-8 lg:col-span-8">
          <div className="grid gap-6 md:grid-cols-2">
            <Field label={r.business_name} name="business_name" autoComplete="organization" value={v.business_name} maxLength={160}
              onChange={(e) => set("business_name", e.target.value)} onBlur={() => blur("business_name")} error={err("business_name")} />
            <Field label={r.mobile} name="mobile" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="05XXXXXXXX" value={v.mobile} maxLength={20}
              className="[&_input]:text-start" onChange={(e) => set("mobile", e.target.value)} onBlur={() => blur("mobile")} error={err("mobile")} />
          </div>

          <fieldset className="mt-7" aria-invalid={!!errors.business_type} aria-describedby={errors.business_type ? "bt-e" : undefined}>
            <legend className="field-label">{r.business_type}</legend>
            <div className="flex flex-wrap gap-2.5">
              {SECTORS.map((s) => (
                <Chip key={s} type="radio" name="business_type" value={s} on={v.business_type === s} onChange={() => setType(s)}>{c.sectors[s]}</Chip>
              ))}
            </div>
            {errors.business_type && <p id="bt-e" className="t-small mt-1.5 font-medium text-danger">{err("business_type")}</p>}
          </fieldset>

          <fieldset className="mt-7" aria-invalid={!!errors.categories} aria-describedby={`cat-h${errors.categories ? " cat-e" : ""}`}>
            <legend className="field-label">{r.categories}</legend>
            <p id="cat-h" className="t-small -mt-1 mb-2.5 text-ink/70">{r.categoriesHint}{product ? ` ${r.preselected}` : ""}</p>
            <div className="flex flex-wrap gap-2.5">
              {shown.map((x) => (
                <Chip key={x} type="checkbox" name="categories" value={x} on={v.categories.includes(x)}
                  onChange={() => set("categories", v.categories.includes(x) ? v.categories.filter((y) => y !== x) : [...v.categories, x])}>
                  {c.categories[x]}
                </Chip>
              ))}
            </div>
            {errors.categories && <p id="cat-e" className="t-small mt-1.5 font-medium text-danger">{err("categories")}</p>}
          </fieldset>

          <div className="mt-7 grid gap-6 md:grid-cols-2">
            <Field as="select" label={r.city} name="city" value={v.city} hint={v.city === "riyadh" ? undefined : r.cityNote}
              onChange={(e) => set("city", (e.target as unknown as HTMLSelectElement).value as City)}>
              {CITIES.map((x) => <option key={x} value={x}>{r.cities[x]}</option>)}
            </Field>
            <Field label={r.quantity} name="quantity" optional={f.optional} hint={r.quantityHint} value={v.quantity} maxLength={200}
              onChange={(e) => set("quantity", e.target.value)} />
          </div>

          <SpamGuard intake={intake} f={f} locale={locale} />
          <Failure f={f} code={intake.failure} />
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <SubmitButton busy={intake.busy} label={r.submit} f={f} className="btn btn-forest min-h-14 sm:min-w-56" />
            <p className="t-small text-ink/70">{r.note} <Link href={`/${locale}/privacy`} target="_blank" className="link font-semibold">{c.privacy}</Link>.</p>
          </div>
        </form>
      </div>
    </section>
  );
}
