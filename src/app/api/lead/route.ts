import type { NextRequest } from "next/server";
import { leadSchema } from "@/lib/schemas";
import { handleIntake } from "@/lib/server/guard";
import { saveLead } from "@/lib/server/intake";

/** The short website form. */
export const POST = (req: NextRequest) => handleIntake(req, "lead", leadSchema, saveLead);
