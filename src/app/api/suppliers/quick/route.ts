import type { NextRequest } from "next/server";
import { supplierQuickSchema } from "@/lib/schemas";
import { handleIntake } from "@/lib/server/guard";
import { consentStamp } from "@/lib/server/intake";

/** Short supplier sign-up. Details the short form does not ask for are gathered on the call. */
export const POST = (req: NextRequest) =>
  handleIntake(req, "supplier", supplierQuickSchema, async (store, { mobile, ...data }) => {
    const [row] = await store.insert("suppliers", [{
      ...data,
      phone: mobile,
      email: "n/a",
      categories: ["other"],
      coverage: "",
      delivery: "",
      moq: "",
      payment_terms: "",
      ...consentStamp(),
    }]);
    return row.id;
  });
