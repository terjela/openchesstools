// Teksten i grensesnittet på språket brukeren har valgt. Selve tekstene ligger i src/sprak/, ett språk per fil.
//
// `tekst` er ett og samme objekt hele tiden, og fylles med det valgte språket. Slik virker også
// `const t = tekst.apningstrener` øverst i en fil etter et bytte: det er fortsatt de samme objektene,
// bare med nye verdier i. Rammen tegner alt på nytt når språket byttes (se `useSprak`).

import { useSyncExternalStore } from 'react';
import { en } from './sprak/en';
import { nb, type Tekst } from './sprak/nb';

export const SPRAK = { nb, en } satisfies Record<string, Tekst>;
export type Sprak = keyof typeof SPRAK;

const NOKKEL = 'sjakkverktoy.sprak';

const erSprak = (s: unknown): s is Sprak => typeof s === 'string' && s in SPRAK;

/** Språket brukeren selv har valgt, om noe. */
function lagretSprak(): Sprak | undefined {
  try {
    const lagret = localStorage.getItem(NOKKEL);
    if (erSprak(lagret)) return lagret;
  } catch {
    // Uten lagring er ingenting valgt.
  }
  return undefined;
}

/** Det første språket i nettleserens liste som vi har. Norske nettlesere får norsk, alle andre engelsk. */
export function nettleserSprak(onsket: readonly string[]): Sprak {
  for (const kode of onsket) {
    const sprak = kode.toLowerCase().split('-')[0];
    if (sprak === 'nb' || sprak === 'nn' || sprak === 'no') return 'nb';
    if (sprak === 'en') return 'en';
  }
  return 'en';
}

const nettleserensSprak = () =>
  nettleserSprak(typeof navigator === 'undefined' ? ['nb'] : (navigator.languages ?? [navigator.language]));

/** Språket brukeren har valgt. Har brukeren ikke valgt, følger språket nettleseren. */
const startsprak = (): Sprak => lagretSprak() ?? nettleserensSprak();

type Tre = { [nokkel: string]: unknown };
const erTre = (v: unknown): v is Tre => typeof v === 'object' && v !== null && !Array.isArray(v);

/** En kopi der hvert nivå er et nytt objekt, så språkfilene selv aldri endres. */
function kopi<T>(kilde: T): T {
  if (!erTre(kilde)) return kilde;
  return Object.fromEntries(Object.entries(kilde).map(([k, v]) => [k, kopi(v)])) as T;
}

/** Fyller objektene i `mal` med verdiene fra `kilde`, uten å bytte ut objektene selv. */
function fyll(mal: Tre, kilde: Tre) {
  for (const [k, v] of Object.entries(kilde)) {
    const her = mal[k];
    if (erTre(v) && erTre(her)) fyll(her, v);
    else mal[k] = kopi(v);
  }
}

let valgt: Sprak = startsprak();
export const tekst: Tekst = kopi(SPRAK[valgt]);

const lyttere = new Set<() => void>();

function bruk(sprak: Sprak) {
  valgt = sprak;
  fyll(tekst as unknown as Tre, SPRAK[sprak] as unknown as Tre);
  if (typeof document !== 'undefined') document.documentElement.lang = tekst.kode;
  for (const lytt of lyttere) lytt();
}

if (typeof document !== 'undefined') document.documentElement.lang = tekst.kode;

export const sprak = () => valgt;

export function settSprak(sprak: Sprak) {
  if (sprak === valgt) return;
  try {
    localStorage.setItem(NOKKEL, sprak);
  } catch {
    // Uten lagring gjelder valget til siden lastes på nytt.
  }
  bruk(sprak);
}

// Byttes språket i en annen fane, følger denne fanen med. Har brukeren ikke valgt, følger siden
// nettleseren også når språket der endres.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === NOKKEL && erSprak(e.newValue) && e.newValue !== valgt) bruk(e.newValue);
  });
  window.addEventListener('languagechange', () => {
    if (lagretSprak()) return;
    const sprak = nettleserensSprak();
    if (sprak !== valgt) bruk(sprak);
  });
}

const abonner = (lytt: () => void) => {
  lyttere.add(lytt);
  return () => lyttere.delete(lytt);
};

/** Språket som er valgt. Komponenten tegnes på nytt når det byttes. */
export const useSprak = () => useSyncExternalStore(abonner, sprak);

export const prosent = (andel: number) => tekst.prosent(andel);
