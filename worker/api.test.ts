import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { api, SKJEMA, type Database, type Rad } from './api';

/** Det API-et bruker av D1, oppå SQLite i Node. */
function lagDatabase(): Database {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(SKJEMA);
  const lagSetning = (sql: string, verdier: unknown[] = []) => ({
    bind: (...nye: unknown[]) => lagSetning(sql, nye),
    all: async () => ({ results: sqlite.prepare(sql).all(...(verdier as never[])) }),
    run: async () => sqlite.prepare(sql).run(...(verdier as never[])),
  });
  return {
    prepare: (sql: string) => lagSetning(sql),
    batch: async (setninger: { run: () => Promise<unknown> }[]) => {
      sqlite.exec('BEGIN');
      for (const s of setninger) await s.run();
      sqlite.exec('COMMIT');
      return [];
    },
  } as unknown as Database;
}

let db: Database;
beforeEach(() => {
  db = lagDatabase();
});

const kall = async (konto: string, metode: string, sti: string, body?: unknown) => {
  const res = await api(
    new Request(`https://openchesstools.com/api/${sti}`, { method: metode, body: body && JSON.stringify(body) }),
    db,
    konto,
  );
  return { status: res.status, data: await res.json() };
};

const svar = (id: string, tid = 1): Rad => ({ id, tid, data: { id, tid, epd: 'x' } });

describe('API-et for kontoer', () => {
  it('lagrer rader og gir dem tilbake gruppert etter samling', async () => {
    await kall('ola', 'POST', 'data/apningstrener/svar', { rader: [svar('a'), svar('b')] });
    await kall('ola', 'POST', 'data/apningstrener/trofeer', { rader: [{ id: 'rekke-3', tid: 5, data: { id: 'rekke-3', tid: 5 } }] });
    const { data } = await kall('ola', 'GET', 'data/apningstrener');
    expect(data.svar.map((r: Rad) => r.id).sort()).toEqual(['a', 'b']);
    expect(data.svar[0].data).toEqual({ id: data.svar[0].id, tid: 1, epd: 'x' });
    expect(data.trofeer).toEqual([{ id: 'rekke-3', tid: 5, data: { id: 'rekke-3', tid: 5 } }]);
  });

  it('viser aldri en annen kontos rader', async () => {
    await kall('ola', 'POST', 'data/apningstrener/svar', { rader: [svar('a')] });
    expect((await kall('kari', 'GET', 'data/apningstrener')).data).toEqual({});
    await kall('kari', 'POST', 'data/apningstrener/svar/slett', { ider: ['a'] });
    await kall('kari', 'DELETE', 'konto');
    expect((await kall('ola', 'GET', 'data/apningstrener')).data.svar).toHaveLength(1);
  });

  it('tar imot det samme svaret flere ganger uten å lagre det to ganger', async () => {
    await kall('ola', 'POST', 'data/apningstrener/svar', { rader: [svar('a')] });
    await kall('ola', 'POST', 'data/apningstrener/svar', { rader: [svar('a')] });
    expect((await kall('ola', 'GET', 'data/apningstrener')).data.svar).toHaveLength(1);
  });

  it('beholder det første tidspunktet for et trofé, men det siste for valgene', async () => {
    const trofe = (tid: number) => ({ id: 'rekke-3', tid, data: { id: 'rekke-3', tid } });
    await kall('ola', 'POST', 'data/apningstrener/trofeer', { rader: [trofe(5)] });
    await kall('ola', 'POST', 'data/apningstrener/trofeer', { rader: [trofe(9)] });
    await kall('ola', 'POST', 'data/apningstrener/trofeer', { rader: [trofe(3)] });
    const valg = (tid: number, niva: number) => ({ id: 'valg', tid, data: { niva } });
    await kall('ola', 'POST', 'data/apningstrener/valg', { rader: [valg(5, 2)] });
    await kall('ola', 'POST', 'data/apningstrener/valg', { rader: [valg(9, 3)] });
    await kall('ola', 'POST', 'data/apningstrener/valg', { rader: [valg(7, 1)] });
    const { data } = await kall('ola', 'GET', 'data/apningstrener');
    expect(data.trofeer[0].tid).toBe(3);
    expect(data.valg[0].data).toEqual({ niva: 3 });
  });

  it('sletter rader, og alt når kontoen slettes', async () => {
    await kall('ola', 'POST', 'data/apningstrener/svar', { rader: [svar('a'), svar('b')] });
    await kall('ola', 'POST', 'data/apningstrener/svar/slett', { ider: ['a'] });
    expect((await kall('ola', 'GET', 'data/apningstrener')).data.svar.map((r: Rad) => r.id)).toEqual(['b']);
    await kall('ola', 'DELETE', 'konto');
    expect((await kall('ola', 'GET', 'data/apningstrener')).data).toEqual({});
  });

  it('avviser ugyldige forespørsler', async () => {
    expect((await kall('ola', 'POST', 'data/apningstrener/svar', { rader: [{ id: '', tid: 1 }] })).status).toBe(400);
    expect((await kall('ola', 'POST', 'data/apningstrener/svar', { rader: 'nei' })).status).toBe(400);
    expect((await kall('ola', 'POST', 'data/apningstrener/svar', { rader: Array.from({ length: 201 }, (_, i) => svar(`${i}`)) })).status).toBe(400);
    expect((await kall('ola', 'GET', 'data/Apningstrener')).status).toBe(404);
    expect((await kall('ola', 'GET', 'noe/annet')).status).toBe(404);
  });
});
