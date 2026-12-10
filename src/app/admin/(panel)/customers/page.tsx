import Link from "next/link";
import { Empty, Head, Phone, Tag } from "@/components/admin/parts";
import { AddCustomer } from "@/components/admin/ui";
import { label, pick } from "@/lib/admin/i18n";
import { latinDigits } from "@/lib/calc";
import { fmtDate } from "@/lib/locale";
import { nameKey, openInquiry, sharedPhones } from "@/lib/metrics";
import { CATEGORIES, INQUIRY_STATUSES, normalizeMobile, SECTORS } from "@/lib/schemas";
import { adminLocale } from "@/lib/server/admin-locale";
import { sessionStore } from "@/lib/server/store";
import type { Inquiry } from "@/lib/types";

type Q = Record<string, string | undefined>;

export default async function Customers({ searchParams }: { searchParams: Promise<Q> }) {
  const q = await searchParams;
  const locale = await adminLocale();
  const t = pick(locale);
  const db = await sessionStore();
  const [customers, inquiries, events] = await Promise.all([db.list("customers"), db.list("inquiries"), q.view === "events" ? db.list("events") : Promise.resolve([])]);

  if (q.view === "events") {
    const rows = events.filter((e) => !q.kind || e.kind === q.kind).slice(0, 300);
    return (
      <>
        <Head title={t(["Site events", "أحداث الموقع"])} lead={t(["Most recent 300. Clicks carry the page and campaign, not a person.", "آخر ٣٠٠. الضغطات تحمل الصفحة والحملة، وليس هوية الشخص."])} locale={locale} />
        <div className="overflow-x-auto rounded-[4px] bg-white">
          <table className="table text-sm">
            <thead><tr><th>{t(["When", "الوقت"])}</th><th>{t(["Event", "الحدث"])}</th><th>{t(["Page", "الصفحة"])}</th><th>{t(["Product / sector", "المنتج / القطاع"])}</th><th>{t(["Campaign", "الحملة"])}</th></tr></thead>
            <tbody>{rows.map((e) => (
              <tr key={e.id}><td className="whitespace-nowrap">{fmtDate(e.created_at, locale)}</td><td>{label(locale, e.kind)}</td><td dir="ltr" className="text-start">{e.page}</td><td>{label(locale, e.product ?? e.sector)}</td><td>{e.utm_campaign ?? e.utm_source ?? "—"}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </>
    );
  }

  const shared = sharedPhones(customers);
  const byCustomer = new Map<string, Inquiry[]>();
  for (const i of inquiries) byCustomer.set(i.customer_id, [...(byCustomer.get(i.customer_id) ?? []), i]);

  const term = (q.q ?? "").trim();
  const phoneTerm = normalizeMobile(term) ?? (latinDigits(term).replace(/\D/g, "").length >= 4 ? latinDigits(term).replace(/\D/g, "") : null);
  const nameTerm = nameKey(term);

  const rows = customers.filter((c) => {
    const inq = byCustomer.get(c.id) ?? [];
    const any = (p: (i: Inquiry) => boolean) => inq.some(p);
    if (q.archived !== "1" && c.archived) return false;
    if (term && !(phoneTerm && c.phone.replace(/\D/g, "").includes(phoneTerm.replace(/\D/g, "").replace(/^0/, ""))) && !(nameTerm && nameKey(c.business_name).includes(nameTerm))) return false;
    if (q.type && c.business_type !== q.type) return false;
    if (q.channel && !any((i) => i.channel === q.channel) && c.first_channel !== q.channel) return false;
    if (q.category && !any((i) => i.categories.includes(q.category as never))) return false;
    if (q.status && !any((i) => i.status === q.status)) return false;
    if (q.incomplete && !any((i) => openInquiry(i) && !i.complete && !i.handoff)) return false;
    if (q.handoff && !any((i) => openInquiry(i) && i.handoff)) return false;
    if (q.shared && !shared.has(c.phone)) return false;
    return true;
  }).map((c) => {
    const inq = (byCustomer.get(c.id) ?? []).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    return { c, latest: inq[0], count: inq.length };
  }).sort((a, b) => (b.latest?.updated_at ?? b.c.updated_at).localeCompare(a.latest?.updated_at ?? a.c.updated_at));

  const sel = (name: string, opts: readonly string[], l: [string, string]) => (
    <label className="block min-w-0">
      <span className="t-small text-ink/70">{t(l)}</span>
      <select name={name} defaultValue={q[name] ?? ""} className="field field-sm"><option value="">{t(["All", "الكل"])}</option>{opts.map((o) => <option key={o} value={o}>{label(locale, o)}</option>)}</select>
    </label>
  );
  const flag = (name: string, l: [string, string]) => (
    <label className="t-small inline-flex min-h-11 items-center gap-2"><input type="checkbox" name={name} value="1" defaultChecked={!!q[name]} className="size-4 accent-forest" />{t(l)}</label>
  );

  const state = (i?: Inquiry) => !i ? null : i.handoff && openInquiry(i) ? <Tag>{t(["Asked for a person", "طلب شخص"])}</Tag> : !i.complete ? <Tag>{t(["Unfinished", "غير مكتمل"])} · {label(locale, i.wa_step)}</Tag> : <Tag>{label(locale, i.status)}</Tag>;

  return (
    <>
      <Head title={t(["Customers & requests", "العملاء والطلبات الواردة"])} locale={locale} exports="customers">
        <a href="/admin/export/inquiries" className="btn btn-sm btn-line">{t(["Requests CSV", "الطلبات الواردة CSV"])}</a>
      </Head>
      <AddCustomer locale={locale} />

      <form className="mb-6 rounded-[4px] bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <label className="block sm:col-span-2">
            <span className="t-small text-ink/70">{t(["Search name or mobile", "ابحث بالاسم أو الجوال"])}</span>
            <input name="q" defaultValue={term} className="field field-sm" placeholder={t(["e.g. 0551234567", "مثال: 0551234567"])} />
          </label>
          {sel("channel", ["website", "whatsapp", "manual"], ["Channel", "القناة"])}
          {sel("type", SECTORS, ["Business type", "نوع النشاط"])}
          {sel("category", CATEGORIES, ["Product", "المنتج"])}
          {sel("status", INQUIRY_STATUSES, ["Status", "الحالة"])}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-5">
          {flag("incomplete", ["Unfinished chats", "محادثات غير مكتملة"])}
          {flag("handoff", ["Asked for a person", "طلبوا شخص"])}
          {flag("shared", ["Shared phone", "رقم مشترك"])}
          {flag("archived", ["Include archived", "يشمل المؤرشف"])}
          <button className="btn btn-sm btn-forest ms-auto">{t(["Filter", "تصفية"])}</button>
          <Link href="/admin/customers" className="link t-small">{t(["Clear", "مسح"])}</Link>
        </div>
      </form>

      <p className="t-small mb-3 text-ink/70">{t([`${rows.length} customers`, `${rows.length} عميل`])}</p>
      {!rows.length ? <Empty>{t(["No customers match these filters.", "ما فيه عملاء يطابقون التصفية."])}</Empty> : (
        <>
          <div className="hidden overflow-x-auto rounded-[4px] bg-white lg:block">
            <table className="table text-sm">
              <thead><tr><th>{t(["Business", "المنشأة"])}</th><th>{t(["Mobile", "الجوال"])}</th><th>{t(["Type", "النوع"])}</th><th>{t(["Latest request", "آخر طلب"])}</th><th>{t(["Products", "المنتجات"])}</th><th>{t(["Updated", "آخر تحديث"])}</th></tr></thead>
              <tbody>
                {rows.map(({ c, latest, count }) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/customers/${c.id}`} className="link font-semibold">{c.business_name || t(["(no name yet)", "(بدون اسم)"])}</Link>
                      {shared.has(c.phone) && <span className="t-small ms-2 text-danger">{t(["shared phone", "رقم مشترك"])}</span>}
                    </td>
                    <td><Phone number={c.phone} locale={locale} /></td>
                    <td>{label(locale, c.business_type)}</td>
                    <td><span className="me-2">{label(locale, latest?.channel ?? c.first_channel)}</span>{state(latest)}{count > 1 && <span className="t-small ms-2 text-ink/60">+{count - 1}</span>}</td>
                    <td>{latest?.categories.map((x) => label(locale, x)).join("، ")}</td>
                    <td className="whitespace-nowrap">{fmtDate(latest?.updated_at ?? c.updated_at, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 lg:hidden">
            {rows.map(({ c, latest }) => (
              <li key={c.id} className="rounded-[4px] bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/admin/customers/${c.id}`} className="link font-semibold">{c.business_name || t(["(no name yet)", "(بدون اسم)"])}</Link>
                  <span className="t-small shrink-0 text-ink/60">{fmtDate(latest?.updated_at ?? c.updated_at, locale)}</span>
                </div>
                <div className="t-small mt-2 flex flex-wrap gap-2">{label(locale, c.business_type)} · {label(locale, latest?.channel ?? c.first_channel)} {state(latest)}</div>
                {latest && latest.categories.length > 0 && <p className="t-small mt-1 text-ink/75">{latest.categories.map((x) => label(locale, x)).join("، ")}</p>}
                <div className="mt-2"><Phone number={c.phone} locale={locale} /></div>
                {shared.has(c.phone) && <p className="t-small mt-1 text-danger">{t(["Shared phone: review", "رقم مشترك: يحتاج مراجعة"])}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
