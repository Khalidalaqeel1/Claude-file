import { Kanban, type Card } from "@/components/admin/kanban";
import { Head } from "@/components/admin/parts";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate, fmtNumber, fmtSar } from "@/lib/locale";
import { STAGES } from "@/lib/schemas";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page() {
  await requireAdmin();
  const locale = await adminLocale();
  const t = pick(locale);
  const db = await sessionStore();
  const [cafes, docs] = await Promise.all([db.list("cafes", { eq: { archived: false } }), db.list("documents")]);
  const withInvoice = new Set(docs.map((d) => d.cafe_id));
  const today = new Date().toISOString().slice(0, 10);
  const cards: Card[] = cafes.map((c) => ({
    id: c.id, name: c.cafe_name, stage: c.stage,
    meta: `${label(locale, c.city)} · ${t(["Branches", "الفروع"])}: ${fmtNumber(c.branches, locale)}`,
    spend: `${fmtSar(c.monthly_spend, locale)} ${t(["est. / month", "تقديري / شهر"])}`,
    next: c.next_action ? `${c.next_action}${c.next_action_on ? ` · ${fmtDate(c.next_action_on, locale)}` : ""}` : null,
    overdue: !!c.next_action_on && c.next_action_on < today,
    invoice: withInvoice.has(c.id),
  }));
  return (
    <>
      <Head title={t(["Pipeline", "مسار العملاء"])} lead={t(["Drag a café, or use its menu, to change stage.", "اسحب المقهى أو استخدم القائمة لتغيير المرحلة."])} locale={locale} exports="cafes" />
      <Kanban cards={cards} stages={STAGES.map((s) => ({ id: s, name: label(locale, s) }))}
        t={{ moveTo: t(["Move to", "نقل إلى"]), empty: t(["Nothing in this stage", "لا شيء في هذه المرحلة"]), invoice: t(["Invoice on file", "فاتورة مرفقة"]), failed: t(["The change was not saved.", "لم يُحفظ التغيير."]) }} />
    </>
  );
}
