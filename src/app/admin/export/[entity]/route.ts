import { toCsv } from "@/lib/csv";
import { isResource, RESOURCES } from "@/lib/admin/resources";
import { demand } from "@/lib/metrics";
import { PRODUCTS } from "@/lib/schemas";
import { currentAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ entity: string }> }) {
  if (!(await currentAdmin())) return new Response("Unauthorized", { status: 401 });
  const { entity } = await params;
  const db = await sessionStore();
  let rows: Record<string, unknown>[], cols: string[];

  if (entity === "cafes") {
    const [cafes, reqs] = await Promise.all([db.list("cafes"), db.list("cafe_requirements")]);
    rows = cafes.map((c) => {
      const out: Record<string, unknown> = { ...c, estimated_monthly_spend_sar: c.monthly_spend };
      for (const r of reqs.filter((x) => x.cafe_id === c.id)) {
        out[`${r.product}_brand`] = r.brand;
        out[`${r.product}_estimated_monthly_qty`] = r.monthly_qty;
        out[`${r.product}_unit`] = r.unit;
      }
      return out;
    });
    cols = ["id", "created_at", "cafe_name", "contact_name", "mobile", "email", "city", "branches", "estimated_monthly_spend_sar", "current_supplier", "stage", "archived", "next_action", "next_action_on",
      ...PRODUCTS.flatMap((p) => [`${p}_brand`, `${p}_estimated_monthly_qty`, `${p}_unit`]), "consent_at"];
  } else if (entity === "suppliers") {
    rows = await db.list("suppliers");
    cols = ["id", "created_at", "company_name", "contact_name", "phone", "email", "categories", "brands", "coverage", "delivery", "moq", "payment_terms", "status", "consent_at"];
  } else if (entity === "messages") {
    rows = await db.list("contact_messages");
    cols = ["id", "created_at", "name", "email", "phone", "topic", "message", "status"];
  } else if (entity === "demand") {
    const [c, r, o] = await Promise.all([db.list("cafes"), db.list("cafe_requirements"), db.list("orders")]);
    rows = demand(c, r, o).map((x) => ({ ...x, estimated_monthly_qty: x.estimated, confirmed_qty_last_30_days: x.confirmed }));
    cols = ["product", "brand", "unit", "cafes", "branches", "estimated_monthly_qty", "confirmed_qty_last_30_days"];
  } else if (isResource(entity)) {
    const [list, suppliers, cafes] = await Promise.all([db.list(entity), db.list("suppliers"), db.list("cafes")]);
    rows = (list as unknown as Record<string, unknown>[]).map((r) => ({
      ...r,
      supplier: suppliers.find((s) => s.id === r.supplier_id)?.company_name,
      cafe: cafes.find((c) => c.id === r.cafe_id)?.cafe_name,
    }));
    const def = RESOURCES[entity];
    cols = ["id", "created_at", "supplier", ...(entity === "orders" ? ["cafe"] : []), ...[...def.fields, ...(def.extra ?? [])].map((f) => f.name)];
  } else return new Response("Not found", { status: 404 });

  return new Response(toCsv(rows, cols), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="buyora-${entity}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
