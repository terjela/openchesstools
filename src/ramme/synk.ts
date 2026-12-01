// Samtalen med serveren for en profil som er koblet til en konto (docs/adr/0010-frivillig-konto-med-clerk.md,
// worker/api.ts). Den er lik for alle verktøy: hvert verktøy bestemmer selv hva det lagrer i hvilken
// samling, og når det sendes. Serveren er fasit; verktøyene har en kopi og en utboks.

import { kontohandlinger, ventPaKonto } from './kontotilstand';

export type Rad = { id: string; tid: number; data: unknown };

/** Det samme som serveren tar imot i én forespørsel. */
const BIT = 200;

/**
 * Snakker med serveren som `konto`. Feiler uten nett, og når kontoen ikke er den som er logget inn i
 * nettleseren, for eksempel fordi innloggingen har gått ut eller en annen profil er logget inn.
 */
async function kall(konto: string, sti: string, init: RequestInit = {}) {
  const tilstand = await ventPaKonto();
  if (tilstand.konto !== konto) throw new Error('Kontoen er ikke logget inn');
  const token = await kontohandlinger()?.token();
  if (!token) throw new Error('Kontoen er ikke logget inn');
  const res = await fetch(`/api/${sti}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Serveren svarte ${res.status}`);
  return res;
}

function* biter<T>(liste: T[]) {
  for (let i = 0; i < liste.length; i += BIT) yield liste.slice(i, i + BIT);
}

/** Alt kontoen har lagret i verktøyet, gruppert etter samling. */
export async function hentRader(konto: string, verktoy: string): Promise<Record<string, Rad[]>> {
  const data: unknown = await (await kall(konto, `data/${verktoy}`)).json();
  return typeof data === 'object' && data !== null ? (data as Record<string, Rad[]>) : {};
}

export async function sendRader(konto: string, verktoy: string, samling: string, rader: Rad[]) {
  for (const bit of biter(rader))
    await kall(konto, `data/${verktoy}/${samling}`, { method: 'POST', body: JSON.stringify({ rader: bit }) });
}

/** Sletter kontoen hos Clerk og alt den har lagret på serveren. */
export async function slettKonto(konto: string) {
  await kall(konto, 'konto', { method: 'DELETE' });
}

export async function slettRader(konto: string, verktoy: string, samling: string, ider: string[]) {
  for (const bit of biter(ider))
    await kall(konto, `data/${verktoy}/${samling}/slett`, { method: 'POST', body: JSON.stringify({ ider: bit }) });
}
