import { notFound } from "next/navigation";
import { addNote, eraseRecord, setArchived, setNextAction, stageForm } from "@/app/admin/actions";
import { Email, Empty, Head, Kind, Phone } from "@/components/admin/parts";
import { AutoSelect, ConfirmButton } from "@/components/admin/ui";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate, fmtNumber, fmtSar } from "@/lib/locale";
import { STAGES } from "@/lib/schemas";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const locale = await adminLocale();
  const t = pick(locale);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await sessionStore();
  const c = await db.get("cafes", id);
  if (!c) notFound();
  const [reqs, docs, acts, orders] = await Promise.all([
    db.list("cafe_requirements", { eq: { cafe_id: id } }), db.list("documents", { eq: { cafe_id: id } }),
    db.list("activities", { eq: { cafe_id: id } }), db.list("orders", { eq: { cafe_id: id }, order: "ordered_on" }),
  ]);
  const row = (l: [string, string], v: React.ReactNode) => <div className="grid grid-cols-[10rem_1fr] gap-4 border-b border-ink/12 py-2.5"><dt className="t-small text-ink/70">{t(l)}</dt><dd className="break-words">{v}</dd></div>;
  const h = "t-3 mb-3";
  return (
    <>
      <Head title={c.cafe_name} lead={`${label(locale, c.city)} · ${t(["registered", "سُجّل"])} ${fmtDate(c.created_at, locale)}${c.archived ? ` · ${t(["Archived", "مؤرشف"])}` : ""}`} locale={locale}>
        <form action={stageForm} className="w-52"><input type="hidden" name="id" value={id} /><AutoSelect name="stage" value={c.stage} label={t(["Stage", "المرحلة"])} options={STAGES.map((s) => ({ id: s, name: label(locale, s) }))} /></form>
      </Head>
      <div className="grid gap-10 xl:grid-cols-[1.2fr_1fr]">
        <div className="space-y-10">
          <section><h2 className={h}>{t(["Contact", "التواصل"])}</h2>
            <dl className="border-t border-ink/20">
              {row(["Contact name", "اسم المسؤول"], c.contact_name)}
              {row(["Mobile", "الجوال"], <Phone number={c.mobile} locale={locale} />)}
              {row(["Email", "البريد"], <Email email={c.email} />)}
              {row(["Branches", "الفروع"], fmtNumber(c.branches, locale))}
              {row(["Est. monthly spend", "المشتريات التقديرية"], fmtSar(c.monthly_spend, locale))}
              {row(["Current supplier", "المورّد الحالي"], c.current_supplier ?? "")}
              {row(["Consent", "الموافقة"], `${fmtDate(c.consent_at, locale)} · v${c.consent_version}`)}
            </dl>
          </section>
          <section><h2 className={h}>{t(["Purchasing requirements", "احتياجات الشراء"])} <Kind kind="estimated" locale={locale} /></h2>
            <table className="table bg-white"><thead><tr><th>{t(["Product", "المنتج"])}</th><th>{t(["Brand", "العلامة"])}</th><th>{t(["Monthly", "شهرياً"])}</th></tr></thead>
              <tbody>{reqs.map((r) => <tr key={r.id}><td>{label(locale, r.product)}</td><td>{r.brand}</td><td className="num">{fmtNumber(r.monthly_qty, locale, 2)} {label(locale, r.unit)}</td></tr>)}</tbody></table>
          </section>
          <section><h2 className={h}>{t(["Orders", "الطلبات"])} <Kind kind="confirmed" locale={locale} /></h2>
            {orders.length ? <table className="table bg-white"><tbody>{orders.map((o) => <tr key={o.id}><td>{fmtDate(o.ordered_on, locale)}</td><td>{label(locale, o.product)} · {o.brand}</td><td className="num">{fmtNumber(o.quantity, locale, 2)} {label(locale, o.unit)}</td><td className="num">{fmtSar(o.amount, locale)}</td><td>{label(locale, o.status)}</td></tr>)}</tbody></table>
              : <Empty>{t(["No confirmed orders.", "لا توجد طلبات مؤكدة."])}</Empty>}
          </section>
          <section><h2 className={h}>{t(["Private documents", "مستندات خاصة"])}</h2>
            {docs.length ? <ul>{docs.map((d) => <li key={d.id}><a className="link" href={`/admin/files/${d.id}`}><bdi>{d.filename}</bdi></a> <span className="t-small num text-ink/70">{fmtNumber(d.size / 1024, locale)} KB</span></li>)}</ul> : <Empty>{t(["No invoice uploaded.", "لم تُرفع فاتورة."])}</Empty>}
          </section>
        </div>
        <div className="space-y-10">
          <section><h2 className={h}>{t(["Next action", "الإجراء التالي"])}</h2>
            <form action={setNextAction} className="flex flex-wrap gap-3"><input type="hidden" name="id" value={id} />
              <input name="next_action" defaultValue={c.next_action ?? ""} maxLength={300} className="field field-sm min-w-44 !flex-1" aria-label={t(["Next action", "الإجراء التالي"])} />
              <input name="next_action_on" type="date" defaultValue={c.next_action_on ?? ""} className="field field-sm !w-40" aria-label={t(["Due date", "تاريخ الاستحقاق"])} />
              <button className="btn btn-sm btn-forest !min-h-10">{t(["Save", "حفظ"])}</button></form>
          </section>
          <section><h2 className={h}>{t(["Timeline", "السجل"])}</h2>
            <form action={addNote} className="mb-5"><input type="hidden" name="id" value={id} />
              <textarea name="body" required maxLength={4000} className="field field-sm !min-h-20" aria-label={t(["Note", "ملاحظة"])} placeholder={t(["Add a note", "أضف ملاحظة"])} />
              <button className="btn btn-sm btn-forest mt-2 !min-h-10">{t(["Add note", "إضافة"])}</button></form>
            <ol className="border-t border-ink/20">{acts.map((a) => (
              <li key={a.id} className="border-b border-ink/12 py-3">
                <p className="whitespace-pre-wrap">{a.kind === "stage" ? a.body.split(">").map((s) => label(locale, s)).join(locale === "ar" ? " ← " : " → ") : a.body}</p>
                <p className="t-small mt-1 text-ink/70"><bdi>{a.author}</bdi> · {fmtDate(a.created_at, locale)}</p>
              </li>))}</ol>
          </section>
          <section className="flex flex-wrap items-center gap-6 border-t border-ink/20 pt-5">
            <form action={setArchived}><input type="hidden" name="id" value={id} /><button name="archived" value={String(!c.archived)} className="link t-small">{c.archived ? t(["Restore", "استعادة"]) : t(["Archive (exclude from demand)", "أرشفة (استبعاد من الطلب)"])}</button></form>
            <form action={eraseRecord}><input type="hidden" name="id" value={id} /><input type="hidden" name="table" value="cafes" />
              <ConfirmButton label={t(["Erase permanently", "حذف نهائي"])} warn={t(["Deletes the café, notes, and files.", "يحذف المقهى وملاحظاته وملفاته."])} confirm={t(["Confirm erase", "تأكيد الحذف"])} cancel={t(["Cancel", "إلغاء"])} /></form>
          </section>
        </div>
      </div>
    </>
  );
}
