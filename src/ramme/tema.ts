// Fargetemaet: lyst, mørkt, eller det systemet bruker. Valget gjelder hele verktøykassen i denne
// nettleseren, som språket, og lagres utenfor profilene.
//
// Temaet settes som `data-tema` på <html>, og index.css har fargene for hvert tema. Et lite skript i
// index.html gjør det samme før siden tegnes første gang, så et valgt tema ikke blinker forbi i det
// andre. Det skriptet må holdes i takt med denne filen (nøkkelen og verdiene).

import { useSyncExternalStore } from 'react';

export type Temavalg = 'system' | 'lys' | 'mork';
export type Tema = 'lys' | 'mork';

const NOKKEL = 'sjakkverktoy.tema';
const MORKT = '(prefers-color-scheme: dark)';
/** Fargen på toppen av siden (--flate i index.css), så vinduet rundt glir sammen med den. */
const VINDU: Record<Tema, string> = { lys: '#ffffff', mork: '#18211c' };

const erValg = (v: unknown): v is Temavalg => v === 'system' || v === 'lys' || v === 'mork';

function lagretValg(): Temavalg {
  try {
    const lagret = localStorage.getItem(NOKKEL);
    if (erValg(lagret)) return lagret;
  } catch {
    // Uten lagring følger temaet systemet.
  }
  return 'system';
}

const systemet = (): Tema =>
  typeof window !== 'undefined' && window.matchMedia(MORKT).matches ? 'mork' : 'lys';

let valg: Temavalg = lagretValg();
let vist: Tema = valg === 'system' ? systemet() : valg;
const lyttere = new Set<() => void>();

function tegn() {
  vist = valg === 'system' ? systemet() : valg;
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.tema = vist;
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = VINDU[vist];
  }
  for (const lytt of lyttere) lytt();
}

tegn();

if (typeof window !== 'undefined') {
  // Følger temaet systemet, bytter det med systemet. Byttes det i en annen fane, følger denne med.
  window.matchMedia(MORKT).addEventListener('change', () => valg === 'system' && tegn());
  window.addEventListener('storage', (e) => {
    if (e.key !== NOKKEL) return;
    valg = erValg(e.newValue) ? e.newValue : 'system';
    tegn();
  });
}

export function settTema(nytt: Temavalg) {
  valg = nytt;
  try {
    if (nytt === 'system') localStorage.removeItem(NOKKEL);
    else localStorage.setItem(NOKKEL, nytt);
  } catch {
    // Uten lagring gjelder valget til siden lastes på nytt.
  }
  tegn();
}

const abonner = (lytt: () => void) => {
  lyttere.add(lytt);
  return () => lyttere.delete(lytt);
};

/** Temaet brukeren har valgt. */
export const useTemavalg = () => useSyncExternalStore(abonner, () => valg);
/** Temaet som vises nå: det valgte, eller systemets når brukeren ikke har valgt. */
export const useTema = () => useSyncExternalStore(abonner, () => vist);
