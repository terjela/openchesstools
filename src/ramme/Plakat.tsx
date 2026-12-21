import type { ReactNode } from 'react';

// Plakatene (docs/design.md): hvert verktøy har sin egen, tegnet av noen få flate former i trykkfargene fra
// index.css. Motivene fyller en flate på 200×200. Et verktøy som ikke finnes ennå, er bare tegnet i strek.

/** Brikkene på 45×45, de samme formene som på brettet (src/brett/brikker.css). */
const BONDE = 'M22.5 7a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM16 20h13l-3 4c1 6 4 8 6 12H13c2-4 5-6 6-12zM10 36h25v5H10z';
const TARN = 'M11 8h5v4h4V8h5v4h4V8h5v10l-4 3v11l3 4H12l3-4V21l-4-3zM9 36h27v5H9z';
export const SPRINGER = 'M13 36c0-9 8-12 8-18-3 2-5 4-8 4-3 1-5-2-4-4l6-9 1-5 5 3c9 1 14 9 13 29zM10 36h26v5H10z';

const Ruter = ({ ruter }: { ruter: [number, number][] }) => (
  <path className="trykk-natt" d={ruter.map(([x, y]) => `M${x * 50} ${y * 50}h50v50h-50z`).join('')} />
);

/** Åpningstreneren: bonden som går to frem. */
export const MotivApning = () => (
  <>
    <Ruter ruter={[[1, 1], [3, 1], [0, 2], [2, 2], [1, 3], [3, 3]]} />
    <path className="trykk-rosa" d="M92 180V96H72l28-34 28 34h-20v84z" />
    <path className="trykk-hvit" transform="translate(55 106) scale(2)" d={BONDE} />
  </>
);

/** Vaktposten: tårnet som lyser til begge sider. */
export const MotivVakt = () => (
  <>
    <path className="trykk-rosa" d="M100 78L-10 20v116z" />
    <path className="trykk-rod" d="M100 78l110-58v116z" />
    <path className="trykk-hvit" transform="translate(32 34) scale(3)" d={TARN} />
  </>
);

/** Partianalysen: springeren under lupen. */
export const MotivAnalyse = () => (
  <>
    <path className="trykk-natt" d="M150 163l13-13 50 50-13 13z" />
    <circle className="trykk-bla" cx="100" cy="98" r="82" />
    <circle className="trykk-hvit" cx="100" cy="98" r="64" />
    <path className="trykk-natt" transform="translate(48 42) scale(2.3)" d={SPRINGER} />
  </>
);

/** Taktikkoppgavene, som ikke finnes ennå: en gaffel. */
export const MotivTaktikk = () => <path d="M100 170L30 40M100 170l70-130M100 170V24" />;

export type Trykkfarge = 'rod' | 'natt' | 'rosa';

/** Motivet på en plakat. Uten `farge` er verktøyet ikke laget ennå, og motivet tegnes i strek. */
export function Motiv({ children, farge }: { children: ReactNode; farge?: Trykkfarge }) {
  return (
    <svg className={`motiv${farge ? '' : ' strek'}`} viewBox="0 0 200 200" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Plakaten øverst på startsiden til et verktøy: navnet og forklaringen, med motivet ved siden av. */
export function Plakathode({
  farge,
  tittel,
  children,
  motiv,
}: {
  farge: Trykkfarge;
  tittel: string;
  children?: ReactNode;
  motiv: ReactNode;
}) {
  return (
    <header className={`plakathode plakat-${farge}`}>
      <div className="plakathode-tekst">
        <h1 className="tittel">{tittel}</h1>
        {children}
      </div>
      <Motiv farge={farge}>{motiv}</Motiv>
    </header>
  );
}
