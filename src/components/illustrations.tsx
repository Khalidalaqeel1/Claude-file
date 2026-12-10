import { MarkPaths } from "./logo";

/** Product illustrations, drawn only from straight edges and the quarter-round. */
export function BeansArt() {
  const bean = (x: number, y: number, r: number, rot: number, solid: boolean) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rot}) scale(${r / 50})`}>
      <ellipse rx="35" ry="50" fill={solid ? "#D6F5A3" : "#102D25"} stroke="#D6F5A3" strokeWidth={solid ? 0 : 2.6} />
      <path d="M0 -50C-20 -26 20 -14 0 0C-20 14 20 26 0 50" fill="none" stroke={solid ? "#102D25" : "#D6F5A3"} strokeWidth="4" />
    </g>
  );  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <path d="M100 300A150 150 0 0 1 250 150V300Z" fill="#D6F5A3" opacity=".1" />
      <path d="M250 300V66H394V300Z" fill="#F5F4EC" />
      <path d="M250 66H394V38H250Z" fill="#D6F5A3" />
      <path d="M250 52H394" stroke="#102D25" strokeWidth="1.6" strokeDasharray="5 5" />
      <path d="M368 66H394V300H352Z" fill="#102D25" opacity=".12" />
      <path d="M250 204H356V300H250Z" fill="#102D25" />
      <path d="M250 300A96 96 0 0 1 346 204H356V300Z" fill="#24493D" />
      <circle cx="303" cy="96" r="7" fill="none" stroke="#102D25" strokeWidth="2" />
      <g transform="translate(303 152) scale(.62)">
        <g transform="rotate(38)"><ellipse rx="34" ry="50" fill="#102D25" />
        <path d="M0 -50C-20 -26 20 -14 0 0C-20 14 20 26 0 50" fill="none" stroke="#F5F4EC" strokeWidth="5" /></g>
      </g>
      {bean(196, 262, 44, 18, true)}
      {bean(132, 270, 34, 78, false)}
      {bean(172, 188, 30, -24, false)}
      {bean(66, 276, 26, 8, true)}
      {bean(432, 274, 30, 50, true)}
    </svg>
  );
}

export function CupsArt() {
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <path d="M480 300A170 170 0 0 0 310 130V300Z" fill="#102D25" opacity=".1" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M74 ${108 + i * 26}H168L158 ${300}H84Z`} fill={i % 2 ? "#F5F4EC" : "#fff"} stroke="#102D25" strokeWidth="2" strokeLinejoin="round" />
      ))}
      <path d="M66 98H176V110H66Z" fill="#102D25" />
      <path d="M206 92H334L318 300H222Z" fill="#102D25" />
      <path d="M212.500 168H327.500L321 252H219Z" fill="#F5F4EC" />
      <g transform="translate(246 186) scale(2)" fill="#102D25">
        <MarkPaths />
      </g>
      <path d="M196 76H344V92H196Z" fill="#102D25" />
      <path d="M212 76A26 26 0 0 1 238 50H302A26 26 0 0 1 328 76Z" fill="#102D25" />
      <path d="M368 148H452L442 300H378Z" fill="#fff" stroke="#102D25" strokeWidth="2" strokeLinejoin="round" />
      <path d="M371 190H449L442 300H378Z" fill="#102D25" opacity=".2" />
      <path d="M360 148A50 50 0 0 1 410 98A50 50 0 0 1 460 148Z" fill="none" stroke="#102D25" strokeWidth="2" />
      <path d="M418 140 432 60H448" fill="none" stroke="#102D25" strokeWidth="5" />
      <path d="M386 206H406V226H386ZM414 222H434V242H414Z" fill="#fff" opacity=".85" />
    </svg>
  );
}
export function DairyArt() {
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <path d="M0 300V170A130 130 0 0 1 130 300Z" fill="#102D25" opacity=".08" />
      <path d="M130 300V126L160 74H236L266 126V300Z" fill="#fff" />
      <path d="M266 300V126L236 74V300Z" fill="#102D25" opacity=".1" />
      <path d="M160 74V44H236V74Z" fill="#102D25" />
      <path d="M130 126H266" stroke="#102D25" strokeWidth="2" />
      <path d="M130 300V212A34 34 0 0 0 164 178A34 34 0 0 0 198 212A34 34 0 0 0 232 178A34 34 0 0 0 266 212V300Z" fill="#102D25" />
      <path d="M130 300V126L160 74H236L266 126V300" fill="none" stroke="#102D25" strokeWidth="2" />
      <path d="M306 300V188A34 34 0 0 1 318 162V126H358V162A34 34 0 0 1 370 188V300Z" fill="#fff" stroke="#102D25" strokeWidth="2" />
      <path d="M307 224H369V299H307Z" fill="#D6F5A3" /><path d="M314 108H362V126H314Z" fill="#102D25" />
      <path d="M394 300V246H462V300Z" fill="#fff" stroke="#102D25" strokeWidth="2" /><path d="M388 232H468V246H388Z" fill="#102D25" />
      <path d="M50 300 106 236V300Z" fill="#D6F5A3" stroke="#102D25" strokeWidth="2" strokeLinejoin="round" /><circle cx="90" cy="280" r="6" fill="#102D25" /><circle cx="74" cy="290" r="4" fill="#102D25" />
    </svg>
  );
}

export function SweetsArt() {
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <path d="M480 300V130A170 170 0 0 0 310 300Z" fill="#D6F5A3" opacity=".1" />
      <path d="M20 296C20 214 74 156 140 156C206 156 260 214 260 296C224 296 208 274 202 250C184 230 96 230 78 250C72 274 56 296 20 296Z" fill="#D6F5A3" />
      <path d="M104 162 78 250M176 162 202 250M140 156V235M62 190 34 290M218 190 246 290" fill="none" stroke="#102D25" strokeWidth="3" strokeLinecap="round" />
      <path d="M284 300V206L404 160V300Z" fill="#F5F4EC" />
      <path d="M284 206 404 160 424 178V196L284 224Z" fill="#D6F5A3" />
      <path d="M284 252H404V266H284Z" fill="#24493D" />
      <path d="M404 160 424 178V300H404Z" fill="#F5F4EC" opacity=".6" />
      <circle cx="372" cy="152" r="17" fill="#D6F5A3" stroke="#102D25" strokeWidth="3" /><path d="M372 136C374 124 382 118 390 116" fill="none" stroke="#D6F5A3" strokeWidth="3" strokeLinecap="round" />
      <circle cx="452" cy="276" r="24" fill="none" stroke="#D6F5A3" strokeWidth="2.600" /><circle cx="444" cy="270" r="3.500" fill="#D6F5A3" /><circle cx="460" cy="268" r="3.500" fill="#D6F5A3" /><circle cx="452" cy="284" r="3.500" fill="#D6F5A3" />
    </svg>
  );
}
