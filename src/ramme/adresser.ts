// Adressene i appen er på engelsk, så de kan deles og finnes i søk uansett språk. Verktøyenes id-er er
// norske og blir stående, for de er også nøkler i sikkerhetskopier og kontodata (docs/adr/0017-engelske-adresser.md).
import type { Farge } from '../verktoy/apningstrener/logikk';
import { verktoy } from './verktoy';

/** Nettstedets egen adresse, som canonical-lenkene peker til, også fra forhåndsvisningene. */
export const NETTSTED = 'https://openchesstools.com';

export const INNSTILLINGER = '/settings';
export const PERSONVERN = '/privacy';

/** Adressen til hvert verktøy, etter id-en. */
const VERKTOYSTI: Record<string, string> = Object.fromEntries(verktoy.map((v) => [v.id, v.sti]));

/** Trofehylla i åpningstreneren: /opening-trainer/trophies. */
export const TROFEER = 'trophies';

/** Fargen i adressen til en økt i åpningstreneren: /opening-trainer/<åpning>/white. */
export const fargeIAdresse = (farge: Farge) => (farge === 'hvit' ? 'white' : 'black');

/** Godtar også de gamle norske fargene, i tilfelle en gammel adresse kommer forbi videresendingen. */
export const fargeFraAdresse = (s: string | undefined): Farge => (s === 'black' || s === 'sort' ? 'sort' : 'hvit');

/**
 * Den nye adressen til en gammel norsk adresse, eller null om adressen ikke er gammel. Brukes når appen
 * selv får en gammel adresse, for eksempel fra service workeren uten nett. På nettet sender
 * public/_redirects dem videre før appen lastes.
 */
export function nyAdresse(sti: string): string | null {
  const [, forste = '', ...resten] = sti.split('/');
  if (forste === 'innstillinger') return INNSTILLINGER;
  if (forste === 'personvern') return PERSONVERN;
  const verktoy = VERKTOYSTI[forste];
  if (!verktoy) return null;
  const deler = resten.filter(Boolean);
  if (forste === 'apningstrener') {
    if (deler[0] === 'trofeer') deler[0] = TROFEER;
    else if (deler.length === 2) deler[1] = fargeIAdresse(fargeFraAdresse(deler[1]));
  }
  return ['', verktoy, ...deler].join('/');
}

/** Adressen uten skråstrek til slutt (bortsett fra forsiden), som canonical-lenkene bruker. */
export const ren = (sti: string) => (sti.length > 1 ? sti.replace(/\/+$/, '') : sti) || '/';
