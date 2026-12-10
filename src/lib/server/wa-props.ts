import "server-only";
import QRCode from "qrcode";
import type { Wa } from "@/components/site/wa-cta";
import type { Dict } from "../dict";
import type { Locale } from "../locale";
import type { Category, Sector } from "../schemas";
import { requestHref, waText } from "../site";
import { waLink } from "../wa";

/** The WhatsApp button's text, QR code and fallback for one page, built at render time. */
export async function waProps(locale: Locale, d: Dict, ctx: { product?: Category; sector?: Sector } = {}): Promise<Wa> {
  const text = waText(d, ctx);
  const link = waLink(text);
  const qr = link ? await QRCode.toString(link, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#102d25ff", light: "#ffffffff" } }) : null;
  return { text, qr, fallback: requestHref(locale, ctx), h: d.common.handoff, ...ctx };
}
