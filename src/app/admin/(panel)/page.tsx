import Link from "next/link";
import { Bar, Empty, Head, Kind } from "@/components/admin/parts";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate, fmtNumber, fmtSar } from "@/lib/locale";
import { demand, demandByProduct, overview } from "@/lib/metrics";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page() {
  await requireAdmin();
  const locale = await adminLocale();
  const t = pick(locale);
  const db = await sessionStore();
  const [cafes, reqs, suppliers, orders, commissions] = await Promise.all([
    db.list("cafes"), db.list("cafe_requirements"), db.list("suppliers"), db.list("orders"), db.list("commissions"),
  ]);
  const o = overview(cafes, orders, commissions);
  const byProduct = demandByProduct(demand(cafes, reqs, orders));
  const maxStage = Math.max(...o.stages.map((s) => s.count), 1);
  const n = (x: number) => fmtNumber(x, locale);
  const big = "num t-2 mt-1";

  return (
    <>
      <Head title={t(["Overview", "نظرة عامة"])} locale={locale} />
      <dl className="grid grid-cols-2 border-s border-t border-ink/20 bg-white xl:grid-cols-4 [&>div]:border-e [&>div]:border-b [&>div]:border-ink/20 [&>div]:p-5">
        <div><dt className="t-small">{t(["Registered cafés", "المقاهي المسجلة"])}</dt><dd className={big}>{n(o.cafes)}</dd></div>
        <div><dt className="t-small">{t(["Total branches", "إجمالي الفروع"])}</dt><dd className={big}>{n(o.branches)}</dd></div>
        <div><dt className="t-small">{t(["Supplier applications", "طلبات الموردين"])}</dt><dd className={big}>{n(suppliers.length)}</dd></div>
        <div><dt className="t-small">{t(["New leads to contact", "عملاء جدد بانتظار التواصل"])}</dt><dd className={big}>{n(o.stages[0].count)}</dd></div>
      </dl>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="border border-dashed border-forest/60 bg-white p-6">
          <Kind kind="estimated" locale={locale} />
          <h2 className="t-small mt-3">{t(["Estimated monthly purchasing volume", "حجم المشتريات الشهرية التقديري"])}</h2>
          <p className={big}>{fmtSar(o.estimatedSpend, locale)}</p>
          <p className="t-small mt-2 text-ink/70">{t(["Self-reported at registration. Not orders.", "كما أفادت به المقاهي عند التسجيل، وليست طلبات."])}</p>
        </section>
        <section className="border-2 border-forest bg-white p-6">
          <Kind kind="confirmed" locale={locale} />
          <h2 className="t-small mt-3">{t(["Confirmed orders, last 30 days", "الطلبات المؤكدة، آخر 30 يوماً"])}</h2>
          <p className={big}>{fmtSar(o.confirmedSpend, locale)}</p>
          <p className="t-small num mt-2 text-ink/70">{n(o.confirmedCount)} {t(["orders recorded", "طلب مسجل"])}</p>
        </section>
      </div>
      <div className="mt-10 grid gap-10 xl:grid-cols-2">
        <section>
          <h2 className="t-3 mb-4">{t(["Pipeline", "مسار العملاء"])}</h2>
          <ul className="space-y-2.5">
            {o.stages.map((s) => (
              <li key={s.stage} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3">
                <span className="t-small">{label(locale, s.stage)}</span>
                <span className="block"><Bar value={s.count} max={maxStage} kind="confirmed" /></span>
                <span className="num t-small text-end font-semibold">{n(s.count)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="t-3 mb-4">{t(["Commission", "العمولات"])}</h2>
          <dl className="border-t border-ink/20">
            {(["expected", "invoiced", "paid"] as const).map((k) => (
              <div key={k} className="flex justify-between border-b border-ink/15 py-3"><dt>{label(locale, k)}</dt><dd className="num font-semibold">{fmtSar(o.commission[k], locale)}</dd></div>
            ))}
          </dl>
        </section>
        <section>
          <h2 className="t-3 mb-4">{t(["Demand by product", "الطلب حسب المنتج"])}</h2>
          {byProduct.length ? (
            <table className="table bg-white">
              <thead><tr><th>{t(["Product", "المنتج"])}</th><th><Kind kind="estimated" locale={locale} /> {t(["/ month", "/ شهر"])}</th><th><Kind kind="confirmed" locale={locale} /> {t(["30 days", "30 يوماً"])}</th></tr></thead>
              <tbody>
                {byProduct.map((p) => (
                  <tr key={p.product + p.unit}><td>{label(locale, p.product)}</td><td className="num">{n(p.estimated)} {label(locale, p.unit)}</td><td className="num">{n(p.confirmed)} {label(locale, p.unit)}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>{t(["No requirements yet.", "لا توجد احتياجات بعد."])}</Empty>}
        </section>
        <section>
          <h2 className="t-3 mb-4">{t(["Latest registrations", "أحدث التسجيلات"])}</h2>
          {cafes.length ? (
            <ul className="border-t border-ink/20">
              {cafes.slice(0, 6).map((c) => (
                <li key={c.id} className="flex items-baseline justify-between gap-4 border-b border-ink/15 py-3">
                  <Link href={`/admin/cafes/${c.id}`} className="font-semibold hover:underline">{c.cafe_name}</Link>
                  <span className="t-small shrink-0 text-ink/70">{label(locale, c.stage)} · {fmtDate(c.created_at, locale)}</span>
                </li>
              ))}
            </ul>
          ) : <Empty>{t(["No cafés have registered yet.", "لم تسجل أي مقاهٍ بعد."])}</Empty>}
        </section>
      </div>
    </>
  );
}
