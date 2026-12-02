// Det som vises når belønninger er på: rekke-figuren, trofeene, kombo og feiringene.
// Reglene ligger i trofeer.ts og logikk.ts; her er bare tegningene.

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { tekst } from '../../tekst';
import { type Rekkestatus, DAGSKRAV, MAKS_FRIDAGER } from './logikk';
import {
  type Brikke,
  type Grad,
  FIGURER,
  KOMBOMAL,
  REKKEMAL,
  APNINGSMAL,
  SVARMAL,
  STRAFFEMAL,
  GRADER,
  apningstrofe,
  BILDEKRAV,
  bildeFor,
  bildeI,
  bildetittel,
  bildetrofe,
  figur,
  funnFor,
  gradFor,
  nesteFigur,
} from './trofeer';
import './belonninger.css';

const t = tekst.apningstrener.belonninger;
const DATA = `${import.meta.env.BASE_URL}data`;

// ------------------------------------------------------------------ brikkene

const KROPP: Record<Brikke, ReactNode> = {
  bonde: (
    <>
      <circle cx="32" cy="17" r="9" />
      <path d="M21 52 Q24 30 27 25 H37 Q40 30 43 52 Z" />
    </>
  ),
  springer: <path d="M20 52 C20 38 29 36 27 28 L19 31 L16 26 L26 14 L29 6 L34 12 C44 16 47 32 44 52 Z" />,
  loper: (
    <>
      <circle cx="32" cy="6" r="3" />
      <path d="M32 9 C40 16 41 24 36 29 H28 C23 24 24 16 32 9 Z" />
      <path d="M22 52 Q25 36 27 29 H37 Q39 36 42 52 Z" />
    </>
  ),
  tarn: (
    <>
      <path d="M19 8 h6 v5 h4 v-5 h6 v5 h4 v-5 h6 v14 H19 Z" />
      <path d="M23 22 H41 L44 52 H20 Z" />
    </>
  ),
  dronning: (
    <>
      <path d="M17 24 L20 10 L26 19 L32 7 L38 19 L44 10 L47 24 L43 52 H21 Z" />
      <circle cx="20" cy="8" r="2.5" />
      <circle cx="32" cy="5" r="2.5" />
      <circle cx="44" cy="8" r="2.5" />
    </>
  ),
  konge: (
    <>
      <path d="M30 2 h4 v4 h4 v4 h-4 v5 h-4 v-5 h-4 v-4 h4 Z" />
      <path d="M19 17 Q32 12 45 17 L43 52 H21 Z" />
    </>
  ),
};

/** Hvor ansiktet sitter på brikken: midten mellom øynene. Springeren ser til siden og har ett øye. */
const ANSIKT: Record<Brikke, { x: number; y: number; ett?: boolean }> = {
  bonde: { x: 32, y: 39 },
  springer: { x: 28, y: 20, ett: true },
  loper: { x: 32, y: 40 },
  tarn: { x: 32, y: 34 },
  dronning: { x: 32, y: 33 },
  konge: { x: 32, y: 31 },
};

/** En sjakkbrikke med ansikt, tegnet i 64 × 64. */
function Brikketegning({ brikke, sover }: { brikke: Brikke; sover?: boolean }) {
  const a = ANSIKT[brikke];
  const oyne = a.ett ? [a.x] : [a.x - 4.5, a.x + 4.5];
  return (
    <g className="brikke">
      <g className="brikke-kropp">
        {KROPP[brikke]}
        <rect x="14" y="52" width="36" height="7" rx="3.5" />
      </g>
      {oyne.map((x) =>
        sover ? (
          <path key={x} className="brikke-strek" d={`M${x - 2.5} ${a.y} q2.5 2 5 0`} />
        ) : (
          <g key={x}>
            <circle className="brikke-oye" cx={x} cy={a.y} r="3" />
            <circle className="brikke-pupill" cx={x + 0.6} cy={a.y + 0.4} r="1.5" />
          </g>
        ),
      )}
      {!a.ett && <path className="brikke-strek" d={`M${a.x - 4} ${a.y + 6} q4 ${sover ? 1 : 4} 8 0`} />}
    </g>
  );
}

const FLAMME = 'M32 -6 C42 8 56 16 54 34 C53 50 42 60 32 60 C22 60 11 50 10 34 C9 22 17 18 19 8 C24 15 27 14 32 -6 Z';

/**
 * Rekke-figuren: en sjakkbrikke som bytter form etter hvor lenge rekken har vart, med flammer bak
 * som vokser. Før rekken er i gang er den en bonde som sover.
 */
export function Rekkefigur({ dager, storrelse = 56 }: { dager: number; storrelse?: number }) {
  const f = figur(dager);
  const trinn = FIGURER.findIndex((x) => x.brikke === f.brikke);
  const navn = t.brikker[f.brikke];
  return (
    <svg
      className={`rekkefigur rekke-trinn-${trinn}${dager === 0 ? ' sover' : ''}`}
      viewBox="-4 -10 72 74"
      width={storrelse}
      height={storrelse}
      role="img"
      aria-label={dager === 0 ? t.ingenRekke : t.figur(navn, dager)}
    >
      {dager >= FIGURER[1].fra && (
        <g className="flammer">
          <path className="flamme ytre" d={FLAMME} />
          <path className="flamme indre" d={FLAMME} transform="translate(32 40) scale(0.62) translate(-32 -34)" />
        </g>
      )}
      <Brikketegning brikke={f.brikke} sover={dager === 0} />
    </svg>
  );
}

/** Bare brikken, uten flammer: stigen av figurer på trofé-hylla. */
export function Brikkefigur({ brikke, storrelse = 40, last }: { brikke: Brikke; storrelse?: number; last?: boolean }) {
  return (
    <svg
      className={`rekkefigur rekke-trinn-${FIGURER.findIndex((x) => x.brikke === brikke)}${last ? ' last' : ''}`}
      viewBox="0 0 64 64"
      width={storrelse}
      height={storrelse}
      aria-hidden="true"
    >
      <Brikketegning brikke={brikke} />
    </svg>
  );
}

function Skjold({ fylt }: { fylt: boolean }) {
  return (
    <svg className={`skjold${fylt ? ' fylt' : ''}`} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M12 2 l8 3 v6 c0 5 -3.5 9 -8 11 c-4.5 -2 -8 -6 -8 -11 V5 Z" />
    </svg>
  );
}

/** Rekken slik den står i økta og på åpningsvelgeren: figuren, dagene, dagens krav og fridagene. */
export function Rekkestripe({ status, stor }: { status: Rekkestatus; stor?: boolean }) {
  const neste = nesteFigur(status.dager);
  const dagenTeller = status.idag >= DAGSKRAV;
  return (
    <div className={`rekkestripe${stor ? ' stor' : ''}`}>
      <Rekkefigur dager={status.dager} storrelse={stor ? 84 : 48} />
      <div className="rekkestripe-tekst">
        <span className="rekkestripe-dager">
          {status.dager === 0 ? t.ingenRekke : tekst.apningstrener.rekke(status.dager)}
        </span>
        <span className="dempet">
          {dagenTeller ? (
            <>
              <span className="hake" aria-hidden="true">
                ✓
              </span>{' '}
              {t.dagenTeller}
            </>
          ) : status.dager === 0 && status.idag === 0 ? (
            t.startRekke(DAGSKRAV)
          ) : (
            t.idag(status.idag, DAGSKRAV)
          )}
          {stor && status.dager > 0 && <> · {neste ? t.nesteFigur(t.brikker[neste.brikke], neste.om) : t.sisteFigur}</>}
        </span>
        {!dagenTeller && (
          <span className="dagskrav" aria-hidden="true">
            {Array.from({ length: DAGSKRAV }, (_, i) => (
              <span key={i} className={i < status.idag ? 'fylt' : undefined} />
            ))}
          </span>
        )}
      </div>
      {status.fridager > 0 && (
        <span className="fridager" role="img" aria-label={t.fridager(status.fridager)} title={t.fridager(status.fridager)}>
          {Array.from({ length: MAKS_FRIDAGER }, (_, i) => (
            <Skjold key={i} fylt={i < status.fridager} />
          ))}
        </span>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ kombo

/** Telleren for godkjente svar på rad. Den spretter hver gang den øker, og blir varmere jo høyere den er. */
export function Kombo({ antall }: { antall: number }) {
  if (antall < 2) return null;
  const varme = antall >= KOMBOMAL[1] ? ' het' : antall >= KOMBOMAL[0] ? ' varm' : antall >= 5 ? ' lunken' : '';
  return (
    <span key={antall} className={`kombo${varme}`} title={t.komboHjelp}>
      {t.kombo(antall)}
    </span>
  );
}

// ------------------------------------------------------------------ trofeene

// Bildene av åpningsfamiliene er ferdiglaget (ADR 0001). Listen sier hvilke som finnes; uten den
// vises alle trofeene med tegnet merke.
let bildene: Promise<ReadonlySet<string>> | null = null;
export const hentBilder = () =>
  (bildene ??= fetch(`${DATA}/trofeer/bilder.json`)
    .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
    .then(
      (liste) => new Set(Array.isArray(liste) ? liste : []),
      () => new Set<string>(),
    ));

function useBilder(): ReadonlySet<string> {
  const [bilder, setBilder] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    hentBilder().then(setBilder);
  }, []);
  return bilder;
}

/** Adressen til bildet et trofé har, eller null når det ikke finnes noe bilde av det. */
export function useTrofebilde(id: string, apningsnavn?: string): string | null {
  const bilder = useBilder();
  const funn = funnFor(id);
  const onsket = funn
    ? `funn-${funn.id}`
    : (bildeI(id) ?? (apningstrofe(id) && apningsnavn ? bildeFor(apningsnavn) : null));
  return onsket && bilder.has(onsket) ? `${DATA}/trofeer/${onsket}.webp` : null;
}

/**
 * Åpningsbildet på kortet for en åpningsfamilie i oversikten. Det kommer frem bit for bit, én bit for
 * hver stilling som sitter, til det er vunnet (se «Åpningsbilde» i GLOSSARY.md). Det som ikke er kommet
 * frem, skimtes i grått. Ingenting vises når familien ikke har noe bilde.
 */
export function Bildeavduking({ bilde, navn, sitter, vunnet, storrelse = 52 }: { bilde: string; navn: string; sitter: number; vunnet: boolean; storrelse?: number }) {
  const foto = useTrofebilde(bildetrofe(bilde));
  if (!foto) return null;
  const biter = vunnet ? BILDEKRAV : Math.min(sitter, BILDEKRAV);
  return (
    <span
      className={`avduking${vunnet ? ' vunnet' : ''}`}
      style={{ '--avduket': biter / BILDEKRAV, width: storrelse, height: storrelse } as CSSProperties}
      role="img"
      aria-label={vunnet ? t.bildeVunnet(navn) : t.bildeAvduket(navn, biter, BILDEKRAV)}
      title={vunnet ? t.bildeVunnet(navn) : t.bildeAvduket(navn, biter, BILDEKRAV)}
    >
      <img className="avduking-skygge" src={foto} alt="" />
      <img className="avduking-bilde" src={foto} alt="" />
      {!vunnet && (
        // Skillelinjer bare rundt bitene som gjenstår, så det som er kommet frem, står helt.
        <svg className="avduking-streker" viewBox="-1 -1 2 2" aria-hidden="true">
          {Array.from({ length: BILDEKRAV - biter + 1 }, (_, i) => {
            const v = (((biter + i) % BILDEKRAV) / BILDEKRAV) * 2 * Math.PI;
            return <line key={i} x1={0} y1={0} x2={Math.sin(v)} y2={-Math.cos(v)} />;
          })}
        </svg>
      )}
    </span>
  );
}

const IKON: Record<string, ReactNode> = {
  rekke: <path d="M12 1 C15 6 20 8 19.5 14.5 C19 19.5 15.5 23 12 23 C8.5 23 5 19.5 4.5 14.5 C4.2 10.5 7 9 7.6 5.6 C9.4 8 10.4 7.6 12 1 Z" />,
  kombo: <path d="M13.5 1 L4 13.5 h6.2 l-1.4 9.5 L19.5 9.5 h-6.6 Z" />,
  svar: <path className="ikon-strek" d="M4.5 12.5 l5 5 L19.5 6.5" />,
  // En blink: tabben er truffet.
  straff: (
    <>
      <circle className="ikon-strek" cx="12" cy="12" r="9" />
      <circle className="ikon-strek" cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.8" />
    </>
  ),
  apninger: <path d="M2.5 5 q5.5 -2 9.5 1 q4 -3 9.5 -1 v13.5 q-5.5 -2 -9.5 1 q-4 -3 -9.5 -1 Z" />,
  farger: (
    <>
      <circle className="ikon-strek" cx="12" cy="12" r="9" />
      <path d="M12 3 a9 9 0 0 1 0 18 Z" />
    </>
  ),
  funn: (
    <>
      <circle className="ikon-strek" cx="10.5" cy="10.5" r="6.5" />
      <path className="ikon-strek" d="M15.5 15.5 L21 21" />
    </>
  ),
  'linje:forste': <path d="M5 2 h2 v2 h12 l-3.5 4.5 L19 13 H7 v9 H5 Z" />,
  'linje:feilfri': <path d="M12 1.5 l3.1 6.6 7.2 .9 -5.3 5 1.4 7.2 -6.4 -3.6 -6.4 3.6 1.4 -7.2 -5.3 -5 7.2 -.9 Z" />,
};

const MAL: Record<string, number[]> = {
  rekke: REKKEMAL,
  kombo: KOMBOMAL,
  straff: STRAFFEMAL,
  svar: SVARMAL,
  apninger: APNINGSMAL,
};

/** Graden til et felles trofé: jo lenger ut i rekken av mål, jo gjevere. */
function fellesGrad(id: string): Grad {
  const [slag, verdi] = id.split(':');
  const plass = MAL[slag]?.indexOf(Number(verdi)) ?? -1;
  if (plass < 0) return id === 'linje:feilfri' ? 'solv' : id === 'farger' ? 'solv' : 'bronse';
  return GRADER[Math.min(plass, GRADER.length - 1)];
}

const kortTall = (n: number) => (n >= 1000 ? `${n / 1000}k` : String(n));

/**
 * Bildet av et trofé: en medalje i bronse, sølv, gull eller med krone. Trofeene i en åpning viser
 * bildet av åpningsfamilien når det finnes, ellers forbokstavene. `last`: ikke vunnet ennå.
 */
export function Trofemerke({
  id,
  apningsnavn,
  storrelse = 72,
  last,
}: {
  id: string;
  /** navnet på åpningen, for trofeene som hører til en */
  apningsnavn?: string;
  storrelse?: number;
  last?: boolean;
}) {
  const a = apningstrofe(id);
  const funn = funnFor(id);
  const grad = a ? gradFor(a.steg) : funn ? 'gull' : fellesGrad(id);
  const [slag, verdi] = id.split(':');
  const bilde = useTrofebilde(id, apningsnavn);
  const forbokstaver = tekst.apningstrener.apningsnavn(apningsnavn ?? '')
    .split(':')[0]
    .split(/[\s-]+/)
    .filter((o) => /^[A-ZÀ-Þ]/.test(o))
    .slice(0, 2)
    .map((o) => o[0])
    .join('');
  const utklipp = `klipp-${id.replace(/[^a-z0-9]/gi, '')}`;
  return (
    <svg
      className={`trofemerke grad-${grad}${last ? ' last' : ''}${bilde ? ' med-bilde' : ''}`}
      viewBox="0 0 72 72"
      width={storrelse}
      height={storrelse}
      aria-hidden="true"
    >
      <path className="merke-band" d="M22 40 L14 70 L26 63 L32 71 L36 48 Z" />
      <path className="merke-band" d="M50 40 L58 70 L46 63 L40 71 L36 48 Z" />
      <circle className="merke-ring" cx="36" cy="30" r="27" />
      <circle className="merke-flate" cx="36" cy="30" r="21.5" />
      {bilde && !last ? (
        <>
          <clipPath id={utklipp}>
            <circle cx="36" cy="30" r="21.5" />
          </clipPath>
          <image
            href={bilde}
            x="7"
            y="0"
            width="58"
            height="58"
            clipPath={`url(#${utklipp})`}
            preserveAspectRatio="xMidYMid slice"
          />
        </>
      ) : a ? (
        <text className="merke-tekst" x="36" y="37" textAnchor="middle">
          {forbokstaver || '♟'}
        </text>
      ) : (
        <>
          <g className="merke-ikon" transform={verdi && MAL[slag] ? 'translate(25 11) scale(0.92)' : 'translate(22 16) scale(1.17)'}>
            {IKON[id] ?? IKON[slag]}
          </g>
          {verdi && MAL[slag] && (
            <text className="merke-tall" x="36" y="46" textAnchor="middle">
              {kortTall(Number(verdi))}
            </text>
          )}
        </>
      )}
      {grad === 'krone' && <path className="merke-krone" d="M24 6 L27 -3 L32 3 L36 -5 L40 3 L45 -3 L48 6 Z" />}
    </svg>
  );
}

const vis = (apningsnavn: string) => tekst.apningstrener.apningsnavn(apningsnavn);

/** Navnet på et trofé og hva som skulle til, for de felles og for dem som hører til en åpning. */
export function trofetekst(id: string, apningsnavn?: string): { navn: string; krav: string } {
  const a = apningstrofe(id);
  const funn = funnFor(id);
  if (funn) return { navn: vis(funn.navn), krav: t.funnKrav };
  const bilde = bildeI(id);
  if (bilde) return { navn: apningsnavn ? vis(bildetittel(apningsnavn)) : bilde, krav: t.bildeKrav(BILDEKRAV) };
  if (!a) return t.felles(id);
  const farge = tekst.apningstrener[a.farge];
  return { navn: `${apningsnavn ? vis(apningsnavn) : a.apning} · ${farge}`, krav: `${t.grader[gradFor(a.steg)]}: ${t.steg(a.steg)}` };
}

// ------------------------------------------------------------------ feiring

const KONFETTIFARGER = ['#f2c14e', '#e4572e', '#17bebb', '#76b041', '#a05cdf', '#ff7eb6'];

/** Konfetti som faller én gang. Borte for den som har bedt om mindre bevegelse. */
export function Konfetti({ antall = 36 }: { antall?: number }) {
  const [biter] = useState(() =>
    Array.from({ length: antall }, (_, i) => ({
      venstre: Math.random() * 100,
      forsinkelse: Math.random() * 0.5,
      varighet: 1.6 + Math.random() * 1.4,
      drift: (Math.random() - 0.5) * 160,
      snurr: 360 + Math.random() * 720,
      farge: KONFETTIFARGER[i % KONFETTIFARGER.length],
      bred: Math.random() < 0.5,
    })),
  );
  return (
    <div className="konfetti" aria-hidden="true">
      {biter.map((b, i) => (
        <span
          key={i}
          className={b.bred ? 'bred' : undefined}
          style={
            {
              left: `${b.venstre}%`,
              background: b.farge,
              animationDelay: `${b.forsinkelse}s`,
              animationDuration: `${b.varighet}s`,
              '--drift': `${b.drift}px`,
              '--snurr': `${b.snurr}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Noe stort å feire: et nytt trofé, eller at dagen teller og rekken vokser. */
export type Feiring =
  | { slag: 'trofe'; id: string; apningsnavn?: string }
  | { slag: 'rekke'; status: Rekkestatus; nyFigur: boolean };

/**
 * Kortet som viser en stor feiring over brettet. Det stopper ikke treningen: brettet kan brukes
 * bak det, og det lukkes med klikk, Enter eller Escape. `flere`: feiringer som venter bak denne.
 */
export function Feiringskort({ feiring, flere, onLukk }: { feiring: Feiring; flere: number; onLukk: () => void }) {
  const knapp = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    knapp.current?.focus();
    const tast = (e: KeyboardEvent) => e.key === 'Escape' && onLukk();
    window.addEventListener('keydown', tast);
    return () => window.removeEventListener('keydown', tast);
  }, [feiring, onLukk]);

  const trofe = feiring.slag === 'trofe' ? trofetekst(feiring.id, feiring.apningsnavn) : null;
  const erFunn = feiring.slag === 'trofe' && Boolean(funnFor(feiring.id));
  // Har trofeet et bilde, vises bildet stort; medaljen er for liten til å yte det rettferdighet.
  const foto = useTrofebilde(feiring.slag === 'trofe' ? feiring.id : '', feiring.slag === 'trofe' ? feiring.apningsnavn : undefined);
  const tittel =
    feiring.slag === 'rekke'
      ? feiring.nyFigur
        ? t.nyFigur
        : t.rekkenVokser
      : funnFor(feiring.id)
        ? t.nyttFunn
        : bildeI(feiring.id)
          ? t.nyttBilde
          : t.nyttTrofe;
  return (
    <div className="feiring" role="dialog" aria-label={tittel}>
      <Konfetti />
      <div className="feiring-kort">
        <p className="feiring-tittel">{tittel}</p>
        <div className="feiring-bilde">
          {foto ? (
            <img className="feiring-foto" src={foto} alt="" width={208} height={208} />
          ) : feiring.slag === 'trofe' ? (
            <Trofemerke id={feiring.id} apningsnavn={feiring.apningsnavn} storrelse={128} />
          ) : (
            <Rekkefigur dager={feiring.status.dager} storrelse={128} />
          )}
        </div>
        {trofe ? (
          <>
            <p className="feiring-navn">{trofe.navn}</p>
            <p className="dempet">{erFunn ? t.funnet : trofe.krav}</p>
          </>
        ) : (
          feiring.slag === 'rekke' && (
            <>
              <p className="feiring-navn">{tekst.apningstrener.rekke(feiring.status.dager)}</p>
              <p className="dempet">
                {feiring.nyFigur
                  ? t.brikker[figur(feiring.status.dager).brikke]
                  : (() => {
                      const neste = nesteFigur(feiring.status.dager);
                      return neste ? t.nesteFigur(t.brikker[neste.brikke], neste.om) : t.sisteFigur;
                    })()}
              </p>
            </>
          )
        )}
        <button type="button" className="knapp" ref={knapp} onClick={onLukk}>
          {t.videre}
          {flere > 0 && <span className="feiring-flere"> ({t.flere(flere)})</span>}
        </button>
      </div>
    </div>
  );
}
