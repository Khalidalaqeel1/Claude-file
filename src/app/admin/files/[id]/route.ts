import { readFile } from "node:fs/promises";
import { currentAdmin } from "@/lib/server/auth";
import { localFilePath } from "@/lib/server/local-store";
import { sessionStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Staff-only: redirects to a 60-second signed link. Files are always downloaded, never rendered inline. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentAdmin())) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const db = await sessionStore();
  const doc = await db.get("documents", id);
  if (!doc) return new Response("Not found", { status: 404 });
  const url = await db.signedUrl(doc.bucket, doc.path, doc.filename);
  if (url) return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  return new Response(new Uint8Array(await readFile(/* turbopackIgnore: true */ localFilePath(doc.bucket, doc.path))), {
    headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(doc.filename)}`, "Cache-Control": "private, no-store" },
  });
}
