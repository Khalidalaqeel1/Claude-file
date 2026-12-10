import type { NextRequest } from "next/server";
import { quickJoinSchema } from "@/lib/schemas";
import { handleIntake } from "@/lib/server/guard";
import { consentStamp } from "@/lib/server/intake";

/** Short sign-up. Columns the short form does not ask for get neutral placeholders. */
export const POST = (req: NextRequest) =>
  handleIntake(req, "join", quickJoinSchema, async (store, data) => {
    const [row] = await store.insert("cafes", [{
      ...data,
      email: "n/a",
      city: "other",
      monthly_spend: 0,
      current_supplier: null,
      ...consentStamp(),
    }]);
    return row.id;
  });
