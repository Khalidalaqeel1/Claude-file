"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/locale";
import { contactQuickSchema, fieldErrors, quickJoinSchema, supplierQuickSchema, type FieldErrors } from "@/lib/schemas";
import { WHATSAPP_NUMBER } from "@/lib/site";
import { Symbol } from "../logo";
import { errText, Failure, Field, focusInvalid, SpamGuard, SubmitButton, useIntake, type F } from "./kit";

/**
 * One short form for every public request: a few fields, a submit button that
 * saves to the dashboard, and WhatsApp underneath for anyone who prefers to talk.
 */

type FieldDef = { name: string; label: [string, string]; type?: "tel" | "number" | "textarea"; auto?: string; max: number };
type Kind = "cafe" | "supplier" | "contact";

const NAME: FieldDef = { name: "contact_name", label: ["Name", "الاسم"], auto: "name", max: 160 };
const MOBILE: FieldDef = { name: "mobile", label: ["Mobile number", "رقم الجوال"], type: "tel", max: 20 };

const FORMS: Record<Kind, {
  endpoint: string; schema: typeof quickJoinSchema | typeof supplierQuickSchema | typeof contactQuickSchema; fields: FieldDef[];
  title: [string, string]; lead: [string, string]; hello: [string, string];
}> = {
  cafe: {
    endpoint: "/api/join",
    schema: quickJoinSchema,
    fields: [NAME, MOBILE, { name: "cafe_name", label: ["Café name", "اسم المقهى"], auto: "organization", max: 160 }, { name: "branches", label: ["Number of branches", "عدد الفروع"], type: "number", max: 4 }],
    title: ["Join BUYORA", "انضم إلى بايورا"],
    lead: ["Four details, and we'll be in touch within a working day.", "أربع معلومات فقط، ونتواصل معك خلال يوم عمل."],
    hello: ["Hello BUYORA, I'd like to know more about joining.", "مرحباً بايورا، أرغب بمعرفة المزيد عن الانضمام."],
  },
  supplier: {
    endpoint: "/api/suppliers/quick",
    schema: supplierQuickSchema,
    fields: [NAME, MOBILE, { name: "company_name", label: ["Company name", "اسم الشركة"], auto: "organization", max: 160 }, { name: "brands", label: ["What do you supply?", "ماذا تورّدون؟"], max: 600 }],
    title: ["Become a supplier", "كن مورّداً"],
    lead: ["Tell us who you are and what you supply. We'll call you back.", "عرّفنا بشركتك وما تورّده، ونعاود الاتصال بك."],
    hello: ["Hello BUYORA, I'm a supplier and would like to work with you.", "مرحباً بايورا، أنا مورّد وأرغب بالتعاون معكم."],
  },
  contact: {
    endpoint: "/api/contact/quick",
    schema: contactQuickSchema,
    fields: [{ ...NAME, name: "name" }, MOBILE, { name: "message", label: ["Your message", "رسالتك"], type: "textarea", max: 4000 }],
    title: ["Contact us", "تواصل معنا"],
    lead: ["Leave your number and message, and we'll get back to you.", "اترك رقمك ورسالتك، ونرد عليك."],
    hello: ["Hello BUYORA, I have a question.", "مرحباً بايورا، عندي استفسار."],
  },
};

const UI = {
  submit: ["Submit request", "تقديم الطلب"],
  or: ["or", "أو"],
  whatsapp: ["Contact us on WhatsApp", "تواصل معنا على واتساب"],
  note: ["By submitting you agree to the", "بتقديم الطلب توافق على"],
  privacy: ["privacy notice", "إشعار الخصوصية"],
  doneTitle: ["We have your request", "وصلنا طلبك"],
  doneBody: ["Thank you {name}, we'll be in touch soon.", "شكراً {name}، سنتواصل معك قريباً."],
  ref: ["Request number", "رقم الطلب"],
  home: ["Back to home", "العودة للرئيسية"],
  helloRef: ["Hello BUYORA, I sent a request. Reference: {ref}", "مرحباً بايورا، أرسلت طلباً. رقم الطلب: {ref}"],
} as const;

const waLink = (text: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

export function WhatsAppButton({ text, label, className = "" }: { text: string; label: string; className?: string }) {
  return (
    <a href={waLink(text)} target="_blank" rel="noopener" className={`btn bg-[#25D366] text-forest hover:bg-[#4be083] ${className}`}>
      <MessageCircle size={18} aria-hidden="true" />{label}
    </a>
  );
}

export function QuickForm({ kind, locale, f, bare = false }: { kind: Kind; locale: Locale; f: F; bare?: boolean }) {
  const cfg = FORMS[kind];
  const i = locale === "ar" ? 1 : 0;
  const ui = (k: keyof typeof UI) => UI[k][i];
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(cfg.fields.map((x) => [x.name, ""])));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState<string>();
  const intake = useIntake(cfg.endpoint);
  const form = useRef<HTMLFormElement>(null);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setV((c) => ({ ...c, [k]: value }));
    setErrors(({ [k]: _, ...rest }) => rest);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (intake.busy) return;
    const payload = { ...v, locale };
    const r = cfg.schema.safeParse(payload);
    if (!r.success) { setErrors(fieldErrors(r.error)); return focusInvalid(form.current); }
    const res = await intake.submit(payload);
    if (res.ref) return setDone(res.ref);
    if (res.fields) { setErrors(res.fields); focusInvalid(form.current); }
  };

  const name = (v.contact_name ?? v.name ?? "").trim();

  if (done)
    return (
      <section className="bg-forest text-white">
        <div className="wrap grid min-h-[calc(100dvh-4.5rem)] content-center py-20">
          <div className="max-w-[40rem]">
            <Symbol className="size-20" accent="var(--color-lime)" />
            <h1 className="t-1 mt-8">{ui("doneTitle")}</h1>
            <p className="t-lead mt-5 text-white/85">{ui("doneBody").replace("{name}", name)}</p>
            <p className="t-body mt-6">{ui("ref")}: <strong dir="ltr" className="num text-lime">{done}</strong></p>
            <div className="mt-9 flex flex-col items-start gap-4">
              <WhatsAppButton text={ui("helloRef").replace("{ref}", done)} label={ui("whatsapp")} />
              <Link href={`/${locale}`} className="link t-body">{ui("home")}</Link>
            </div>
          </div>
        </div>
      </section>
    );

  const body = (
    <form ref={form} noValidate onSubmit={onSubmit} className="max-w-[36rem]">
      <div className="space-y-6">
        {cfg.fields.map((x) => (
          <Field key={x.name} label={x.label[i]} name={x.name} value={v[x.name]} onChange={set(x.name)} error={errText(f, errors[x.name])} maxLength={x.max}
            autoComplete={x.type === "tel" ? "tel" : x.auto}
            {...(x.type === "tel" ? { type: "tel", inputMode: "tel" as const, dir: "ltr", placeholder: "05XXXXXXXX" } : {})}
            {...(x.type === "number" ? { inputMode: "numeric" as const, className: "max-w-[12rem]" } : {})}
            {...(x.type === "textarea" ? { as: "textarea" as const, rows: 5 } : {})} />
        ))}
      </div>
      <SpamGuard intake={intake} f={f} locale={locale} />
      <Failure f={f} code={intake.failure} />
      <p className="t-small mt-8 text-ink/70">
        {ui("note")} <Link href={`/${locale}/privacy`} target="_blank" className="link">{ui("privacy")}</Link>.
      </p>
      <div className="mt-4 flex max-w-[22rem] flex-col items-stretch gap-3">
        <SubmitButton busy={intake.busy} label={ui("submit")} f={f} />
        <p className="t-small text-center text-ink/60">{ui("or")}</p>
        <WhatsAppButton text={cfg.hello[i]} label={ui("whatsapp")} />
      </div>
    </form>
  );

  if (bare) return body;

  return (
    <div className="grid lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[minmax(19rem,34%)_1fr]">
      <aside className="bg-forest text-white">
        <div className="px-[clamp(1.25rem,4vw,3rem)] py-10 lg:sticky lg:top-[4.5rem] lg:py-16">
          <h1 className="t-1">{cfg.title[i]}</h1>
          <p className="t-lead mt-4 text-white/80">{cfg.lead[i]}</p>
        </div>
      </aside>
      <div className="px-[clamp(1.25rem,5vw,5.5rem)] py-[clamp(2.25rem,5vw,4.5rem)]">{body}</div>
    </div>
  );
}
