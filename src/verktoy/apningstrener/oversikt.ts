import type { Apningsinfo } from './logikk';

export const DATA = `${import.meta.env.BASE_URL}data`;

export type Oversikt = {
  kilde: string;
  nivagrenser: number[];
  apninger: Apningsinfo[];
};

export const hentJson = <T,>(sti: string) =>
  fetch(`${DATA}/${sti}`).then((r) => {
    if (!r.ok) throw new Error(`${sti}: ${r.status}`);
    return r.json() as Promise<T>;
  });

let oversikten: Promise<Oversikt> | null = null;
/** Listen over åpningene. Den lastes én gang og deles (ADR 0006). */
export const hentOversikt = () =>
  (oversikten ??= hentJson<Oversikt>('apninger.json').catch((e) => {
    oversikten = null;
    throw e;
  }));
