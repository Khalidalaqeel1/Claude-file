/** Click-to-chat links. Safe for client bundles. */

/** International format, digits only, e.g. 9665XXXXXXXX. */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, "");

export const waLink = (text: string) => (WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}` : null);
export const waWebLink = (text: string) => (WHATSAPP_NUMBER ? `https://web.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(text)}` : null);
