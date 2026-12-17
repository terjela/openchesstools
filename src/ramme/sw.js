// Service workeren som lar appen virke uten nett og installeres som en app (PWA). Se
// docs/adr/0011-appen-virker-uten-nett.md.
//
// Filen bygges ikke av Vite. Etter byggingen setter tillegget i vite.config.ts inn listen over alle
// filene i dist med en revisjon for hver (et kort sha-256 av innholdet), og skriver resultatet til
// dist/sw.js. Endres en fil, endres sw.js, og nettleseren henter den nye versjonen.

/** @type {[sti: string, revisjon: string, stor: boolean][]} */
const FILER = self.__FILER;

// Filene ligger under adressen med revisjonen bak, så en fil som ikke er endret, blir liggende
// fra én versjon til den neste i stedet for å hentes på nytt.
const FILCACHE = 'filer';
const SKRIFTCACHE = 'skrifter';
const SKRIFTVERTER = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

const revisjoner = new Map(FILER.map(([sti, revisjon]) => [sti, revisjon]));

// Maia og kjøremotoren til partianalysen (rundt 15 MB) hentes først når verktøyet brukes, og lagres da,
// så de som bare trener åpninger slipper dem (ADR 0015).
const vedBruk = (sti) => sti.includes('/maia/') || /\/ort-wasm[^/]*\.wasm$/.test(sti);
const nokkel = (sti, revisjon) => new URL(`${sti}?rev=${revisjon}`, self.location.origin).href;

/** En omdirigert respons kan ikke brukes som svar på en navigering, så den pakkes om. */
const uten = (svar) => (svar.redirected ? new Response(svar.body, svar) : svar);

/** Henter filene som mangler, med revisjonene de skal ha. */
async function lagre(filer) {
  const cache = await caches.open(FILCACHE);
  await Promise.all(
    filer.map(async ([sti, revisjon]) => {
      const k = nokkel(sti, revisjon);
      if (await cache.match(k)) return;
      const svar = await fetch(sti, { cache: 'no-cache' });
      if (!svar.ok) throw new Error(`${sti}: ${svar.status}`);
      await cache.put(k, uten(svar));
    }),
  );
}

// Appen lagres ved installasjonen. De store filene (stillingslageret og Stockfish) hentes etterpå,
// når appen ber om det, så en ny versjon ikke venter på dem.
self.addEventListener('install', (e) => {
  e.waitUntil(lagre(FILER.filter(([, , stor]) => !stor)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const gyldige = new Set(FILER.map(([sti, revisjon]) => nokkel(sti, revisjon)));
      const cache = await caches.open(FILCACHE);
      for (const foresporsel of await cache.keys()) {
        if (!gyldige.has(foresporsel.url)) await cache.delete(foresporsel);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'hopp-over-venting') self.skipWaiting();
  // Feiler det, hentes filene når de brukes, og neste gang appen åpnes.
  if (e.data === 'hent-store-filer')
    e.waitUntil(lagre(FILER.filter(([sti, , stor]) => stor && !vedBruk(sti))).catch(() => {}));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/api/')) return;
    // Adresser som /opening-trainer/... er ikke filer; de får appen, som i wrangler.jsonc.
    const sti = request.mode === 'navigate' && !revisjoner.has(url.pathname) ? '/' : url.pathname;
    const revisjon = revisjoner.get(sti);
    if (revisjon) e.respondWith(fil(e, sti, revisjon));
    return;
  }

  if (SKRIFTVERTER.has(url.hostname)) e.respondWith(skrift(e, request, url.hostname === 'fonts.googleapis.com'));
});

/** Filene i appen: fra lageret, og ellers fra nettet, og da lagres de. */
async function fil(e, sti, revisjon) {
  const cache = await caches.open(FILCACHE);
  const k = nokkel(sti, revisjon);
  const lagret = await cache.match(k);
  if (lagret) return lagret;
  const svar = uten(await fetch(sti));
  if (svar.ok) e.waitUntil(cache.put(k, svar.clone()));
  return svar;
}

/**
 * Skriftene fra Google. Skriftfilene har adresser som aldri endres og tas fra lageret. Stilarket som
 * peker på dem, kan endres, så det oppdateres i bakgrunnen.
 */
async function skrift(e, request, oppdater) {
  const cache = await caches.open(SKRIFTCACHE);
  const lagret = await cache.match(request);
  const fraNett = () =>
    fetch(request).then((svar) => {
      if (svar.ok) e.waitUntil(cache.put(request, svar.clone()));
      return svar;
    });
  if (!lagret) return fraNett();
  if (oppdater) e.waitUntil(fraNett().catch(() => {}));
  return lagret;
}
