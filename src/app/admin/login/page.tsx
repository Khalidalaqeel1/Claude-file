import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/ui";
import { Logo, QuarterPattern } from "@/components/logo";
import { pick } from "@/lib/admin/i18n";
import { adminLocale } from "@/lib/server/admin-locale";
import { currentAdmin } from "@/lib/server/auth";
import { isLocalMode } from "@/lib/server/env";

export default async function Page() {
  if (await currentAdmin()) redirect("/admin");
  const locale = await adminLocale();
  const t = pick(locale);
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-forest lg:block">
        <QuarterPattern cols={7} rows={8} className="absolute inset-0 size-full text-forest-3" seed={4} />
      </div>
      <div className="grid content-center px-6 py-16">
        <div className="mx-auto w-full max-w-[24rem]">
          <Logo className="text-forest" />
          <h1 className="t-2 mt-10">{t(["Staff sign-in", "دخول الموظفين"])}</h1>
          {isLocalMode() && <p className="t-small mt-3 border-s-4 border-forest bg-lime/50 px-3 py-2">{t(["Local development mode. Use any email and LOCAL_ADMIN_PASSWORD from .env.local.", "وضع التطوير المحلي. استخدم أي بريد مع LOCAL_ADMIN_PASSWORD من ملف .env.local."])}</p>}
          <LoginForm locale={locale} />
        </div>
      </div>
    </main>
  );
}
