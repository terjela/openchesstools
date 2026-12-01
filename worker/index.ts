// Workeren bak openchesstools.com. Nettstedet er de statiske filene i dist; bare /api/* kommer hit
// (se `run_worker_first` i wrangler.jsonc). Den sjekker Clerks token og vet ellers ingenting om innlogging
// (docs/adr/0010-frivillig-konto-med-clerk.md).

import { createClerkClient, verifyToken } from '@clerk/backend';
import { api, feil, SKJEMA } from './api';

type Env = {
  ASSETS: Fetcher;
  /** Databasen for treningsdataene. Mangler den, er ikke kontoer satt opp, og appen virker uten. */
  DB?: D1Database;
  /**
   * Hemmelighetene på Workeren, aldri i git: nøkkelen for produksjon hos Clerk, som gjelder på
   * openchesstools.com, og testnøkkelen, som gjelder på forhåndsvisningene.
   */
  CLERK_SECRET_KEY?: string;
  CLERK_SECRET_KEY_TEST?: string;
};

// Tabellen lages første gang en forespørsel kommer til denne instansen av Workeren.
let skjema: Promise<unknown> | null = null;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    // En feil her skal stå i loggen hos Cloudflare og i svaret, ikke bare bli en tom 500.
    try {
      return await svarPa(req, url, env);
    } catch (e) {
      console.error('Feil i API-et:', e);
      return feil(500, 'Feil på serveren');
    }
  },
} satisfies ExportedHandler<Env>;

async function svarPa(req: Request, url: URL, env: Env): Promise<Response> {
  // En innlogging fra testinstansen gjelder bare på forhåndsvisningene, og omvendt.
  const hemmelig = /(^|\.)openchesstools\.com$/.test(url.hostname) ? env.CLERK_SECRET_KEY : env.CLERK_SECRET_KEY_TEST;
  if (!env.DB || !hemmelig) return feil(503, 'Kontoer er ikke satt opp');

  const token = req.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return feil(401, 'Ikke logget inn');
  const { data, errors } = await verifyToken(token, { secretKey: hemmelig });
  // `sub` er kontoens id hos Clerk.
  const konto = (data as { sub?: unknown } | undefined)?.sub;
  if (typeof konto !== 'string' || !konto) {
    // Grunnen til at Clerk avviste tokenet, som «jwk-kid-mismatch» når nøkkelen er fra en annen instans.
    // Den sier ingenting om kontoen, så den kan stå i svaret og gjøre feilen lett å finne.
    const avvist = (errors ?? []) as { reason?: string; message: string }[];
    console.warn('Token avvist:', avvist.map((e) => e.message));
    const grunner = avvist.map((e) => e.reason ?? e.message);
    return feil(401, 'Ikke logget inn', grunner.join(', ') || undefined);
  }

  const db = env.DB;
  skjema ??= db
    .prepare(SKJEMA)
    .run()
    .catch((e) => {
      skjema = null;
      throw e;
    });
  await skjema;
  const svar = await api(req, db, konto);
  // Når kontoen slettes, slettes den også hos Clerk, etter dataene. Feiler det, kan brukeren prøve igjen.
  if (url.pathname === '/api/konto' && req.method === 'DELETE' && svar.ok) {
    try {
      await createClerkClient({ secretKey: hemmelig }).users.deleteUser(konto);
    } catch {
      return feil(502, 'Kontoen ble ikke slettet hos Clerk');
    }
  }
  return svar;
}
