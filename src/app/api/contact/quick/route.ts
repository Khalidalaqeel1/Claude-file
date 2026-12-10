import type { NextRequest } from "next/server";
import { contactQuickSchema } from "@/lib/schemas";
import { handleIntake } from "@/lib/server/guard";
import { consentStamp } from "@/lib/server/intake";

/** Short contact message: name, mobile, message. */
export const POST = (req: NextRequest) =>
  handleIntake(req, "contact", contactQuickSchema, async (store, { mobile, ...data }) => {
    const [row] = await store.insert("contact_messages", [{ ...data, phone: mobile, email: "n/a", topic: "other", ...consentStamp() }]);
    return row.id;
  });
