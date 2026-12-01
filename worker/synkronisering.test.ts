// Åpningstrenerens lagringslag mot API-et, slik de virker sammen når fremdriften er koblet til en konto
// (docs/adr/0010-frivillig-konto-med-clerk.md). To enheter er to lagre med hvert sitt navn. Nettleserens database er fake-indexeddb, serveren er
// worker/api.ts oppå SQLite, og innloggingen er byttet ut med en konto testen bestemmer. Testen ligger
// her fordi den bruker SQLite fra Node, som appens egen TypeScript-konfigurasjon ikke kjenner.

import 'fake-indexeddb/auto';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Svar } from '../src/verktoy/apningstrener/logikk';
import { api, SKJEMA, type Database, type Rad } from './api';

const verden = vi.hoisted(() => ({
  /** Enheten testen er på nå, som navnet på lageret dens. */
  enhet: '',
  /** Kontoen fremdriften på hver enhet er koblet til. */
  kontoer: new Map<string, string>(),
  /** Uten nett feiler alt mot serveren. */
  nett: true,
  db: null as unknown as Database,
}));

vi.mock('../src/ramme/lagring', () => ({
  lagringsId: () => verden.enhet,
  kontoNaa: () => verden.kontoer.get(verden.enhet),
}));

vi.mock('../src/ramme/synk', () => {
  const kall = async (konto: string, metode: string, sti: string, body?: unknown) => {
    if (!verden.nett) throw new Error('Uten nett');
    const res = await api(
      new Request(`https://openchesstools.com/api/${sti}`, { method: metode, body: body && JSON.stringify(body) }),
      verden.db,
      konto,
    );
    if (!res.ok) throw new Error(`${res.status}`);
    return res.json();
  };
  return {
    hentRader: (konto: string, verktoy: string) => kall(konto, 'GET', `data/${verktoy}`),
    sendRader: (konto: string, verktoy: string, samling: string, rader: Rad[]) =>
      kall(konto, 'POST', `data/${verktoy}/${samling}`, { rader }),
    slettRader: (konto: string, verktoy: string, samling: string, ider: string[]) =>
      kall(konto, 'POST', `data/${verktoy}/${samling}/slett`, { ider }),
  };
});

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
      for (const s of setninger) await s.run();
      return [];
    },
  } as unknown as Database;
}

/** Lagringslaget slik det er når appen nettopp er åpnet. */
const apneAppen = async () => {
  vi.resetModules();
  return import('../src/verktoy/apningstrener/lager');
};

const lagSvar = (id: string, tid = 1): Svar =>
  ({ id, tid, apning: 'italiensk', farge: 'hvit', niva: 1, epd: `stilling ${id}`, sti: [], trekk: 'e4', utfall: 'riktig' }) as Svar;

const ider = (svar: { id: string }[]) => svar.map((s) => s.id).sort();
const paServeren = async (konto: string) =>
  (await (await api(new Request('https://openchesstools.com/api/data/apningstrener'), verden.db, konto)).json()) as Record<
    string,
    Rad[]
  >;

// Hver test får sine egne enheter, siden databasene i fake-indexeddb lever gjennom hele filen.
let her: string;
let annen: string;
let nr = 0;
/** Gjør resten på denne enheten. */
const pa = (enhet: string) => void (verden.enhet = enhet);

beforeEach(() => {
  her = `her${++nr}`;
  annen = `annen-enhet${nr}`;
  pa(her);
  verden.db = lagDatabase();
  verden.kontoer.clear();
  verden.nett = true;
  const lagret = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => lagret.get(k) ?? null,
    setItem: (k: string, v: string) => void lagret.set(k, v),
    removeItem: (k: string) => void lagret.delete(k),
  });
});

describe('synkronisering med kontoen', () => {
  it('sender ingenting for fremdrift som ikke er koblet til en konto', async () => {
    const lager = await apneAppen();
    await lager.lagreSvar(lagSvar('a'));
    expect(await lager.synkroniser()).toBe(false);
    expect(ider(await lager.alleSvar())).toEqual(['a']);
  });

  it('slår sammen fremdriften her med det kontoen har, når den kobles', async () => {
    // Kontoen har trent på en annen enhet, med nivå 3.
    pa(annen);
    let lager = await apneAppen();
    verden.kontoer.set(annen, 'ola');
    await lager.lagreSvar(lagSvar('fra-mobilen'));
    lager.lagreValg({ ...lager.hentValg(), niva: 3 });
    expect(await lager.synkroniser()).toBe(true);

    // Her er det trent uten innlogging, med nivå 2, og så logges det inn.
    pa(her);
    lager = await apneAppen();
    await lager.lagreSvar(lagSvar('fra-pc-en'));
    lager.lagreValg({ ...lager.hentValg(), niva: 2, lyd: false });
    verden.kontoer.set(her, 'ola');
    expect(await lager.synkroniser()).toBe(true);

    expect(ider(await lager.alleSvar())).toEqual(['fra-mobilen', 'fra-pc-en']);
    expect(ider((await paServeren('ola')).svar)).toEqual(['fra-mobilen', 'fra-pc-en']);
    // Valgene kontoen hadde, gjelder. Lyden hører til enheten og blir som den var.
    expect(lager.hentValg()).toMatchObject({ niva: 3, lyd: false });
  });

  it('sender nye svar fortløpende, og beholder dem i utboksen uten nett', async () => {
    verden.kontoer.set(her, 'ola');
    let lager = await apneAppen();
    expect(await lager.synkroniser()).toBe(true);

    verden.nett = false;
    await lager.lagreSvar(lagSvar('uten-nett'));
    await new Promise((ok) => setTimeout(ok, 1100));
    expect((await paServeren('ola')).svar).toBeUndefined();
    expect(ider(await lager.alleSvar())).toEqual(['uten-nett']);

    // Neste gang appen åpnes med nett, sendes utboksen før kopien byttes ut.
    verden.nett = true;
    lager = await apneAppen();
    expect(await lager.synkroniser()).toBe(true);
    expect(ider((await paServeren('ola')).svar)).toEqual(['uten-nett']);
    expect(ider(await lager.alleSvar())).toEqual(['uten-nett']);
  });

  it('bytter ut kopien med det serveren har, også det som er slettet på en annen enhet', async () => {
    verden.kontoer.set(her, 'ola');
    verden.kontoer.set(annen, 'ola');
    let lager = await apneAppen();
    await lager.lagreSvar(lagSvar('a'));
    await lager.lagreSvar(lagSvar('b'));
    expect(await lager.synkroniser()).toBe(true);

    pa(annen);
    expect(await lager.synkroniser()).toBe(true);
    await lager.slettSvar(['a']);

    pa(her);
    lager = await apneAppen();
    expect(await lager.synkroniser()).toBe(true);
    expect(ider(await lager.alleSvar())).toEqual(['b']);
  });

  it('sletter bare med nett når fremdriften er koblet til en konto', async () => {
    verden.kontoer.set(her, 'ola');
    const lager = await apneAppen();
    await lager.lagreSvar(lagSvar('a'));
    expect(await lager.synkroniser()).toBe(true);

    verden.nett = false;
    await expect(lager.slettSvar(['a'])).rejects.toThrow();
    expect(ider(await lager.alleSvar())).toEqual(['a']);

    verden.nett = true;
    await lager.slettSvar(['a']);
    expect(await lager.alleSvar()).toEqual([]);
    expect((await paServeren('ola')).svar).toBeUndefined();
  });

  it('sier fra før utlogging når noe ikke er kommet frem', async () => {
    verden.kontoer.set(her, 'ola');
    const lager = await apneAppen();
    expect(await lager.synkroniser()).toBe(true);
    verden.nett = false;
    await lager.lagreSvar(lagSvar('a'));
    expect(await lager.sendAlt()).toBe(false);
    verden.nett = true;
    expect(await lager.sendAlt()).toBe(true);
    expect(ider((await paServeren('ola')).svar)).toEqual(['a']);
    // Utboksen er tom, så alt er trygt på kontoen.
    expect(await lager.sendAlt()).toBe(true);
  });

  it('beholder kopien når kontoen ikke kan nås', async () => {
    verden.kontoer.set(her, 'ola');
    const lager = await apneAppen();
    verden.nett = false;
    await lager.lagreSvar(lagSvar('a'));
    expect(await lager.synkroniser()).toBe(false);
    expect(ider(await lager.alleSvar())).toEqual(['a']);
  });
});
