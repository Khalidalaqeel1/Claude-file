import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteResource } from "@/app/admin/actions";
import { Empty, Head, Tag } from "@/components/admin/parts";
import { ConfirmButton, ResourceForm } from "@/components/admin/ui";
import { label, LABELS, pick } from "@/lib/admin/i18n";
import { isResource, RESOURCES, type FieldDef } from "@/lib/admin/resources";
import { fmtDate, fmtNumber } from "@/lib/locale";
import { adminLocale } from "@/lib/server/admin-locale";
import { requireAdmin } from "@/lib/server/auth";
import { sessionStore } from "@/lib/server/store";

export default async function Page({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<{ new?: string; edit?: string }> }) {
  await requireAdmin();
  const { resource } = await params;
  if (!isResource(resource)) notFound();
  const locale = await adminLocale();
  const t = pick(locale);
  const def = RESOURCES[resource];
  const { new: isNew, edit } = await searchParams;
  const db = await sessionStore();
  const [rows, suppliers, cafes, quotations, agreements] = await Promise.all([
    db.list(resource), db.list("suppliers"), db.list("cafes"), db.list("quotations"), db.list("agreements"),
  ]);
  const supplierName = new Map(suppliers.map((s) => [s.id, s.company_name]));
  const refs: Record<string, { id: string; name: string }[]> = {
    suppliers: suppliers.map((s) => ({ id: s.id, name: s.company_name })),
    cafes: cafes.map((c) => ({ id: c.id, name: c.cafe_name })),
    quotations: quotations.map((q) => ({ id: q.id, name: `${supplierName.get(q.supplier_id) ?? ""} · ${label(locale, q.product)} · ${q.brand}` })),
    agreements: agreements.map((a) => ({ id: a.id, name: a.title })),
  };
  const data = rows as unknown as Record<string, unknown>[];
  const editing = edit ? data.find((r) => r.id === edit) : undefined;
  const cols = [...def.fields, ...(def.extra ?? [])].filter((f) => !f.hideInTable);
  const show = (f: FieldDef, v: unknown) => {
    if (v == null || v === "") return <span className="text-ink/50">–</span>;
    if (f.type === "ref") return refs[f.ref!].find((r) => r.id === v)?.name ?? "–";
    if (f.type === "date") return fmtDate(String(v), locale);
    if (f.type === "number") return <span className="num">{fmtNumber(Number(v), locale, f.money ? 2 : 4)}</span>;
    if (f.name === "status") return <Tag>{label(locale, String(v))}</Tag>;
    return f.type === "select" ? label(locale, String(v)) : String(v);
  };
  return (
    <>
      <Head title={t(def.title)} lead={t(def.lead)} locale={locale} exports={resource}>
        <Link href={`/admin/${resource}?new=1`} className="btn btn-sm btn-forest">{t(def.addLabel)}</Link>
      </Head>
      {(isNew || editing) && (suppliers.length ? (
        <ResourceForm key={edit ?? "new"} k={resource} id={editing ? String(editing.id) : null} fields={def.fields} refs={refs} values={editing ?? {}} locale={locale}
          enumLabels={Object.fromEntries(Object.keys(LABELS).map((k) => [k, label(locale, k)]))} />
      ) : <p role="alert" className="mb-8 border-s-4 border-forest bg-white px-4 py-3">{t(["Add a supplier first, through the supplier application form.", "أضف مورّداً أولاً عبر نموذج طلب الموردين."])}</p>)}
      {data.length ? (
        <div className="relative overflow-x-auto bg-white"><table className="table">
          <thead><tr>{cols.map((f) => <th key={f.name} scope="col">{t(f.label)}</th>)}<th><span className="sr-only">{t(["Actions", "إجراءات"])}</span></th></tr></thead>
          <tbody>{data.map((r) => (
            <tr key={String(r.id)}>{cols.map((f) => <td key={f.name} className="whitespace-nowrap">{show(f, r[f.name])}</td>)}
              <td><div className="flex items-center gap-4"><Link className="link t-small" href={`/admin/${resource}?edit=${r.id}`}>{t(["Edit", "تعديل"])}</Link>
                <form action={deleteResource}><input type="hidden" name="key" value={resource} /><input type="hidden" name="id" value={String(r.id)} /><ConfirmButton label={t(["Delete", "حذف"])} confirm={t(["Confirm", "تأكيد"])} cancel={t(["Cancel", "إلغاء"])} /></form></div></td>
            </tr>))}</tbody>
        </table></div>
      ) : <Empty>{t(["Nothing recorded yet.", "لا توجد سجلات بعد."])}</Empty>}
    </>
  );
}
