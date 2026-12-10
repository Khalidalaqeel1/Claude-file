import Link from "next/link";
import { Empty, Head, Tag } from "@/components/admin/parts";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate } from "@/lib/locale";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page() {
  await requireAdmin();
  const locale = await adminLocale();
  const t = pick(locale);
  const rows = await (await sessionStore()).list("suppliers");
  return (
    <>
      <Head title={t(["Supplier applications", "طلبات الموردين"])} lead={t(["An application or an approval here is not a signed agreement.", "الطلب أو قبوله هنا ليس اتفاقية موقّعة."])} locale={locale} exports="suppliers" />
      {rows.length ? (
        <div className="relative overflow-x-auto bg-white"><table className="table">
          <thead><tr>{([["Company", "الشركة"], ["Contact", "التواصل"], ["Categories", "الفئات"], ["Coverage", "التغطية"], ["Status", "الحالة"], ["Applied", "تاريخ التقديم"]] as [string, string][]).map((h) => <th key={h[0]}>{t(h)}</th>)}</tr></thead>
          <tbody>{rows.map((s) => (
            <tr key={s.id}><td><Link className="link font-semibold" href={`/admin/suppliers/${s.id}`}>{s.company_name}</Link></td><td>{s.contact_name}<br /><bdi dir="ltr" className="text-ink/70">{s.phone}</bdi></td>
              <td>{s.categories.map((c) => label(locale, c)).join(locale === "ar" ? "، " : ", ")}</td><td className="max-w-56">{s.coverage}</td><td><Tag>{label(locale, s.status)}</Tag></td><td className="whitespace-nowrap">{fmtDate(s.created_at, locale)}</td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty>{t(["No supplier applications yet.", "لا توجد طلبات موردين بعد."])}</Empty>}
    </>
  );
}
