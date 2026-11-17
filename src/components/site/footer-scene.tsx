/**
 * Original line-art landscape for the footer: Hindu Kush ridgelines, a domed
 * mosque with minaret, poplars and a crescent. Stroke-only, gold accents.
 * (Same role as 3danet's night scene, drawn for Kabul.)
 */
export function FooterScene() {
  return (
    <svg
      className="foot-scene"
      viewBox="0 0 1440 240"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      fill="none"
    >
      {/* crescent */}
      <path d="M1180 58a26 26 0 1 0 22 40a20 20 0 1 1-22-40z" fill="#d6a84b" opacity=".8" />
      {/* far ridge */}
      <path
        d="M0 170 L120 120 L210 150 L330 90 L450 140 L560 100 L690 150 L820 80 L940 135 L1060 95 L1200 150 L1320 110 L1440 140 V240 H0Z"
        fill="#0f3352"
        opacity=".55"
      />
      <path
        d="M0 170 L120 120 L210 150 L330 90 L450 140 L560 100 L690 150 L820 80 L940 135 L1060 95 L1200 150 L1320 110 L1440 140"
        stroke="#cfdaeb"
        strokeOpacity=".25"
      />
      {/* near hill */}
      <path d="M0 205 Q360 170 720 196 T1440 190 V240 H0Z" fill="#0a2238" />
      <path d="M0 205 Q360 170 720 196 T1440 190" stroke="#cfdaeb" strokeOpacity=".3" />
      {/* mosque */}
      <g stroke="#cfdaeb" strokeOpacity=".55" strokeWidth="1.2">
        <path d="M300 196 V160 H380 V196" />
        <path d="M312 160 Q340 118 368 160" />
        <path d="M340 122 V112" />
        <path d="M396 196 V118 M390 118 H402 M393 118 L396 104 L399 118" />
        <rect x="333" y="176" width="14" height="20" rx="7" fill="#d6a84b" fillOpacity=".35" />
      </g>
      {/* poplars */}
      <g stroke="#cfdaeb" strokeOpacity=".45">
        <path d="M470 198 C462 170 466 150 474 128 C482 150 486 170 478 198Z" />
        <path d="M498 198 C491 176 494 160 501 142 C508 160 511 176 504 198Z" />
        <path d="M1010 196 C1002 168 1006 148 1014 126 C1022 148 1026 168 1018 196Z" />
      </g>
      {/* ground dots */}
      <path d="M0 226 H1440" stroke="#cfdaeb" strokeOpacity=".22" strokeDasharray="1 6" />
    </svg>
  )
}
