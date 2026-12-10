import { toCsv } from "@/lib/csv";
import { currentAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ entity: string }> }) {
  if (!(await currentAdmin())) return new Response("Unauthorized", { status: 401 });
  const { entity } = await params;
  const db = await sessionStore();
  let rows: Record<string, unknown>[], cols: string[];
  const customers = await db.list("customers");
  const name = (id: string) => customers.find((c) => c.id === id);

  if (entity === "customers") {
    rows = customers;
    cols = ["id", "created_at", "business_name", "business_type", "phone", "city", "first_channel", "first_campaign", "archived", "notes"];
  } else if (entity === "inquiries") {
    rows = (await db.list("inquiries")).map((i) => ({ ...i, business_name: name(i.customer_id)?.business_name, phone: name(i.customer_id)?.phone, estimated_spend_band: i.spend_band, estimated_quantity: i.quantity_note }));
    cols = ["id", "created_at", "business_name", "phone", "channel", "status", "business_type", "categories", "estimated_spend_band", "estimated_quantity", "city", "complete", "wa_step", "handoff", "page", "product", "sector", "utm_source", "utm_medium", "utm_campaign"];
  } else if (entity === "orders") {
    const [orders, items] = await Promise.all([db.list("customer_orders"), db.list("order_items")]);
    rows = items.map((x) => {
      const o = orders.find((y) => y.id === x.order_id);
      return { reference: o?.reference, order_created_at: o?.created_at, status: o?.status, delivery_date: o?.delivery_date, order_total_sar: o?.total_sar, business_name: name(x.customer_id)?.business_name, phone: name(x.customer_id)?.phone, category: x.category, product_name: x.product_name, quantity: x.quantity, unit: x.unit };
    });
    cols = ["reference", "order_created_at", "status", "delivery_date", "order_total_sar", "business_name", "phone", "category", "product_name", "quantity", "unit"];
  } else return new Response("Not found", { status: 404 });

  return new Response(toCsv(rows, cols), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="buyora-${entity}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
