import type { NextRequest } from "next/server";
import { contactSchema } from "@/lib/schemas";
import { handleIntake } from "@/lib/server/guard";
import { consentStamp } from "@/lib/server/intake";

export const POST = (req: NextRequest) =>
  handleIntake(req, "contact", contactSchema, async (store, { consent: _, ...message }) => {
    const [row] = await store.insert("contact_messages", [{ ...message, ...consentStamp() }]);
    return row.id;
  });