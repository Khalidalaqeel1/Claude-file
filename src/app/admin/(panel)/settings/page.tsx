import { Head } from "@/components/admin/parts";
import { pick, type L } from "@/lib/admin/i18n";
import { adminLocale } from "@/lib/server/admin-locale";
import { formSecret, isLocalMode, supabaseEnv, whatsappEnv } from "@/lib/server/env";
import { SITE_URL, WHATSAPP_NUMBER } from "@/lib/site";

export default async function Settings() {
  const locale = await adminLocale();
  const t = pick(locale);
  const sb = supabaseEnv();
  const wa = whatsappEnv();
  const ok = (b: boolean) => <span className={`t-small rounded-[3px] px-2 py-0.5 font-semibold ${b ? "bg-lime text-forest" : "bg-danger/10 text-danger"}`}>{b ? t(["Set", "مضبوط"]) : t(["Missing", "ناقص"])}</span>;
  const Row = ({ name, set, what }: { name: string; set: boolean; what: L }) => (
    <li className="flex flex-col gap-1 border-b border-ink/10 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div><code dir="ltr" className="text-sm font-semibold">{name}</code><p className="t-small text-ink/70">{t(what)}</p></div>{ok(set)}
    </li>
  );
  const clickReady = !!WHATSAPP_NUMBER;
  const apiReady = !!(wa.token && wa.phoneId && wa.verify && wa.appSecret);

  return (
    <>
      <Head title={t(["Settings", "الإعدادات"])} lead={t(["Integration status. Values are set on the hosting server and never shown here.", "حالة الربط. القيم تُضبط على خادم الاستضافة ولا تظهر هنا."])} locale={locale} />

      <section className="rounded-[4px] bg-white p-5">
        <h2 className="t-3">{t(["Data store", "قاعدة البيانات"])}</h2>
        <p className="t-small mt-1 text-ink/70">{isLocalMode() ? t(["Development mode: data is kept in a local file on this machine.", "وضع التطوير: البيانات محفوظة في ملف محلي على هذا الجهاز."]) : sb ? t(["Connected to Supabase.", "متصل بـ Supabase."]) : t(["Not connected: website requests and WhatsApp conversations cannot be saved until these are set.", "غير متصل: ما يمكن حفظ طلبات الموقع ومحادثات واتساب لين تنضبط هذه القيم."])}</p>
        <ul className="mt-2">
          <Row name="SUPABASE_URL" set={!!process.env.SUPABASE_URL} what={["Project URL", "رابط المشروع"]} />
          <Row name="SUPABASE_PUBLISHABLE_KEY" set={!!process.env.SUPABASE_PUBLISHABLE_KEY} what={["Public key for staff sign-in", "المفتاح العام لدخول الفريق"]} />
          <Row name="SUPABASE_SECRET_KEY" set={!!process.env.SUPABASE_SECRET_KEY} what={["Server key for saving requests and messages", "مفتاح الخادم لحفظ الطلبات والرسائل"]} />
          <Row name="FORM_SECRET" set={!!formSecret()} what={["Signs website form tokens", "يوقّع رموز نموذج الموقع"]} />
        </ul>
      </section>

      <section className="mt-6 rounded-[4px] bg-white p-5">
        <h2 className="t-3">{t(["WhatsApp click-to-chat", "زر واتساب في الموقع"])}</h2>
        <p className="t-small mt-1 text-ink/70">{clickReady ? t(["Buttons open WhatsApp with a ready message.", "الأزرار تفتح واتساب برسالة جاهزة."]) : t(["No number yet: WhatsApp buttons open the website request form instead.", "ما فيه رقم: أزرار واتساب تفتح نموذج الطلب في الموقع بدلًا منه."])}</p>
        <ul className="mt-2"><Row name="NEXT_PUBLIC_WHATSAPP_NUMBER" set={clickReady} what={["Business number, digits with country code (9665…). Needs a rebuild after changing.", "رقم المنشأة بالأرقام مع رمز الدولة (9665…). يحتاج إعادة بناء بعد التغيير."]} /></ul>
      </section>

      <section className="mt-6 rounded-[4px] bg-white p-5">
        <h2 className="t-3">{t(["WhatsApp automated reply", "الرد الآلي على واتساب"])}</h2>
        <p className="t-small mt-1 text-ink/70">{apiReady ? t(["Incoming messages are answered and saved.", "الرسائل الواردة يُرد عليها وتُحفظ."]) : t(["Not active: until all four are set, WhatsApp messages are not answered or recorded here. Clicks on the site are still counted.", "غير مفعّل: لين تنضبط القيم الأربع، رسائل واتساب ما يُرد عليها ولا تُسجّل هنا. ضغطات الموقع تنحسب عادي."])}</p>
        <ul className="mt-2">
          <Row name="WHATSAPP_ACCESS_TOKEN" set={!!wa.token} what={["WhatsApp Cloud API access token", "رمز الوصول لـ WhatsApp Cloud API"]} />
          <Row name="WHATSAPP_PHONE_NUMBER_ID" set={!!wa.phoneId} what={["Phone number ID from Meta", "معرّف رقم الهاتف من Meta"]} />
          <Row name="WHATSAPP_VERIFY_TOKEN" set={!!wa.verify} what={["Any secret you also enter in Meta's webhook settings", "أي كلمة سرية تكتبها أيضًا في إعدادات webhook عند Meta"]} />
          <Row name="WHATSAPP_APP_SECRET" set={!!wa.appSecret} what={["App secret, used to check messages really come from Meta", "سر التطبيق، للتحقق أن الرسائل جاية من Meta فعلًا"]} />
        </ul>
        <p className="t-small mt-4">{t(["Webhook URL for Meta", "رابط webhook لـ Meta"])}: <code dir="ltr" className="rounded-[3px] bg-paper px-2 py-0.5">{SITE_URL}/api/whatsapp/webhook</code></p>
        <p className="t-small mt-1 text-ink/65">{t(["Subscribe the webhook to the \"messages\" field.", "اشترك في حقل \"messages\"."])}</p>
      </section>
    </>
  );
}
