"use client";
import { useParams } from "next/navigation";

const copy = {
  en: ["Something went wrong on our side.", "Please try again. If it keeps happening, contact us.", "Try again"],
  ar: ["حدث خطأ من جانبنا.", "يرجى المحاولة مرة أخرى، وإن تكرر الخطأ فتواصل معنا.", "حاول مرة أخرى"],
};

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const [title, body, cta] = copy[useParams().locale === "ar" ? "ar" : "en"];
  return (
    <section className="wrap section">
      <h1 className="t-1">{title}</h1>
      <p className="t-lead mt-5 text-ink/75">{body}</p>
      <button type="button" onClick={reset} className="btn btn-forest mt-9">{cta}</button>
    </section>
  );
}