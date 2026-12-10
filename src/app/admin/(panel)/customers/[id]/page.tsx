import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { deleteReplenishment, markContacted, resolveShared, saveReplenishment, setArchived, setInquiryStatus, setOrderStatus, updateCustomer } from "@/app/admin/actions";
import { Empty, Kind, Phone, Tag } from "@/components/admin/parts";
import { AutoSelect, ConfirmButton, OrderBuilder } from "@/components/admin/ui";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate, fmtNumber, fmtSar } from "@/lib/locale";
import { dueState, riyadhToday } from "@/lib/metrics";
import { CATEGORIES, CITIES, INQUIRY_STATUSES, ORDER_STATUSES, SECTORS } from "@/lib/schemas";
import { adminLocale } from "@/lib/server/admin-locale";
import { sessionStore } from "@/lib/server/store";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const locale = await adminLocale();
  const t = pick(locale);
  const db = await sessionStore();
  const c = await db.get("customers", id);
  if (!c) notFound();
  const [inquiries, messages, orders, items, plans, events, samePhone] = await Promise.all([
    db.list("inquiries", { eq: { customer_id: id } }), db.list("wa_messages", { eq: { customer_id: id }, order: "created_at", asc: true }),
    db.list("customer_orders", { eq: { customer_id: id } }), db.list("order_items", { eq: { customer_id: id } }),
    db.list("replenishments", { eq: { customer_id: id }, order: "product_name", asc: true }), db.list("events", { eq: { customer_id: id } }),
    db.list("customers", { eq: { phone: c.phone } }),
  ]);
  const others = samePhone.filter((x) => x.id !== id);
  const today = riyadhToday();
  const opts = (xs: readonly string[]) => xs.map((x) => ({ id: x, name: label(locale, x) }));
  const H = ({ id: anchor, children }: { id: string; children: React.ReactNode }) => <h2 id={anchor} className="t-2 mt-12 mb-4 scroll-mt-20 border-t border-ink/15 pt-6">{children}</h2>;

  return (
    <>
      <p className="t-small mb-3"><Link href="/admin/customers" className="link">{t(["Customers & requests", "العملاء والطلبات الواردة"])}</Link></p>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-2">{c.business_name || t(["(no name yet)", "(بدون اسم)"])}</h1>
          <div className="t-body mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Phone number={c.phone} locale={locale} />
            {c.business_type && <Tag>{label(locale, c.business_type)}</Tag>}
            {c.city && <Tag>{label(locale, c.city)}</Tag>}
            <span className="t-small text-ink/70">{t(["First contact", "أول تواصل"])}: {label(locale, c.first_channel)}{c.first_campaign ? ` · ${c.first_campaign}` : ""} · {fmtDate(c.created_at, locale)}</span>
          </div>
        </div>
        <form action={setArchived}>
          <input type="hidden" name="id" value={id} /><input type="hidden" name="archived" value={String(!c.archived)} />
          <button className="btn btn-sm btn-line">{c.archived ? t(["Restore", "استعادة"]) : t(["Archive", "أرشفة"])}</button>
        </form>
      </header>

      {others.length > 0 && !samePhone.every((x) => x.phone_reviewed) && (
        <section className="mt-6 rounded-[4px] border-s-4 border-danger bg-white p-5">
          <h2 className="t-3">{t(["This mobile is used by more than one business", "هذا الجوال مسجّل لأكثر من منشأة"])}</h2>
          <ul className="t-body mt-2 list-disc ps-5">
            {others.map((o) => <li key={o.id}><Link href={`/admin/customers/${o.id}`} className="link">{o.business_name || t(["(no name)", "(بدون اسم)"])}</Link> · {fmtDate(o.created_at, locale)}</li>)}
          </ul>
          <p className="t-small mt-2 text-ink/70">{t(["Merge if they are the same business (requests, orders and replenishment move here). Keep separate if it is one person buying for several businesses.", "ادمج إذا كانت نفس المنشأة (الطلبات والطلبات المؤكدة وإعادة التوريد تنتقل هنا). أو أبقها منفصلة إذا كان شخص واحد يشتري لأكثر من منشأة."])}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <form action={resolveShared}><input type="hidden" name="phone" value={c.phone} /><input type="hidden" name="target" value={id} /><input type="hidden" name="mode" value="merge" />
              <ConfirmButton label={t(["Merge the others into this one", "ادمج الباقي في هذه المنشأة"])} confirm={t(["Yes, merge", "نعم، ادمج"])} cancel={t(["Cancel", "إلغاء"])} warn={t(["This cannot be undone.", "ما يمكن التراجع عنه."])} />
            </form>
            <form action={resolveShared}><input type="hidden" name="phone" value={c.phone} /><input type="hidden" name="target" value={id} /><input type="hidden" name="mode" value="keep" />
              <button className="btn btn-sm btn-line">{t(["Keep them separate", "أبقها منفصلة"])}</button>
            </form>
          </div>
        </section>
      )}

      <details className="mt-6 rounded-[4px] bg-white">
        <summary className="flex min-h-12 items-center px-4 font-semibold">{t(["Edit details", "تعديل البيانات"])}</summary>
        <form action={updateCustomer} className="grid gap-4 border-t border-ink/10 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <input type="hidden" name="id" value={id} />
          <label><span className="field-label !text-sm">{t(["Business name", "اسم المنشأة"])}</span><input name="business_name" defaultValue={c.business_name ?? ""} className="field field-sm" maxLength={160} /></label>
          <label><span className="field-label !text-sm">{t(["Mobile", "الجوال"])}</span><input name="phone" defaultValue={c.phone} dir="ltr" inputMode="tel" className="field field-sm" /></label>
          <label><span className="field-label !text-sm">{t(["Business type", "نوع النشاط"])}</span>
            <select name="business_type" defaultValue={c.business_type ?? ""} className="field field-sm"><option value="">—</option>{SECTORS.map((s) => <option key={s} value={s}>{label(locale, s)}</option>)}</select></label>
          <label><span className="field-label !text-sm">{t(["City", "المدينة"])}</span>
            <select name="city" defaultValue={c.city ?? ""} className="field field-sm"><option value="">—</option>{CITIES.map((s) => <option key={s} value={s}>{label(locale, s)}</option>)}</select></label>
          <label className="sm:col-span-2 lg:col-span-4"><span className="field-label !text-sm">{t(["Notes", "ملاحظات"])}</span><textarea name="notes" defaultValue={c.notes ?? ""} className="field field-sm !min-h-20" maxLength={4000} /></label>
          <div><button className="btn btn-sm btn-forest">{t(["Save", "حفظ"])}</button></div>
        </form>
      </details>

      <H id="requests">{t(["Requests", "الطلبات الواردة"])}</H>
      {!inquiries.length ? <Empty>{t(["No requests yet.", "ما فيه طلبات واردة."])}</Empty> : (
        <ul className="space-y-4">
          {inquiries.map((i) => {
            const chat = messages.filter((m) => m.inquiry_id === i.id);
            return (
              <li key={i.id} className="rounded-[4px] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold">{label(locale, i.channel)} · {fmtDate(i.created_at, locale)}
                    {!i.complete && <span className="t-small ms-2 text-danger">{t(["Unfinished at", "توقف عند"])}: {label(locale, i.wa_step)}</span>}
                    {i.handoff && <span className="t-small ms-2 font-semibold text-danger">{t(["Asked for a person", "طلب شخص من الفريق"])}</span>}
                  </p>
                  <form action={setInquiryStatus} className="w-44"><input type="hidden" name="id" value={i.id} /><AutoSelect name="status" value={i.status} options={opts(INQUIRY_STATUSES)} label={t(["Status", "الحالة"])} /></form>
                </div>
                <dl className="t-small mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
                  <div><dt className="text-ink/60">{t(["Business type", "نوع النشاط"])}</dt><dd>{label(locale, i.business_type) || "—"}</dd></div>
                  <div><dt className="text-ink/60">{t(["Products", "المنتجات"])}</dt><dd>{i.categories.map((x) => label(locale, x)).join("، ") || "—"}</dd></div>
                  <div><dt className="flex items-center gap-2 text-ink/60">{t(["Quantity / spend", "الكمية / المبلغ"])} <Kind kind="estimated" locale={locale} /></dt><dd>{i.quantity_note || label(locale, i.spend_band) || "—"}</dd></div>
                  <div><dt className="text-ink/60">{t(["City", "المدينة"])}</dt><dd>{label(locale, i.city) || "—"}</dd></div>
                  <div className="sm:col-span-2 lg:col-span-4"><dt className="text-ink/60">{t(["Came from", "جاء من"])}</dt>
                    <dd>{[i.page && <bdi key="p" dir="ltr">{i.page}</bdi>, (i.product || i.sector) && label(locale, i.product ?? i.sector), i.utm_campaign ?? i.utm_source].filter(Boolean).map((x, k) => <span key={k}>{k > 0 && " · "}{x}</span>)}{!i.page && !i.product && !i.sector && !i.utm_source && "—"}</dd></div>
                </dl>
                {chat.length > 0 && (
                  <details className="mt-4">
                    <summary className="link t-small font-semibold">{t([`WhatsApp conversation (${chat.length} messages)`, `محادثة واتساب (${chat.length} رسالة)`])}</summary>
                    <ol className="mt-3 space-y-2">
                      {chat.map((m) => (
                        <li key={m.id} className={`t-small max-w-[85%] rounded-[6px] px-3 py-2 whitespace-pre-line ${m.direction === "in" ? "bg-paper" : "ms-auto bg-lime/50"}`}>
                          {m.body}<span className="mt-1 block text-[0.75rem] text-ink/55">{m.direction === "in" ? t(["Customer", "العميل"]) : t(["Automated reply", "رد آلي"])} · {fmtDate(m.created_at, locale)}</span>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <H id="orders">{t(["Confirmed orders", "الطلبات المؤكدة"])}</H>
      <OrderBuilder customerId={id} locale={locale} suggestions={[...new Set(items.map((x) => x.product_name))]} />
      {orders.length > 0 && (
        <ul className="mt-4 space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="rounded-[4px] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex flex-wrap items-center gap-3 font-semibold"><span dir="ltr" className="num">{o.reference}</span><Kind kind="confirmed" locale={locale} /><span>{fmtSar(Number(o.total_sar), locale)}</span>
                  <span className="t-small font-normal text-ink/70">{t(["Delivery", "التوصيل"])}: {o.delivery_date ? fmtDate(o.delivery_date, locale) : "—"}</span></p>
                <form action={setOrderStatus} className="w-40"><input type="hidden" name="id" value={o.id} /><AutoSelect name="status" value={o.status} options={opts(ORDER_STATUSES)} label={t(["Status", "الحالة"])} /></form>
              </div>
              <ul className="t-small mt-3 divide-y divide-ink/10">
                {items.filter((x) => x.order_id === o.id).map((x) => (
                  <li key={x.id} className="flex justify-between gap-4 py-1.5"><span>{x.product_name} <span className="text-ink/60">· {label(locale, x.category)}</span></span><span className="num">{fmtNumber(Number(x.quantity), locale, 2)} {label(locale, x.unit)}</span></li>
                ))}
              </ul>
              {o.notes && <p className="t-small mt-2 text-ink/70">{o.notes}</p>}
            </li>
          ))}
        </ul>
      )}

      <H id="replenishment">{t(["Replenishment", "متابعة إعادة التوريد"])}</H>
      <p className="t-small mb-3 text-ink/70">{t(["Marking an order delivered updates the last delivery here. A date from the interval is an estimate; a date you set is fixed.", "تحديد الطلب كـ«تم التوصيل» يحدّث آخر توصيل هنا. التاريخ المحسوب من الفترة تقديري، والتاريخ اللي تحدده ثابت."])}</p>
      {plans.length > 0 && (
        <ul className="space-y-3">
          {plans.map((p) => {
            const s = dueState(p, today);
            return (
              <li key={p.id} className="rounded-[4px] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold">{p.product_name} <span className="t-small font-normal text-ink/60">· {label(locale, p.category)}</span></p>
                  <p className="t-small flex flex-wrap items-center gap-2">
                    <Tag>{label(locale, s.due)}</Tag>
                    {s.date && <>{fmtDate(s.date, locale)} {s.estimate && <Kind kind="estimated" locale={locale} />}</>}
                  </p>
                </div>
                <p className="t-small mt-1 text-ink/70">{t(["Last delivery", "آخر توصيل"])}: {p.last_delivery ? fmtDate(p.last_delivery, locale) : "—"} · {t(["Last contacted", "آخر تواصل"])}: {p.last_contacted_on ? fmtDate(p.last_contacted_on, locale) : "—"}</p>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <form action={saveReplenishment} className="flex flex-wrap items-end gap-3">
                    <input type="hidden" name="id" value={p.id} />
                    <label><span className="t-small text-ink/70">{t(["Every (days)", "كل (يوم)"])}</span><input name="interval_days" defaultValue={p.interval_days ?? ""} inputMode="numeric" dir="ltr" className="field field-sm w-24" /></label>
                    <label><span className="t-small text-ink/70">{t(["Or a set date", "أو تاريخ محدد"])}</span><input type="date" name="manual_date" defaultValue={p.manual_date ?? ""} className="field field-sm" /></label>
                    <label><span className="t-small text-ink/70">{t(["Follow-up", "المتابعة"])}</span>
                      <select name="active" defaultValue={String(p.active)} className="field field-sm"><option value="true">{t(["On", "مفعلة"])}</option><option value="false">{t(["Paused", "موقوفة"])}</option></select></label>
                    <button className="btn btn-sm btn-line">{t(["Save", "حفظ"])}</button>
                  </form>
                  <form action={markContacted}><input type="hidden" name="id" value={p.id} /><button className="btn btn-sm btn-forest">{t(["Mark contacted today", "تم التواصل اليوم"])}</button></form>
                  <form action={deleteReplenishment}><input type="hidden" name="id" value={p.id} /><ConfirmButton label={t(["Remove", "حذف"])} confirm={t(["Yes, remove", "نعم، احذف"])} cancel={t(["Cancel", "إلغاء"])} /></form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <details className="mt-3 rounded-[4px] bg-white">
        <summary className="flex min-h-12 items-center px-4 font-semibold">{t(["Add a product to follow up", "إضافة صنف للمتابعة"])}</summary>
        <form action={saveReplenishment} className="grid gap-3 border-t border-ink/10 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <input type="hidden" name="customer_id" value={id} />
          <label><span className="t-small text-ink/70">{t(["Category", "الفئة"])}</span><select name="category" className="field field-sm">{CATEGORIES.map((x) => <option key={x} value={x}>{label(locale, x)}</option>)}</select></label>
          <label><span className="t-small text-ink/70">{t(["Item", "الصنف"])}</span><input name="product_name" required maxLength={120} className="field field-sm" /></label>
          <label><span className="t-small text-ink/70">{t(["Last delivery", "آخر توصيل"])}</span><input type="date" name="last_delivery" className="field field-sm" /></label>
          <label><span className="t-small text-ink/70">{t(["Every (days)", "كل (يوم)"])}</span><input name="interval_days" inputMode="numeric" dir="ltr" className="field field-sm" /></label>
          <label><span className="t-small text-ink/70">{t(["Or a set date", "أو تاريخ محدد"])}</span><input type="date" name="manual_date" className="field field-sm" /></label>
          <div><button className="btn btn-sm btn-forest">{t(["Add", "إضافة"])}</button></div>
        </form>
      </details>

      {events.length > 0 && (
        <>
          <H id="events">{t(["Activity", "النشاط"])}</H>
          <ul className="t-small space-y-1">
            {events.map((e) => <li key={e.id}>{fmtDate(e.created_at, locale)} · {label(locale, e.kind)}{e.utm_campaign || e.utm_source ? ` · ${e.utm_campaign ?? e.utm_source}` : ""}</li>)}
          </ul>
        </>
      )}
    </>
  );
}
