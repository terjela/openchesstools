// Workeren med den ekte `verifyToken` fra Clerk. Bare nøklene hos Clerk (JWKS) er byttet ut, med et
// nøkkelpar testen lager selv, så tokenene sjekkes slik de blir i produksjon.

import { generateKeyPairSync, sign } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from './index';
import { SKJEMA, type Database } from './api';

const KID = 'ins_test';
/** Headeren i et økt-token fra Clerk. `cat` sier at det er en økt, ikke en annen slags JWT. */
const header = (kid = KID) => ({ alg: 'RS256', typ: 'JWT', kid, cat: 'cl_B7d4PD111AAA' });
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const annenNokkel = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;

const b64 = (data: unknown) => Buffer.from(JSON.stringify(data)).toString('base64url');
function lagToken(innhold: Record<string, unknown>, nokkel = privateKey) {
  const na = Math.floor(Date.now() / 1000);
  const start = `${b64(header())}.${b64({ iat: na, nbf: na, exp: na + 60, ...innhold })}`;
  return `${start}.${sign('sha256', Buffer.from(start), nokkel).toString('base64url')}`;
}

/** Det API-et bruker av D1, oppå SQLite i Node, som i api.test.ts. */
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

let env: Record<string, unknown>;
beforeEach(() => {
  env = { ASSETS: { fetch: async () => new Response('fil') }, DB: lagDatabase(), CLERK_SECRET_KEY: 'sk_live_test' };
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: KID, alg: 'RS256', use: 'sig' };
  vi.stubGlobal('fetch', async (url: string) =>
    String(url).endsWith('/jwks') ? Response.json({ keys: [jwk] }) : new Response('ukjent', { status: 404 }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const hent = async (token?: string, init: RequestInit = {}, sti = 'data/apningstrener') => {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
  const res = await worker.fetch(
    new Request(`https://openchesstools.com/api/${sti}`, { headers, ...init }) as never,
    env as never,
    {} as never,
  );
  return { status: res.status, data: await res.json() };
};

describe('Workeren', () => {
  it('godtar et gyldig token og lagrer på kontoen i det', async () => {
    const token = lagToken({ sub: 'user_ola' });
    const rader = [{ id: 'a', tid: 1, data: { id: 'a' } }];
    const lagret = await hent(token, { method: 'POST', body: JSON.stringify({ rader }) }, 'data/apningstrener/svar');
    expect(lagret.status).toBe(200);
    expect(await hent(token)).toEqual({ status: 200, data: { svar: rader } });
    expect((await hent(lagToken({ sub: 'user_kari' }))).data).toEqual({});
  });

  it('avviser et token som ikke er signert av Clerk, med grunnen', async () => {
    const { status, data } = await hent(lagToken({ sub: 'user_ola' }, annenNokkel));
    expect(status).toBe(401);
    expect(data.grunn).toBe('token-invalid-signature');
  });

  it('avviser et token som har gått ut', async () => {
    const { status, data } = await hent(lagToken({ sub: 'user_ola', exp: Math.floor(Date.now() / 1000) - 600 }));
    expect(status).toBe(401);
    expect(data.grunn).toBe('token-expired');
  });

  it('avviser et token fra en annen instans', async () => {
    const fremmed = lagToken({ sub: 'user_ola' }).replace(/^[^.]+/, b64(header('ins_annen')));
    const { status, data } = await hent(fremmed);
    expect(status).toBe(401);
    expect(data.grunn).toBe('jwk-kid-mismatch');
  });

  it('sier fra uten token og uten nøkkel', async () => {
    expect((await hent()).status).toBe(401);
    delete env.CLERK_SECRET_KEY;
    expect((await hent(lagToken({ sub: 'user_ola' }))).status).toBe(503);
  });
});
