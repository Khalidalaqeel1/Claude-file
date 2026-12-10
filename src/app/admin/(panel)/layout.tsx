import { Shell } from "@/components/admin/ui";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <Shell locale={await adminLocale()} email={admin.email}>{children}</Shell>;
}
