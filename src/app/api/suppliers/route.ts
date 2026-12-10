import type { NextRequest } from "next/server";
import { supplierSchema } from "@/lib/schemas";
import { handleIntake } from "@/lib/server/guard";
import { attach, consentStamp } from "@/lib/server/intake";

export const POST = (req: NextRequest) =>
  handleIntake(req, "supplier", supplierSchema, async (store, { consent: _, ...supplier }, files) => {
    const [row] = await store.insert("suppliers", [{ ...supplier, ...consentStamp() }]);
    try {
      await attach(store, "catalogues", { supplier_id: row.id }, files);
    } catch (e) {
      await store.remove("suppliers", row.id).catch(() => {});
      throw e;
    }
    return row.id;
  });