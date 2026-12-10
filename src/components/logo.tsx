/**
 * The symbol: the "Ribbon B" from the company profile, a folded lowercase b.
 * Drawn in its source coordinates and fitted into a 24×24 box.
 */
export const MARK_B = "M41 23 77 39V79L109 65 151 85V139L99 165 41 139Z M77 112 108 98 118 103V120L98 130 77 121Z";
const FIT = "translate(2.7 0) scale(0.169) translate(-41 -23)";

export function MarkPaths({ body = "currentColor", core }: { body?: string; core?: string }) {
  return <path d={MARK_B} transform={FIT} fill={core ?? body} fillRule="evenodd" />;
}

export function Symbol({ className = "", accent = "currentColor" }: { className?: string; accent?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g className="origin-center transition-transform duration-500 ease-out-soft group-hover/logo:scale-[1.08]">
        <path d={MARK_B} transform={FIT} fill={accent} fillRule="evenodd" />
      </g>
    </svg>
  );
}

export function Logo({ className = "", accent }: { className?: string; accent?: string }) {
  return (
    <span dir="ltr" className={`group/logo inline-flex items-center gap-[0.36em] text-[1.6rem] leading-none ${className}`}>
      <Symbol className="size-[1.2em]" accent={accent} />
      <span className="font-[family-name:var(--font-latin)] font-bold tracking-[-0.055em] pb-[0.1em]">buyora<span style={{ color: accent }}>.</span></span>
      <span aria-hidden="true" className="h-[0.9em] w-px bg-current opacity-50" />
      <span dir="rtl" className="font-[family-name:var(--font-arabic)] font-semibold tracking-normal">بايورا</span>
    </span>
  );
}

/** Deterministic quarter-round tiling; the brand's only pattern. */
export function QuarterPattern({ cols, rows, className = "", seed = 7 }: { cols: number; rows: number; className?: string; seed?: number }) {
  const shapes = [
    "M0 0H10A10 10 0 0 1 0 10Z",
    "M10 0V10A10 10 0 0 1 0 0Z",
    "M10 10H0A10 10 0 0 1 10 0Z",
    "M0 10V0A10 10 0 0 1 10 10Z",
  ];
  const cells = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const n = (x * 31 + y * 17 + x * y * 13 + seed * 29) % 11;
      if (n > 6) continue;
      cells.push(<path key={`${x}-${y}`} d={shapes[n % 4]} transform={`translate(${x * 10} ${y * 10})`} opacity={n % 3 === 0 ? 1 : 0.45} />);
    }
  return (
    <svg viewBox={`0 0 ${cols * 10} ${rows * 10}`} className={className} fill="currentColor" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
      {cells}
    </svg>
  );
}
