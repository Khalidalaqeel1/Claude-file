"use client";
import { Languages, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { login, logout, saveResource, setLanguage, type SaveState } from "@/app/admin/actions";
import { pick, type L } from "@/lib/admin/i18n";
import type { FieldDef } from "@/lib/admin/resources";
import type { Locale } from "@/lib/locale";
import { Logo } from "../logo";

const NAV: [string, L][] = [
  ["", ["Overview", "نظرة عامة"]],
  ["/pipeline", ["Pipeline", "مسار العملاء"]],
  ["/cafes", ["Cafés", "المقاهي"]],
  ["/suppliers", ["Suppliers", "الموردون"]],
  ["/demand", ["Demand", "الطلب"]],
  ["/quotations", ["Quotations", "عروض الأسعار"]],
  ["/agreements", ["Agreements", "الاتفاقيات"]],
  ["/orders", ["Confirmed orders", "الطلبات المؤكدة"]],
  ["/commissions", ["Commissions", "العمولات"]],
  ["/messages", ["Messages", "الرسائل"]],
];

export function Shell({ locale, email, children }: { locale: Locale; email: string; children: React.ReactNode }) {
  const t = pick(locale);
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="bg-forest text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/admin" aria-label="BUYORA"><Logo accent="var(--color-lime)" className="text-[1.4rem]" /></Link>
          <button type="button" className="grid size-11 place-items-center lg:hidden" aria-expanded={open} aria-label={t(["Menu", "القائمة"])} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
        <div className={`${open ? "flex" : "hidden"} flex-1 flex-col overflow-y-auto lg:flex`}>
          <nav className="flex-1 px-3 py-2">
            {NAV.map(([href, l]) => {
              const on = href ? path.startsWith(`/admin${href}`) : path === "/admin";
              return (
                <Link key={href} href={`/admin${href}`} aria-current={on ? "page" : undefined}
                  className={`block rounded-[4px] px-3 py-2.5 text-[0.9375rem] font-medium transition-colors ${on ? "bg-lime text-forest" : "text-white/80 hover:bg-forest-3 hover:text-white"}`}>{t(l)}</Link>
              );
            })}
          </nav>
          <div className="border-t border-white/15 p-3 text-sm">
            <p className="truncate px-3 py-2 text-white/70" dir="ltr">{email}</p>
            <form action={setLanguage}>
              <button name="locale" value={locale === "ar" ? "en" : "ar"} className="flex min-h-11 w-full items-center gap-2.5 px-3 text-white/80 hover:text-lime"><Languages size={17} />{locale === "ar" ? "English" : "العربية"}</button>
            </form>
            <form action={logout}>
              <button className="flex min-h-11 w-full items-center gap-2.5 px-3 text-white/80 hover:text-lime"><LogOut size={17} className="rtl:-scale-x-100" />{t(["Sign out", "تسجيل الخروج"])}</button>
            </form>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-5 py-8 md:px-9 md:py-10">{children}</main>
    </div>
  );
}

export function LoginForm({ locale }: { locale: Locale }) {
  const t = pick(locale);
  const [error, action, pending] = useActionState(login, null);
  const msg: Record<string, L> = {
    invalid: ["The email or password is incorrect.", "البريد أو كلمة المرور غير صحيحة."],
    rate: ["Too many attempts. Try again in 15 minutes.", "محاولات كثيرة. حاول بعد 15 دقيقة."],
    unavailable: ["Sign-in is not available. Check the server configuration.", "تسجيل الدخول غير متاح. تحقق من إعدادات الخادم."],
  };
  return (
    <form action={action} className="mt-8 space-y-5">
      <div>
        <label className="field-label" htmlFor="email">{t(["Email", "البريد الإلكتروني"])}</label>
        <input id="email" name="email" type="email" dir="ltr" autoComplete="username" required className="field" />
      </div>
      <div>
        <label className="field-label" htmlFor="password">{t(["Password", "كلمة المرور"])}</label>
        <input id="password" name="password" type="password" dir="ltr" autoComplete="current-password" required className="field" />
      </div>
      {error && <p role="alert" className="t-small font-medium text-danger">{t(msg[error] ?? msg.invalid)}</p>}
      <button className="btn btn-forest w-full" disabled={pending} aria-busy={pending}>{pending ? t(["Signing in", "جارٍ الدخول"]) : t(["Sign in", "تسجيل الدخول"])}</button>
    </form>
  );
}

export function ResourceForm({ k, id, fields, refs, values, locale, enumLabels }: {
  k: string; id: string | null; fields: FieldDef[]; refs: Record<string, { id: string; name: string }[]>; values: Record<string, unknown>; locale: Locale; enumLabels: Record<string, string>;
}) {
  const t = pick(locale);
  const [state, action, pending] = useActionState<SaveState, FormData>(saveResource.bind(null, k, id), null);
  // Controlled, because React resets uncontrolled fields after an action that returned errors.
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, String(values[f.name] ?? (f.name === "status" ? f.options![0] : ""))])));
  return (
    <form action={action} noValidate className="mb-10 border border-ink/20 bg-white p-6">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map((f) => {
          const bad = state?.errors?.[f.name];
          const p = {
            id: `f-${f.name}`, name: f.name, className: "field field-sm", value: v[f.name], "aria-invalid": !!bad,
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { const value = e.target.value; setV((c) => ({ ...c, [f.name]: value })); },
          };
          const opts = f.type === "select" ? f.options!.map((o) => ({ id: o, name: enumLabels[o] ?? o })) : f.type === "ref" ? refs[f.ref!] : null;
          return (
            <div key={f.name} className={f.type === "area" ? "sm:col-span-2 xl:col-span-3" : ""}>
              <label htmlFor={p.id} className="field-label !text-sm">{t(f.label)}{!f.required && <span className="font-normal text-ink/60"> ({t(["optional", "اختياري"])})</span>}</label>
              {opts ? (
                <select {...p}><option value="">{t(["Select", "اختر"])}</option>{opts.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
              ) : f.type === "area" ? <textarea {...p} className="field field-sm !min-h-20" maxLength={2000} />
              : <input {...p} type={f.type === "date" ? "date" : "text"} inputMode={f.type === "number" ? "decimal" : undefined} maxLength={300} />}
              {bad && <p className="t-small mt-1 text-danger">{t(["Check this value.", "تحقق من هذه القيمة."])}</p>}
            </div>
          );
        })}
      </div>
      {state?.failed && <p role="alert" className="t-small mt-4 font-medium text-danger">{t(["Could not save. Please try again.", "تعذر الحفظ. حاول مجدداً."])}</p>}
      <div className="mt-6 flex gap-3">
        <button className="btn btn-sm btn-forest" disabled={pending}>{t(["Save", "حفظ"])}</button>
        <Link href={`/admin/${k}`} className="btn btn-sm btn-line">{t(["Cancel", "إلغاء"])}</Link>
      </div>
    </form>
  );
}

/** Two-step confirmation for destructive actions. */
export function ConfirmButton({ label, confirm, cancel, warn }: { label: string; confirm: string; cancel: string; warn?: string }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  if (!armed) return <button type="button" className="link t-small text-danger" onClick={() => setArmed(true)}>{label}</button>;
  return (
    <span className="t-small inline-flex flex-wrap items-center gap-x-4 gap-y-2">
      {warn && <span>{warn}</span>}
      <button type="submit" disabled={pending} className="link font-semibold text-danger">{confirm}</button>
      <button type="button" className="link" onClick={() => setArmed(false)}>{cancel}</button>
    </span>
  );
}

export function AutoSelect({ name, value, options, label }: { name: string; value: string; options: { id: string; name: string }[]; label: string }) {
  return (
    <select key={value} name={name} aria-label={label} defaultValue={value} className="field field-sm" onChange={(e) => e.currentTarget.form?.requestSubmit()}>
      {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  );
}
