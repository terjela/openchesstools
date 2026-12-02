// Merket: et springertrekk på et lite 3×3-brett, som ender i en gyllen rute.
// Samme tegning som logoen i designet, også i små størrelser. Når siden lastes, tegnes trekket og
// den gylne ruta lyser opp (index.css).
const svakeRuter = [
  [9, 9],
  [41, 9],
  [9, 25],
  [25, 25],
  [41, 25],
  [9, 41],
  [25, 41],
  [41, 41],
];

export function Logo({ storrelse = 36 }: { storrelse?: number }) {
  return (
    <svg className="merke-ikon" viewBox="0 0 64 64" width={storrelse} height={storrelse} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#1f6b4a" />
      <g fill="#fff" fillOpacity="0.16">
        {svakeRuter.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="14" height="14" rx="3" />
        ))}
      </g>
      <rect className="logo-mal" x="25" y="9" width="14" height="14" rx="3" fill="#f2c14e" />
      <path className="logo-trekk" d="M16 48 V16 H32" pathLength="1" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="48" r="5" fill="#fff" />
    </svg>
  );
}
