import { fargeIAdresse } from '../../ramme/adresser';
import type { Fortsett } from '../../ramme/verktoy';
import { tekst } from '../../tekst';
import { alleSvar } from './lager';
import { repetisjoner, repetisjonsstatus } from './logikk';
import { hentOversikt } from './oversikt';

/** Åpningen brukeren trente sist, til «Fortsett der du slapp» på forsiden. Uten fremdrift er det ingen. */
export async function fortsett(): Promise<Fortsett | null> {
  const svar = await alleSvar();
  if (!svar.length) return null;
  const { apning, farge } = svar.reduce((a, b) => (b.tid > a.tid ? b : a));
  const info = (await hentOversikt()).apninger.find((a) => a.id === apning);
  if (!info) return null;
  const na = Date.now();
  const { klare, neste } = repetisjonsstatus(repetisjoner(svar), apning, farge, na);
  const t = tekst.apningstrener;
  return {
    navn: `${t.apningsnavn(info.navn)}, ${t[farge].toLowerCase()}`,
    detalj: klare > 0 ? t.klareNa(klare) : neste !== null ? t.nesteRepetisjon(neste, na) : t.ingenRepetisjon,
    til: `${apning}/${fargeIAdresse(farge)}`,
  };
}
