// Workeren bak openchesstools.com. Nettstedet er de statiske filene i dist; bare /api/* kommer hit
// (se `run_worker_first` i wrangler.jsonc). Den sjekker Clerks token og vet ellers ingenting om innlogging
// (docs/adr/0010-frivillig-konto-med-clerk.md).

import { verifyToken } from '@clerk/backend';
import { api, feil, SKJEMA } from './api';

type Env = {
  ASSETS: Fetcher;
  /** Databasen for treningsdataene. Mangler den, er ikke kontoer satt opp, og appen virker uten. */
  DB?: D1Database;
  /** Hemmelighet på Workeren, aldri i git. */
  CLERK_SECRET_KEY?: string;
};

// Tabellen lages første gang en forespørsel kommer til denne instansen av Workeren.
let skjema: Promise<unknown> | null = null;

export default {
  async fetch(req, env) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!env.DB || !env.CLERK_SECRET_KEY) return feil(503, 'Kontoer er ikke satt opp');

    const token = req.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return feil(401, 'Ikke logget inn');
    const { data } = await verifyToken(token, { secretKey: env.CLERK_SECRET_KEY });
    // `sub` er kontoens id hos Clerk.
    const konto = (data as { sub?: unknown } | undefined)?.sub;
    if (typeof konto !== 'string' || !konto) return feil(401, 'Ikke logget inn');

    const db = env.DB;
    skjema ??= db
      .prepare(SKJEMA)
      .run()
      .catch((e) => {
        skjema = null;
        throw e;
      });
    await skjema;
    return api(req, db, konto);
  },
} satisfies ExportedHandler<Env>;
