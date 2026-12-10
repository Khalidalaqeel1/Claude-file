import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "BUYORA. Dairy, eggs and poultry for food businesses.";

const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#F5F4EC" fill-rule="evenodd" d="M2.5 4.4 8.3 0V9.72A8.2 8.2 0 1 1 8.3 21.88V24H2.5ZM13.8 11A4.8 4.8 0 1 0 13.8 20.6A4.8 4.8 0 1 0 13.8 11Z"/><circle cx="13.8" cy="15.8" r="3.1" fill="#D6F5A3"/></svg>`;

// Wordmark only: the image renderer does not shape Arabic, so both languages share it.
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#102D25", color: "#F5F4EC", padding: 80 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 84, fontWeight: 700, letterSpacing: -4 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/svg+xml;base64,${Buffer.from(mark).toString("base64")}`} width={88} height={88} alt="" />
          buyora.
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 92, lineHeight: 1.06, letterSpacing: -4 }}>
          <span>Dairy, eggs, poultry.</span>
          <span style={{ color: "#D6F5A3" }}>For food businesses.</span>
        </div>
      </div>
    ),
    size,
  );
}
