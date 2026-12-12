/** Click-to-chat links. Safe for client bundles. */

/** International format, digits only, e.g. 9665XXXXXXXX. */
// Falls back to the BUYORA business number: the host may not pass build variables through.
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "966531076231").replace(/\D/g, "");

export const waLink = (text: string) => (WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}` : null);
export const waWebLink = (text: string) => (WHATSAPP_NUMBER ? `https://web.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(text)}` : null);
