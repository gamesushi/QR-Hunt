/** An original, flat-colour streetscape for the Asakusa practice walk. */
export function Town() {
  return (
    <svg className="cq-town" viewBox="0 0 560 330" aria-hidden="true">
      <defs>
        <pattern id="cq-windows" width="17" height="18" patternUnits="userSpaceOnUse">
          <rect x="4" y="3" width="8" height="10" fill="#fff4cd" />
        </pattern>
        <pattern id="cq-waves" width="62" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 21 Q15 6 31 21 T62 21" fill="none" stroke="#98d8bf" strokeWidth="4" />
        </pattern>
      </defs>
      <circle cx="342" cy="132" r="106" fill="#ff7148" />
      <path
        d="M80 107h172m-54-17h81m125-12h108M96 148h74m174-31h101"
        stroke="#fff6db"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <g fill="#407e75">
        <path d="M438 237l21-141 7-88 6 88 23 141h-17l-12-93-12 93z" />
        <path d="M443 99h46l-8 15h-30zM453 71h26l-5 11h-16z" />
        {[
          [60, 205, 85],
          [154, 165, 47],
          [213, 180, 67],
          [276, 156, 33],
          [335, 205, 50],
          [495, 165, 53],
        ].map(([x, y, w]) => (
          <g key={x}>
            <rect x={x} y={y} width={w} height={270 - y} />
            <rect x={x} y={y + 5} width={w} height={260 - y} fill="url(#cq-windows)" />
          </g>
        ))}
      </g>
      <path
        fill="#103f3d"
        d="M114 237q19-65 73-32 22-34 60-11 36-25 56 9 73-14 82 34 47-33 94-3 53-53 115 2v71H68z"
      />
      <path d="M16 260h560v80H16z" fill="#399985" />
      <path d="M16 260h560v80H16z" fill="url(#cq-waves)" />
      <path d="M210 304q150-130 360 0" fill="none" stroke="#123f3c" strokeWidth="30" />
      <path d="M210 284q150-130 360 0" fill="none" stroke="#ff6642" strokeWidth="21" strokeDasharray="6 12" />
      <path d="M210 272q150-130 360 0M210 295q150-130 360 0" fill="none" stroke="#ff6642" strokeWidth="6" />
      <g transform="translate(47,20)">
        <path d="M137 98V9" stroke="#123f3c" strokeWidth="5" />
        {[18, 28, 38, 48].map((y) => (
          <path key={y} d={`M129 ${y}h16`} stroke="#123f3c" strokeWidth="4" />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${137},${50 + i * 40}) scale(${0.73 + i * 0.1},1)`}>
            <rect x="-52" y="27" width="104" height="55" fill="#ea5533" />
            <path d="M-42 42h84v22h-84z" fill="#fff1c4" />
            <path d="M-34 40v22m16-22v22M0 40v22m18-22v22m16-22v22" stroke="#863e2c" strokeWidth="6" />
            <path d="M-88 19Q-49 29 0 -5Q49 29 88 19L72 36H-72z" fill="#103f3d" />
            <path d="M-70 37H70" stroke="#ffa846" strokeWidth="5" />
          </g>
        ))}
      </g>
      <path
        d="M0 330v-43q40-66 98-33 29 8 41 37 59-11 83 16 51-15 90 23zM422 330q49-53 85-34 14-48 53-52v86z"
        fill="#103f3d"
      />
      <g fill="none" stroke="#103f3d" strokeLinecap="round" strokeWidth="3">
        <path d="M261 47l11 5 10-9m8 20 10 5 11-9m62-38 10 4 9-7" />
      </g>
    </svg>
  );
}
