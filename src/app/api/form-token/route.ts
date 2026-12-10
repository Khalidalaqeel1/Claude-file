import { NextResponse } from "next/server";
import { issueToken } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ token: issueToken() }, { headers: { "Cache-Control": "no-store" } });
}