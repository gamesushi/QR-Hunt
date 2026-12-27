import type { Project, Step } from "../../server/studio/model";
import { useId } from "react";

export function Mark() {
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
      <path fill="#125946" d="M1 12 12 8v25L1 37zm13-4 12 5v24l-12-4zm14 5 11-5v24l-11 5z" />
      <path
        stroke="#fffdf7"
        strokeWidth="2.8"
        fill="#df622f"
        d="M21 25C17 21 11 15 11 10a10 10 0 1 1 20 0c0 5-6 11-10 15Z"
      />
      <circle cx="21" cy="10" r="3.6" fill="#fffdf7" />
    </svg>
  );
}

// Each scene has a sun, distant hills and an ink foreground. Prefix paint IDs
// because the editor and preview can display the same scene at once.
export function Postcard({ type }: { type: Project["type"] }) {
  const id = useId().replace(/:/g, "");
  const paint = (name: string) => "url(#" + id + name + ")";
  const town = type === "town";
  return (
    <svg
      aria-hidden="true"
      className="vs-postcard"
      viewBox="0 0 720 340"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor={type === "mall" ? "#f1a674" : "#f8d4a1"} />
          <stop offset=".53" stopColor="#fff1c6" />
        </linearGradient>
        <linearGradient id={id + "river"} x2=".3" y2="1">
          <stop stopColor="#ede9be" />
          <stop offset="1" stopColor="#64afaa" />
        </linearGradient>
        <linearGradient id={id + "shade"} x1=".12" x2=".78" y1=".76" y2=".4">
          <stop stopColor="#052f2e" stopOpacity=".97" />
          <stop offset=".56" stopColor="#073830" stopOpacity=".74" />
          <stop offset="1" stopColor="#163837" stopOpacity="0" />
        </linearGradient>
        <pattern id={id + "wood"} width="9" height="18" patternUnits="userSpaceOnUse">
          <rect width="9" height="18" fill="#e4a761" />
          <path d="M2 0V18M7 0V18M0 6H9" stroke="#593e32" strokeWidth="2" />
        </pattern>
        <pattern id={id + "blue"} width="38" height="20" patternUnits="userSpaceOnUse">
          <rect width="38" height="20" fill="#25465c" />
          <path
            d="M0 20a19 19 0 0 1 38 0M5 20a14 14 0 0 1 28 0M10 20a9 9 0 0 1 18 0M15 20a4 4 0 0 1 8 0"
            stroke="#f8e4b4"
            strokeWidth="2.4"
            fill="none"
          />
        </pattern>
        <filter id={id + "paper"}>
          <feTurbulence baseFrequency=".54" numOctaves="3" stitchTiles="stitch" type="fractalNoise" />
        </filter>
      </defs>
      <rect width="720" height="340" fill={paint("sky")} />
      <circle cx="517" cy="86" r="53" fill="#e65e35" />
      <g fill="#fff4d5" opacity=".85">
        <path d="M128 69h176q10 0 4-8h-49q-10-7 0-9h106q22-1 12-8h-91q-12-4 1-10h90q15-4 0-9h-192zM536 69h88q11-2 3-8h-38q-8-4 2-8h121v28H536q-18-5 0-12M402 91h81q6 6-2 7h-86z" />
      </g>
      <path d="M0 73L105 45l97 47 40-8 85 32 89-32 28 9 46 19 27-6 78 23 84-63 41 5V220H0Z" fill="#b2b298" />
      <path
        d="M0 10L100 38 225 87 258 76 337 93 401 132 443 127 486 143 570 110 625 88 720 49V210H0Z"
        fill="#7f9e8b"
      />
      <path d="M0 14L170 86 226 82 289 110 373 120 480 162 540 144 615 105 720 75V214H0Z" fill="#41796e" />
      {Array.from({ length: 54 }, (_, i) => {
        const x = i * 14,
          y = 168 - Math.abs(480 - x) * 0.23 - ((i * 17) % 21);
        return (
          <path
            key={i}
            transform={`translate(${x} ${y})`}
            d="M0 0l-7 24 4-1-10 20h26L4 23l4 1z"
            fill={i % 4 ? "#30675a" : "#487962"}
          />
        );
      })}
      <path d="M0 171H720V340H0Z" fill={paint("river")} />
      <path
        d="M0 154H467L421 186 471 204 321 238 422 259 366 340H0ZM720 169H519l-45 9 125 20-69 17 110 28-42 30-58 67h180Z"
        fill="#245249"
      />
      {Array.from({ length: 30 }, (_, i) => (
        <path
          key={i}
          d={`M${380 + ((i * 61) % 184)} ${179 + i * 5.6}h${11 + ((i * 31) % 48)}`}
          stroke={i % 3 ? "#fff1c6" : "#387878"}
          strokeWidth={i % 3 ? 2 : 1.5}
          opacity=".71"
        />
      ))}
      {town ? (
        <g>
          {[
            [452, 166, 0.37],
            [412, 176, 0.58],
            [355, 183, 0.78],
            [519, 164, 0.44],
            [550, 162, 0.63],
            [606, 156, 0.91],
            [661, 150, 1.26],
          ].map(([x, y, k]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
              <path d="M-44-34H43V56H-44Z" fill="#f9d9a1" />
              <path d="M-50-36-20-75H54L30-35Z" fill="#173f42" />
              <path d="M30-35 54-75 85-35V54H30Z" fill="#ae8152" />
              <path d="M29-35 54-75 85-35M-55-35H31" fill="none" stroke="#112f30" strokeWidth="6" />
              <path d="M-39-30H24v22h-63ZM-39 4H24v50h-63Z" fill={paint("wood")} />
              <path d="M-53 2l11-13h71l8 13" fill="#204544" />
              <path d="M-26 2h40v23h-40Z" fill="#214357" />
              <path d="M-6 2v23M-19 15h7M0 15h7" stroke="#f7cf89" strokeWidth="2" />
              <ellipse cx="-34" cy="14" rx="5" ry="9" fill="#ed6334" />
              <path d="M39-28H76V54H39Z" fill="#644639" />
              <path d="M42-26v75m8-75v75m8-75v75m8-75v75" stroke="#987149" strokeWidth="3" />
            </g>
          ))}
          <g fill="#16393a" transform="translate(605 85)">
            <path d="M-2 0V-69h4V0M-9-42l9-17 9 17Z" />
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(0 ${i * 31 - 16}) scale(${1 + i * 0.18})`}>
                <path d="M-37 1Q-9-4 0-23Q9-4 37 1L30 6H-30Z" />
                <path d="M-19 6H19V28H-19Z" fill="#a13d21" />
                <path d="M-15 10h30v8h-30" fill={paint("wood")} />
              </g>
            ))}
          </g>
          <path d="M282 224Q440 133 560 213L553 223Q443 165 280 239" fill="#553628" />
          <path
            d="M287 200Q440 109 560 189M290 211Q440 120 560 200"
            fill="none"
            stroke="#b54628"
            strokeWidth="5"
          />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d={`M${289 + 24.4 * i} ${192 - 168 * (i / 11) * (1 - i / 11) - (11 * i) / 11}v34`}
              stroke="#913420"
              strokeWidth="5"
            />
          ))}
          <path d="M432 271l81 10-26 11-42-4Z" fill="#4a3228" />
          <path d="M460 260l30 44" stroke="#77492d" strokeWidth="3" />
          <path d="M468 275l5-25 11 24" fill="#21434c" />
          <path d="M461 257l11-9 14 5Z" fill="#efba62" />
        </g>
      ) : type === "museum" ? (
        <g transform="translate(553 8)">
          <path
            d="M-49 42Q-17 94-68 116Q-160 172-68 286L-72 305Q0 322 72 305L68 286Q160 172 68 116Q17 94 49 42Z"
            fill="#fff1c9"
            stroke="#244950"
            strokeWidth="4"
          />
          <path
            d="M-102 152Q-122 197-88 252Q0 278 88 252Q122 197 102 152Q0 171-102 152"
            fill={paint("blue")}
          />
          <ellipse cy="42" rx="50" ry="8" fill="#1e3d51" stroke="#fff3cb" strokeWidth="5" />
          <path
            d="M-42 61Q0 70 42 61M-43 92Q0 100 43 92M-84 131Q0 151 84 131M-71 283Q0 300 71 283"
            fill="none"
            stroke="#254259"
            strokeWidth="8"
          />
          <path
            d="M26 51L10 90 17 121-26 176-8 206-34 257-22 310M-26 176-65 187-106 167"
            stroke="#d99636"
            strokeWidth="5"
            fill="none"
          />
        </g>
      ) : (
        <g>
          <path d="M240 341V149L720 114V341Z" fill="#79393a" />
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={`M${305 + i * 76} 340V218a24 24 0 0 1 48 0v122Z`}
              fill="#ecab55"
              stroke="#ffc57d"
              strokeWidth="7"
            />
          ))}
          <path d="M460 340V126L550 46 640 126V340Z" fill="#47344a" stroke="#f4b568" strokeWidth="10" />
          <circle cx="550" cy="166" r="67" fill="#fff0bd" stroke="#eb9251" strokeWidth="6" />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d="M550 107v10"
              stroke="#674237"
              strokeWidth="4"
              transform={`rotate(${30 * i} 550 166)`}
            />
          ))}
          <path d="M550 121v45l31 19" fill="none" stroke="#392c35" strokeWidth="7" />
          <path d="M510 340V283a40 40 0 0 1 80 0V340Z" fill={paint("wood")} />
        </g>
      )}
      <g fill="#123f38">
        {[
          [0, 20, 1.7],
          [82, 38, 1],
          [184, 115, 0.85],
          [695, 302, 1],
          [723, 240, 0.58],
          [730, 32, 0.4],
        ].map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <path d="M0 120L10 20M0 75l-60-51M6 45l54-33" stroke="#123f38" strokeWidth="9" />
            {Array.from({ length: 26 }, (_, i) => (
              <circle
                key={i}
                cx={Math.sin(i * 8) * 72}
                cy={Math.cos(i * 5) * 29 + (i % 3) * 14}
                r={12 + (i % 11)}
              />
            ))}
          </g>
        ))}
      </g>
      <path
        d="M339 53q15-2 20 7 1-10 13-14m14-14q10 0 15 7 3-9 13-10m-27 37q8-2 13 5 2-8 10-10"
        stroke="#274747"
        strokeWidth="3"
        fill="none"
      />
      <rect width="720" height="340" fill={paint("shade")} />
      <rect
        width="720"
        height="340"
        opacity=".24"
        filter={paint("paper")}
        style={{ mixBlendMode: "soft-light" }}
      />
    </svg>
  );
}

const stamps = {
  boat: (
    <>
      <path d="M6 45Q25 51 58 40L49 51H16Z" fill="#974127" />
      <path d="M31 11V45" stroke="#684732" strokeWidth="2" />
      <path d="M33 10Q49 22 49 38H33Z" fill="#fffbda" />
      <path d="M29 17 13 39H29Z" fill="#dc6734" />
      <path d="M0 54h32m6-2h26M12 58h34" stroke="#328188" strokeWidth="2" />
    </>
  ),
  cloth: (
    <>
      <path d="M6 12H58V53L7 49Z" fill="#5e462b" />
      <path d="M12 15H52V55H12Z" fill="#c78444" />
      <path d="M16 15v40m6-40v40m20-40v40m6-40v40" stroke="#725333" strokeWidth="3" />
      <path d="M5 14H59V42H5Z" fill="#244568" />
      <path d="M23 15v27m18-27v27" stroke="#e1dbbc" strokeWidth="1.5" />
      <circle cx="32" cy="28" r="5" fill="none" stroke="#fee8bf" strokeWidth="2" />
      <path d="M3 13H61" stroke="#373d3c" strokeWidth="4" />
    </>
  ),
  house: (
    <>
      <path d="M7 28 23 14 56 22V51H7Z" fill="#fff2cf" />
      <path d="M23 10H47L62 28H37Z" fill="#365967" />
      <path d="M3 29 22 11 40 30" fill="none" stroke="#213d4c" strokeWidth="4" />
      <path d="M16 36h13V51H16Zm26-4h10v7H42Z" fill="#77503a" />
      <path d="M8 46h28v5H8Z" fill="#89583a" />
      <path d="M37 29H56V51H37Z" fill="#4e5353" opacity=".3" />
    </>
  ),
  tea: (
    <>
      <rect x="17" y="13" width="30" height="40" rx="4" fill="#286451" />
      <ellipse cx="32" cy="13" rx="15" ry="4" fill="#b77f3e" />
      <path d="M17 21q14 4 30 0M17 47q15 4 30 0" stroke="#edbc65" fill="none" strokeWidth="2" />
      <circle cx="32" cy="35" r="9" fill="#fff4da" />
      <path
        d="M29 40q-4-10 8-11-1 10-8 11M40 53q3-10 18-8-7 12-18 8M45 51q-1-12 10-16-1 10-10 16"
        fill="#689041"
      />
    </>
  ),
  bridge: (
    <>
      <circle cx="41" cy="21" r="11" fill="#f4763e" />
      <path d="M0 39 18 21 43 39 64 26V64H0Z" fill="#529085" />
      <path d="M0 46H64V64H0Z" fill="#95bec0" />
      <path d="M0 49Q32 17 64 49" strokeWidth="6" stroke="#873e28" fill="none" />
      <path d="M0 41Q32 9 64 41M11 28V42M32 21V35M53 28V42" stroke="#ce4b28" fill="none" strokeWidth="3" />
    </>
  ),
  pot: (
    <>
      <path
        d="M24 10H40Q31 20 45 28Q57 38 40 53H24Q7 38 19 28Q33 20 24 10"
        fill="#fff7dd"
        stroke="#335475"
        strokeWidth="2"
      />
      <path d="M17 33H47M17 41H47M24 24H40" stroke="#335475" strokeWidth="4" />
      <path d="M36 11 29 25 35 32 29 42 32 54" stroke="#cb9031" strokeWidth="2" fill="none" />
    </>
  ),
  clock: (
    <>
      <circle cx="32" cy="32" r="22" fill="#fff6d3" stroke="#874832" strokeWidth="4" />
      <path d="M32 15V32L46 40" fill="none" stroke="#504332" strokeWidth="4" />
    </>
  ),
  letter: (
    <>
      <path d="M9 15H55V49H9Z" fill="#fdf2d2" stroke="#ac8350" strokeWidth="2" />
      <path d="M10 16L32 34 54 16M9 48L26 30M55 48L38 30" fill="none" stroke="#ba9864" strokeWidth="2" />
      <circle cx="32" cy="34" r="6" fill="#c34f31" />
    </>
  ),
};
const stampTypes = {
  town: ["boat", "cloth", "house", "tea", "bridge"],
  museum: ["pot", "letter", "cloth", "house"],
  mall: ["clock", "house", "tea", "letter"],
} as const;
export function Stamp({ type, stage, index }: { type: Project["type"]; stage: Step; index: number }) {
  const stampsForType = stampTypes[type];
  const name = stampsForType[(stage.stamp ?? index) % stampsForType.length];
  return stage.image ? (
    <img alt="" className="vs-stamp" src={stage.image} />
  ) : (
    <svg viewBox="0 0 64 64" className={"vs-stamp vs-" + name} aria-hidden="true">
      {stamps[name]}
    </svg>
  );
}
