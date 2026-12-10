import { eraseRecord, setMessageStatus } from "@/app/admin/actions";
import { Email, Empty, Head, Phone, Tag } from "@/components/admin/parts";
import { ConfirmButton } from "@/components/admin/ui";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate } from "@/lib/locale";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page() {
  await requireAdmin();
  const locale = await adminLocale();
  const t = pick(locale);
  const rows = await (await sessionStore()).list("contact_messages");
  return (
    <>
      <Head title={t(["Messages", "الرسائل"])} locale={locale} exports="messages" />
      {rows.length ? (
        <ul className="border-t border-ink/20">{rows.map((m) => (
          <li key={m.id} className="border-b border-ink/20 py-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3"><p className="flex flex-wrap items-center gap-x-3 gap-y-1"><strong>{m.name}</strong>{m.email !== "n/a" && <Email email={m.email} />}<Phone number={m.phone} locale={locale} /></p><p className="t-small text-ink/70">{label(locale, m.topic)} · {fmtDate(m.created_at, locale)}</p></div>
            <p className="mt-2 max-w-[80ch] break-words whitespace-pre-wrap">{m.message}</p>
            <div className="mt-3 flex flex-wrap items-center gap-6"><Tag>{label(locale, m.status)}</Tag>
              <form action={setMessageStatus}><input type="hidden" name="id" value={m.id} /><button name="status" value={m.status === "new" ? "handled" : "new"} className="link t-small">{m.status === "new" ? t(["Mark handled", "تمت المعالجة"]) : t(["Reopen", "إعادة فتح"])}</button></form>
              <form action={eraseRecord}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="table" value="contact_messages" /><ConfirmButton label={t(["Delete", "حذف"])} confirm={t(["Confirm delete", "تأكيد الحذف"])} cancel={t(["Cancel", "إلغاء"])} /></form></div>
          </li>))}</ul>
      ) : <Empty>{t(["No messages.", "لا توجد رسائل."])}</Empty>}
    </>
  );
}
