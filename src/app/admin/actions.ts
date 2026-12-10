"use server";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isResource, parseResource } from "@/lib/admin/resources";
import { isLocale, LOCALE_COOKIE } from "@/lib/locale";
import { STAGES, type Stage } from "@/lib/schemas";
import { requireAdmin, signIn, signOut } from "@/lib/server/auth";
import { clientKey } from "@/lib/server/guard";
import { intakeStore, sessionStore, Unavailable } from "@/lib/server/store";

const uuid = z.uuid();
const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);

export async function login(_: string | null, form: FormData): Promise<string | null> {
  try {
    if (!(await intakeStore().hitRateLimit(clientKey(await headers(), "login"), 8, 900))) return "rate";
  } catch (e) {
    if (!(e instanceof Unavailable)) console.error("[login]", e instanceof Error ? e.message : "unknown error");
    return "unavailable";
  }
  if (!(await signIn(str(form, "email", 254), String(form.get("password") ?? "").slice(0, 200)))) return "invalid";
  redirect("/admin");
}

export async function logout() {
  await signOut();
  redirect("/admin/login");
}

export async function setLanguage(form: FormData) {
  const l = form.get("locale");
  if (isLocale(l)) (await cookies()).set(LOCALE_COOKIE, l, { path: "/", maxAge: 31536000, sameSite: "lax" });
  revalidatePath("/admin", "layout");
}

export async function moveStage(cafeId: string, stage: string): Promise<boolean> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(cafeId).success || !(STAGES as readonly string[]).includes(stage)) return false;
  const db = await sessionStore();
  const cafe = await db.get("cafes", cafeId);
  if (!cafe) return false;
  if (cafe.stage !== stage) {
    await db.update("cafes", cafeId, { stage: stage as Stage });
    await db.insert("activities", [{ cafe_id: cafeId, kind: "stage", body: `${cafe.stage}>${stage}`, author: admin.email }]);
  }
  revalidatePath("/admin", "layout");
  return true;
}

export async function stageForm(form: FormData) {
  await moveStage(str(form, "id"), str(form, "stage"));
}

export async function addNote(form: FormData) {
  const admin = await requireAdmin();
  const id = str(form, "id"), body = str(form, "body", 4000);
  if (!uuid.safeParse(id).success || !body) return;
  await (await sessionStore()).insert("activities", [{ cafe_id: id, kind: "note", body, author: admin.email }]);
  revalidatePath(`/admin/cafes/${id}`);
}

export async function setNextAction(form: FormData) {
  await requireAdmin();
  const id = str(form, "id"), on = str(form, "next_action_on", 10);
  if (!uuid.safeParse(id).success) return;
  await (await sessionStore()).update("cafes", id, {
    next_action: str(form, "next_action") || null,
    next_action_on: /^\d{4}-\d{2}-\d{2}$/.test(on) ? on : null,
  });
  revalidatePath("/admin", "layout");
}

export async function setArchived(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  if (!uuid.safeParse(id).success) return;
  await (await sessionStore()).update("cafes", id, { archived: form.get("archived") === "true" });
  revalidatePath("/admin", "layout");
}

/** Permanent erasure, for data-subject requests. Files go first so none are orphaned. */
export async function eraseRecord(form: FormData) {
  await requireAdmin();
  const id = str(form, "id"), table = str(form, "table");
  if (!uuid.safeParse(id).success || (table !== "cafes" && table !== "suppliers" && table !== "contact_messages")) return;
  const db = await sessionStore();
  if (table !== "contact_messages") {
    if (table === "suppliers")
      for (const t of ["quotations", "agreements", "orders", "commissions"] as const)
        if ((await db.list(t, { eq: { supplier_id: id } })).length) redirect(`/admin/suppliers/${id}?error=linked`);
    const docs = await db.list("documents", { eq: table === "cafes" ? { cafe_id: id } : { supplier_id: id } });
    for (const b of ["invoices", "catalogues"] as const) await db.removeFiles(b, docs.filter((d) => d.bucket === b).map((d) => d.path));
  }
  await db.remove(table, id);
  revalidatePath("/admin", "layout");
  redirect(table === "cafes" ? "/admin/cafes" : table === "suppliers" ? "/admin/suppliers" : "/admin/messages");
}

export async function setSupplierStatus(form: FormData) {
  await requireAdmin();
  const id = str(form, "id"), status = z.enum(["new", "in_review", "approved", "declined"]).safeParse(form.get("status"));
  if (!uuid.safeParse(id).success || !status.success) return;
  await (await sessionStore()).update("suppliers", id, { status: status.data });
  revalidatePath("/admin", "layout");
}

export async function setMessageStatus(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  if (!uuid.safeParse(id).success) return;
  await (await sessionStore()).update("contact_messages", id, { status: form.get("status") === "handled" ? "handled" : "new" });
  revalidatePath("/admin/messages");
}

export type SaveState = { errors?: Record<string, true>; failed?: boolean } | null;

export async function saveResource(key: string, id: string | null, _: SaveState, form: FormData): Promise<SaveState> {
  await requireAdmin();
  if (!isResource(key) || (id !== null && !uuid.safeParse(id).success)) return { failed: true };
  const { data, errors } = parseResource(key, Object.fromEntries(form));
  if (errors) return { errors };
  try {
    const db = await sessionStore();
    if (id) await db.update(key, id, data as never);
    else await db.insert(key, [data as never]);
  } catch (e) {
    console.error(`[admin:${key}]`, e instanceof Error ? e.message : "unknown error");
    return { failed: true };
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/${key}`);
}

export async function deleteResource(form: FormData) {
  await requireAdmin();
  const key = str(form, "key"), id = str(form, "id");
  if (!isResource(key) || !uuid.safeParse(id).success) return;
  await (await sessionStore()).remove(key, id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/${key}`);
}
