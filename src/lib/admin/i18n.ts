import type { Locale } from "../locale";

export type L = [en: string, ar: string];
export const pick = (l: Locale) => (s: L) => s[l === "ar" ? 1 : 0];

/** Display names for stored enum values. */
export const LABELS: Record<string, L> = {
  coffee_beans: ["Coffee beans", "البن"], cups: ["Cups", "الأكواب"], dairy: ["Milk and dairy", "الحليب ومشتقاته"], sweets_bakery: ["Sweets and bakery", "السويت والمخبوزات"], other: ["Other", "أخرى"],
  kg: ["kg", "كجم"], litre: ["litres", "لتر"], piece: ["pieces", "حبة"], carton: ["cartons", "كرتون"],
  new_lead: ["New Lead", "عميل جديد"], contacted: ["Contacted", "تم التواصل"], qualified: ["Qualified", "مؤهل"],
  invoice_received: ["Invoice Received", "استُلمت الفاتورة"], offer_presented: ["Offer Presented", "قُدّم العرض"], active_member: ["Active Member", "عضو نشط"],
  riyadh: ["Riyadh", "الرياض"], jeddah: ["Jeddah", "جدة"], makkah: ["Makkah", "مكة المكرمة"], madinah: ["Madinah", "المدينة المنورة"], dammam: ["Dammam", "الدمام"], khobar: ["Al Khobar", "الخبر"],
  new: ["New", "جديد"], in_review: ["In review", "قيد المراجعة"], approved: ["Approved", "مقبول"], declined: ["Declined", "مرفوض"], handled: ["Handled", "تمت المعالجة"],
  received: ["Received", "مستلم"], negotiating: ["Negotiating", "قيد التفاوض"], accepted: ["Accepted", "مقبول"], rejected: ["Rejected", "مرفوض"], expired: ["Expired", "منتهٍ"],
  draft: ["Draft", "مسودة"], signed: ["Signed", "موقّع"], ended: ["Ended", "منتهٍ"],
  confirmed: ["Confirmed", "مؤكد"], delivered: ["Delivered", "تم التوصيل"], cancelled: ["Cancelled", "ملغى"],
  expected: ["Expected", "متوقع"], invoiced: ["Invoiced", "مفوتر"], paid: ["Paid", "مدفوع"],
  cafe: ["Café membership", "عضوية المقاهي"], supplier: ["Supply", "التوريد"], press: ["Press", "الإعلام"],
};
export const label = (l: Locale, k: string | null | undefined) => (k ? (LABELS[k] ? pick(l)(LABELS[k]) : k) : "");
