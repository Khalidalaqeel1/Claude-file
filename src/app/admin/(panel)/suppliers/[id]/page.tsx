import { notFound } from "next/navigation";
import { eraseRecord, setSupplierStatus } from "@/app/admin/actions";
import { Email, Empty, Head, Phone } from "@/components/admin/parts";
import { AutoSelect, ConfirmButton } from "@/components/admin/ui";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate, fmtNumber } from "@/lib/locale";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const locale = await adminLocale();
  const t = pick(locale);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await sessionStore();
  const s = await db.get("suppliers", id);
  if (!s) notFound();
  const docs = await db.list("documents", { eq: { supplier_id: id } });
  const linked = (await searchParams).error === "linked";
  const rows: [[string, string], React.ReactNode][] = [
    [["Contact person", "مسؤول التواصل"], s.contact_name],
    [["Phone", "الهاتف"], <Phone key="p" number={s.phone} locale={locale} />],
    [["Email", "البريد"], <Email key="e" email={s.email} />],
    [["Categories", "الفئات"], s.categories.map((c) => label(locale, c)).join(locale === "ar" ? "، " : ", ")],
    [["Brands", "العلامات"], s.brands], [["Coverage", "التغطية"], s.coverage], [["Delivery", "التوصيل"], s.delivery],
    [["Minimum order", "الحد الأدنى"], s.moq], [["Payment terms", "شروط السداد"], s.payment_terms],
    [["Consent", "الموافقة"], `${fmtDate(s.consent_at, locale)} · v${s.consent_version}`],
  ];
  return (
    <>
      <Head title={s.company_name} lead={`${t(["Applied", "قُدّم"])} ${fmtDate(s.created_at, locale)}`} locale={locale}>
        <form action={setSupplierStatus} className="w-48"><input type="hidden" name="id" value={id} /><AutoSelect name="status" value={s.status} label={t(["Status", "الحالة"])} options={["new", "in_review", "approved", "declined"].map((x) => ({ id: x, name: label(locale, x) }))} /></form>
      </Head>
      {linked && <p role="alert" className="mb-6 border-s-4 border-danger bg-white px-4 py-3 text-danger">{t(["This supplier has quotations, agreements, orders, or commissions. Delete those first.", "لهذا المورّد عروض أو اتفاقيات أو طلبات أو عمولات. احذفها أولاً."])}</p>}
      <dl className="max-w-3xl border-t border-ink/20">{rows.map(([l, v]) => <div key={l[0]} className="grid grid-cols-[10rem_1fr] gap-4 border-b border-ink/12 py-2.5"><dt className="t-small text-ink/70">{t(l)}</dt><dd className="break-words whitespace-pre-wrap">{v}</dd></div>)}</dl>
      <h2 className="t-3 mt-10 mb-3">{t(["Private documents", "مستندات خاصة"])}</h2>
      {docs.length ? <ul>{docs.map((d) => <li key={d.id}><a className="link" href={`/admin/files/${d.id}`}><bdi>{d.filename}</bdi></a> <span className="t-small num text-ink/70">{fmtNumber(d.size / 1024, locale)} KB</span></li>)}</ul> : <Empty>{t(["No catalogue uploaded.", "لم يُرفع كتالوج."])}</Empty>}
      <form action={eraseRecord} className="mt-10 border-t border-ink/20 pt-5"><input type="hidden" name="id" value={id} /><input type="hidden" name="table" value="suppliers" />
        <ConfirmButton label={t(["Erase permanently", "حذف نهائي"])} warn={t(["Deletes the application and files.", "يحذف الطلب وملفاته."])} confirm={t(["Confirm erase", "تأكيد الحذف"])} cancel={t(["Cancel", "إلغاء"])} /></form>
    </>
  );
}
