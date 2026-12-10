"use client";
import { Languages, LogOut, Menu, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { addCustomer, createOrder, login, logout, setLanguage, type OrderState } from "@/app/admin/actions";
import { label, pick, type L } from "@/lib/admin/i18n";
import type { Locale } from "@/lib/locale";
import { CATEGORIES, CITIES, SECTORS, UNITS, type Category, type Unit } from "@/lib/schemas";
import { Logo } from "../logo";

const NAV: [string, L][] = [
  ["", ["Overview", "نظرة عامة"]],
  ["/customers", ["Customers & requests", "العملاء والطلبات الواردة"]],
  ["/orders", ["Confirmed orders", "الطلبات المؤكدة"]],
  ["/replenishment", ["Replenishment", "متابعة إعادة التوريد"]],
  ["/settings", ["Settings", "الإعدادات"]],
];

export function Shell({ locale, email, children }: { locale: Locale; email: string; children: React.ReactNode }) {
  const t = pick(locale);
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 z-30 bg-forest text-white lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/admin" aria-label="BUYORA"><Logo accent="var(--color-lime)" className="text-[1.4rem]" /></Link>
          <button type="button" className="grid size-11 place-items-center lg:hidden" aria-expanded={open} aria-label={t(["Menu", "القائمة"])} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
        <div className={`${open ? "flex" : "hidden"} max-h-[calc(100dvh-4.75rem)] flex-1 flex-col overflow-y-auto lg:flex lg:max-h-none`}>
          <nav className="flex-1 px-3 py-2">
            {NAV.map(([href, l]) => {
              const on = href ? path.startsWith(`/admin${href}`) : path === "/admin";
              return (
                <Link key={href} href={`/admin${href}`} aria-current={on ? "page" : undefined}
                  className={`block rounded-[4px] px-3 py-3 text-[0.9375rem] font-medium transition-colors ${on ? "bg-lime text-forest" : "text-white/80 hover:bg-forest-3 hover:text-white"}`}>{t(l)}</Link>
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
      <main id="main" className="min-w-0 px-4 py-7 md:px-9 md:py-10">{children}</main>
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

/** Two-step confirmation for destructive actions. */
export function ConfirmButton({ label: text, confirm, cancel, warn }: { label: string; confirm: string; cancel: string; warn?: string }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  if (!armed) return <button type="button" className="link t-small text-danger" onClick={() => setArmed(true)}>{text}</button>;
  return (
    <span className="t-small inline-flex flex-wrap items-center gap-x-4 gap-y-2">
      {warn && <span>{warn}</span>}
      <button type="submit" disabled={pending} className="link font-semibold text-danger">{confirm}</button>
      <button type="button" className="link" onClick={() => setArmed(false)}>{cancel}</button>
    </span>
  );
}

export function AutoSelect({ name, value, options, label: aria }: { name: string; value: string; options: { id: string; name: string }[]; label: string }) {
  return (
    <select key={value} name={name} aria-label={aria} defaultValue={value} className="field field-sm" onChange={(e) => e.currentTarget.form?.requestSubmit()}>
      {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  );
}

export function AddCustomer({ locale }: { locale: Locale }) {
  const t = pick(locale);
  const [error, action, pending] = useActionState(addCustomer, null);
  return (
    <details className="mb-6 rounded-[4px] border border-ink/15 bg-white">
      <summary className="flex min-h-12 items-center gap-2 px-4 font-semibold"><Plus size={18} />{t(["Add a customer", "إضافة عميل"])}</summary>
      <form action={action} className="grid gap-4 border-t border-ink/10 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block"><span className="field-label !text-sm">{t(["Business name", "اسم المنشأة"])}</span><input name="business_name" className="field field-sm" maxLength={160} /></label>
        <label className="block"><span className="field-label !text-sm">{t(["Mobile", "الجوال"])}</span><input name="phone" required inputMode="tel" dir="ltr" className="field field-sm" aria-invalid={error === "phone"} /></label>
        <label className="block"><span className="field-label !text-sm">{t(["Business type", "نوع النشاط"])}</span>
          <select name="business_type" className="field field-sm"><option value="">—</option>{SECTORS.map((s) => <option key={s} value={s}>{label(locale, s)}</option>)}</select></label>
        <label className="block"><span className="field-label !text-sm">{t(["City", "المدينة"])}</span>
          <select name="city" className="field field-sm" defaultValue="riyadh">{CITIES.map((s) => <option key={s} value={s}>{label(locale, s)}</option>)}</select></label>
        {error === "phone" && <p role="alert" className="t-small text-danger sm:col-span-2 lg:col-span-4">{t(["Enter a valid mobile number.", "اكتب رقم جوال صحيح."])}</p>}
        <div><button className="btn btn-sm btn-forest" disabled={pending}>{t(["Save", "حفظ"])}</button></div>
      </form>
    </details>
  );
}

type Item = { category: Category; product_name: string; quantity: string; unit: Unit };
const blank = (): Item => ({ category: "eggs", product_name: "", quantity: "", unit: "tray" });

/** Records an order the customer has confirmed: items with quantity and unit, delivery date and SAR total. */
export function OrderBuilder({ customerId, locale, suggestions }: { customerId: string; locale: Locale; suggestions: string[] }) {
  const t = pick(locale);
  const [items, setItems] = useState<Item[]>([blank()]);
  const [state, action, pending] = useActionState<OrderState, FormData>(createOrder.bind(null, customerId), null);
  const set = (i: number, p: Partial<Item>) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const valid = items.filter((x) => x.product_name.trim() && Number(x.quantity) > 0);
  const errors: Record<string, L> = {
    items: ["Add at least one item with a name and quantity.", "أضف صنفًا واحدًا على الأقل باسم وكمية."],
    total: ["Enter the order total in SAR.", "اكتب إجمالي الطلب بالريال."],
    invalid: ["Could not save. Please try again.", "تعذر الحفظ. حاول مجددًا."],
  };
  return (
    <details className="rounded-[4px] border border-ink/15 bg-white">
      <summary className="flex min-h-12 items-center gap-2 px-4 font-semibold"><Plus size={18} />{t(["Record a confirmed order", "تسجيل طلب مؤكد"])}</summary>
      <form action={action} className="border-t border-ink/10 p-4">
        <input type="hidden" name="items" value={JSON.stringify(valid.map((x) => ({ ...x, quantity: Number(x.quantity) })))} />
        <datalist id="product-names">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
        <div className="space-y-3">
          {items.map((x, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-[4px] bg-paper p-3 md:grid-cols-[9rem_1fr_7rem_8rem_auto] md:items-end">
              <label><span className="t-small text-ink/70">{t(["Category", "الفئة"])}</span>
                <select className="field field-sm" value={x.category} onChange={(e) => set(i, { category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c} value={c}>{label(locale, c)}</option>)}</select></label>
              <label className="col-span-2 md:col-span-1 max-md:order-first"><span className="t-small text-ink/70">{t(["Item", "الصنف"])}</span>
                <input className="field field-sm" list="product-names" value={x.product_name} maxLength={120} onChange={(e) => set(i, { product_name: e.target.value })} /></label>
              <label><span className="t-small text-ink/70">{t(["Quantity", "الكمية"])}</span>
                <input className="field field-sm" inputMode="decimal" dir="ltr" value={x.quantity} onChange={(e) => set(i, { quantity: e.target.value.replace(/[^\d.]/g, "") })} /></label>
              <label><span className="t-small text-ink/70">{t(["Unit", "الوحدة"])}</span>
                <select className="field field-sm" value={x.unit} onChange={(e) => set(i, { unit: e.target.value as Unit })}>{UNITS.map((u) => <option key={u} value={u}>{label(locale, u)}</option>)}</select></label>
              <button type="button" aria-label={t(["Remove item", "حذف الصنف"])} disabled={items.length === 1} className="grid size-11 place-items-center text-danger disabled:opacity-30" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-sm btn-line mt-3" onClick={() => setItems((xs) => [...xs, blank()])}><Plus size={16} />{t(["Add item", "إضافة صنف"])}</button>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <label><span className="field-label !text-sm">{t(["Delivery date", "تاريخ التوصيل"])}</span><input type="date" name="delivery_date" className="field field-sm" /></label>
          <label><span className="field-label !text-sm">{t(["Total (SAR)", "الإجمالي (ر.س)"])}</span><input name="total_sar" required inputMode="decimal" dir="ltr" className="field field-sm" /></label>
          <label><span className="field-label !text-sm">{t(["Notes", "ملاحظات"])}</span><input name="notes" maxLength={2000} className="field field-sm" /></label>
        </div>
        {state?.error && <p role="alert" className="t-small mt-3 font-medium text-danger">{t(errors[state.error] ?? errors.invalid)}</p>}
        <button className="btn btn-sm btn-forest mt-5" disabled={pending}>{t(["Save confirmed order", "حفظ الطلب المؤكد"])}</button>
      </form>
    </details>
  );
}
