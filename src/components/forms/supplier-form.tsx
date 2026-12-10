"use client";
import { useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { CATEGORIES, fieldErrors, supplierSchema, type FieldErrors } from "@/lib/schemas";
import { Consent, Done, errText, Field, FileField, focusInvalid, Stepper, useDraft, useIntake, type F } from "./kit";

const INITIAL = { company_name: "", contact_name: "", phone: "", email: "", categories: [] as string[], brands: "", coverage: "", delivery: "", moq: "", payment_terms: "" };
type Values = typeof INITIAL;
const STEP_FIELDS = [["company_name", "contact_name", "phone", "email"], ["categories", "brands", "coverage", "delivery"], ["moq", "payment_terms", "consent", "file"]];
const stepOf = (k: string) => STEP_FIELDS.findIndex((s) => s.includes(k.split(".")[0]));

export function SupplierForm({ t, f, consentLink, refLabel, home, locale }: { t: Dict["apply"]; f: F; consentLink: string; refLabel: string; home: string; locale: Locale }) {
  const [v, setV, clear] = useDraft<Values>("buyora-supplier", INITIAL);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [done, setDone] = useState<string>();
  const intake = useIntake("/api/suppliers");
  const form = useRef<HTMLFormElement>(null);

  const drop = (k: string) => setErrors(({ [k]: _, ...rest }) => rest);
  const bind = (k: Exclude<keyof Values, "categories">) => ({
    name: k,
    value: v[k],
    error: errText(f, errors[k]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => { const value = e.target.value; setV((c) => ({ ...c, [k]: value })); drop(k); },
  });

  const onSubmit = async () => {
    const payload = { ...v, consent, locale };
    const r = supplierSchema.safeParse(payload);
    const here = Object.fromEntries(Object.entries(r.success ? {} : fieldErrors(r.error)).filter(([k]) => stepOf(k) >= 0 && stepOf(k) <= step));
    setErrors(here);
    const keys = Object.keys(here);
    if (keys.length) {
      setStep(Math.min(...keys.map(stepOf)));
      focusInvalid(form.current);
      return;
    }
    if (step < STEP_FIELDS.length - 1) return setStep(step + 1);
    const res = await intake.submit(payload, files);
    if (res.ref) { clear(); setDone(res.ref); return; }
    if (res.fields) {
      setErrors(res.fields);
      setStep(Math.min(...Object.keys(res.fields).map(stepOf).filter((n) => n >= 0), step));
      focusInvalid(form.current);
    }
  };

  if (done) return <Done title={t.doneTitle} body={t.doneBody.replace("{name}", v.contact_name.trim())} refLabel={refLabel} refCode={done} note={t.doneNote} home={home} locale={locale} />;

  return (
    <Stepper title={t.title} lead={t.lead} steps={t.steps} stepLeads={t.stepLeads} step={step} f={f} submitLabel={f.submitSupplier} intake={intake} locale={locale}
      formRef={form} onBack={() => { intake.setFailure(undefined); setStep(step - 1); }} onSubmit={onSubmit}>
      {step === 0 && (
        <>
          <Field label={t.company} {...bind("company_name")} autoComplete="organization" maxLength={160} />
          <Field label={t.contact} {...bind("contact_name")} autoComplete="name" maxLength={160} />
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label={t.phone} {...bind("phone")} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" maxLength={24} />
            <Field label={t.email} {...bind("email")} type="email" dir="ltr" autoComplete="email" maxLength={254} />
          </div>
        </>
      )}
      {step === 1 && (
        <>
          <fieldset>
            <legend className="field-label">{t.categories}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {CATEGORIES.map((c, i) => (
                <label key={c} className={`flex min-h-13 items-center gap-3 rounded-[4px] border px-4 py-3 font-medium transition-colors ${v.categories.includes(c) ? "border-forest bg-lime/50" : "border-ink/30 bg-white"}`}>
                  <input type="checkbox" className="size-5 accent-forest" checked={v.categories.includes(c)} aria-invalid={i === 0 && !!errors.categories}
                    onChange={(e) => { const on = e.target.checked; setV((cur) => ({ ...cur, categories: on ? [...cur.categories, c] : cur.categories.filter((x) => x !== c) })); drop("categories"); }} />
                  {t.cats[c]}
                </label>
              ))}
            </div>
            {errors.categories && <p role="alert" className="t-small mt-1.5 font-medium text-danger">{errText(f, errors.categories)}</p>}
          </fieldset>
          <Field label={t.brands} hint={t.brandsHint} {...bind("brands")} maxLength={600} />
          <Field label={t.coverage} hint={t.coverageHint} {...bind("coverage")} maxLength={600} />
          <Field as="textarea" label={t.delivery} hint={t.deliveryHint} {...bind("delivery")} maxLength={1000} />
        </>
      )}
      {step === 2 && (
        <>
          <Field label={t.moq} {...bind("moq")} maxLength={600} />
          <Field label={t.terms} hint={t.termsHint} {...bind("payment_terms")} maxLength={600} />
          <FileField label={t.catalogue} hint={t.catalogueHint} f={f} files={files} setFiles={setFiles} error={errors.file} setError={(k) => (k ? setErrors((c) => ({ ...c, file: k })) : drop("file"))} />
          <Consent checked={consent} set={(b) => { setConsent(b); drop("consent"); }} text={t.consent} linkText={consentLink} locale={locale} error={errText(f, errors.consent)} />
        </>
      )}
    </Stepper>
  );
}
