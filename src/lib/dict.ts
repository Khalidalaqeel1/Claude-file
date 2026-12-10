import { en } from "@/content/en";
import { ar } from "@/content/ar";
import type { Locale } from "./locale";

export type Dict = typeof en;
export const getDict = (l: Locale): Dict => (l === "ar" ? ar : en);