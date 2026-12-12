import type { Locale } from "../locale";

export type L = [en: string, ar: string];
export const pick = (l: Locale) => (s: L) => s[l === "ar" ? 1 : 0];

/** Display names for stored enum values. */
export const LABELS: Record<string, L> = {
  coffee: ["Coffee", "القهوة"], dairy: ["Milk and dairy", "الألبان"], eggs: ["Eggs", "البيض"], poultry: ["Poultry", "الدواجن"],
  restaurant: ["Restaurant", "مطعم"], cafe: ["Café", "مقهى"], factory: ["Food production", "معمل إنتاج"],
  website: ["Website", "الموقع"], whatsapp: ["WhatsApp", "واتساب"], manual: ["Added by staff", "أضافه الفريق"],
  lt5k: ["Under SAR 5,000 / month", "أقل من ٥٬٠٠٠ ر.س شهريًا"], "5k_20k": ["SAR 5,000–20,000 / month", "٥٬٠٠٠–٢٠٬٠٠٠ ر.س شهريًا"], gt20k: ["Over SAR 20,000 / month", "أكثر من ٢٠٬٠٠٠ ر.س شهريًا"], unknown: ["Not known yet", "ما يدري حاليًا"],
  tray: ["trays", "طبق"], carton: ["cartons", "كرتون"], litre: ["litres", "لتر"], kg: ["kg", "كجم"], piece: ["pieces", "حبة"], pack: ["packs", "عبوة"],
  riyadh: ["Riyadh", "الرياض"], jeddah: ["Jeddah", "جدة"], makkah: ["Makkah", "مكة المكرمة"], madinah: ["Madinah", "المدينة المنورة"], dammam: ["Dammam", "الدمام"], khobar: ["Al Khobar", "الخبر"], other: ["Other city", "مدينة أخرى"],
  new: ["New", "جديد"], contacted: ["Contacted", "تم التواصل"], qualified: ["Qualified", "مؤهل"], won: ["Became a customer", "صار عميل"], lost: ["Closed", "مغلق"],
  confirmed: ["Confirmed", "مؤكد"], delivered: ["Delivered", "تم التوصيل"], cancelled: ["Cancelled", "ملغى"],
  type: ["Business type", "نوع النشاط"], categories: ["Products", "المنتجات"], quantity: ["Quantity", "الكمية"], city: ["City", "المدينة"], done: ["Complete", "مكتمل"], human: ["Asked for a person", "طلب شخص"],
  whatsapp_click: ["WhatsApp click", "ضغطة واتساب"], whatsapp_inbound: ["WhatsApp conversation", "محادثة واتساب"], website_submission: ["Website request", "طلب من الموقع"], order_confirmed: ["Confirmed order", "طلب مؤكد"],
  overdue: ["Overdue", "متأخر"], today: ["Due today", "مستحق اليوم"], upcoming: ["Upcoming", "قادم"], later: ["Later", "لاحقًا"], none: ["No date", "بدون موعد"], handled: ["Contacted", "تم التواصل"],
};
export const label = (l: Locale, k: string | null | undefined) => (k ? (LABELS[k] ? pick(l)(LABELS[k]) : k) : "");
