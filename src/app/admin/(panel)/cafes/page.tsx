import Link from "next/link";
import { Empty, Head, Tag } from "@/components/admin/parts";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate, fmtNumber, fmtSar } from "@/lib/locale";
import { STAGES } from "@/lib/schemas";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; stage?: string; archived?: string }> }) {
  await requireAdmin();
  const locale = await adminLocale();
  const t = pick(locale);
  const { q = "", stage = "", archived } = await searchParams;
  const needle = q.trim().toLowerCase();
  const all = await (await sessionStore()).list("cafes", { eq: { archived: archived === "1" } });
  const rows = all.filter((c) => (!stage || c.stage === stage) && (!needle || [c.cafe_name, c.contact_name, c.email, c.mobile].some((x) => x.toLowerCase().includes(needle))));
  return (
    <>
      <Head title={t(["Registered cafés", "المقاهي المسجلة"])} locale={locale} exports="cafes" />
      <form className="mb-6 flex flex-wrap gap-3">
        <input name="q" defaultValue={q} className="field field-sm !w-64" placeholder={t(["Search name, email, or mobile", "ابحث بالاسم أو البريد أو الجوال"])} aria-label={t(["Search", "بحث"])} />
        <select name="stage" defaultValue={stage} className="field field-sm !w-48" aria-label={t(["Stage", "المرحلة"])}>
          <option value="">{t(["All stages", "كل المراحل"])}</option>
          {STAGES.map((s) => <option key={s} value={s}>{label(locale, s)}</option>)}
        </select>
        <select name="archived" defaultValue={archived ?? ""} className="field field-sm !w-36" aria-label={t(["Archive", "الأرشيف"])}>
          <option value="">{t(["Active", "نشط"])}</option>
          <option value="1">{t(["Archived", "مؤرشف"])}</option>
        </select>
        <button className="btn btn-sm btn-forest !min-h-10">{t(["Apply", "تطبيق"])}</button>
      </form>
      {rows.length ? (
        <div className="relative overflow-x-auto bg-white">
          <table className="table">
            <thead><tr>{([["Café", "المقهى"], ["Contact", "التواصل"], ["City", "المدينة"], ["Branches", "الفروع"], ["Est. monthly spend", "المشتريات الشهرية التقديرية"], ["Stage", "المرحلة"], ["Registered", "تاريخ التسجيل"]] as [string, string][]).map((h) => <th key={h[0]} scope="col">{t(h)}</th>)}</tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/admin/cafes/${c.id}`} className="link font-semibold">{c.cafe_name}</Link></td>
                  <td>{c.contact_name}<br /><bdi dir="ltr" className="text-ink/70">{c.mobile}</bdi></td>
                  <td>{label(locale, c.city)}</td><td className="num">{fmtNumber(c.branches, locale)}</td>
                  <td className="num whitespace-nowrap">{fmtSar(c.monthly_spend, locale)}</td><td><Tag>{label(locale, c.stage)}</Tag></td>
                  <td className="whitespace-nowrap">{fmtDate(c.created_at, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty>{t(["No cafés match.", "لا توجد مقاهٍ مطابقة."])}</Empty>}
    </>
  );
}
