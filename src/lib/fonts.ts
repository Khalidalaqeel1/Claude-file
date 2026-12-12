import { IBM_Plex_Sans_Arabic, Manrope } from "next/font/google";

const latin = Manrope({ subsets: ["latin"], variable: "--font-latin", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-arabic", display: "swap" });

export const fontVars = `${latin.variable} ${arabic.variable}`;
