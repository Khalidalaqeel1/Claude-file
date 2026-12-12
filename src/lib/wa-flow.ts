import { CATEGORIES, SECTOR_CATEGORIES, type Category, type Sector, type SpendBand } from "./schemas";
import type { WaStep } from "./types";
import { latinDigits } from "./calc";

/**
 * The automated WhatsApp reply. It qualifies a request one question at a time:
 * activity → product categories → monthly quantity or spend → city (if unknown).
 * Pure: given the current state and what the customer sent, it returns the next
 * state and the reply. The webhook stores and sends; this decides.
 */

export type FlowState = {
  step: WaStep;
  business_type?: Sector;
  categories?: Category[];
  spend_band?: SpendBand;
  quantity_note?: string;
  city?: string;
  product?: Category;
};
export type Row = { id: string; title: string; description?: string };
export type Reply =
  | { kind: "text"; body: string }
  | { kind: "list"; body: string; button: string; rows: Row[] };
export type Input = { id?: string; text?: string };

export const T = {
  hello: "هلا فيك! نساعدك تلقى خيارات التوريد المناسبة، بس كم سؤال سريع.",
  type: "وش نوع نشاطك؟",
  categories: "وش المنتجات اللي تحتاجها؟",
  quantity: "كم تقريبًا احتياجك الشهري؟ اختر من القائمة، أو اكتب الكمية أو المبلغ.",
  city: "وين موقع التوصيل؟ اكتب المدينة والحي، أو اختر من القائمة.",
  done: "تمام، وصلنا احتياجك. فريق بايورا بيتواصل معك بخصوص الأصناف وخيارات التوريد.",
  human: "أبشر، بيتواصل معك أحد من فريق بايورا في أقرب وقت.",
  retry: "ما فهمت اختيارك، اختر من القائمة لو تكرمت.",
  choose: "اختر",
} as const;

const HUMAN: Row = { id: "human", title: "كلّم شخص من الفريق" };
const TYPES: Row[] = [
  { id: "type:cafe", title: "مقهى" },
  { id: "type:restaurant", title: "مطعم" },
  { id: "type:factory", title: "معمل إنتاج غذائي" },
  HUMAN,
];
const CAT_LABEL: Record<Category, string> = { coffee: "قهوة", dairy: "ألبان", eggs: "بيض", poultry: "دواجن" };
// WhatsApp has no multi-select, so each combination of the business's products is one row, singles first.
const combos = (cats: readonly Category[]): Category[][] =>
  Array.from({ length: 2 ** cats.length - 1 }, (_, i) => cats.filter((_, j) => (i + 1) & (1 << j))).sort((a, b) => a.length - b.length);
const catsFor = (sector?: Sector): Row[] => {
  const all = sector ? SECTOR_CATEGORIES[sector] : CATEGORIES;
  return [
    ...combos(all).map((c) => ({ id: `cat:${c.join("+")}`, title: c.length === all.length && c.length > 2 ? "كلها" : c.map((x) => CAT_LABEL[x]).join(" + ") })),
    HUMAN,
  ];
};
const QTY: Row[] = [
  { id: "qty:lt5k", title: "أقل من 5,000 ر.س" },
  { id: "qty:5k_20k", title: "5,000 – 20,000 ر.س" },
  { id: "qty:gt20k", title: "أكثر من 20,000 ر.س" },
  { id: "qty:unknown", title: "ما أدري حاليًا" },
  HUMAN,
];
const CITY: Row[] = [{ id: "city:riyadh", title: "الرياض" }, HUMAN];

const norm = (s = "") => latinDigits(s).normalize("NFKC").toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();

export function parseSector(s?: string): Sector | undefined {
  const t = norm(s);
  if (/مقهي|مقهاي|كافيه|كوفي|قهوه|cafe|café|coffee/.test(t)) return "cafe";
  if (/مطعم|restaurant/.test(t)) return "restaurant";
  if (/معمل|مصنع|انتاج|factory|production|bakery|مخبز/.test(t)) return "factory";
  return undefined;
}

export function parseCategories(s?: string, sector?: Sector): Category[] {
  const t = norm(s);
  if (/الثلاث|كلها|الكل|all/.test(t)) return [...(sector ? SECTOR_CATEGORIES[sector] : CATEGORIES)];
  const out: Category[] = [];
  if (/قهوه|كوفي|اسبريسو|coffee|espresso/.test(t)) out.push("coffee");
  if (/البان|لبان|حليب|لبن|جبن|زبد|dairy|milk/.test(t)) out.push("dairy");
  if (/بيض|egg/.test(t)) out.push("eggs");
  if (/دواجن|دجاج|فراخ|poultry|chicken/.test(t)) out.push("poultry");
  return out;
}

const wantsHuman = (inp: Input) => inp.id === "human" || /موظف|شخص|انسان|احد من الفريق|human|agent|person/.test(norm(inp.text));

const ask = (step: WaStep, sector?: Sector, body: string = T[step as "type"]): Reply =>
  step === "type" ? { kind: "list", body, button: T.choose, rows: TYPES }
  : step === "categories" ? { kind: "list", body, button: T.choose, rows: catsFor(sector) }
  : step === "quantity" ? { kind: "list", body, button: T.choose, rows: QTY }
  : step === "city" ? { kind: "list", body, button: T.choose, rows: CITY }
  : { kind: "text", body: step === "human" ? T.human : T.done };

/** The step after this one, skipping what we already know. */
function after(s: FlowState, knownCity: boolean): WaStep {
  if (!s.business_type) return "type";
  if (!s.categories?.length) return "categories";
  if (!s.spend_band && !s.quantity_note) return "quantity";
  if (!s.city && !knownCity) return "city";
  return "done";
}

/** The first message of a conversation: the prefilled text may already name the product or activity. */
export function start(firstText: string | undefined, knownCity = false): { state: FlowState; replies: Reply[] } {
  const s: FlowState = { step: "type" };
  const sector = parseSector(firstText);
  if (sector) s.business_type = sector;
  const cats = parseCategories(firstText);
  if (cats.length === 1) s.product = cats[0];
  if (wantsHuman({ text: firstText })) return { state: { ...s, step: "human" }, replies: [ask("human")] };
  s.step = after(s, knownCity);
  return { state: s, replies: [{ kind: "text", body: T.hello }, ask(s.step, s.business_type)] };
}

export function advance(state: FlowState, inp: Input, knownCity = false): { state: FlowState; replies: Reply[] } {
  if (state.step === "done" || state.step === "human") return { state, replies: [] };
  if (wantsHuman(inp)) return { state: { ...state, step: "human" }, replies: [ask("human")] };
  const s = { ...state };
  const id = inp.id ?? "";
  let ok = false;
  if (s.step === "type") {
    const v = id.startsWith("type:") ? (id.slice(5) as Sector) : parseSector(inp.text);
    if (v === "cafe" || v === "restaurant" || v === "factory") { s.business_type = v; ok = true; }
  } else if (s.step === "categories") {
    const v = id.startsWith("cat:") ? (id.slice(4).split("+").filter((x) => (CATEGORIES as readonly string[]).includes(x)) as Category[]) : parseCategories(inp.text, s.business_type);
    if (v.length) { s.categories = [...new Set(v)]; ok = true; }
  } else if (s.step === "quantity") {
    if (id.startsWith("qty:")) {
      const b = id.slice(4) as SpendBand;
      if (["lt5k", "5k_20k", "gt20k", "unknown"].includes(b)) { s.spend_band = b; ok = true; }
    } else if (inp.text?.trim()) {
      const t = inp.text.trim().slice(0, 300);
      if (/ما ادري|ما اعرف|مدري|مو متاكد|لا اعرف|don.?t know|not sure/.test(norm(t))) s.spend_band = "unknown";
      else s.quantity_note = t;
      ok = true;
    }
  } else if (s.step === "city") {
    if (id === "city:riyadh") { s.city = "riyadh"; ok = true; }
    else if (inp.text?.trim()) { s.city = inp.text.trim().slice(0, 80); ok = true; }
  }
  if (!ok) return { state: s, replies: [{ kind: "text", body: T.retry }, ask(s.step, s.business_type)] };
  s.step = after(s, knownCity);
  return { state: s, replies: [ask(s.step, s.business_type)] };
}

/** Plain-text rendering of a reply, for the stored transcript. */
export const replyText = (r: Reply) => (r.kind === "text" ? r.body : `${r.body}\n${r.rows.map((x) => `• ${x.title}`).join("\n")}`);
