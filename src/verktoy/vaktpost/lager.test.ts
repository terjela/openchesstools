import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// Lagringslaget bruker localStorage, som ikke finnes i testene. En enkel erstatning holder.
const minne = new Map<string, string>();
beforeAll(() => {
  globalThis.localStorage = {
    getItem: (k: string) => minne.get(k) ?? null,
    setItem: (k: string, v: string) => void minne.set(k, v),
    removeItem: (k: string) => void minne.delete(k),
    clear: () => minne.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});
beforeEach(() => minne.clear());

const lager = () => import('./lager');
const parti = (id: string, tid: number) => ({
  id,
  tid,
  elo: 1200,
  tempo: 'vanlig' as const,
  halvtrekk: 40,
  slutt: 'matt' as const,
  kritiske: [{ utfall: 'treff' as const }],
  falske: 1,
  regel: 2,
});

describe('vaktpostens lagring', () => {
  it('lagrer partier og gir dem eldst først', async () => {
    const { allePartier, lagreParti } = await lager();
    lagreParti(parti('b', 2));
    lagreParti(parti('a', 1));
    expect(allePartier().map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('teller bare partier bedømt etter regelen som gjelder nå, men tar vare på de andre', async () => {
    const { allePartier, eksporter, lagreParti, tellendePartier } = await lager();
    lagreParti(parti('ny', 2));
    lagreParti({ ...parti('gammel', 1), kritiske: [{ art: 'trussel', utfall: 'bom' }], regel: undefined });
    expect(allePartier().map((p) => p.id)).toEqual(['gammel', 'ny']);
    expect(tellendePartier().map((p) => p.id)).toEqual(['ny']);
    expect((await eksporter()).partier).toHaveLength(2);
  });

  it('husker valgene, og bruker standardvalgene for det som mangler', async () => {
    const { hentValg, lagreValg, STANDARDVALG } = await lager();
    expect(hentValg()).toEqual(STANDARDVALG);
    lagreValg({ elo: 1500, nederst: 'black', tempo: 'raskt', modus: 'fritt' });
    expect(hentValg()).toEqual({ elo: 1500, nederst: 'black', tempo: 'raskt', modus: 'fritt' });
    lagreValg({ elo: 1500, nederst: 'black', tempo: 'manuelt', modus: 'fritt' });
    expect(hentValg().tempo).toBe('manuelt');
    // Valg lagret før stigen fantes, får stigen.
    const { lagringsId } = await import('../../ramme/lagring');
    localStorage.setItem(`vaktpost.${lagringsId()}.valg`, JSON.stringify({ elo: 1000, nederst: 'white', tempo: 'rolig' }));
    expect(hentValg().modus).toBe('stige');
  });

  it('godtar tid til stopp som tall, men ikke som noe annet', async () => {
    const { erParti } = await lager();
    expect(erParti({ ...parti('a', 1), kritiske: [{ utfall: 'treff', tid: 3200 }] })).toBe(true);
    expect(erParti({ ...parti('a', 1), kritiske: [{ utfall: 'treff', tid: '3,2 s' }] })).toBe(false);
  });

  it('henter inn en sikkerhetskopi uten ugyldige partier, og tåler kopier fra før det ble lagret noe', async () => {
    const { allePartier, eksporter, importer } = await lager();
    await importer({ partier: [parti('x', 5), { id: 'ødelagt' }] });
    expect(allePartier().map((p) => p.id)).toEqual(['x']);
    expect((await eksporter()).partier).toHaveLength(1);
    await expect(importer(null)).resolves.toBeUndefined();
    await expect(importer({})).rejects.toThrow();
  });

  it('sletter alt her', async () => {
    const { allePartier, hentValg, lagreParti, lagreValg, slett, STANDARDVALG } = await lager();
    lagreParti(parti('a', 1));
    lagreValg({ elo: 1500, nederst: 'black', tempo: 'raskt', modus: 'fritt' });
    await slett();
    expect(allePartier()).toEqual([]);
    expect(hentValg()).toEqual(STANDARDVALG);
  });
});
