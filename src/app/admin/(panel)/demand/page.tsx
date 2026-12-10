import { Bar, Empty, Head, Kind } from "@/components/admin/parts";
import { label, pick } from "@/lib/admin/i18n";
import { fmtNumber } from "@/lib/locale";
import { demand, demandByProduct } from "@/lib/metrics";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page() {
  await requireAdmin();
  const locale = await adminLocale();
  const t = pick(locale);
  const db = await sessionStore();
  const [cafes, reqs, orders] = await Promise.all([db.list("cafes"), db.list("cafe_requirements"), db.list("orders")]);
  const rows = demand(cafes, reqs, orders);
  const n = (x: number) => fmtNumber(x, locale, 2);
  return (
    <>
      <Head title={t(["Demand aggregation", "تجميع الطلب"])} lead={t(["Estimated monthly demand from registrations, beside orders confirmed in the last 30 days. The two are never added together.", "الطلب الشهري التقديري من التسجيلات، إلى جانب الطلبات المؤكدة خلال آخر 30 يوماً. لا يُجمع الرقمان معاً."])} locale={locale} exports="demand" />
      <div className="mb-8 flex gap-6"><Kind kind="estimated" locale={locale} /><Kind kind="confirmed" locale={locale} /></div>
      {!rows.length && <Empty>{t(["No requirements yet.", "لا توجد احتياجات بعد."])}</Empty>}
      {demandByProduct(rows).map((g) => {
        const list = rows.filter((r) => r.product === g.product && r.unit === g.unit);
        const max = Math.max(...list.flatMap((r) => [r.estimated, r.confirmed]), 1);
        return (
          <section key={g.product + g.unit} className="mb-10 border border-ink/20 bg-white p-6">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="t-3">{label(locale, g.product)} <span className="font-normal text-ink/70">({label(locale, g.unit)})</span></h2>
              <p className="t-small num text-ink/80">{t(["Estimated", "تقديري"])} {n(g.estimated)} · {t(["Confirmed", "مؤكد"])} {n(g.confirmed)}</p>
            </div>
            <table className="w-full text-sm">
              <thead className="sr-only"><tr><th>{t(["Brand", "العلامة"])}</th><th>{t(["Estimated and confirmed", "تقديري ومؤكد"])}</th><th>{t(["Cafés", "المقاهي"])}</th></tr></thead>
              <tbody>{list.map((r) => (
                <tr key={r.brand} className="border-t border-ink/12">
                  <th scope="row" className="w-[26%] py-3 pe-4 text-start align-top font-medium">{r.brand}<span className="t-small num block font-normal text-ink/70">{t(["Cafés", "المقاهي"])}: {n(r.cafes)} · {t(["Branches", "الفروع"])}: {n(r.branches)}</span></th>
                  <td className="space-y-1.5 py-3">
                    {(["estimated", "confirmed"] as const).map((k) => (
                      <div key={k} className="grid grid-cols-[1fr_7rem] items-center gap-3"><div><Bar value={r[k]} max={max} kind={k} /></div><span className="num text-end"><span className="sr-only">{k} </span>{n(r[k])}</span></div>
                    ))}
                  </td>
                </tr>))}</tbody>
            </table>
          </section>
        );
      })}
    </>
  );
}
