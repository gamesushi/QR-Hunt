import type { T } from "./common";

// Diagrams for the online trial. Positions and lettering are fictional.
const ink = "#173e3d",
  red = "#e65035",
  gold = "#ffbf57",
  cream = "#fff5d6";
function Blossom({ kind = 0 }: { kind?: number }) {
  return (
    <g>
      {Array.from({ length: 5 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${72 * i})`}
          d="M0 0 Q-24 -16 -6 -30 L0 -24 L6 -30 Q24 -16 0 0"
          fill={["#fff6de", "#ffb8b0", "#fb837b", "#ffd069"][kind]}
          stroke="#973d43"
          strokeWidth="1.5"
        />
      ))}
      <circle r="13" fill={ink} />
      <text y={6} fontSize="17" fontWeight="bold" fill="white" textAnchor="middle">
        {[1, 3, 5, 8][kind]}
      </text>
    </g>
  );
}
function Bench({ x, large }: { x: number; large?: boolean }) {
  return (
    <g transform={`translate(${x},52)`} stroke={ink} strokeWidth="3" strokeLinejoin="round">
      <path d="M-40 41V-16l20 11 20 -22 20 22 20-11v57Z" fill={large ? "#e88343" : gold} />
      <path d="M-28 10h56m-55 11h54M-36 40v19m72-19v19" />
      <path d="M-44 29h88l8 13H-52Z" fill={cream} />
      <circle cy="-11" r="4" fill={red} stroke="none" />
    </g>
  );
}
function Guardian({ x, right }: { x: number; right: boolean }) {
  return (
    <g
      transform={`translate(${x},102) scale(${right ? -1 : 1},1)`}
      stroke={ink}
      strokeWidth="2.8"
      strokeLinejoin="round"
    >
      <path d="M-10 28Q-45 9-29-2 Q-18-7-23 5" fill="#abbeb0" />
      <path d="M-20 33Q-26 8-3-14L13-8L18 28L23 33Z" fill="#aabfb2" />
      <path d="M-18-18Q-32-37-17-37Q-5-49 4-35Q15-42 18-26L26-18L20-1L0 3Q-23-3-18-18Z" fill="#c4d5c0" />
      <path d="M-14-28l-7-15 16 9m15 19l15 1-8 5z" fill={ink} />
      <circle cx="9" cy="-21" r="2" />
      <path d="M-22 3L11 7" stroke={red} strokeWidth="6" />
      <path d="M-30 33h61v13h-61z" fill={cream} />
    </g>
  );
}
export function PostcardArt({ step, t }: { step: number; t: T }) {
  const captions = [
    t("俯视六边形桌，两条桌边各放着一封信。", "六角形の机を上から見ると、二辺に一通ずつ手紙がある。"),
    t("两张椅子前的球从左到右标着 5、8、1、6、9、4、2。", "椅子の前の球の番号は左から5、8、1、6、9、4、2。"),
    t("鸟居左右各有两只狛犬。", "鳥居の左右に狛犬が二体ずつ。"),
    t("花心的编号是 1、3、5、1、5、8、3。", "花の番号は1、3、5、1、5、8、3。"),
    t("邮筒上从左至右写着樱花、狛犬、木桌、红球。", "ポストの順番は桜、狛犬、机、赤い球。"),
  ];
  return (
    <svg className="post-art" viewBox="0 0 400 184" role="img" aria-label={captions[step]}>
      <rect width="400" height="184" fill={step === 3 ? "#fde2d7" : "#bde5d9"} />
      <circle cx="331" cy="54" r="32" fill={gold} />
      <path
        d="M14 38h70m-18-12h36m214 20h74"
        fill="none"
        stroke={cream}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path fill="#6cae93" d="M0 116Q50 6 112 103Q180 24 220 94Q280 20 319 100Q367 62 400 94V184H0Z" />
      <path fill="#f6dbc0" d="M0 105 Q155 125 400 96V184H0Z" />
      {step === 0 && (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i} transform={`translate(200,92) rotate(${i * 60})`}>
              <rect
                x="-26"
                y="-85"
                width="52"
                height="17"
                rx="5"
                fill="#327c6d"
                stroke={ink}
                strokeWidth="3"
              />
            </g>
          ))}
          <path d="M128 92l36-62h72l36 62-36 62h-72Z" stroke={ink} strokeWidth="4" fill="#f3b665" />
          <path
            d="M159 47h82m-96 24h110m-123 23h137m-126 22h112m-95 22h80"
            stroke="#cb8644"
            strokeWidth="2"
          />
          {[0, 120].map((a) => (
            <g
              key={a}
              transform={`translate(200,92) rotate(${a}) translate(0,-40)`}
              stroke={ink}
              strokeWidth="2"
            >
              <rect x="-21" y="-14" width="42" height="28" rx="2" fill={cream} />
              <path d="M-21-13L0 3l21-16" fill="none" />
              <circle r="4" fill={red} />
            </g>
          ))}
        </>
      )}
      {step === 1 && (
        <>
          <Bench x={126} large />
          <Bench x={274} />
          {[5, 8, 1, 6, 9, 4, 2].map((n, i) => (
            <g key={n} transform={`translate(${44 + i * 52},141)`}>
              <ellipse rx="24" ry="6" cy="21" fill="#d49f79" />
              <circle r="22" fill="#c7372b" />
              <path d="M-13-11q4-6 11-6" stroke="#ffab78" strokeWidth="3" fill="none" />
              <text fontSize="20" y="7" fill="white" fontWeight="bold" textAnchor="middle">
                {n}
              </text>
            </g>
          ))}
        </>
      )}
      {step === 2 && (
        <>
          <path d="M170 38l-5 107m65-107 5 107M140 62h120m-134-29h148" stroke={red} strokeWidth="12" />
          <path d="M120 21q80 9 160 0" stroke={ink} strokeWidth="10" fill="none" />
          {[44, 114, 286, 356].map((x) => (
            <Guardian key={x} x={x} right={x > 200} />
          ))}
        </>
      )}
      {step === 3 && (
        <>
          <path
            d="M0 163L146 69l108-17 146-39M60 125L38 43m95 37 60 43m57-68 66 72m-13-82 97 69"
            fill="none"
            stroke="#664636"
            strokeWidth="9"
          />
          {[0, 1, 2, 0, 2, 3, 1].map((kind, i) => (
            <g
              key={i}
              transform={`translate(${[42, 94, 151, 213, 248, 302, 358][i]},${
                [63, 132, 54, 126, 45, 138, 78][i]
              })`}
            >
              <Blossom kind={kind} />
            </g>
          ))}
        </>
      )}
      {step === 4 && (
        <>
          <rect x="124" y="21" width="152" height="188" rx="18" fill={red} stroke={ink} strokeWidth="4" />
          <text x="200" y="70" fill={cream} fontSize="42" fontWeight="bold" textAnchor="middle">
            〒
          </text>
          <rect x="142" y="80" width="116" height="16" rx="4" fill={ink} />
          <rect x="67" y="111" width="266" height="48" rx="6" fill={cream} stroke={ink} strokeWidth="2" />
          <text x="200" y="141" fontSize="18" fontWeight="bold" fill={ink} textAnchor="middle">
            {t("樱花 → 狛犬 → 木桌 → 红球", "桜 → 狛犬 → 机 → 赤い球")}
          </text>
        </>
      )}
    </svg>
  );
}
