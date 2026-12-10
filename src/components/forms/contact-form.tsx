"use client";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/locale";
import { contactSchema, fieldErrors, type FieldErrors } from "@/lib/schemas";
import { Consent, errText, Failure, Field, focusInvalid, SpamGuard, SubmitButton, useIntake, type F } from "./kit";

const INITIAL = { name: "", email: "", phone: "", topic: "", message: "" };

export function ContactForm({ t, f, consentLink, locale }: { t: Dict["contact"]; f: F; consentLink: string; locale: Locale }) {
  const [v, setV] = useState(INITIAL);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState(false);
  const intake = useIntake("/api/contact");
  const form = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (done) doneRef.current?.focus(); }, [done]);

  const bind = (k: keyof typeof INITIAL) => ({
    name: k,
    value: v[k],
    error: errText(f, errors[k]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => { const value = e.target.value; setV((c) => ({ ...c, [k]: value })); setErrors(({ [k]: _, ...rest }) => rest); },
  });
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (intake.busy) return;
    const payload = { ...v, consent, locale };
    const r = contactSchema.safeParse(payload);
    const bad = r.success ? {} : fieldErrors(r.error);
    setErrors(bad);
    if (Object.keys(bad).length) return focusInvalid(form.current);
    const res = await intake.submit(payload);
    if (res.ref) setDone(true);
    else if (res.fields) { setErrors(res.fields); focusInvalid(form.current); }
  };

  if (done)
    return (
      <div className="border-t-2 border-forest pt-8">
        <h2 ref={doneRef} tabIndex={-1} className="t-2 outline-none">{t.doneTitle}</h2>
        <p className="t-lead mt-3 text-ink/75">{t.doneBody}</p>
      </div>
    );
  return (
    <form ref={form} noValidate onSubmit={onSubmit} className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label={t.name} {...bind("name")} autoComplete="name" maxLength={160} />
        <Field label={t.email} {...bind("email")} type="email" dir="ltr" autoComplete="email" maxLength={254} />
        <Field label={t.phone} optional={f.optional} {...bind("phone")} type="tel" dir="ltr" autoComplete="tel" maxLength={24} />
        <Field as="select" label={t.topic} {...bind("topic")}>
          <option value="" disabled>{f.select}</option>
          {(Object.keys(t.topics) as (keyof typeof t.topics)[]).map((k) => <option key={k} value={k}>{t.topics[k]}</option>)}
        </Field>
      </div>
      <Field as="textarea" label={t.message} {...bind("message")} maxLength={4000} />
      <Consent checked={consent} set={(b) => { setConsent(b); setErrors(({ consent: _, ...rest }) => rest); }} text={t.consent} linkText={consentLink} locale={locale} error={errText(f, errors.consent)} />
      <SpamGuard intake={intake} f={f} locale={locale} />
      <Failure f={f} code={intake.failure} />
      <SubmitButton busy={intake.busy} label={t.send} f={f} />
    </form>
  );
}
