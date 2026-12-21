/** Det søket etter verktøy trenger å vite om hvert verktøy. */
type Sokbar = { navn: string; beskrivelse: string; rute: string };

const enkel = (s: string) => s.toLowerCase().trim();

/**
 * Verktøyene som passer med det brukeren har skrevet. Er det ruta til et verktøy (a3), er det bare det.
 * Ellers kommer de der navnet begynner slik, først, så de der det står inne i navnet, og til slutt i
 * beskrivelsen. Uten tekst kommer alle.
 */
export function finnVerktoy<T extends Sokbar>(alle: readonly T[], tekst: string): T[] {
  const ord = enkel(tekst);
  if (!ord) return [...alle];
  const paRuta = alle.filter((v) => v.rute === ord);
  if (paRuta.length) return paRuta;
  // En halv rute, som «a», er også begynnelsen på et navn, så rutene teller ikke før de er skrevet helt.
  const plass = (v: T) => {
    const navn = enkel(v.navn);
    if (navn.startsWith(ord)) return 0;
    if (navn.includes(ord)) return 1;
    return enkel(v.beskrivelse).includes(ord) ? 2 : 3;
  };
  return alle
    .map((v) => ({ v, plass: plass(v) }))
    .filter((x) => x.plass < 3)
    .sort((a, b) => a.plass - b.plass)
    .map((x) => x.v);
}
