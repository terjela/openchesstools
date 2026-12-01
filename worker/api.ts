// API-et for kontoer (docs/adr/0010-frivillig-konto-med-clerk.md). Serveren vet ingenting om hva verktøyene
// lagrer: hver rad er en id, et tidspunkt og data, i en samling hos et verktøy, for én konto. Kontoen er
// alltid den innloggede; ingen kan lese eller endre en annens rader.
//
//   GET    /api/data/<verktøy>                  alle radene til verktøyet, gruppert etter samling
//   POST   /api/data/<verktøy>/<samling>        { rader: Rad[] } lagres
//   POST   /api/data/<verktøy>/<samling>/slett  { ider: string[] } slettes
//   DELETE /api/konto                           alt kontoen har lagret slettes

export type Rad = { id: string; tid: number; data: unknown };

/** Det API-et bruker av D1, så testene kan bruke SQLite direkte. */
export type Database = Pick<D1Database, 'prepare' | 'batch'>;

export const SKJEMA = `CREATE TABLE IF NOT EXISTS rader (
  konto TEXT NOT NULL,
  verktoy TEXT NOT NULL,
  samling TEXT NOT NULL,
  id TEXT NOT NULL,
  tid INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (konto, verktoy, samling, id)
) WITHOUT ROWID`;

/**
 * Samlinger der den siste versjonen av en rad gjelder, som valgene. I de andre gjelder den første: svar
 * endres aldri, og et trofé beholder tidspunktet det først ble vunnet, også når to enheter vinner det.
 */
const SISTE_GJELDER = new Set(['valg']);

/** Så mange rader tas imot i én forespørsel. Appen sender i biter. */
export const MAKS_RADER = 200;
const MAKS_DATA = 10_000;
const NAVN = /^[a-z]{1,40}$/;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
export const feil = (status: number, melding: string, grunn?: string) => json({ feil: melding, ...(grunn && { grunn }) }, status);

const gyldigId = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 100;

async function les(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const data = await req.json();
    return typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function api(req: Request, db: Database, konto: string): Promise<Response> {
  const deler = new URL(req.url).pathname.split('/').filter(Boolean).slice(1);

  if (deler.length === 1 && deler[0] === 'konto' && req.method === 'DELETE') {
    await db.prepare('DELETE FROM rader WHERE konto = ?').bind(konto).run();
    return json({ ok: true });
  }

  if (deler[0] !== 'data' || !deler.slice(1).every((d, i) => i === 2 || NAVN.test(d))) return feil(404, 'Finnes ikke');
  const [, verktoy, samling, slett] = deler;

  if (deler.length === 2 && req.method === 'GET') {
    const { results } = await db
      .prepare('SELECT samling, id, tid, data FROM rader WHERE konto = ? AND verktoy = ?')
      .bind(konto, verktoy)
      .all<{ samling: string; id: string; tid: number; data: string }>();
    const samlinger: Record<string, Rad[]> = {};
    for (const r of results) (samlinger[r.samling] ??= []).push({ id: r.id, tid: r.tid, data: JSON.parse(r.data) });
    return json(samlinger);
  }

  if (deler.length === 3 && req.method === 'POST') {
    const rader = (await les(req))?.rader;
    if (!Array.isArray(rader) || rader.length > MAKS_RADER) return feil(400, 'Ugyldige rader');
    const gyldige: { id: string; tid: number; data: string }[] = [];
    for (const r of rader as Partial<Rad>[]) {
      const data = JSON.stringify(r?.data ?? null);
      if (!gyldigId(r?.id) || !Number.isFinite(r?.tid) || data.length > MAKS_DATA) return feil(400, 'Ugyldig rad');
      gyldige.push({ id: r.id, tid: Math.round(r.tid as number), data });
    }
    const vinner = SISTE_GJELDER.has(samling) ? '>' : '<';
    const lagre = db.prepare(
      `INSERT INTO rader (konto, verktoy, samling, id, tid, data) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (konto, verktoy, samling, id) DO UPDATE SET tid = excluded.tid, data = excluded.data
       WHERE excluded.tid ${vinner} rader.tid`,
    );
    if (gyldige.length) await db.batch(gyldige.map((r) => lagre.bind(konto, verktoy, samling, r.id, r.tid, r.data)));
    return json({ ok: true });
  }

  if (deler.length === 4 && slett === 'slett' && req.method === 'POST') {
    const ider = (await les(req))?.ider;
    if (!Array.isArray(ider) || ider.length > MAKS_RADER || !ider.every(gyldigId)) return feil(400, 'Ugyldige ider');
    const fjern = db.prepare('DELETE FROM rader WHERE konto = ? AND verktoy = ? AND samling = ? AND id = ?');
    if (ider.length) await db.batch(ider.map((id) => fjern.bind(konto, verktoy, samling, id)));
    return json({ ok: true });
  }

  return feil(404, 'Finnes ikke');
}
