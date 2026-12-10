import { Head, Stat } from "@/components/admin/parts";
import { pick } from "@/lib/admin/i18n";
import { fmtNumber, fmtSar } from "@/lib/locale";
import { confirmedTotal, dueState, funnel, openInquiry, riyadhToday, sharedPhones } from "@/lib/metrics";
import { adminLocale } from "@/lib/server/admin-locale";
import { sessionStore } from "@/lib/server/store";

export default async function Overview() {
  const locale = await adminLocale();
  const t = pick(locale);
  const db = await sessionStore();
  const [customers, inquiries, orders, plans, events] = await Promise.all([
    db.list("customers"), db.list("inquiries"), db.list("customer_orders"), db.list("replenishments"), db.list("events"),
  ]);
  const today = riyadhToday();
  const month = `${today.slice(0, 7)}-01`;
  const due = plans.map((p) => dueState(p, today).due);
  const open = inquiries.filter(openInquiry);
  const f = funnel(events, Date.now() - 30 * 86400_000);
  const n = (x: number) => fmtNumber(x, locale);

  return (
    <>
      <Head title={t(["Overview", "نظرة عامة"])} lead={t(["Every number opens the list behind it.", "كل رقم يفتح القائمة اللي وراه."])} locale={locale} />

      <h2 className="t-3 mb-3">{t(["Needs attention", "يحتاج متابعة"])}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat href="/admin/customers?status=new" n={n(open.filter((i) => i.status === "new").length)} label={t(["New requests", "طلبات جديدة"])} tone="good" />
        <Stat href="/admin/customers?handoff=1" n={n(open.filter((i) => i.handoff).length)} label={t(["Asked for a person", "طلبوا شخص من الفريق"])} tone="warn" />
        <Stat href="/admin/customers?incomplete=1" n={n(open.filter((i) => !i.complete && !i.handoff).length)} label={t(["Unfinished WhatsApp chats", "محادثات واتساب غير مكتملة"])} />
        <Stat href="/admin/customers?shared=1" n={n([...sharedPhones(customers).values()].reduce((x, g) => x + g.length, 0))} label={t(["Shared phone to review", "رقم مشترك يحتاج مراجعة"])} />
        <Stat href="/admin/replenishment#overdue" n={n(due.filter((d) => d === "overdue").length)} label={t(["Replenishment overdue", "إعادة توريد متأخرة"])} tone="warn" />
        <Stat href="/admin/replenishment#today" n={n(due.filter((d) => d === "today").length)} label={t(["Due today", "مستحقة اليوم"])} tone="good" />
        <Stat href="/admin/replenishment#upcoming" n={n(due.filter((d) => d === "upcoming").length)} label={t(["Upcoming (14 days)", "قادمة (١٤ يوم)"])} />
        <Stat href="/admin/customers" n={n(customers.filter((c) => !c.archived).length)} label={t(["Customers", "العملاء"])} />
      </div>

      <h2 className="t-3 mt-10 mb-3">{t(["Confirmed orders", "الطلبات المؤكدة"])}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat href="/admin/orders?status=confirmed" n={n(orders.filter((o) => o.status === "confirmed").length)} label={t(["Awaiting delivery", "بانتظار التوصيل"])} />
        <Stat href="/admin/orders" n={fmtSar(confirmedTotal(orders, month), locale)} label={t(["This month (confirmed, SAR)", "هذا الشهر (مؤكد، ر.س)"])} tone="good" />
      </div>
      <p className="t-small mt-2 text-ink/65">{t(["Customer estimates are never counted here; they stay on each request.", "تقديرات العملاء ما تنحسب هنا، تبقى على كل طلب وارد."])}</p>

      <h2 className="t-3 mt-10 mb-3">{t(["Last 30 days", "آخر ٣٠ يوم"])}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat href="/admin/customers?view=events&kind=whatsapp_click" n={n(f.clicks)} label={t(["WhatsApp clicks on the site", "ضغطات واتساب في الموقع"])} />
        <Stat href="/admin/customers?channel=whatsapp" n={n(f.inbound)} label={t(["WhatsApp conversations started", "محادثات واتساب بدأت"])} />
        <Stat href="/admin/customers?channel=website" n={n(f.submissions)} label={t(["Website requests", "طلبات من الموقع"])} />
        <Stat href="/admin/orders" n={n(f.orders)} label={t(["Orders confirmed", "طلبات تأكدت"])} />
      </div>
      <p className="t-small mt-2 text-ink/65">{t(["A click only means WhatsApp was opened; a conversation counts once the first message arrives.", "الضغطة تعني فتح واتساب فقط، والمحادثة تنحسب لما توصل أول رسالة."])}</p>

      {f.campaigns.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-[4px] bg-white">
          <table className="table text-sm">
            <thead><tr><th>{t(["Campaign / source", "الحملة / المصدر"])}</th><th>{t(["Clicks", "ضغطات"])}</th><th>{t(["Conversations", "محادثات"])}</th><th>{t(["Website requests", "طلبات الموقع"])}</th><th>{t(["Orders", "طلبات مؤكدة"])}</th></tr></thead>
            <tbody>
              {f.campaigns.map(([k, r]) => (
                <tr key={k || "-"}>
                  <td>{k || <span className="text-ink/60">{t(["Direct / unknown", "مباشر / غير معروف"])}</span>}</td>
                  <td className="num">{n(r.whatsapp_click)}</td><td className="num">{n(r.whatsapp_inbound)}</td><td className="num">{n(r.website_submission)}</td><td className="num">{n(r.order_confirmed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
