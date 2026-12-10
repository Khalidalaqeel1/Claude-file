import type { NextRequest } from "next/server";
import { cafeSchema } from "@/lib/schemas";
import { handleIntake } from "@/lib/server/guard";
import { attach, consentStamp } from "@/lib/server/intake";

export const POST = (req: NextRequest) =>
  handleIntake(req, "cafe", cafeSchema, async (store, { requirements, consent: _, ...cafe }, files) => {
    const [row] = await store.insert("cafes", [{ ...cafe, ...consentStamp() }]);
    try {
      await store.insert("cafe_requirements", requirements.map((r) => ({ ...r, cafe_id: row.id })));
      await attach(store, "invoices", { cafe_id: row.id }, files);
    } catch (e) {
      // All or nothing: a retry must not leave a partial duplicate behind.
      await store.remove("cafes", row.id).catch(() => {});
      throw e;
    }
    return row.id;
  });