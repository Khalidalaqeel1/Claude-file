"use client";
import { useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import { fmtNumber, fmtSar, type Locale } from "@/lib/locale";
import { toNumber } from "@/lib/calc";
import { cafeSchema, CITIES, fieldErrors, PRODUCTS, PRODUCT_UNITS, type FieldErrors, type Product } from "@/lib/schemas";
import { Consent, Done, errText, Field, FileField, focusInvalid, Stepper, useDraft, useIntake, type F } from "./kit";

type Req = { on: boolean; brand: string; monthly_qty: string; unit: string };
type Values = {
  cafe_name: string; contact_name: string; mobile: string; email: string; city: string; branches: string; monthly_spend: string; current_supplier: string;
} & Record<Product, Req>;

const INITIAL: Values = {
  cafe_name: "", contact_name: "", mobile: "", email: "", city: "", branches: "", monthly_spend: "", current_supplier: "",
  coffee_beans: { on: true, brand: "", monthly_qty: "", unit: "kg" },
  cups: { on: true, brand: "", monthly_qty: "", unit: "piece" },
  dairy: { on: false, brand: "", monthly_qty: "", unit: "litre" },
  sweets_bakery: { on: false, brand: "", monthly_qty: "", unit: "piece" },
};
const STEP_FIELDS = [["cafe_name", "contact_name", "mobile", "email", "city"], ["file", "branches", "monthly_spend", "current_supplier"], ["requirements"], ["consent"]];
const stepOf = (key: string) => STEP_FIELDS.findIndex((s) => s.some((x) => key === x || key.startsWith(x + ".")));

export function CafeForm({ t, f, home, locale }: { t: Dict["join"]; f: F; home: string; locale: Locale }) {
  const [v, setV, clear] = useDraft<Values>("buyora-cafe", INITIAL);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [done, setDone] = useState<string>();
  const intake = useIntake("/api/cafes");
  const form = useRef<HTMLFormElement>(null);

  const used = PRODUCTS.filter((p) => v[p].on);
  const payload = () => {
    const { coffee_beans, cups, dairy, sweets_bakery, ...base } = v;
    const all = { coffee_beans, cups, dairy, sweets_bakery };
    return { ...base, requirements: used.map((p) => ({ product: p, brand: all[p].brand, monthly_qty: all[p].monthly_qty, unit: all[p].unit })), consent, locale };
  };
  const drop = (k: string) => setErrors(({ [k]: _, ...rest }) => rest);
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => { const value = e.target.value; setV((c) => ({ ...c, [k]: value })); drop(k); };
  const setReq = (p: Product, patch: Partial<Req>) => { setV((c) => ({ ...c, [p]: { ...c[p], ...patch } })); setErrors({}); };
  const err = (k: string) => errText(f, errors[k]);
  const go = (n: number) => { intake.setFailure(undefined); setStep(n); };

  const onSubmit = async () => {
    const r = cafeSchema.safeParse(payload());
    const all = r.success ? {} : fieldErrors(r.error);
    const here = Object.fromEntries(Object.entries(all).filter(([k]) => stepOf(k) <= step && stepOf(k) >= 0));
    const keys = Object.keys(here);
    setErrors(here);
    if (keys.length) {
      const target = Math.min(...keys.map(stepOf));
      if (target !== step) go(target);
      focusInvalid(form.current);
      return;
    }
    if (step < STEP_FIELDS.length - 1) return go(step + 1);
    const res = await intake.submit(payload(), files);
    if (res.ref) { clear(); setDone(res.ref); return; }
    if (res.fields) {
      setErrors(res.fields);
      const target = Math.min(...Object.keys(res.fields).map(stepOf).filter((n) => n >= 0), step);
      if (target !== step) setStep(target);
      focusInvalid(form.current);
    }
  };

  if (done)
    return (
      <Done title={t.doneTitle} body={t.doneBody.replace("{name}", v.contact_name.trim())} refLabel={t.doneRef} refCode={done} note={t.doneNote} home={home} locale={locale}>
        <h2 className="t-3 border-b border-white/25 pb-4">{t.doneNextTitle}</h2>
        <ol>
          {t.doneNext.map((x, i) => (
            <li key={x} className="t-body flex gap-4 border-b border-white/25 py-4 text-white/85"><span className="num font-semibold text-lime">{i + 1}</span>{x}</li>
          ))}
        </ol>
      </Done>
    );

  const row = (label: string, value: string, s: number, ltr = false) => (
    <div className="grid gap-x-6 gap-y-0.5 border-b border-ink/15 py-3 sm:grid-cols-[13rem_1fr_auto] sm:items-baseline">
      <dt className="t-small text-ink/70">{label}</dt>
      <dd className="t-body font-medium break-words">{ltr ? <bdi dir="ltr">{value}</bdi> : value || f.none}</dd>
      <dd><button type="button" className="link t-small" onClick={() => go(s)} aria-label={`${f.edit}: ${label}`}>{f.edit}</button></dd>
    </div>
  );

  return (
    <Stepper title={t.title} lead={t.lead} steps={t.steps} stepLeads={t.stepLeads} step={step} f={f} submitLabel={f.submit} intake={intake} locale={locale}
      formRef={form} onBack={() => go(step - 1)} onSubmit={onSubmit}>
      {step === 0 && (
        <>
          <Field label={t.cafeName} name="cafe_name" value={v.cafe_name} onChange={set("cafe_name")} error={err("cafe_name")} autoComplete="organization" maxLength={160} />
          <Field label={t.contactName} name="contact_name" value={v.contact_name} onChange={set("contact_name")} error={err("contact_name")} autoComplete="name" maxLength={160} />
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label={t.mobile} name="mobile" value={v.mobile} onChange={set("mobile")} error={err("mobile")} type="tel" inputMode="tel" dir="ltr" placeholder="05XXXXXXXX" autoComplete="tel" maxLength={20} />
            <Field label={t.email} name="email" value={v.email} onChange={set("email")} error={err("email")} type="email" dir="ltr" autoComplete="email" maxLength={254} />
          </div>
          <Field as="select" label={t.city} name="city" value={v.city} onChange={set("city")} error={err("city")} hint={v.city && v.city !== "riyadh" ? t.cityNote : undefined}>
            <option value="" disabled>{f.select}</option>
            {CITIES.map((c) => <option key={c} value={c}>{t.cities[c]}</option>)}
          </Field>
        </>
      )}
      {step === 1 && (
        <>
          <FileField label={t.invoice} hint={t.invoiceHint} f={f} files={files} setFiles={setFiles} error={errors.file} setError={(k) => (k ? setErrors((c) => ({ ...c, file: k })) : drop("file"))} />
          <Field label={t.branches} name="branches" value={v.branches} onChange={set("branches")} error={err("branches")} inputMode="numeric" className="max-w-[14rem]" maxLength={5} />
          <Field label={t.spend} name="monthly_spend" value={v.monthly_spend} onChange={set("monthly_spend")} error={err("monthly_spend")} hint={t.spendHint} inputMode="decimal" maxLength={14} />
          <Field label={t.supplier} name="current_supplier" value={v.current_supplier} onChange={set("current_supplier")} error={err("current_supplier")} hint={t.supplierHint} maxLength={300} />
        </>
      )}
      {step === 2 && (
        <>
          {PRODUCTS.map((p) => {
            const i = used.indexOf(p);
            return (
              <fieldset key={p} className="border-t-2 border-forest pt-5 pb-3">
                <legend className="sr-only">{t.products[p]}</legend>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="t-3" aria-hidden="true">{t.products[p]}</p>
                  <label className="t-small flex min-h-11 items-center gap-2.5 font-medium">
                    <input type="checkbox" className="size-5 accent-forest" checked={v[p].on} onChange={(e) => setReq(p, { on: e.target.checked })} />{t.buys}
                  </label>
                </div>
                {v[p].on && (
                  <div className="mt-4 grid gap-5 sm:grid-cols-[1.6fr_1fr_1fr]">
                    <Field label={t.brand[p]} name={`${p}_brand`} value={v[p].brand} onChange={(e) => setReq(p, { brand: e.target.value })} error={err(`requirements.${i}.brand`)} maxLength={120} />
                    <Field label={t.qty} name={`${p}_qty`} value={v[p].monthly_qty} onChange={(e) => setReq(p, { monthly_qty: e.target.value })} error={err(`requirements.${i}.monthly_qty`)} inputMode="decimal" maxLength={12} />
                    <Field as="select" label={t.unit} name={`${p}_unit`} value={v[p].unit} onChange={(e) => setReq(p, { unit: e.target.value })} error={err(`requirements.${i}.unit`)}>
                      {PRODUCT_UNITS[p].map((u) => <option key={u} value={u}>{t.units[u]}</option>)}
                    </Field>
                  </div>
                )}
              </fieldset>
            );
          })}
          {errors.requirements && <p role="alert" className="t-body font-medium text-danger">{err("requirements")}</p>}
        </>
      )}
      {step === 3 && (
        <>
          <div>
            <h3 className="t-3">{t.review}</h3>
            <dl className="mt-3 border-t border-ink/15">
              {row(t.cafeName, v.cafe_name, 0)}
              {row(t.contactName, v.contact_name, 0)}
              {row(t.mobile, v.mobile, 0, true)}
              {row(t.email, v.email, 0, true)}
              {row(t.city, v.city ? t.cities[v.city as keyof typeof t.cities] : "", 0)}
              {row(t.invoice, files.map((x) => x.name).join(locale === "ar" ? "، " : ", "), 1)}
              {row(t.branches, v.branches, 1)}
              {row(t.spend, fmtSar(toNumber(v.monthly_spend) || 0, locale), 1)}
              {row(t.supplier, v.current_supplier, 1)}
              {used.map((p) => <div key={p}>{row(t.products[p], `${v[p].brand}، ${fmtNumber(toNumber(v[p].monthly_qty) || 0, locale, 2)} ${t.units[v[p].unit as keyof typeof t.units]}`.replace("،", locale === "ar" ? "،" : ","), 2)}</div>)}
            </dl>
          </div>
          <Consent checked={consent} set={(b) => { setConsent(b); drop("consent"); }} text={t.consent} linkText={t.consentLink} locale={locale} error={err("consent")} />
        </>
      )}
    </Stepper>
  );
}
