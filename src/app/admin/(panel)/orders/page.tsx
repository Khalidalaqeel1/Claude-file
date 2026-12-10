import Link from "next/link";
import { setOrderStatus } from "@/app/admin/actions";
import { Empty, Head } from "@/components/admin/parts";
import { AutoSelect } from "@/components/admin/ui";
import { label, pick } from "@/lib/admin/i18n";
import { fmtDate, fmtNumber, fmtSar } from "@/lib/locale";
import { ORDER_STATUSES } from "@/lib/schemas";
import { adminLocale } from "@/lib/server/admin-locale";
import { sessionStore } from "@/lib/server/store";

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const locale = await adminLocale();
  const t = pick(locale);
  const db = await sessionStore();
  const [orders, items, customers] = await Promise.all([db.list("customer_orders"), db.list("order_items"), db.list("customers")]);
  const name = new Map(customers.map((c) => [c.id, c.business_name || c.phone]));
  const rows = orders.filter((o) => !q.status || o.status === q.status);
  const opts = ORDER_STATUSES.map((x) => ({ id: x, name: label(locale, x) }));
  const summary = (id: string) => items.filter((x) => x.order_id === id).map((x) => `${x.product_name} ${fmtNumber(Number(x.quantity), locale, 2)} ${label(locale, x.unit)}`).join("، ");
  const status = (id: string, s: string) => (
    <form action={setOrderStatus} className="w-36"><input type="hidden" name="id" value={id} /><AutoSelect name="status" value={s} options={opts} label={t(["Status", "الحالة"])} /></form>
  );

  return (
    <>
      <Head title={t(["Confirmed orders", "الطلبات المؤكدة"])} lead={t(["Orders the customer has confirmed. Record new ones from the customer's profile.", "الطلبات اللي أكدها العميل. سجّل الجديد من ملف العميل."])} locale={locale} exports="orders" />
      <nav className="mb-5 flex flex-wrap gap-2">
        {["", ...ORDER_STATUSES].map((s) => (
          <Link key={s} href={s ? `/admin/orders?status=${s}` : "/admin/orders"} aria-current={(q.status ?? "") === s ? "page" : undefined}
            className="btn btn-sm btn-line aria-[current=page]:bg-forest aria-[current=page]:text-white">{s ? label(locale, s) : t(["All", "الكل"])}</Link>
        ))}
      </nav>
      {!rows.length ? <Empty>{t(["No confirmed orders yet.", "ما فيه طلبات مؤكدة."])}</Empty> : (
        <>
          <div className="hidden overflow-x-auto rounded-[4px] bg-white lg:block">
            <table className="table text-sm">
              <thead><tr><th>{t(["Reference", "الرقم"])}</th><th>{t(["Customer", "العميل"])}</th><th>{t(["Items", "الأصناف"])}</th><th>{t(["Delivery", "التوصيل"])}</th><th>{t(["Total", "الإجمالي"])}</th><th>{t(["Status", "الحالة"])}</th></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <td dir="ltr" className="num text-start">{o.reference}</td>
                    <td><Link className="link font-semibold" href={`/admin/customers/${o.customer_id}#orders`}>{name.get(o.customer_id)}</Link></td>
                    <td className="max-w-[28rem]">{summary(o.id)}</td>
                    <td className="whitespace-nowrap">{o.delivery_date ? fmtDate(o.delivery_date, locale) : "—"}</td>
                    <td className="num whitespace-nowrap">{fmtSar(Number(o.total_sar), locale)}</td>
                    <td>{status(o.id, o.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 lg:hidden">
            {rows.map((o) => (
              <li key={o.id} className="rounded-[4px] bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link className="link font-semibold" href={`/admin/customers/${o.customer_id}#orders`}>{name.get(o.customer_id)}</Link>
                  <span className="num font-semibold">{fmtSar(Number(o.total_sar), locale)}</span>
                </div>
                <p className="t-small mt-1 text-ink/75">{summary(o.id)}</p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="t-small text-ink/65"><span dir="ltr">{o.reference}</span> · {o.delivery_date ? fmtDate(o.delivery_date, locale) : "—"}</span>
                  {status(o.id, o.status)}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
