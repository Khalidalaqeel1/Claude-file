"use client";
import { FileText } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { moveStage } from "@/app/admin/actions";
import type { Stage } from "@/lib/schemas";

export type Card = { id: string; name: string; meta: string; spend: string; next: string | null; overdue: boolean; invoice: boolean; stage: Stage };
type T = { moveTo: string; empty: string; invoice: string; failed: string };

export function Kanban({ cards: initial, stages, t }: { cards: Card[]; stages: { id: Stage; name: string }[]; t: T }) {
  const [cards, setCards] = useState(initial);
  const [over, setOver] = useState<Stage | null>(null);
  const [failed, setFailed] = useState(false);
  const [, start] = useTransition();
  useEffect(() => setCards(initial), [initial]);

  const move = (id: string, stage: Stage) => {
    const before = cards.find((c) => c.id === id)?.stage;
    if (!before || before === stage) return;
    const put = (s: Stage) => setCards((cs) => cs.map((c) => (c.id === id ? { ...c, stage: s } : c)));
    put(stage);
    setFailed(false);
    start(async () => {
      const ok = await moveStage(id, stage).catch(() => false);
      if (!ok) { put(before); setFailed(true); }
    });
  };

  return (
    <>
      {failed && <p role="alert" className="t-small mb-4 font-medium text-danger">{t.failed}</p>}
      <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-6 md:-mx-9 md:px-9">
        {stages.map((s) => {
          const list = cards.filter((c) => c.stage === s.id);
          return (
            <section key={s.id} aria-label={s.name}
              onDragOver={(e) => { e.preventDefault(); setOver(s.id); }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
              onDrop={(e) => { e.preventDefault(); setOver(null); move(e.dataTransfer.getData("text/plain"), s.id); }}
              className={`min-h-[22rem] relative w-64 shrink-0 p-3 transition-colors ${over === s.id ? "bg-lime" : "bg-paper-2"}`}>
              <h2 className="mb-3 flex items-baseline justify-between px-1 text-sm font-semibold">{s.name}<span className="num font-normal text-ink/70">{list.length}</span></h2>
              <ul className="space-y-2">
                {list.map((c) => (
                  <li key={c.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", c.id); e.dataTransfer.effectAllowed = "move"; }}
                    className="cursor-grab border border-ink/15 bg-white p-3 active:cursor-grabbing">
                    <Link href={`/admin/cafes/${c.id}`} className="font-semibold hover:underline">{c.name}</Link>
                    <p className="t-small text-ink/70">{c.meta}</p>
                    <p className="t-small num mt-1">{c.spend}</p>
                    {c.invoice && <p className="t-small mt-1 flex items-center gap-1.5 text-ink/75"><FileText size={14} aria-hidden="true" />{t.invoice}</p>}
                    {c.next && <p className={`t-small mt-2 border-t border-ink/10 pt-2 ${c.overdue ? "font-medium text-danger" : "text-ink/75"}`}>{c.next}</p>}
                    <select aria-label={`${t.moveTo}: ${c.name}`} value={c.stage} onChange={(e) => move(c.id, e.target.value as Stage)} className="field field-sm mt-3">
                      {stages.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                  </li>
                ))}
              </ul>
              {!list.length && <p className="t-small px-1 text-ink/60">{t.empty}</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
