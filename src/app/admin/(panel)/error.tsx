"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const ar = typeof document !== "undefined" && document.documentElement.lang === "ar";
  return (
    <div>
      <h1 className="t-2">{ar ? "تعذر تحميل البيانات." : "The data could not be loaded."}</h1>
      <button type="button" className="btn btn-sm btn-forest mt-5" onClick={reset}>{ar ? "حاول مجدداً" : "Try again"}</button>
    </div>
  );
}
