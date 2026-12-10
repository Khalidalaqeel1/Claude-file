import Link from "next/link";
import { markContacted } from "@/app/admin/actions";
import { Empty, Head, Kind, Phone } from "@/components/admin/parts";
import { label, pick, type L } from "@/lib/admin/i18n";
import { fmtDate } from "@/lib/locale";
import { dueState, riyadhToday, UPCOMING_DAYS } from "@/lib/metrics";
import { adminLocale } from "@/lib/server/admin-locale";
import { sessionStore } from "@/lib/server/store";

export default async function Replenishment() {
  const locale = await adminLocale();
  const t = pick(locale);
  const db = await sessionStore();
  const [plans, customers] = await Promise.all([db.list("replenishments"), db.list("customers")]);
  const byId = new Map(customers.map((c) => [c.id, c]));
  const today = riyadhToday();
  const rows = plans.filter((p) => !byId.get(p.customer_id)?.archived).map((p) => ({ p, s: dueState(p, today), c: byId.get(p.customer_id)! }))
    .sort((a, b) => (a.s.date ?? "9").localeCompare(b.s.date ?? "9"));
  const groups: { id: "overdue" | "today" | "upcoming"; title: L }[] = [
    { id: "overdue", title: ["Overdue", "متأخر"] },
    { id: "today", title: ["Due today", "مستحق اليوم"] },
    { id: "upcoming", title: [`Upcoming (next ${UPCOMING_DAYS} days)`, `قادم (خلال ${UPCOMING_DAYS} يوم)`] },
  ];
  const daysText = (d: number | null) => d === null ? "" : d < 0 ? t([`${-d} days late`, `متأخر ${-d} يوم`]) : d === 0 ? t(["today", "اليوم"]) : t([`in ${d} days`, `بعد ${d} يوم`]);

  return (
    <>
      <Head title={t(["Replenishment", "متابعة إعادة التوريد"])} lead={t([`Dates use Riyadh time. Today is ${fmtDate(today, "en")}.`, `التواريخ بتوقيت الرياض. اليوم ${fmtDate(today, "ar")}.`])} locale={locale} />
      {groups.map((g) => {
        const list = rows.filter((r) => r.s.due === g.id);
        return (
          <section key={g.id} id={g.id} className="mb-10 scroll-mt-20">
            <h2 className="t-3 mb-3">{t(g.title)} <span className="num text-ink/60">({list.length})</span></h2>
            {!list.length ? <Empty>{t(["Nothing here.", "لا شيء هنا."])}</Empty> : (
              <ul className="grid gap-3 lg:grid-cols-2">
                {list.map(({ p, s, c }) => (
                  <li key={p.id} className={`rounded-[4px] border-s-4 bg-white p-4 ${g.id === "overdue" ? "border-danger" : g.id === "today" ? "border-forest" : "border-ink/15"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link href={`/admin/customers/${c.id}#replenishment`} className="link font-semibold">{c.business_name || c.phone}</Link>
                      <span className="t-small flex items-center gap-2">{s.date && fmtDate(s.date, locale)} · {daysText(s.days)}</span>
                    </div>
                    <p className="t-small mt-1">{p.product_name} <span className="text-ink/60">· {label(locale, p.category)}</span></p>
                    <div className="mt-1">{s.estimate ? <Kind kind="estimated" locale={locale} /> : <span className="t-small text-ink/70">{t(["Date set by staff", "تاريخ حدده الفريق"])}</span>}</div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <Phone number={c.phone} locale={locale} />
                      <form action={markContacted}><input type="hidden" name="id" value={p.id} /><button className="btn btn-sm btn-forest">{t(["Mark contacted", "تم التواصل"])}</button></form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <p className="t-small text-ink/65">{t(["Contacted items drop off until their next delivery. Plans with no date or further out are on each customer's profile.", "الأصناف اللي تم التواصل بخصوصها تختفي لين التوصيل الجاي. الخطط بدون تاريخ أو الأبعد موجودة في ملف كل عميل."])}</p>
    </>
  );
}
