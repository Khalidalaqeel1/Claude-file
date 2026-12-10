"use client";
import Link from "next/link";
import { useParams } from "next/navigation";

const copy = {
  en: ["This page does not exist.", "The link may be out of date. The homepage is a good place to start again.", "Go to the homepage"],
  ar: ["هذه الصفحة غير موجودة.", "قد يكون الرابط قديماً. يمكنك البدء من الصفحة الرئيسية.", "العودة إلى الرئيسية"],
};

export default function NotFound() {
  const locale = useParams().locale === "ar" ? "ar" : "en";
  const [title, body, cta] = copy[locale];
  return (
    <section className="wrap section">
      <h1 className="t-1">{title}</h1>
      <p className="t-lead mt-5 text-ink/75">{body}</p>
      <Link href={`/${locale}`} className="btn btn-forest mt-9">{cta}</Link>
    </section>
  );
}