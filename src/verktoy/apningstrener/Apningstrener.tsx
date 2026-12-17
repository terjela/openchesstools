import { type CSSProperties, type PointerEvent as Pekerhendelse, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useParams, useSearchParams } from 'react-router-dom';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import { makeSan, parseSan } from 'chessops/san';
import { makeSquare, parseSquare, parseUci } from 'chessops/util';
import { Brett } from '../../brett/Brett';
import { Vurderingsstolpe } from '../../brett/Vurderingsstolpe';
import { type Vurdering, fraHvit } from '../../brett/vurdering';
import { prosent, tekst } from '../../tekst';
import { type Stigestatus, alleSvar, alleTrofeer, hentStiger, hentValg, lagreStiger, lagreSvar, lagreTrofeer, lagreValg, slettSvar, stigemerke, synkroniser } from './lager';
import {
  type Apning,
  type Apningsinfo,
  type Apningsregister,
  type Avvik,
  type Farge,
  type Forklaringstekst,
  type Forslag,
  type Motortrekk,
  type Navneliste,
  type Navnenode,
  type Stillingslager,
  type Svar,
  type Utfall,
  OPPLASING,
  apningsnavn,
  epd,
  avvik,
  erGodkjent,
  forfalte,
  forslag,
  fremdrift,
  motstanderensTrekk,
  navnI,
  navneledd,
  navnetre,
  nyttNavn,
  milepaeler,
  nesteSteg,
  erNesten,
  byggVidere,
  fremgangSiden,
  linjekart,
  DAG,
  OPPLASINGSKRAV,
  rekkestatus,
  DAGSKRAV,
  egneTrekk,
  START_DYBDE,
  lagApning,
  lagApningsregister,
  plasser,
  rensSan,
  repetisjoner,
  spill,
  teori,
  velgMottrekk,
  vurderTrekk,
  anbefalinger,
  repetisjonsstatus,
} from './logikk';
import { useTittel } from '../../ramme/tittel';
import { useId, useSyncExternalStore } from 'react';
import { type Hjelp, DYBDE_STEG, LINJE_KLART, linjedybde, nokkel, tolkTrekk } from './logikk';
import { erStraff, mottrekkEtterBehov, tabberEtterBehov, tabbestorrelse, velgTabbe } from './logikk';
import type { Role } from 'chessops/types';
import { type Linje, analyser, kjentVurdering, vurderingAv, vurderStilling } from '../../motor/stockfish';
import { hentStillingslager } from './stillingslager';
import { type Feiring, Bildeavduking, Feiringskort, Kombo, Konfetti, Rekkestripe, hentBilder } from './Belonninger';
import { spillLyd } from './lyd';
import { type Trofe, FEILFRI_LINJE, FORSTE_LINJE, KOMBOMAL, MIN_FEILFRI, MIN_PLETTFRI, fraBilder, funnI, figur, fraMilepaeler, fraSvar, kombotrofe, nye, stiger, apningstrofe, bildeFor, bildestillinger, bildetrofe } from './trofeer';
import { Stegmaler } from './Stegmaler';
import { Linjekart } from './Linjekart';
import { INNSTILLINGER, TROFEER, fargeFraAdresse, fargeIAdresse } from '../../ramme/adresser';
import { useFullskjerm } from '../../ramme/fullskjerm';
import './apningstrener.css';
import './okt-mobil.css';

const Trofehylle = lazy(() => import('./Trofehylle'));

const t = tekst.apningstrener;
const b = t.belonninger;
const DATA = `${import.meta.env.BASE_URL}data`;

type Oversikt = {
  kilde: string;
  nivagrenser: number[];
  apninger: Apningsinfo[];
};

// Listen og stillingene lastes én gang og deles av alle åpningene (ADR 0006).
const hentJson = <T,>(sti: string) =>
  fetch(`${DATA}/${sti}`).then((r) => {
    if (!r.ok) throw new Error(`${sti}: ${r.status}`);
    return r.json() as Promise<T>;
  });
let oversikten: Promise<Oversikt> | null = null;
let lageret: Promise<Stillingslager> | null = null;
const hentOversikt = () =>
  (oversikten ??= hentJson<Oversikt>('apninger.json').catch((e) => {
    oversikten = null;
    throw e;
  }));
// Stillingene ligger i en komprimert binærfil (ADR 0008), forklaringene i en egen liten fil.
const hentLager = () =>
  (lageret ??= hentJson<Record<string, Forklaringstekst>>('tekster.json')
    .then((tekster) => hentStillingslager(`${DATA}/stillinger.bin`, tekster))
    .catch((e) => {
      lageret = null;
      throw e;
    }));
// Navnene er bare til visning. Mangler filen, vises sidene uten dem.
let navnene: Promise<Navneliste> | null = null;
const hentNavn = () =>
  (navnene ??= hentJson<{ navn: Navneliste }>('apningsnavn.json').then(
    (d) => d.navn,
    () => {
      navnene = null;
      return {};
    },
  ));

/** Trofeene med de nye lagt til, uten å ta med et som alt er der. */
const medNye = (har: Trofe[], nye: Trofe[]) => [...har, ...nye.filter((n) => !har.some((x) => x.id === n.id))];

/** Gir nettleseren pusterom mellom tunge utregninger, så siden kan brukes mens de går. */
const pust = () => new Promise<void>((ok) => setTimeout(ok));

/** Åpningsnavnet med ECO-koden foran. */
function Navn({ eco, navn }: { eco: string; navn: string }) {
  return (
    <>
      <span className="eco">{eco}</span> {t.apningsnavn(navn)}
    </>
  );
}

/** Rammen bygger treneren på nytt når fremdriften i nettleseren byttes ut, for eksempel ved utlogging. */
export default function Apningstrener() {
  return (
    <Routes>
      <Route index element={<Velg />} />
      <Route
        path={TROFEER}
        element={
          <Suspense fallback={null}>
            <Trofehylle />
          </Suspense>
        }
      />
      <Route path=":id/:farge" element={<OktHerfra />} />
    </Routes>
  );
}

/** Økta bygges på nytt når utgangsstillingen i adressen endres, for eksempel fra linjekartet. */
function OktHerfra() {
  const [params] = useSearchParams();
  return <Okt key={params.get('fra') ?? ''} />;
}

// ------------------------------------------------------------------ velg åpning

function Velg() {
  useTittel(t.navn);
  const [oversikt, setOversikt] = useState<Oversikt | null | 'mangler'>(null);
  const [svar, setSvar] = useState<Svar[]>([]);
  // Kom-i-gang vises først når svarene er hentet, så den ikke blinker forbi for en som har fremdrift.
  const [svarHentet, setSvarHentet] = useState(false);
  const [trofeer, setTrofeer] = useState<Trofe[]>([]);
  const [stigestatus, setStigestatus] = useState(() => hentStiger());
  const [valg, setValg] = useState(() => hentValg());
  const [sok, setSok] = useState('');
  // Trekkene brukeren har satt opp på brettet ligger i adressen, så de er der igjen etter «tilbake».
  const [params, setParams] = useSearchParams();
  const trekkParam = params.get('trekk') ?? '';
  const oppsatt = useMemo(() => gyldigeTrekk(trekkParam.split(' ').filter(Boolean)), [trekkParam]);
  const settOpp = (trekk: string[]) =>
    setParams(trekk.length ? { trekk: trekk.join(' ') } : {}, { replace: true, preventScrollReset: true });
  const [lager, setLager] = useState<Stillingslager | null>(null);
  const [navneliste, setNavneliste] = useState<Navneliste>({});

  useEffect(() => {
    hentNavn().then(setNavneliste);
    hentOversikt()
      .then(setOversikt)
      .catch(() => setOversikt('mangler'));
    let avbrutt = false;
    const last = () =>
      Promise.all([alleSvar(), alleTrofeer()]).then(async ([s, har]) => {
        if (avbrutt) return;
        setSvar(s);
        setSvarHentet(true);
        // Trofeer brukeren alt har fortjent, deles ut i det stille, så tallet stemmer.
        const vunnet = nye(
          har.map((x) => x.id),
          fraSvar(s, Date.now()),
          Date.now(),
        );
        setTrofeer([...har, ...vunnet]);
        await lagreTrofeer(vunnet);
      });
    // Det som ligger her, vises med en gang. Er fremdriften koblet til en konto, hentes det på nytt når kopien
    // er byttet ut med det kontoen har (ADR 0010).
    void last()
      .then(() => synkroniser())
      .then((byttet) => {
        if (!byttet || avbrutt) return;
        setValg(hentValg());
        return last();
      });
    return () => {
      avbrutt = true;
    };
  }, []);

  // Brettet for å sette opp stillingen er lukket til brukeren åpner det, eller har trekk i adressen.
  const [oppsettApen, setOppsettApen] = useState(() => Boolean(trekkParam));
  // Stillingene trengs bare for å se om en oppsatt stilling har nok partier, så de hentes først da.
  const harOppsatt = oppsatt.length > 0 && oppsettApen;
  useEffect(() => {
    if (harOppsatt) hentLager().then(setLager, () => undefined);
  }, [harOppsatt]);

  const register = useMemo(
    () => (oversikt && oversikt !== 'mangler' ? lagApningsregister(oversikt.apninger) : null),
    [oversikt],
  );

  const velg = (endring: Partial<typeof valg>) => {
    const nytt = { ...valg, ...endring };
    setValg(nytt);
    lagreValg(nytt);
  };

  // Åpningene brukeren har trent, samlet per åpningsfamilie, sist brukt først.
  const pagaende = useMemo(() => {
    if (!oversikt || oversikt === 'mangler') return [];
    const rep = repetisjoner(svar);
    const na = Date.now();
    const navn = new Map(oversikt.apninger.map((a) => [a.id, a.navn]));
    const rader = new Map<string, Pagaende>();
    for (const s of svar) {
      const n = `${s.apning}/${s.farge}`;
      let r = rader.get(n);
      if (!r) {
        const fullt = navn.get(s.apning) ?? s.apning;
        r = { apning: s.apning, navn: fullt, farge: s.farge, status: repetisjonsstatus(rep, s.apning, s.farge, na), siste: 0, ider: [] };
        rader.set(n, r);
      }
      r.ider.push(s.id);
      r.siste = Math.max(r.siste, s.tid);
    }
    const grupper = new Map<string, Kortgruppe>();
    for (const r of rader.values()) {
      const familie = navneledd(r.navn)[0];
      const g = grupper.get(familie) ?? { familie, rader: [], siste: 0 };
      g.rader.push(r);
      g.siste = Math.max(g.siste, r.siste);
      grupper.set(familie, g);
    }
    // Familiens egen åpning først og de andre under, som i treet; hvit før sort.
    const FARGE = { hvit: 0, sort: 1 };
    for (const g of grupper.values())
      g.rader.sort((a, b) => a.navn.localeCompare(b.navn) || FARGE[a.farge] - FARGE[b.farge]);
    return [...grupper.values()].sort((a, b) => b.siste - a.siste);
  }, [svar, oversikt]);

  // Stigene i åpningene brukeren trener. De som er regnet ut før, vises med en gang; de som mangler eller
  // er utdatert, regnes ut i bakgrunnen. Det krever stillingslageret, men det er alt hentet når brukeren
  // kommer rett fra en økt, og da er det bare åpninger med samme farge som må regnes ut på nytt.
  const niva = valg.niva;
  useEffect(() => {
    if (!svarHentet || !oversikt || oversikt === 'mangler' || !svar.length) return;
    const lagret = hentStiger();
    const merker = { hvit: stigemerke(svar, 'hvit', niva), sort: stigemerke(svar, 'sort', niva) };
    const etterId = new Map(oversikt.apninger.map((a) => [a.id, a]));
    const utdatert = new Map<string, { apning: Apningsinfo; farge: Farge }>();
    for (const s of svar) {
      const n = `${s.apning}/${s.farge}`;
      const apning = etterId.get(s.apning);
      if (apning && lagret[n]?.merke !== merker[s.farge]) utdatert.set(n, { apning, farge: s.farge });
    }
    if (!utdatert.size) return;
    let avbrutt = false;
    void (async () => {
      let lager: Stillingslager;
      try {
        lager = await hentLager();
      } catch {
        return;
      }
      const rep = repetisjoner(svar);
      const utregnet: Record<string, Stigestatus> = {};
      const fortjent: string[] = [];
      for (const [n, { apning, farge }] of utdatert) {
        await pust();
        if (avbrutt) return;
        const m = milepaeler(lagApning(apning, lager), farge, niva, rep);
        utregnet[n] = { ...m, merke: merker[farge] };
        fortjent.push(...fraMilepaeler(apning.id, farge, m));
      }
      lagreStiger(utregnet);
      setStigestatus(hentStiger());
      // Steg brukeren alt har nådd, deles ut i det stille, som på hylla.
      try {
        const har = await alleTrofeer();
        const vunnet = nye(
          har.map((x) => x.id),
          fortjent,
          Date.now(),
        );
        if (!vunnet.length) return;
        await lagreTrofeer(vunnet);
        if (!avbrutt) setTrofeer((f) => medNye(f, vunnet));
      } catch {
        // Uten databasen vises stigene som de var.
      }
    })();
    return () => {
      avbrutt = true;
    };
  }, [svarHentet, svar, oversikt, niva]);
  // Åpningsbildene brukeren alt har fortjent, deles også ut i det stille, så et bilde som er kommet helt
  // frem på kortet, også er vunnet.
  useEffect(() => {
    if (!svarHentet || !oversikt || oversikt === 'mangler' || !svar.length) return;
    let avbrutt = false;
    const navn = new Map(oversikt.apninger.map((a) => [a.id, a.navn]));
    void (async () => {
      try {
        const [bilder, har] = await Promise.all([hentBilder(), alleTrofeer()]);
        const vunnet = nye(
          har.map((x) => x.id),
          fraBilder(svar, (id) => navn.get(id), bilder),
          Date.now(),
        );
        if (!vunnet.length) return;
        await lagreTrofeer(vunnet);
        if (!avbrutt) setTrofeer((f) => medNye(f, vunnet));
      } catch {
        // Som over.
      }
    })();
    return () => {
      avbrutt = true;
    };
  }, [svarHentet, svar, oversikt]);
  const nesten = (r: Pagaende) => {
    const st = stigestatus[`${r.apning}/${r.farge}`];
    return Boolean(st) && erNesten(nesteSteg(st));
  };
  // Fremgangen siste sju dager, øverst over kortene.
  const [apnet] = useState(() => Date.now());
  const uka = useMemo(() => {
    if (!svar.length) return null;
    const grense = apnet - 7 * DAG;
    return { ...fremgangSiden(svar, grense), steg: trofeer.filter((x) => x.tid >= grense && apningstrofe(x.id)).length };
  }, [svar, trofeer, apnet]);
  // Forslag om hva brukeren kan bygge videre med, fra åpningene med minst ett steg.
  const videre = useMemo(
    () =>
      oversikt && oversikt !== 'mangler'
        ? byggVidere(
            oversikt.apninger,
            svar,
            stiger(trofeer).map(({ apning, farge }) => ({ apning, farge })),
            3,
          )
        : [],
    [oversikt, svar, trofeer],
  );
  // Hvor mange stillinger som sitter for hvert åpningsbilde, og hvilke bilder som er vunnet.
  const bildeantall = useMemo(() => {
    if (!oversikt || oversikt === 'mangler') return new Map<string, number>();
    const navn = new Map(oversikt.apninger.map((a) => [a.id, a.navn]));
    return bildestillinger(svar, (id) => navn.get(id));
  }, [oversikt, svar]);
  const vunneBilder = useMemo(() => new Set(trofeer.map((x) => x.id)), [trofeer]);
  // Den høyeste graden brukeren har vunnet i hver åpning og farge.
  const grader = useMemo(() => new Map(stiger(trofeer).map((x) => [`${x.apning}/${x.farge}`, x.grad])), [trofeer]);

  // `alle`: hele familien slettes, ellers bare den ene raden.
  const [sletter, setSletter] = useState<{ familie: string; rader: Pagaende[]; alle: boolean } | null>(null);
  // Er nettleseren logget inn, slettes fremdriften på serveren, og det krever nett.
  // Spørsmålet slettingen feilet for; et nytt spørsmål begynner uten feilmelding.
  const [kunneIkkeSlette, setKunneIkkeSlette] = useState<typeof sletter>(null);
  const bekreftSlett = async () => {
    if (!sletter) return;
    const ider = new Set(sletter.rader.flatMap((r) => r.ider));
    try {
      await slettSvar([...ider]);
    } catch {
      setKunneIkkeSlette(sletter);
      return;
    }
    setSvar((s) => s.filter((x) => !ider.has(x.id)));
    setSletter(null);
  };
  // Raden der menyen med slett-valgene er åpen.
  const [meny, setMeny] = useState<string | null>(null);

  const anbefalt = useMemo(
    () => (oversikt && oversikt !== 'mangler' ? anbefalinger(oversikt.apninger, 4) : []),
    [oversikt],
  );

  const [apne, setApne] = useState<ReadonlySet<string>>(new Set());
  const veksle = (fullt: string) =>
    setApne((a) => {
      const ny = new Set(a);
      if (!ny.delete(fullt)) ny.add(fullt);
      return ny;
    });

  if (oversikt === null) return null;
  if (oversikt === 'mangler') return <p className="smal">{t.manglerData}</p>;

  const ord = sok.toLowerCase().trim();
  // Med en oppsatt stilling vises bare åpningene som går gjennom den.
  const utvalg = harOppsatt && register ? register.gjennom(epd(spill(oppsatt))) : oversikt.apninger;
  const treff = utvalg.filter((a) => !ord || `${a.navn} ${t.apningsnavn(a.navn)} ${a.eco}`.toLowerCase().includes(ord));
  const tre = navnetre(treff);
  // Ved søk, og når det er få åpninger igjen, vises hele treet; ellers bare familiene til de åpnes.
  const alleApne = Boolean(ord) || treff.length <= 12;
  const VIS = 60;

  return (
    <div className="velg">
      <div>
        <p className="stikk">{tekst.hjem.verktoy}</p>
        <h1 className="tittel">{t.navn}</h1>
      </div>

      {valg.belonninger && svarHentet && svar.length > 0 && (
        <section className="kort rekkekort" aria-label={b.hylleRekke}>
          <Rekkestripe status={rekkestatus(svar, Date.now())} stor />
          <Link to={TROFEER} className="knapp sekundar liten">
            {b.seTrofeer(trofeer.length)}
          </Link>
        </section>
      )}

      {svarHentet && pagaende.length === 0 && (
        <section className="kom-i-gang" aria-labelledby="kom-i-gang-tittel">
          <p className="ingress">{t.slikTrenerDu}</p>
          <div>
            <h2 id="kom-i-gang-tittel" className="seksjonstittel">
              {t.begynnHer}
            </h2>
            <p className="dempet">{t.begynnHerHjelp}</p>
          </div>
          <ul className="anbefalte">
            {anbefalt.map(({ apning: a, farge }) => (
              <li key={a.id}>
                {/* Hele kortet er lenken. Fargen står som en bonde nederst, slik brikkene tegnes i et diagram. */}
                <Link
                  to={`${a.id}/${fargeIAdresse(farge)}`}
                  className="kort anbefalt"
                  aria-label={`${t.trenSom(t.apningsnavn(a.navn))} ${t[farge].toLowerCase()}`}
                >
                  <h3>{t.apningsnavn(a.navn)}</h3>
                  <p className="notasjon">{a.start.map(t.san).join(' ')}</p>
                  <p className="dempet">{t.partier(a.partier)}</p>
                  <span className="anbefalt-handling">
                    <Bonde farge={farge} />
                    {t.trenSomFarge(t[farge])}
                    <span className="anbefalt-pil" aria-hidden="true">
                      →
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pagaende.length > 0 && (
        <section>
          <h2 className="seksjonstittel">{t.pagaende}</h2>
          {uka && (uka.nye > 0 || uka.sitter > 0 || (valg.belonninger && uka.steg > 0)) && (
            <p className="ukefremgang">
              <span className="ukefremgang-tittel">{t.sisteUke}</span>
              {uka.nye > 0 && (
                <span>
                  <strong>{uka.nye}</strong> {t.ukeNye(uka.nye)}
                </span>
              )}
              {uka.sitter > 0 && (
                <span>
                  <strong>{uka.sitter}</strong> {t.ukeSitter(uka.sitter)}
                </span>
              )}
              {valg.belonninger && uka.steg > 0 && (
                <span>
                  <strong>{uka.steg}</strong> {t.ukeSteg(uka.steg)}
                </span>
              )}
            </p>
          )}
          <div className="kortnett">
            {pagaende.map((g) => {
              // Bildet til åpningen i familien som er brukt sist.
              const sist = g.rader.reduce((a, b) => (b.siste > a.siste ? b : a));
              const bilde = bildeFor(sist.navn);
              return (
                <section key={g.familie} className="kort pagaende">
                  <div className="pagaende-topp">
                    <h3>{t.apningsnavn(g.familie)}</h3>
                    {valg.belonninger && (
                      <Bildeavduking
                        bilde={bilde}
                        navn={t.apningsnavn(g.familie)}
                        sitter={bildeantall.get(bilde) ?? 0}
                        vunnet={vunneBilder.has(bildetrofe(bilde))}
                      />
                    )}
                  </div>
                  <ul className="pagaende-rader">
                    {/* Rader som nesten har nådd neste steg, står først; ellers som i treet. */}
                    {[...g.rader]
                      .sort((x, y) => Number(nesten(y)) - Number(nesten(x)))
                      .map((r) => {
                        // Når åpningen er familiens egen, står navnet alt i overskriften.
                        const variant = nyttNavn(r.navn, g.familie);
                        const navnet = t.apningsnavn(variant ?? g.familie);
                        const nokkel = `${r.apning}/${r.farge}`;
                        const menyApen = meny === nokkel;
                        return (
                          <li key={nokkel} className={nesten(r) ? 'nesten' : undefined}>
                            {/* Hele raden er lenken. Fargen står som prikk og ord; varianten, om noen, står først. */}
                            <div className="pagaende-rad">
                              <Link to={`${r.apning}/${fargeIAdresse(r.farge)}`} className="pagaende-lenke" aria-label={t.fortsettHjelp(navnet, t[r.farge])}>
                                <span className={`fargeprikk ${r.farge}`} aria-hidden="true" />
                                <span className="pagaende-tekst">
                                  <span className="pagaende-navn">{variant ? t.apningsnavn(variant) : t[r.farge]}</span>
                                  <span className="dempet">
                                    {variant && `${t[r.farge]} · `}
                                    {repetisjonstekst(r.status)}
                                  </span>
                                  {stigestatus[nokkel] && (
                                    <Stegmaler
                                      neste={nesteSteg(stigestatus[nokkel])}
                                      grad={grader.get(nokkel)}
                                      belonninger={valg.belonninger}
                                    />
                                  )}
                                </span>
                                <span className="pagaende-pil" aria-hidden="true">
                                  ›
                                </span>
                              </Link>
                              <button
                                type="button"
                                className="meny-knapp"
                                aria-expanded={menyApen}
                                aria-label={t.flereValg(navnet, t[r.farge])}
                                title={t.flereValg(navnet, t[r.farge])}
                                onClick={() => setMeny(menyApen ? null : nokkel)}
                              >
                                <span aria-hidden="true">⋯</span>
                              </button>
                            </div>
                            {menyApen && (
                              <div className="pagaende-meny" onKeyDown={(e) => e.key === 'Escape' && setMeny(null)}>
                                <button
                                  type="button"
                                  className="knapp sekundar liten"
                                  onClick={() => {
                                    setMeny(null);
                                    setSletter({ familie: g.familie, rader: [r], alle: false });
                                  }}
                                >
                                  {t.slettDenne}
                                </button>
                                {g.rader.length > 1 && (
                                  <button
                                    type="button"
                                    className="knapp sekundar liten"
                                    onClick={() => {
                                      setMeny(null);
                                      setSletter({ familie: g.familie, rader: g.rader, alle: true });
                                    }}
                                  >
                                    {t.slettHeleFamilien(t.apningsnavn(g.familie))}
                                  </button>
                                )}
                              </div>
                            )}
                          </li>
                        );
                      })}
                  </ul>
                  {sletter?.familie === g.familie && (
                    <div className="bekreft" role="alertdialog" aria-label={t.slettTittel}>
                      <p>
                        {sletter.alle
                          ? t.slettAlle(t.apningsnavn(g.familie))
                          : t.slettEn(t.apningsnavn(nyttNavn(sletter.rader[0].navn, g.familie) ?? g.familie), t[sletter.rader[0].farge])}
                      </p>
                      {kunneIkkeSlette === sletter && <p role="alert">{t.slettKreverNett}</p>}
                      <div className="knapperad">
                        <button type="button" className="knapp fare liten" onClick={bekreftSlett}>
                          {t.slett}
                        </button>
                        <button type="button" className="knapp sekundar liten" onClick={() => setSletter(null)}>
                          {t.avbryt}
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </section>
      )}

      {videre.length > 0 && (
        <section className="bygg-videre" aria-labelledby="bygg-videre-tittel">
          <div>
            <h2 id="bygg-videre-tittel" className="seksjonstittel">
              {t.byggVidere}
            </h2>
            <p className="dempet">{t.byggVidereHjelp}</p>
          </div>
          <ul className="anbefalte">
            {videre.map((v) => (
              <li key={`${v.apning.id}/${v.farge}`}>
                <Link
                  to={`${v.apning.id}/${fargeIAdresse(v.farge)}`}
                  className="kort anbefalt"
                  aria-label={`${t.trenSom(t.apningsnavn(v.apning.navn))} ${t[v.farge].toLowerCase()}`}
                >
                  <h3>{t.apningsnavn(v.apning.navn)}</h3>
                  <p className="notasjon">{v.apning.start.map(t.san).join(' ')}</p>
                  <p className="dempet">
                    {v.grunn === 'variant'
                      ? t.videreVariant(t.apningsnavn(v.fra.navn))
                      : t.videreFarge(t[v.farge === 'hvit' ? 'sort' : 'hvit'])}
                  </p>
                  <span className="anbefalt-handling">
                    <Bonde farge={v.farge} />
                    {t.trenSomFarge(t[v.farge])}
                    <span className="anbefalt-pil" aria-hidden="true">
                      →
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="velg-skjema">
        <h2 className="seksjonstittel">{t.velgApning}</h2>
        <div className="valgrad">
          <div className="niva-felt">
            <label className="felt">
              <span>{t.niva}</span>
              <select
                value={valg.niva}
                aria-describedby="niva-hjelp"
                onChange={(e) => velg({ niva: Number(e.target.value) })}
              >
                {t.nivaer(oversikt.nivagrenser).map((n, i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <p id="niva-hjelp" className="dempet">
              {t.nivaHjelp}
            </p>
          </div>
          <label className="felt bred">
            <span>{t.sok}</span>
            <input type="search" value={sok} onChange={(e) => setSok(e.target.value)} />
          </label>
        </div>

        {register && (
          <details
            className="oppsett-boks"
            open={oppsettApen}
            onToggle={(e) => setOppsettApen(e.currentTarget.open)}
          >
            <summary>
              <span className="oppsett-boks-tittel">{t.settOpp}</span>
              <span className="dempet">{t.settOppKort}</span>
            </summary>
            {/* Brettet bygges først når boksen åpnes, så det får riktig størrelse. */}
            {oppsettApen && (
              <Oppsett
                trekk={oppsatt}
                settOpp={settOpp}
                register={register}
                navneliste={navneliste}
                lager={lager}
                farge={valg.farge}
                velgFarge={(farge) => velg({ farge })}
                niva={valg.niva}
              />
            )}
          </details>
        )}

        {harOppsatt && <h3 className="liten-tittel">{t.videreHerfra}</h3>}
        {tre.length > 0 && (
          <ul className="apningstre">
            {tre.slice(0, VIS).map((n) => (
              <Gren key={n.fullt} node={n} ledd={0} apen={(f) => alleApne || apne.has(f)} veksle={veksle} />
            ))}
          </ul>
        )}
        {treff.length === 0 && <p className="dempet">{harOppsatt && !ord ? t.ingenVidere : t.ingenTreff}</p>}
        {tre.length > VIS && <p className="dempet">{t.viserForste(VIS)}</p>}
        <p className="dempet">{t.kilde(oversikt.kilde)}</p>
      </section>
    </div>
  );
}

/** En åpning med én farge brukeren har trent, slik den står på kortet for åpningsfamilien. */
type Pagaende = {
  apning: string;
  navn: string;
  farge: Farge;
  status: ReturnType<typeof repetisjonsstatus>;
  siste: number;
  ider: string[];
};

/** Repetisjonene i en åpning slik de står på kortet: klare nå, ellers når den neste kommer. */
const repetisjonstekst = ({ klare, neste }: Pagaende['status']) =>
  klare > 0 ? t.klareNa(klare) : neste !== null ? t.nesteRepetisjon(neste, Date.now()) : t.ingenRepetisjon;
type Kortgruppe = { familie: string; rader: Pagaende[]; siste: number };

const antallApninger = (n: Navnenode): number => n.apninger.length + n.barn.reduce((s, b) => s + antallApninger(b), 0);

/** Én åpningsfamilie, eller et ledd under den, med åpningene under når den er åpnet. */
function Gren({
  node,
  ledd,
  apen,
  veksle,
}: {
  node: Navnenode;
  ledd: number;
  apen: (fullt: string) => boolean;
  veksle: (fullt: string) => void;
}) {
  const harBarn = node.barn.length > 0;
  const erApen = harBarn && apen(node.fullt);
  const under = antallApninger(node) - node.apninger.length;
  return (
    <li>
      <div className="grenrad" style={{ '--ledd': ledd } as CSSProperties}>
        {harBarn ? (
          <button
            type="button"
            className="gren-veksle"
            aria-expanded={erApen}
            aria-label={erApen ? t.skjulUnder(t.apningsnavn(node.navn)) : t.visUnder(t.apningsnavn(node.navn))}
            onClick={() => veksle(node.fullt)}
          >
            <span aria-hidden="true">›</span>
          </button>
        ) : (
          <span className="gren-veksle" aria-hidden="true" />
        )}
        <div className="gren-innhold">
          <span className="gren-navn">
            <span className="apningsnavn">{t.apningsnavn(node.navn)}</span>
            {harBarn && <span className="dempet"> · {t.apningerUnder(under)}</span>}
          </span>
          {node.apninger.map((a) => (
            <div key={a.id} className="gren-apning">
              <span className="notasjon">{a.start.map(t.san).join(' ')}</span>
              <span className="dempet">{t.partier(a.partier)}</span>
              <span className="fargevalg" role="group" aria-label={t.trenSom(t.apningsnavn(a.navn))}>
                {/* Like knapper for begge farger, med brikkefargen som prikk, som i kortene øverst. */}
                <Link to={`${a.id}/${fargeIAdresse('hvit')}`} className="knapp liten sekundar">
                  <span className="fargeprikk hvit" aria-hidden="true" />
                  {t.hvit}
                </Link>
                <Link to={`${a.id}/${fargeIAdresse('sort')}`} className="knapp liten sekundar">
                  <span className="fargeprikk sort" aria-hidden="true" />
                  {t.sort}
                </Link>
              </span>
            </div>
          ))}
        </div>
      </div>
      {erApen && (
        <ul>
          {node.barn.map((b) => (
            <Gren key={b.fullt} node={b} ledd={ledd + 1} apen={apen} veksle={veksle} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Trekkene så langt de er lovlige. Resten kastes, så en ødelagt adresse ikke velter siden. */
function gyldigeTrekk(trekk: string[]): string[] {
  const gyldige: string[] = [];
  let pos = spill([]);
  for (const san of trekk) {
    try {
      pos = spill([san], pos);
    } catch {
      break;
    }
    gyldige.push(san);
  }
  return gyldige;
}

/** Trekket fra et felt til et annet som SAN. Bønder forvandles alltid til dronning. */
function sanFra(pos: ReturnType<typeof spill>, fra: string, til: string): string {
  const brikke = pos.board.get(parseSquare(fra)!);
  const forvandling = brikke?.role === 'pawn' && /[18]$/.test(til) ? ('queen' as const) : undefined;
  return rensSan(makeSan(pos, { from: parseSquare(fra)!, to: parseSquare(til)!, promotion: forvandling }));
}

/**
 * Brettet der brukeren spiller trekkene for begge sider selv, for å finne ut hvilken åpning det er,
 * eller for å trene fra en utgangsstilling langt ute i åpningen.
 */
function Oppsett({
  trekk,
  settOpp,
  register,
  navneliste,
  lager,
  farge,
  velgFarge,
  niva,
}: {
  trekk: string[];
  settOpp: (trekk: string[]) => void;
  register: Apningsregister;
  navneliste: Navneliste;
  lager: Stillingslager | null;
  /** fargen brukeren trener med fra den oppsatte stillingen; den gjelder bare her */
  farge: Farge;
  velgFarge: (farge: Farge) => void;
  niva: number;
}) {
  const pos = useMemo(() => spill(trekk), [trekk]);
  const lovlige = useMemo(() => chessgroundDests(pos), [pos]);
  const plassering = useMemo(() => plasser(trekk, register), [trekk, register]);
  const navn = useMemo(() => apningsnavn(trekk, navneliste), [trekk, navneliste]);
  const sisteTrekk = useMemo(() => {
    if (!trekk.length) return undefined;
    const m = parseSan(spill(trekk.slice(0, -1)), trekk[trekk.length - 1]);
    return m && 'from' in m ? ([makeSquare(m.from), makeSquare(m.to)] as [string, string]) : undefined;
  }, [trekk]);

  // Økten må ha noe å gå på herfra: stillingen må finnes, og er motstanderen i trekket, må det finnes
  // noe vanlig eller teori å svare med. Ellers ville linjen slutte før den begynte.
  const bruker = farge === 'hvit' ? 'white' : 'black';
  const stilling = lager?.stilling(epd(pos));
  const forSjelden =
    lager !== null && (!stilling || (pos.turn !== bruker && motstanderensTrekk(stilling, niva).length === 0));

  const adresse = plassering
    ? `${plassering.apning.id}/${fargeIAdresse(farge)}${
        plassering.fra.length ? `?${new URLSearchParams({ fra: plassering.fra.join(' ') })}` : ''
      }`
    : null;

  return (
    <div className="oppsett">
      <div className="oppsett-brett">
        <Brett
          fen={makeFen(pos.toSetup())}
          nederst={bruker}
          iTrekket={pos.turn}
          lovlige={lovlige}
          sisteTrekk={sisteTrekk}
          onTrekk={(fra, til) => settOpp([...trekk, sanFra(pos, fra, til)])}
        />
      </div>
      <div className="oppsett-panel">
        {!trekk.length ? (
          <p className="dempet">{t.settOppHjelp}</p>
        ) : (
          <>
            <p className="oppsett-navn">
              {navn ? <Navn {...navn} /> : plassering ? t.apningsnavn(plassering.apning.navn) : t.ingenApning}
            </p>
            {/* Varianten har ofte for få partier til å være en åpning man kan trene i. Da sies det
                hvilken åpning økten hører til. */}
            {plassering && navn && navn.navn !== plassering.apning.navn ? (
              <p className="dempet">{t.trenesSom(t.apningsnavn(plassering.apning.navn), plassering.fra.length)}</p>
            ) : (
              plassering &&
              plassering.fra.length > 0 && <p className="dempet">{t.etterApningen(plassering.fra.length)}</p>
            )}
            {!plassering && navn && <p className="dempet">{t.ingenTreningsapning}</p>}
            <ol className="oppsett-trekk notasjon" aria-label={t.trekk}>
              {trekk.map((san, i) => (
                <li key={i}>
                  {i % 2 === 0 && <span className="dempet">{i / 2 + 1}.</span>}
                  <button
                    type="button"
                    className={i === trekk.length - 1 ? 'naa' : undefined}
                    onClick={() => settOpp(trekk.slice(0, i + 1))}
                    title={t.gaTilTrekk}
                  >
                    {t.san(san)}
                  </button>
                </li>
              ))}
            </ol>
            {lager === null ? (
              <p className="dempet">{t.henterStillinger}</p>
            ) : forSjelden ? (
              <p className="advarsel">{t.forSjelden}</p>
            ) : (
              <p className="dempet">{t.partierHer(stilling?.t[niva] ?? 0)}</p>
            )}
          </>
        )}
        <fieldset className="veksler fargeveksler">
          <legend>{t.farge}</legend>
          {(['hvit', 'sort'] as const).map((f) => (
            <label key={f} className={`farge-${f}`}>
              <input type="radio" name="farge" checked={farge === f} onChange={() => velgFarge(f)} />
              <span>{t[f]}</span>
            </label>
          ))}
        </fieldset>
        <div className="knapperad">
          {adresse && !forSjelden ? (
            <Link to={adresse} className="knapp">
              {t.startHerfra}
            </Link>
          ) : (
            <button type="button" className="knapp" disabled>
              {t.startHerfra}
            </button>
          )}
          <button
            type="button"
            className="knapp sekundar"
            disabled={!trekk.length}
            onClick={() => settOpp(trekk.slice(0, -1))}
          >
            {t.angre}
          </button>
          <button type="button" className="knapp sekundar" disabled={!trekk.length} onClick={() => settOpp([])}>
            {t.nullstill}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ økt

type Fase = 'motstander' | 'din' | 'vurderer' | 'slutt';
type Tilbakemelding = {
  /**
   * «ukjent»: Stockfish kunne ikke vurdere trekket, og det ble ikke lagret.
   * «byttet»: brukeren gikk videre med et teoritrekk i stedet for sitt eget.
   */
  utfall: Utfall | 'ukjent' | 'byttet';
  trekk: string;
  /** trekkene frem til stillingen brukeren svarte i */
  stiFor: string[];
  tekst: string;
  alternativer: Forslag[];
  /** Mestere har sjelden vært i stillingen, så Stockfish avgjorde alene. */
  utenTeori: boolean;
  /** Brukeren kan velge et annet teoritrekk i stedet for sitt eget og gå videre med det. */
  kanBytte: boolean;
  /**
   * Trekket ble godkjent, men er ikke den beste teorien. `andel`: hvor ofte mestere spiller det.
   * `vant`: brukeren spilte det samme sist i stillingen, så det er et bevisst valg, og det holder
   * å nevne det kort.
   */
  avvik?: Avvik & { andel: number; vant: boolean };
  /** Svaret straffet en tabbe motstanderen nettopp hadde gjort. */
  straffet?: boolean;
  /** Merket trekket får i trekklisten. Et feil trekk eller et trekk uten vurdering får ikke noe. */
  merke?: Trekkmerke;
  /** Teksten sier mer enn selve dommen (en tabbe, hjelpen brukeren fikk, et nytt valg), så den kan ikke kortes ned. */
  merknad?: boolean;
};
type Forklaring = { tekst: string; url: string };
/**
 * En stilling brukeren har svart i på linjen, til oppsummeringen når linjen er ferdig. `nr`:
 * trekknummeret. Uten `utfall` telte ikke svaret, men stillingen ble lagret (bytte til teorien).
 */
type Linjesvar = { epd: string; nr: number; utfall?: Utfall; hjelp?: Hjelp };
/**
 * Hvordan et av brukerens trekk på linjen ble vurdert mot teorien, til merket ved trekket i trekklisten:
 * den beste teorien, et avvik fra den, eller et godt trekk der det ikke finnes teori.
 */
type Trekkmerke = 'teori' | 'ingen' | Avvik['slag'];
/**
 * En feilfri linje: alle svarene telte og var godkjent uten hjelp. Den må ha noen svar, ellers er en
 * repetisjon av én stilling feilfri hver gang.
 */
const erFeilfri = (logg: Linjesvar[]) =>
  logg.length >= MIN_FEILFRI && logg.every((s) => s.utfall && s.utfall !== 'feil' && !s.hjelp);
/** Hjelpen brukeren har bedt om i stillingen hen er i trekket i nå. */
type Hjelpvisning = { grad: Hjelp; trekk: string } | 'henter' | 'ingen';

/** Trekket med nummer, slik det står i trekklisten: «4. De2» eller «4…Lc5». `i`: plassen i alle trekkene fra begynnelsen. */
const nummerert = (i: number, san: string) => `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '. ' : '…'}${t.san(san)}`;

/** Merkene som hører sammen i forklaringen under trekklisten: alle avvikene skrives `?!`. */
const merkegruppe = (merke: Trekkmerke) => (merke === 'teori' || merke === 'ingen' ? merke : 'avvik');

/**
 * Merket ved et av brukerens trekk: en prikk for den beste teorien, en hul prikk der det ikke finnes
 * teori, og `?!` for avvik fra den beste teorien, som i sjakknotasjon.
 * `pynt`: merket står ved siden av forklaringen sin, så skjermlesere skal ikke lese det.
 */
function Trekkmerkeikon({ merke, pynt = false }: { merke: Trekkmerke; pynt?: boolean }) {
  const navn = t.trekkmerke[merke];
  const gruppe = merkegruppe(merke);
  return (
    <span
      className={`trekkmerke-ikon trekkmerke-${gruppe}`}
      {...(pynt ? { 'aria-hidden': true } : { role: 'img', 'aria-label': navn, title: navn })}
    >
      {gruppe === 'avvik' ? (
        '?!'
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="5" fill={merke === 'teori' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.5" />
        </svg>
      )}
    </span>
  );
}

/**
 * Hvor langt ned på siden elementet begynner, i piksler. Brettet bruker det til å få plass i høyden
 * uten at man må rulle, uansett hvor høy topplinjen og sidehodet over er.
 */
function useToppavstand(klar: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [topp, setTopp] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mal = () => setTopp(Math.round(el.getBoundingClientRect().top + window.scrollY));
    mal();
    const observator = new ResizeObserver(mal);
    observator.observe(document.body);
    window.addEventListener('resize', mal);
    return () => {
      observator.disconnect();
      window.removeEventListener('resize', mal);
    };
  }, [klar]);
  return [ref, topp] as const;
}

const UTEN_HOVER = '(hover: none)';
/** Sant på berøringsskjermer, der man ikke kan holde over noe. */
function useUtenHover() {
  return useSyncExternalStore(
    (endret) => {
      const m = window.matchMedia(UTEN_HOVER);
      m.addEventListener('change', endret);
      return () => m.removeEventListener('change', endret);
    },
    () => window.matchMedia(UTEN_HOVER).matches,
  );
}

const SMAL = '(max-width: 640px)';
/** Sant i smale vinduer, der økten vises som en app (se `mobil` i Okt). */
function useSmal() {
  return useSyncExternalStore(
    (endret) => {
      const m = window.matchMedia(SMAL);
      m.addEventListener('change', endret);
      return () => m.removeEventListener('change', endret);
    },
    () => window.matchMedia(SMAL).matches,
  );
}

/** Fanene i arket med resten av økten på mobil. Linjekart og forklaring finnes ikke alltid. */
type Fane = 'fremdrift' | 'linjekart' | 'trekk' | 'forklaring';

/** Hvor langt det er til neste steg på stigen, som en ring i topplinjen på mobil. */
function Fremdriftsring({ andel }: { andel: number }) {
  const r = 15;
  const omkrets = 2 * Math.PI * r;
  return (
    <span className="fremdriftsring" aria-hidden="true">
      <svg viewBox="0 0 36 36">
        <circle cx="18" cy="18" r={r} className="fremdriftsring-spor" />
        <circle cx="18" cy="18" r={r} className="fremdriftsring-fyll" strokeDasharray={`${omkrets * andel} ${omkrets}`} />
      </svg>
      <span>{Math.round(andel * 100)}</span>
    </span>
  );
}

/** Så lenge ventes det før en stilling som ikke er søkt fra før, søkes for å vise vurderingen. */
const VURDERING_VENT = 250;

/**
 * Stockfish sin vurdering av stillingen, sett fra hvit, til visning. En stilling som ikke er søkt fra
 * før, søkes først når den har stått litt, så det å holde over trekk ikke fyller køen foran søkene
 * treneren selv trenger. Til svaret kommer, står den forrige vurderingen, merket som `gammel`, så
 * stolpen ikke hopper til midten for hvert trekk. `fen` er null når ingenting skal vurderes.
 */
function useVurdering(fen: string | null): { vurdering: Vurdering | null; gammel: boolean } {
  const [svar, setSvar] = useState<{ fen: string; vurdering: Vurdering | null } | null>(null);
  useEffect(() => {
    if (!fen) return;
    let avbrutt = false;
    const hvit = fen.split(' ')[1] === 'w';
    const vis = (v: Promise<Linje>) =>
      v.then(
        (l) => !avbrutt && setSvar({ fen, vurdering: fraHvit(l, hvit) }),
        () => !avbrutt && setSvar({ fen, vurdering: null }),
      );
    const kjent = kjentVurdering(fen);
    if (kjent) vis(kjent);
    const venter = kjent ? undefined : setTimeout(() => vis(vurderingAv(fen)), VURDERING_VENT);
    return () => {
      avbrutt = true;
      clearTimeout(venter);
    };
  }, [fen]);
  return { vurdering: svar?.vurdering ?? null, gammel: svar?.fen !== fen };
}

function Okt() {
  const { id = '', farge: fargeParam } = useParams();
  const farge: Farge = fargeFraAdresse(fargeParam);
  const bruker = farge === 'hvit' ? 'white' : 'black';
  const [{ niva, skrivTrekk, belonninger, lyd, visVurdering }] = useState(() => hentValg());
  // Trekkene fra åpningens startstilling til en utgangsstilling brukeren har satt opp selv.
  const [params] = useSearchParams();
  const fraParam = params.get('fra') ?? '';

  /** «mangler»: åpningene kunne ikke hentes. «ukjent»: åpningen i adressen finnes ikke. */
  const [apning, setApning] = useState<Apning | null | 'mangler' | 'ukjent'>(null);
  const [svar, setSvar] = useState<Svar[] | null>(null);
  const [navneliste, setNavneliste] = useState<Navneliste>({});
  const [sti, setSti] = useState<string[]>([]);
  const [fase, setFase] = useState<Fase>('motstander');
  const [melding, setMelding] = useState<Tilbakemelding | null>(null);
  const [forklaring, setForklaring] = useState<Forklaring | null>(null);
  /** Brukeren prøver igjen etter et feil trekk. Bare første forsøk i en stilling teller. */
  const [nyttForsok, setNyttForsok] = useState(false);
  const [forsok, setForsok] = useState<string | null>(null);
  /** Teoritrekket brukeren holder over i listen. Det vises på brettet fra stillingen brukeren svarte i. */
  const [forhand, setForhand] = useState<string | null>(null);
  const [repeterer, setRepeterer] = useState(false);
  /** Trekket i trekklisten brukeren holder over, som plass i alle trekkene. Stillingen etter det vises på brettet. */
  const [visTrekk, setVisTrekk] = useState<number | null>(null);
  /** Merkene ved brukerens trekk på linjen, etter plassen i sti. */
  const [merker, setMerker] = useState<ReadonlyMap<number, Trekkmerke>>(new Map());
  /** Hvor mange trekk sti hadde da linjen begynte. Brukeren kan ikke gå tilbake forbi det. */
  const [linjestart, setLinjestart] = useState(0);
  /**
   * Stillingene brukeren har svart i på denne linjen. Går brukeren tilbake og svarer på nytt i en av
   * dem, teller ikke svaret: bare første forsøk i en stilling teller.
   */
  const [besvart, setBesvart] = useState<ReadonlySet<string>>(new Set());
  const [versjon, setVersjon] = useState(0);
  const startet = useRef(false);
  const [hjelp, setHjelp] = useState<Hjelpvisning | null>(null);
  const [linjelogg, setLinjelogg] = useState<Linjesvar[]>([]);
  const [skrevet, setSkrevet] = useState('');
  const [skrivFeil, setSkrivFeil] = useState<string | null>(null);
  const nyLinjeKnapp = useRef<HTMLButtonElement>(null);
  /** Trofeene brukeren har vunnet. Null til de er hentet; før det deles ingenting ut. */
  const [trofeer, setTrofeer] = useState<Trofe[] | null>(null);
  const harTrofe = useRef(new Set<string>());
  /** Navnene på alle åpningene, og bildene som finnes: åpningsbildene telles på tvers av åpninger. */
  const [navnene, setNavnene] = useState<ReadonlyMap<string, string> | null>(null);
  const [bildene, setBildene] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => {
    hentBilder().then(setBildene);
  }, []);
  /** Godkjente svar på rad uten hint i denne økta (se «Kombo» i GLOSSARY.md). */
  const [kombo, setKombo] = useState(0);
  /** Store feiringer som venter på å bli vist, den første er den som vises. */
  const [feiringer, setFeiringer] = useState<Feiring[]>([]);
  const lukkFeiring = useCallback(() => setFeiringer((f) => f.slice(1)), []);
  /** Øker for hvert godkjent svar, så blinket på brettet spilles på nytt. */
  const [blink, setBlink] = useState(0);
  /** Øker for hver tabbe brukeren straffer, så konfettien faller på nytt. */
  const [straffet, setStraffet] = useState(0);
  /** Stillingen brukeren er i trekket i, så et hint som kommer for sent ikke vises i en annen stilling. */
  const gjeldende = useRef('');
  /** Hvordan brukeren sist betjente siden. På berøringsskjerm forhåndsviser første trykk et teoritrekk. */
  const peker = useRef<'mus' | 'beroring' | 'tastatur'>('mus');
  const utenHover = useUtenHover();
  /** Smale vinduer får økten som en app: brettet, vurderingen og domkortet på én skjerm, resten i et ark. */
  const mobil = useSmal();
  /** Fanen i arket på mobil, eller null når arket er lukket. */
  const [ark, setArk] = useState<Fane | null>(null);
  const arkRef = useRef<HTMLDialogElement>(null);
  const stripeRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ned = (e: PointerEvent) => (peker.current = e.pointerType === 'mouse' ? 'mus' : 'beroring');
    const tast = () => (peker.current = 'tastatur');
    window.addEventListener('pointerdown', ned, true);
    window.addEventListener('keydown', tast, true);
    return () => {
      window.removeEventListener('pointerdown', ned, true);
      window.removeEventListener('keydown', tast, true);
    };
  }, []);

  useEffect(() => {
    startet.current = false;
    setApning(null);
    Promise.all([hentOversikt(), hentLager()])
      .then(([oversikt, lager]) => {
        setNavnene(new Map(oversikt.apninger.map((a) => [a.id, a.navn])));
        const info = oversikt.apninger.find((a) => a.id === id);
        setApning(info ? lagApning(info, lager) : 'ukjent');
      })
      .catch(() => setApning('mangler'));
    let avbrutt = false;
    const last = () => {
      alleSvar().then((s) => !avbrutt && setSvar(s));
      alleTrofeer().then((vunnet) => {
        if (avbrutt) return;
        harTrofe.current = new Set(vunnet.map((x) => x.id));
        setTrofeer(vunnet);
      });
    };
    last();
    // Som i oversikten: på nytt når kopien er byttet ut med det kontoen har.
    void synkroniser().then((byttet) => byttet && last());
    return () => {
      avbrutt = true;
    };
  }, [id]);
  useEffect(() => {
    hentNavn().then(setNavneliste);
  }, []);

  const data = typeof apning === 'object' ? apning : null;
  useTittel(data && t.apningsnavn(data.navn), t.navn);
  const utgang = useMemo(() => {
    const fra = fraParam.split(' ').filter(Boolean);
    if (!data || !fra.length) return [];
    try {
      spill([...data.start, ...fra]);
      return fra;
    } catch {
      return [];
    }
  }, [data, fraParam]);
  // Dekning, mestring og opplåsing regnes fra utgangsstillingen. Svarene lagres med trekkene fra
  // åpningens startstilling, så de gjelder også når åpningen trenes fra begynnelsen.
  const fraUtgang = useMemo(
    () => (data && utgang.length ? { ...data, start: [...data.start, ...utgang] } : data),
    [data, utgang],
  );
  // En feil kommer igjen senere i økta, etter noen andre svar; feil fra før økta er klare med en gang.
  const [oktStart] = useState(() => Date.now());
  const rep = useMemo(() => repetisjoner(svar ?? [], oktStart), [svar, oktStart]);
  // Hvor sjeldne mottrekk som er låst opp, og hvor dypt linjene går. Begge øker når det som er
  // låst opp sitter.
  const paeler = useMemo(
    () => (fraUtgang ? milepaeler(fraUtgang, farge, niva, rep) : null),
    [fraUtgang, farge, niva, rep],
  );
  const trinn = paeler?.trinn ?? 0;
  const dybde = paeler?.hele ? Infinity : START_DYBDE + (paeler?.dybdesteg ?? 0) * DYBDE_STEG;
  const status = useMemo(
    () => (fraUtgang ? fremdrift(fraUtgang, farge, niva, trinn, rep, dybde) : null),
    [fraUtgang, farge, niva, trinn, rep, dybde],
  );
  // Linjekartet: de samme stillingene som i dekningen og mestringen, og de neste bak dybden.
  const kart = useMemo(
    () => (fraUtgang ? linjekart(fraUtgang, farge, niva, trinn, rep, dybde) : []),
    [fraUtgang, farge, niva, trinn, rep, dybde],
  );
  // Neste steg på stigen. Fra en egen utgangsstilling gir stegene ikke trofeer, så da står ingen grad,
  // og måleren sier bare «neste steg».
  const neste = useMemo(() => (paeler ? nesteSteg(paeler) : null), [paeler]);
  /** Hvorfor linjen sluttet: dataene tok slutt, eller brukeren har nådd dybden. */
  const [sluttGrunn, setSluttGrunn] = useState<'data' | 'dybde'>('data');
  /** Hvor dypt denne linjen går (se `linjedybde`), og om den nettopp gikk dypere enn før. */
  const [linjensDybde, setLinjensDybde] = useState(0);
  const [dypere, setDypere] = useState(false);
  const pos = useMemo(() => (data ? spill([...data.start, ...sti]) : null), [data, sti]);
  // Stillingen før motstanderens siste trekk, som FEN, når det er brukerens tur og systemet gjorde det
  // trekket. Trekkene i åpningen og frem til en egen utgangsstilling er gitt og kan ikke være tabber.
  // En repetisjon begynner rett etter mottrekket, så det teller også der.
  const forMottrekket = useMemo(
    () =>
      data && pos && pos.turn === bruker && sti.length > utgang.length
        ? makeFen(spill([...data.start, ...sti.slice(0, -1)]).toSetup())
        : null,
    [data, pos, bruker, sti, utgang],
  );
  useEffect(() => {
    gjeldende.current = pos ? epd(pos) : '';
  }, [pos]);

  const nyLinje = useCallback(() => {
    if (!data) return;
    // En stilling som har forfalt til repetisjon går foran en ny linje, når den ligger etter
    // utgangsstillingen.
    const forfalt = forfalte(rep, data.id, farge, Date.now()).find((r) => {
      if (utgang.some((san, i) => r.siste.sti[i] !== san)) return false;
      try {
        return epd(spill([...data.start, ...r.siste.sti])) === r.siste.epd;
      } catch {
        return false;
      }
    });
    const start = forfalt ? forfalt.siste.sti : utgang;
    setSti(start);
    setLinjestart(start.length);
    setBesvart(new Set());
    setRepeterer(Boolean(forfalt));
    setMelding(null);
    setForklaring(null);
    setNyttForsok(false);
    setForsok(null);
    setForhand(null);
    setVisTrekk(null);
    setMerker(new Map());
    setHjelp(null);
    setLinjelogg([]);
    setSkrivFeil(null);
    setDypere(false);
    setFase('motstander');
    setVersjon((v) => v + 1);
  }, [data, rep, farge, utgang]);

  useEffect(() => {
    if (data && svar && !startet.current) {
      startet.current = true;
      nyLinje();
    }
  }, [data, svar, nyLinje]);

  /**
   * Deler ut de av trofeene som ikke er vunnet før. De lagres alltid; feiringen vises bare når
   * belønninger er på, og ikke for trofeer som deles ut `stille` (de brukeren alt hadde fortjent).
   */
  const apningsnavnet = data?.navn;
  const delUt = useCallback(
    (fortjent: string[], stille = false) => {
      const vunnet = nye(harTrofe.current, fortjent, Date.now());
      if (!vunnet.length) return;
      for (const v of vunnet) harTrofe.current.add(v.id);
      setTrofeer((har) => [...(har ?? []), ...vunnet]);
      void lagreTrofeer(vunnet);
      if (!belonninger || stille) return;
      setFeiringer((f) => [...f, ...vunnet.map((v) => ({ slag: 'trofe' as const, id: v.id, apningsnavn: apningsnavnet }))]);
      if (lyd) spillLyd('trofe');
    },
    [belonninger, lyd, apningsnavnet],
  );
  const lastet = svar !== null && trofeer !== null;

  // Rekken vokser når dagens svar blir mange nok til at dagen teller.
  const rekken = useMemo(() => rekkestatus(svar ?? [], Date.now()), [svar]);
  const forrigeRekke = useRef<number | null>(null);
  useEffect(() => {
    if (!svar) return;
    const for_ = forrigeRekke.current;
    forrigeRekke.current = rekken.dager;
    if (for_ === null || rekken.dager <= for_ || !belonninger) return;
    const nyFigur = figur(rekken.dager).brikke !== figur(for_).brikke;
    setFeiringer((f) => [...f, { slag: 'rekke', status: rekken, nyFigur }]);
    if (lyd) spillLyd(nyFigur ? 'forfremmet' : 'dagen');
  }, [svar, rekken, belonninger, lyd]);

  // Trofeene som følger av svarene, og av milepælene i åpningen. Første gang etter at alt er hentet
  // er det trofeer brukeren alt hadde fortjent, og de deles ut i det stille.
  const forsteFraSvar = useRef(true);
  useEffect(() => {
    if (!lastet || !svar) return;
    delUt(fraSvar(svar, Date.now()), forsteFraSvar.current);
    forsteFraSvar.current = false;
  }, [lastet, svar, delUt]);
  const forsteBilder = useRef(true);
  useEffect(() => {
    if (!lastet || !svar || !navnene || !bildene) return;
    delUt(fraBilder(svar, (apning) => navnene.get(apning), bildene), forsteBilder.current);
    forsteBilder.current = false;
  }, [lastet, svar, navnene, bildene, delUt]);
  const forstePaeler = useRef(true);
  useEffect(() => {
    // Fra en egen utgangsstilling regnes milepælene derfra, og de gir ikke trofeer i åpningen.
    if (!lastet || !data || !paeler || utgang.length) return;
    delUt(fraMilepaeler(data.id, farge, paeler), forstePaeler.current);
    forstePaeler.current = false;
  }, [lastet, data, paeler, utgang, farge, delUt]);
  // Stigen lagres for kortene i oversikten, så de viser den uten å regne den ut på nytt.
  useEffect(() => {
    if (!data || !paeler || !svar || utgang.length) return;
    lagreStiger({ [`${data.id}/${farge}`]: { ...paeler, merke: stigemerke(svar, farge, niva) } });
  }, [data, paeler, svar, utgang, farge, niva]);
  const grad = useMemo(
    () =>
      data && !utgang.length ? stiger(trofeer ?? []).find((x) => x.apning === data.id && x.farge === farge)?.grad : undefined,
    [data, utgang, trofeer, farge],
  );

  // Systemet trekker for motstanderen til det er brukerens tur eller linjen er slutt.
  useEffect(() => {
    if (fase !== 'motstander' || !data || !pos || !startet.current) return;
    // På brukerens tur slutter linjen aldri: teorien eller Stockfish kan alltid vurdere trekket.
    if (pos.turn === bruker) return setFase('din');
    // Har brukeren gjort så mange trekk som linjen går, slutter den her for nå. En linje brukeren kan,
    // går dypere enn dybden for åpningen.
    const egne = egneTrekk(data.start, sti, utgang.length, farge);
    const linjen = linjedybde(data.start, sti, utgang.length, farge, rep, dybde);
    setLinjensDybde(linjen.dybde);
    if (egne >= linjen.dybde) {
      setSluttGrunn('dybde');
      return setFase('slutt');
    }
    if (egne >= dybde && egne === linjen.dybde - DYBDE_STEG) setDypere(true);
    // Motstanderen følger nivået, eller teorien når nivået ikke har statistikk. Uten noen av delene er linjen slutt.
    // Blant mottrekkene går det oftest dit brukeren har mest igjen å øve på, så samme linje ikke kommer igjen og igjen.
    const kandidater = mottrekkEtterBehov(
      data,
      farge,
      niva,
      trinn,
      rep,
      sti,
      egne,
      linjen.dybde,
      Date.now(),
      linjen.klart,
    );
    if (!kandidater.length) {
      setSluttGrunn('data');
      return setFase('slutt');
    }
    // Vanlige tabber brukeren har igjen å øve på, spilles oftere enn på nivået og uansett opplåsing.
    // Stockfish må bekrefte at trekket virkelig er en tabbe før det spilles; ellers blir det et vanlig mottrekk.
    const tabbe = velgTabbe(tabberEtterBehov(data, farge, niva, rep, sti, Date.now()));
    let avbrutt = false;
    const velg = async () => {
      if (!tabbe) return velgMottrekk(kandidater).s;
      try {
        const etter = spill([tabbe.s], pos);
        const [for_, [beste]] = await Promise.all([
          vurderStilling(makeFen(pos.toSetup())),
          analyser(makeFen(etter.toSetup())),
        ]);
        if (beste && tabbestorrelse(for_, beste.cp) !== null) return tabbe.s;
      } catch {
        // Uten Stockfish spilles et vanlig mottrekk.
      }
      return velgMottrekk(kandidater).s;
    };
    // Rett etter brukerens trekk venter motstanderen litt lenger, så dommen kan leses før stillingen endrer seg.
    const etterDitt = melding !== null && sti.length === melding.stiFor.length + 1;
    const venter = setTimeout(async () => {
      const valgt = await velg();
      if (!avbrutt) setSti((s) => [...s, valgt]);
    }, etterDitt ? 1000 : 500);
    return () => {
      avbrutt = true;
      clearTimeout(venter);
    };
    // trinn og dybde er med vilje ikke avhengigheter: opplåsing skal ikke avbryte et trekk som er underveis.
    // pos følger sti, så sti trengs heller ikke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, data, pos, bruker, niva]);

  // Stockfish begynner på stillingen så snart det er brukerens tur, så vurderingen er klar når trekket kommer.
  // Etterpå stillingen før motstanderens siste trekk, så det er klart om trekket var en tabbe.
  useEffect(() => {
    if (fase !== 'din' || !pos) return;
    analyser(makeFen(pos.toSetup())).catch(() => undefined);
    if (forMottrekket) vurderStilling(forMottrekket).catch(() => undefined);
  }, [fase, pos, forMottrekket]);

  /** `valgt`: brikken en bonde blir til, når brukeren har skrevet trekket. På brettet blir den dronning. */
  const onTrekk = async (fra: string, til: string, valgt?: Role) => {
    if (fase !== 'din' || !data || !pos || !svar) return;
    const stilling = data.stilling(epd(pos));
    const brikke = pos.board.get(parseSquare(fra)!);
    const forvandling = brikke?.role === 'pawn' && /[18]$/.test(til) ? (valgt ?? ('queen' as const)) : undefined;
    const trekk = { from: parseSquare(fra)!, to: parseSquare(til)!, promotion: forvandling };
    const brukt = hjelp && typeof hjelp === 'object' ? hjelp.grad : undefined;
    const forrigeValg = rep.get(nokkel({ farge, epd: epd(pos) }))?.godkjent;
    const san = rensSan(makeSan(pos, trekk));
    const etter = pos.clone();
    etter.play(trekk);

    setFase('vurderer');
    setForhand(null);
    setVisTrekk(null);
    setDypere(false);
    setForsok(san);
    // Tapet mot det beste trekket. Er trekket ikke blant de beste Stockfish fant, trengs ett søk til.
    let tap: number | null = null;
    let motor: Motortrekk[] | null = null;
    // Om motstanderens siste trekk var en tabbe, og hvor mye den tapte. Det sies først etter svaret.
    let tabbe: number | null = null;
    try {
      const analyse = await analyser(makeFen(pos.toSetup()));
      const beste = analyse[0]?.cp ?? 0;
      if (forMottrekket && analyse[0]) {
        try {
          tabbe = tabbestorrelse(await vurderStilling(forMottrekket), beste);
        } catch {
          tabbe = null;
        }
      }
      motor = analyse.flatMap((l) => {
        const m = parseUci(l.uci);
        return m ? [{ s: rensSan(makeSan(pos, m)), tap: beste - l.cp }] : [];
      });
      const blant = motor.find((m) => m.s === san);
      tap = blant ? blant.tap : beste + (await vurderStilling(makeFen(etter.toSetup())));
    } catch {
      tap = null;
    }
    const utfall = vurderTrekk(stilling, san, tap);

    // Bare første forsøk i en stilling teller, også når brukeren har gått tilbake til den for å
    // prøve noe annet. Et trekk uten vurdering lagres ikke.
    const her = epd(pos);
    if (utfall) setBesvart((b) => new Set(b).add(her));
    const telte = Boolean(utfall && !besvart.has(her));
    // En straff teller bare på første forsøk, som alle svar.
    const straff = telte && erStraff(tabbe, utfall, tap, brukt);
    if (utfall && lyd) spillLyd(straff ? 'kombo' : erGodkjent(utfall) ? 'godkjent' : 'feil');
    if (straff && belonninger) setStraffet((n) => n + 1);
    if (utfall && telte) {
      // Kombo: godkjent uten hint teller, alt annet begynner på nytt.
      const godt = erGodkjent(utfall) && !brukt;
      const nyKombo = godt ? kombo + 1 : 0;
      setKombo(nyKombo);
      if (godt) setBlink((n) => n + 1);
      if (KOMBOMAL.includes(nyKombo)) delUt([kombotrofe(nyKombo)]);
      // Et funn: stillingen, eller den trekket fører til, har et navn det er verdt å samle på.
      const navnHer = apningsnavn([...data.start, ...sti, san], navneliste)?.navn;
      if (erGodkjent(utfall) && navnHer) delUt(funnI(navnHer));
      const nytt: Svar = {
        id: crypto.randomUUID(),
        tid: Date.now(),
        apning: data.id,
        farge,
        niva,
        epd: epd(pos),
        sti,
        trekk: san,
        utfall,
        ...(brukt && { hjelp: brukt }),
        ...(straff && { straff: true }),
      };
      setLinjelogg((l) => [...l, { epd: her, nr: Math.floor((data.start.length + sti.length) / 2) + 1, utfall, hjelp: brukt }]);
      await lagreSvar(nytt);
      setSvar([...svar, nytt]);
    }
    // Det som må sies i tillegg til dommen: hjelpen brukeren fikk, og at fremdriften nå regnes langs
    // et annet trekk enn før (se «Dekning» i GLOSSARY.md).
    // Motstanderens siste trekk, nummerert, for teksten om tabben.
    const mottrekket = tabbe !== null ? nummerert(data.start.length + sti.length - 1, sti[sti.length - 1]) : '';
    const tillegg = [
      ...(tabbe === null
        ? []
        : straff
          ? [t.straffet(mottrekket)]
          : [t.tabbe(mottrekket, tabbe), ...(utfall === 'feil' ? [t.finnStraffen] : [])]),
      // Med hint går stillingen ett trinn ned bare når svaret ble godkjent; et feil svar begynner på nytt uansett.
      ...(telte && brukt === 'svar' ? [t.medSvar] : []),
      ...(telte && brukt === 'hint' && utfall && erGodkjent(utfall) ? [t.medHint] : []),
      ...(telte && utfall && erGodkjent(utfall) && forrigeValg && forrigeValg !== san
        ? [t.nyttValg(t.san(forrigeValg), t.san(san))]
        : []),
    ];

    const teorien = teori(stilling);
    const funnet = teorien?.find((a) => a.trekk.s === san);
    const iData = stilling?.m.find((m) => m.s === san);
    const vist = t.san(san);
    const avviket = avvik(stilling, san, utfall, tap, motor);
    // Hvordan trekket scorer på nivåene. Dypt i teorien er det for få partier til å si noe.
    const partier = iData ? iData.r.reduce((a, b) => a + b, 0) : 0;
    const iPraksis =
      iData && partier >= 20 ? ((farge === 'hvit' ? iData.r[0] : iData.r[2]) + iData.r[1] / 2) / partier : null;
    const alternativer = forslag(stilling, niva, motor);
    // Et trekk som står, får merke i trekklisten. Et trekk uten vurdering får ikke noe.
    const merke: Trekkmerke | undefined =
      utfall && erGodkjent(utfall) ? (avviket?.slag ?? (utfall === 'utenfor' ? 'ingen' : 'teori')) : undefined;
    setMelding({
      utfall: utfall ?? 'ukjent',
      trekk: san,
      stiFor: sti,
      utenTeori: !teorien,
      // Brukeren kan alltid velge et annet trekk fra listen i stedet for sitt eget, også etter et feil trekk.
      kanBytte: alternativer.some((a) => a.s !== san),
      alternativer,
      ...(straff && { straffet: true }),
      ...(merke && { merke }),
      ...(tillegg.length > 0 && { merknad: true }),
      ...(avviket && { avvik: { ...avviket, andel: funnet?.andel ?? 0, vant: forrigeValg === san } }),
      tekst: [
        {
          riktig: t.riktig(vist, funnet?.andel ?? 0),
          tvilsomt: t.tvilsomt(vist, funnet?.andel ?? 0, tap ?? 0, iPraksis),
          utenfor: teorien ? t.utenfor(vist) : t.utenforUtenTeori(vist),
          feil: t.feil(vist),
          ukjent: t.ikkeVurdert(vist),
        }[utfall ?? 'ukjent'],
        ...tillegg,
      ].join(' '),
    });
    setHjelp(null);
    const nyForklaring = data.tekst(epd(etter)) ?? data.tekst(epd(pos));
    if (nyForklaring) setForklaring(nyForklaring);
    if (merke) setMerker((m) => new Map(m).set(sti.length, merke));

    // Som i et parti: et godkjent trekk står, og motstanderen svarer. Et feil trekk tas tilbake.
    // Et trekk Stockfish ikke kunne vurdere, står også.
    setForsok(null);
    if (utfall === null || erGodkjent(utfall)) {
      setNyttForsok(false);
      setSti([...sti, san]);
      setFase('motstander');
    } else {
      setNyttForsok(true);
      setVersjon((v) => v + 1);
      setFase('din');
    }
  };

  /**
   * Brukeren går videre med et teoritrekk i stedet for sitt eget godkjente trekk. Linjen spilles
   * videre derfra, og stillingen lagres slik at den kommer tilbake til repetisjon med det nye trekket.
   */
  const bytt = async (san: string) => {
    if (!data || !melding || fase === 'vurderer') return;
    const for_ = spill([...data.start, ...melding.stiFor]);
    const nytt: Svar = {
      id: crypto.randomUUID(),
      tid: Date.now(),
      apning: data.id,
      farge,
      niva,
      epd: epd(for_),
      sti: melding.stiFor,
      trekk: san,
      utfall: 'riktig',
      byttet: true,
    };
    setForhand(null);
    setForsok(null);
    setNyttForsok(false);
    setHjelp(null);
    // Stillingen kommer tilbake til repetisjon, så den skal med i oppsummeringen av linjen.
    const e = epd(for_);
    const nr = Math.floor((data.start.length + melding.stiFor.length) / 2) + 1;
    setLinjelogg((l) => (l.some((s) => s.epd === e) ? l : [...l, { epd: e, nr }]));
    const merke = melding.utenTeori ? 'ingen' : 'teori';
    setMelding({ ...melding, utfall: 'byttet', trekk: san, tekst: t.byttet(t.san(san)), kanBytte: false, avvik: undefined, straffet: undefined, merke });
    const nyForklaring = data.tekst(epd(spill([san], for_))) ?? data.tekst(epd(for_));
    if (nyForklaring) setForklaring(nyForklaring);
    setMerker((m) => new Map(m).set(melding.stiFor.length, merke));
    setSti([...melding.stiFor, san]);
    setFase('motstander');
    await lagreSvar(nytt);
    setSvar((s) => [...(s ?? []), nytt]);
  };

  /**
   * Brukeren går tilbake til en tidligere stilling på linjen der brukeren var i trekket, for å prøve
   * et annet trekk. Trekkene etter den tas bort, og motstanderen svarer på nytt.
   */
  const gaTilbake = (lengde: number) => {
    if (fase === 'vurderer' || lengde < linjestart || lengde >= sti.length) return;
    setSti(sti.slice(0, lengde));
    setMerker((m) => new Map([...m].filter(([i]) => i < lengde)));
    // Trekket musen var over, forsvinner uten at musen forlater det.
    setVisTrekk(null);
    setMelding(null);
    setForklaring(null);
    setNyttForsok(false);
    setForsok(null);
    setForhand(null);
    setHjelp(null);
    setFase('motstander');
    setVersjon((v) => v + 1);
  };
  // Stillingene på linjen brukeren kan gå tilbake til, som antall trekk i sti: de der brukeren var i
  // trekket og spilte et trekk. Knappen går til den siste av dem.
  const tilbakepunkter = useMemo(() => {
    if (!data) return [];
    const hvitForst = data.start.length % 2 === 0;
    const punkter: number[] = [];
    for (let i = linjestart; i < sti.length; i++) {
      const hvitITrekket = (i % 2 === 0) === hvitForst;
      if (hvitITrekket === (bruker === 'white')) punkter.push(i);
    }
    return punkter;
  }, [data, linjestart, sti, bruker]);
  const kanGaTilbake = fase !== 'vurderer' && tilbakepunkter.length > 0;

  const byttbar = fase !== 'vurderer' && Boolean(melding?.kanBytte);
  const visForhand = byttbar && forhand !== null && melding !== null;
  // Et trekk i trekklisten brukeren holder over. Mens det vises, kan ikke brettet betjenes.
  const visHistorikk =
    !visForhand && fase !== 'vurderer' && data !== null && visTrekk !== null && visTrekk < data.start.length + sti.length;
  const forhandsviser = visForhand || visHistorikk;

  const lovlige = useMemo(
    () => (pos && fase === 'din' && !forhandsviser ? chessgroundDests(pos) : undefined),
    [pos, fase, forhandsviser],
  );
  // Trekkene som står på brettet: linjen, trekket som vurderes, teoritrekket brukeren holder over,
  // eller stillingen etter et tidligere trekk i trekklisten.
  const alle = useMemo(
    () =>
      !data
        ? []
        : visForhand && melding && forhand
          ? [...data.start, ...melding.stiFor, forhand]
          : visHistorikk && visTrekk !== null
            ? [...data.start, ...sti].slice(0, visTrekk + 1)
            : [...data.start, ...sti, ...(forsok ? [forsok] : [])],
    [data, sti, forsok, visForhand, melding, forhand, visHistorikk, visTrekk],
  );
  // Navnet følger brettet, så det viser hvilken variant et teoritrekk fører til mens brukeren holder over det.
  const navn = useMemo(() => apningsnavn(alle, navneliste), [alle, navneliste]);
  // Forslagene som fører til en ny variant, og det som er nytt i navnet.
  const navnEtter = useMemo(() => {
    const ut = new Map<string, string>();
    if (!data || !melding) return ut;
    const stiFor = [...data.start, ...melding.stiFor];
    const for_ = spill(stiFor);
    const navnFor = apningsnavn(stiFor, navneliste)?.navn ?? null;
    for (const a of melding.alternativer) {
      try {
        const funnet = navnI(epd(spill([a.s], for_)), navneliste);
        const nytt = funnet && nyttNavn(funnet.navn, navnFor);
        if (nytt) ut.set(a.s, nytt);
      } catch {
        // et forslag som ikke er lovlig her, får ikke navn
      }
    }
    return ut;
  }, [data, melding, navneliste]);
  const visning = useMemo(() => {
    if (!data || !pos) return null;
    const vist = spill(alle);
    const for_ = spill(alle.slice(0, -1));
    const siste = alle.length ? parseSan(for_, alle[alle.length - 1]) : undefined;
    return {
      fen: makeFen(vist.toSetup()),
      iTrekket: vist.turn,
      sisteTrekk:
        siste && 'from' in siste ? ([makeSquare(siste.from), makeSquare(siste.to)] as [string, string]) : undefined,
    };
  }, [data, pos, alle]);
  // Stolpen ved brettet viser vurderingen av stillingen på brettet. Mens brukeren skal svare, står den
  // på vurderingen før motstanderens siste trekk: ellers ville et hopp i stolpen røpe at motstanderen
  // gjorde en tabbe, og det skal brukeren finne selv. Vurderingen etter mottrekket kommer med svaret.
  const stolpeFen =
    !visVurdering || !visning ? null : fase === 'din' && !forhandsviser && forMottrekket ? forMottrekket : visning.fen;
  const stolpe = useVurdering(stolpeFen);
  // Tallet ved dommen: vurderingen etter brukerens trekk.
  const domFen = useMemo(() => {
    if (!visVurdering || !data || !melding) return null;
    try {
      return makeFen(spill([...data.start, ...melding.stiFor, melding.trekk]).toSetup());
    } catch {
      return null;
    }
  }, [visVurdering, data, melding]);
  const dom = useVurdering(domFen);
  // Pilene er tydeligere jo oftere trekket spilles, målt mot det vanligste, så et trekk som spilles
  // langt oftere enn de andre skiller seg ut. Uten andeler å gå etter (forslag fra Stockfish dypt i
  // teorien) blir alle pilene like.
  // Hjelpen vises på brettet: hint markerer brikken som skal flyttes, svaret tegnes som pil.
  const hjelpetrekk = useMemo(() => {
    if (!pos || !hjelp || typeof hjelp !== 'object' || forhandsviser) return null;
    const m = parseSan(pos, hjelp.trekk);
    if (!m || !('from' in m)) return null;
    const fra = makeSquare(m.from);
    // Rokade er kongen til tårnets felt i chessops; pilen skal vise hvor kongen ender.
    const rokade = hjelp.trekk === 'O-O' ? 'g' : hjelp.trekk === 'O-O-O' ? 'c' : null;
    return { grad: hjelp.grad, fra, til: rokade ? `${rokade}${fra[1]}` : makeSquare(m.to) };
  }, [pos, hjelp, forhandsviser]);
  const markerte = useMemo(() => (hjelpetrekk ? [hjelpetrekk.fra] : undefined), [hjelpetrekk]);
  const piler = useMemo(() => {
    if (hjelpetrekk?.grad === 'svar') return [{ fra: hjelpetrekk.fra, til: hjelpetrekk.til, styrke: 1 }];
    // Mens et teoritrekk vises, står en annen stilling på brettet, og pilene ville peke feil.
    if (melding?.utfall !== 'feil' || !pos || visHistorikk || visForhand) return undefined;
    const storst = Math.max(0, ...melding.alternativer.map((a) => a.andel));
    return melding.alternativer.slice(0, 3).flatMap((a) => {
      const m = parseSan(pos, a.s);
      if (!m || !('from' in m)) return [];
      return [{ fra: makeSquare(m.from), til: makeSquare(m.to), styrke: storst > 0 ? a.andel / storst : undefined }];
    });
  }, [melding, pos, hjelpetrekk, visHistorikk, visForhand]);

  /**
   * Hint og svar: det mest spilte teoritrekket, eller der det ikke finnes teori, det beste av de gode
   * trekkene Stockfish finner (vanligst på nivået først, som i listen etter et svar).
   */
  const visHjelp = async (grad: Hjelp) => {
    if (fase !== 'din' || !data || !pos) return;
    const her = epd(pos);
    const stilling = data.stilling(her);
    let trekk: string | null =
      hjelp && typeof hjelp === 'object' ? hjelp.trekk : (forslag(stilling, niva, null)[0]?.s ?? null);
    if (!trekk) {
      setHjelp('henter');
      try {
        const analyse = await analyser(makeFen(pos.toSetup()));
        const beste = analyse[0]?.cp ?? 0;
        const motor = analyse.flatMap((l) => {
          const m = parseUci(l.uci);
          return m ? [{ s: rensSan(makeSan(pos, m)), tap: beste - l.cp }] : [];
        });
        trekk = forslag(stilling, niva, motor)[0]?.s ?? null;
      } catch {
        trekk = null;
      }
      // Har brukeren gått videre mens Stockfish regnet, gjelder hintet ikke lenger.
      if (gjeldende.current !== her) return;
    }
    setHjelp(trekk ? { grad, trekk } : 'ingen');
  };

  /** Et trekk brukeren har skrevet i stedet for å flytte på brettet. */
  const spillSkrevet = () => {
    if (fase !== 'din' || !pos || visForhand) return;
    const san = tolkTrekk(pos, skrevet);
    const m = san ? parseSan(pos, san) : undefined;
    if (!san || !m || !('from' in m)) return setSkrivFeil(t.forstarIkke(skrevet.trim()));
    setSkrivFeil(null);
    setSkrevet('');
    onTrekk(makeSquare(m.from), makeSquare(m.to), m.promotion);
  };

  // En ferdig linje er verdt en lyd, og de to trofeene for linjer.
  useEffect(() => {
    if (fase !== 'slutt' || !linjelogg.some((s) => s.utfall)) return;
    delUt([FORSTE_LINJE, ...(erFeilfri(linjelogg) && linjelogg.length >= MIN_PLETTFRI ? [FEILFRI_LINJE] : [])]);
    if (lyd) spillLyd('linje');
    // Bare når linjen slutter: loggen endrer seg ikke etter det.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase]);

  // Når linjen er ferdig, er «Ny linje» neste steg: fokus flyttes dit, og Enter starter den. En
  // feiring som står oppe, tar Enter først.
  const feirer = feiringer.length > 0;
  useEffect(() => {
    if (fase !== 'slutt' || feirer) return;
    nyLinjeKnapp.current?.focus();
    const tast = (e: KeyboardEvent) => {
      const mal = e.target instanceof Element ? e.target : null;
      if (e.key === 'Enter' && !mal?.closest('button, a, input, select, textarea, summary')) nyLinje();
    };
    window.addEventListener('keydown', tast);
    return () => window.removeEventListener('keydown', tast);
  }, [fase, nyLinje, feirer]);

  const [flateRef, flateTopp] = useToppavstand(Boolean(data && svar));

  // På mobil viker rammen, så økten får hele skjermen.
  const klar = Boolean(data && pos && visning && status && svar);
  useFullskjerm(mobil && klar);
  // Arket er en modal dialog, så fokus og Escape virker som de skal.
  useEffect(() => {
    const d = arkRef.current;
    if (!d) return;
    if (ark && !d.open) d.showModal();
    if (!ark && d.open) d.close();
  }, [ark, mobil, klar]);
  // Trekkstripen på mobil viser alltid det siste trekket.
  useEffect(() => {
    const el = stripeRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [sti, forsok, mobil, klar]);

  if (apning === 'mangler') return <p className="smal">{t.manglerData}</p>;
  if (apning === 'ukjent') return <p className="smal">{t.ukjentApning}</p>;
  if (!data || !pos || !visning || !status || !svar) return <p className="smal">{t.laster}</p>;

  const trekkliste = [...data.start, ...sti];
  const gitte = data.start.length + utgang.length;
  // Dypt i teorien har ingen på nivåene vært, så forslagene fra Stockfish har ingen andel å vise.
  const utenTall = Boolean(melding?.utenTeori && melding.alternativer.every((a) => a.andel === 0));

  // Dommen gjelder stillingen brukeren svarte i. Etter et feil trekk er det stillingen brukeren står
  // i nå; ellers har brettet gått videre, og listen gjelder stillingen før trekket.
  const domHer = melding !== null && sti.length === melding.stiFor.length;
  const domTrekk = melding ? nummerert(data.start.length + melding.stiFor.length, melding.trekk) : '';
  // Teori der Stockfish mener andre teoritrekk er klart bedre, får eget merke i stedet for «Riktig».
  // Et godt trekk der stillingen ikke har teori, skal ikke se ut som om det finnes bedre teori.
  const domEtikettUtfall =
    melding?.avvik?.slag === 'bedre'
      ? 'bedre'
      : melding?.utfall === 'utenfor' && melding.utenTeori
        ? 'utenTeori'
        : (melding?.utfall ?? 'ukjent');
  // Utenfor teorien står trekket ditt nederst i teorilisten, så du ser hvor sjelden det er.
  const visteAlternativer =
    melding?.avvik?.slag === 'utenfor' && !melding.alternativer.some((a) => a.s === melding.trekk)
      ? [...melding.alternativer, { s: melding.trekk, andel: melding.avvik.andel }]
      : (melding?.alternativer ?? []);
  const sisteTrekk = trekkliste.length ? nummerert(trekkliste.length - 1, trekkliste[trekkliste.length - 1]) : null;
  const hjelpTekst =
    hjelp === 'henter'
      ? t.henterHint
      : hjelp === 'ingen'
        ? t.ingenHint
        : hjelpetrekk?.grad === 'hint'
          ? t.hintTekst(hjelpetrekk.fra)
          : hjelpetrekk && hjelp && typeof hjelp === 'object'
            ? t.svarTekst(nummerert(trekkliste.length, hjelp.trekk))
            : null;
  const kanFaHjelp = fase === 'din' && !nyttForsok && hjelpetrekk?.grad !== 'svar' && hjelp !== 'henter';
  // Oppsummeringen av linjen: svarene som telte, og stillingene som kommer tilbake med en gang.
  const telte = linjelogg.filter((s) => s.utfall);
  const antallGodkjent = telte.filter((s) => s.utfall !== 'feil' && !s.hjelp).length;
  const antallMedHjelp = telte.filter((s) => s.utfall !== 'feil' && s.hjelp).length;
  const antallFeil = telte.filter((s) => s.utfall === 'feil').length;
  const dager = rekken.dager;
  const plettfri = fase === 'slutt' && erFeilfri(linjelogg);
  const snart = [
    ...new Set(linjelogg.filter((s) => rep.get(nokkel({ farge, epd: s.epd }))?.trinn === 0).map((s) => s.nr)),
  ];

  // Tilbake til listen over åpninger, med en egen utgangsstilling fortsatt satt opp.
  const tilListen = {
    pathname: '../..',
    search: utgang.length ? `?${new URLSearchParams({ trekk: [...data.start, ...utgang].join(' ') })}` : '',
  };
  const alternativTittel = domHer
    ? !melding?.utenTeori
      ? t.teoriHer
      : utenTall
        ? t.godeStockfish
        : t.godeHer
    : !melding?.utenTeori
      ? t.teoriFor
      : t.godeFor;

  // Delene som står likt i begge visningene: dommen, skrivefeltet og kortene i panelet (i arket på mobil).
  const domVisning = melding && (
    <div className={`dom dom-${domEtikettUtfall}${melding.avvik?.vant ? ' vant' : ''}`}>
      <p className="dom-topp">
        <span className="notasjon dom-trekk">
          {domTrekk}
          {melding.merke && <Trekkmerkeikon merke={melding.merke} />}
        </span>
        <span className={`utfall utfall-${domEtikettUtfall}`}>
          {melding.avvik ? t.avvik[melding.avvik.slag] : t.utfall[domEtikettUtfall]}
        </span>
        {melding.straffet && <span className="utfall utfall-straffet">{t.straffetMerke}</span>}
        {dom.vurdering && !dom.gammel && (
          <span className="dom-vurdering notasjon">{t.vurderingDom(tekst.brett.vurdering(dom.vurdering))}</span>
        )}
      </p>
      {melding.avvik?.vant ? (
        // Tydelig, men ikke masete: har brukeren valgt det samme før, holder én linje.
        <p className="dempet">{t.avvik.vant}</p>
      ) : (
        <>
          <p>
            {melding.tekst}
            {melding.avvik && melding.avvik.trekk.length > 0 && (
              <>
                {' '}
                {(melding.avvik.slag === 'utenfor' ? t.avvik.heller : t.avvik.bedreEnn)(
                  melding.avvik.trekk.map(t.san),
                )}
              </>
            )}
          </p>
          {melding.avvik && melding.kanBytte && <p className="dempet dom-frivillig">{t.avvik.frivillig}</p>}
        </>
      )}
    </div>
  );
  const skrivSkjema = skrivTrekk && (
    <form
      className="kort skriv-trekk"
      onSubmit={(e) => {
        e.preventDefault();
        spillSkrevet();
      }}
    >
      <label className="felt">
        {t.skrivTrekk}
        <span className="skriv-rad">
          <input
            value={skrevet}
            onChange={(e) => setSkrevet(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-describedby="skriv-trekk-hjelp"
            aria-invalid={skrivFeil ? true : undefined}
          />
          <button type="submit" className="knapp liten" disabled={fase !== 'din' || visForhand || !skrevet.trim()}>
            {t.spillTrekket}
          </button>
        </span>
      </label>
      <p className="dempet" id="skriv-trekk-hjelp">
        {t.skrivTrekkHjelp}
      </p>
      {skrivFeil && (
        <p className="skriv-feil" role="alert">
          {skrivFeil}
        </p>
      )}
    </form>
  );
  const trekklisteKort = (
    <section className="kort">
      <h2 className="liten-tittel">{t.trekk}</h2>
      <ol className="trekkliste notasjon">
        {Array.from({ length: Math.ceil(trekkliste.length / 2) }, (_, i) => (
          <li key={i}>
            <span className="dempet">{i + 1}.</span>
            {[i * 2, i * 2 + 1].map((j) => {
              const san = trekkliste[j];
              if (!san) return <span key={j} />;
              const punkt = j - data.start.length;
              const merke = merker.get(punkt);
              const innhold = (
                <>
                  {t.san(san)}
                  {merke && <Trekkmerkeikon merke={merke} />}
                </>
              );
              // Med mus vises stillingen etter trekket mens man holder over det; med tastatur ved fokus.
              const vis = {
                onPointerEnter: (e: Pekerhendelse) => e.pointerType === 'mouse' && setVisTrekk(j),
                onPointerLeave: (e: Pekerhendelse) =>
                  e.pointerType === 'mouse' && setVisTrekk((v) => (v === j ? null : v)),
              };
              const klasse = [visHistorikk && visTrekk === j && 'vist', j < gitte && 'gitt'].filter(Boolean).join(' ');
              // Brukerens egne trekk på linjen kan trykkes på for å prøve et annet trekk der.
              return tilbakepunkter.includes(punkt) ? (
                <button
                  key={j}
                  type="button"
                  className={`trekk-tilbake ${klasse}`}
                  disabled={!kanGaTilbake}
                  onClick={() => gaTilbake(punkt)}
                  onFocus={() => peker.current === 'tastatur' && setVisTrekk(j)}
                  onBlur={() => setVisTrekk((v) => (v === j ? null : v))}
                  title={t.provAnnetHer}
                  {...vis}
                >
                  {innhold}
                </button>
              ) : (
                <span key={j} className={`trekk ${klasse}`} {...vis}>
                  {innhold}
                </span>
              );
            })}
          </li>
        ))}
      </ol>
      {merker.size > 0 && (
        <ul className="trekkmerker">
          {(['teori', 'avvik', 'ingen'] as const)
            .filter((g) => [...merker.values()].some((m) => merkegruppe(m) === g))
            .map((g) => (
              <li key={g}>
                <Trekkmerkeikon merke={g === 'avvik' ? 'bedre' : g} pynt />
                {t.trekkmerke[g]}
              </li>
            ))}
        </ul>
      )}
      {tilbakepunkter.length > 0 && (
        <p className="dempet hint">{utenHover ? t.trekkTilbakeHjelp : t.trekkTilbakeHjelpHover}</p>
      )}
    </section>
  );
  const fremdriftKort = (
    <section className="kort">
      <h2 className="liten-tittel">{t.fremdrift}</h2>
      <Maler navn={t.dekning} hjelp={t.dekningHjelp} verdi={status.dekning} krav={OPPLASINGSKRAV} />
      <Maler navn={t.mestring} hjelp={t.mestringHjelp} verdi={status.mestring} krav={OPPLASINGSKRAV} />
      <p className="dempet">
        {t.dybde(dybde)} · {t.opplasing(trinn, OPPLASING.length)}
        {/* Med belønninger på står rekken allerede i rekkestripen øverst i kortet ved brettet. */}
        {!belonninger && ` · ${t.rekke(dager)}`}
      </p>
      <div className="neste-steg">
        <Stegmaler neste={neste} grad={grad} belonninger={belonninger && !utgang.length} />
        {neste && <p className="dempet">{t.nesteSteg(neste.steg, neste.dybde)}</p>}
      </div>
      {/* Forklaringene står i en utvidbar del, så de kan leses med berøring og tastatur, ikke bare som verktøytips. */}
      <details className="forklaringer">
        <summary>{t.hvaBetyr}</summary>
        <dl>
          <dt>{t.dekning}</dt>
          <dd>{t.dekningForklart}</dd>
          <dt>{t.mestring}</dt>
          <dd>{t.mestringForklart}</dd>
          <dt>{t.dybde(dybde)}</dt>
          <dd>{t.dybdeForklart(START_DYBDE, DYBDE_STEG, LINJE_KLART)}</dd>
          <dt>{t.opplasing(trinn, OPPLASING.length)}</dt>
          <dd>{t.opplasingForklart(OPPLASING)}</dd>
          <dt>{t.rekke(dager)}</dt>
          <dd>{t.rekkeForklart(DAGSKRAV)}</dd>
        </dl>
      </details>
    </section>
  );
  const linjekartKort = kart.length > 0 && fraUtgang && (
    <section className="kort">
      <h2 className="liten-tittel">{t.linjekart}</h2>
      <p className="dempet">{t.linjekartHjelp}</p>
      <Linjekart
        biter={kart}
        start={fraUtgang.start.length}
        farge={farge}
        her={pos && pos.turn === bruker ? epd(pos) : undefined}
        ovHerfra={(b) => `?${new URLSearchParams({ fra: [...utgang, ...b.sti].join(' ') })}`}
      />
      {utgang.length > 0 && (
        <Link to={{ search: '' }} className="knapp sekundar liten kart-hele">
          {t.kartHele}
        </Link>
      )}
    </section>
  );
  const forklaringKort = forklaring && (
    <section className="kort">
      <h2 className="liten-tittel">{t.forklaring}</h2>
      <p className="forklaring" lang="en">
        {forklaring.tekst}
      </p>
      <a href={forklaring.url} target="_blank" rel="noreferrer" className="dempet">
        {t.kildeWikibooks}
      </a>
    </section>
  );

  // Smale vinduer: økten som en app. Brettet tar hele bredden, domkortet står nederst der tommelen er,
  // og resten (fremdrift, linjekart, trekk, forklaring) ligger i et ark som dras opp.
  if (mobil) {
    const tittel = t.apningsnavn(data.navn);
    const navnet = navn ? t.apningsnavn(navn.navn) : tittel;
    const variant = navnet === tittel ? '' : navnet.startsWith(tittel) ? navnet.slice(tittel.length).replace(/^[:,]\s*/, '') : navnet;
    const fanene: Fane[] = ['fremdrift', ...(linjekartKort ? (['linjekart'] as const) : []), 'trekk', ...(forklaringKort ? (['forklaring'] as const) : [])];
    const fane = ark && fanene.includes(ark) ? ark : 'fremdrift';
    const valgtNavn = visForhand && forhand ? navnEtter.get(forhand) : undefined;
    // Et riktig trekk motstanderen alt har svart på, trenger bare én linje. Står det mer i dommen (en
    // tabbe, hint, et nytt valg), vises den hele.
    const kortDom = Boolean(
      melding &&
        !domHer &&
        !melding.avvik &&
        !melding.straffet &&
        !melding.merknad &&
        (melding.utfall === 'riktig' || (melding.utfall === 'utenfor' && melding.utenTeori)),
    );
    // Etter et feil trekk vises teorien som brikker med andeler; etter et avvik bare de bedre trekkene i dommen.
    const teoribrikker = Boolean(melding?.utfall === 'feil' && byttbar && visteAlternativer.length > 0);
    const bedre =
      byttbar && melding?.avvik && !melding.avvik.vant
        ? melding.avvik.trekk.filter((s) => s !== melding.trekk && melding.alternativer.some((a) => a.s === s))
        : [];
    const tallene = [
      { tall: antallGodkjent, navn: t.mobil.godkjent },
      { tall: antallMedHjelp, navn: t.mobil.medHjelp },
      { tall: antallFeil, navn: t.mobil.feil },
    ];
    return (
      <div className="mobil-okt">
        <header className="mobil-topp">
          <Link to={tilListen} relative="path" className="mobil-ikonknapp" aria-label={t.mobil.tilbake}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
          <div className="mobil-tittel">
            <h1>{tittel}</h1>
            <p>
              <span className={`fargeprikk ${farge}`} aria-label={t[farge]} role="img" />
              <span className="eco">{navn?.eco ?? data.eco}</span>
              {variant && <span className="mobil-variant">{variant}</span>}
            </p>
          </div>
          <button type="button" className="mobil-ikonknapp" onClick={() => setArk('fremdrift')} aria-label={t.mobil.apneArk}>
            <Fremdriftsring andel={neste?.andel ?? 1} />
          </button>
          <button type="button" className="mobil-ikonknapp" onClick={() => setArk('fremdrift')} aria-label={t.mobil.mer}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="fylt">
              <circle cx="5" cy="12" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="19" cy="12" r="1.8" />
            </svg>
          </button>
        </header>

        {/* Trekklisten på én linje. Brukerens egne trekk på linjen kan trykkes på for å gå tilbake dit. */}
        <ol className="mobil-stripe notasjon" ref={stripeRef} aria-label={t.mobil.trekkstripe}>
          {trekkliste.map((san, j) => {
            const punkt = j - data.start.length;
            const merke = merker.get(punkt);
            const klasse = [j === trekkliste.length - 1 && 'siste', j < gitte && 'gitt'].filter(Boolean).join(' ');
            const innhold = (
              <>
                {t.san(san)}
                {merke && merkegruppe(merke) === 'avvik' && <Trekkmerkeikon merke={merke} />}
              </>
            );
            return (
              <li key={j}>
                {j % 2 === 0 && <span className="mobil-nr">{j / 2 + 1}.</span>}
                {tilbakepunkter.includes(punkt) ? (
                  <button
                    type="button"
                    className={`trekk-tilbake ${klasse}`}
                    disabled={!kanGaTilbake}
                    onClick={() => gaTilbake(punkt)}
                    aria-label={`${nummerert(j, san)}: ${t.provAnnetHer}`}
                  >
                    {innhold}
                  </button>
                ) : (
                  <span className={klasse}>{innhold}</span>
                )}
              </li>
            );
          })}
          {forsok && (
            <li>
              {trekkliste.length % 2 === 0 && <span className="mobil-nr">{trekkliste.length / 2 + 1}.</span>}
              <span className={nyttForsok ? 'forsok feilt' : 'forsok'}>{t.san(forsok)}</span>
            </li>
          )}
        </ol>

        {visVurdering && (
          <div className="mobil-stolpe">
            <Vurderingsstolpe
              vurdering={stolpe.vurdering}
              nederst={bruker}
              gammel={stolpe.gammel || stolpeFen !== visning.fen}
              liggende
            />
          </div>
        )}

        {/* Et trykk på brettet mens et teoritrekk vises, går tilbake til stillingen, så brukeren kan prøve selv. */}
        <div className="mobil-brett" onPointerDownCapture={() => visForhand && setForhand(null)}>
          {belonninger && blink > 0 && <span key={blink} className="brett-blink" aria-hidden="true" />}
          <Brett
            fen={visning.fen}
            nederst={bruker}
            iTrekket={visning.iTrekket}
            lovlige={lovlige}
            sisteTrekk={visning.sisteTrekk}
            piler={piler}
            markerte={markerte}
            onTrekk={onTrekk}
            versjon={versjon}
          />
          {visForhand && forhand && <span className="mobil-forhand">{t.mobil.viser(t.san(forhand))}</span>}
        </div>

        <section className="mobil-dom">
          {belonninger && plettfri && <Konfetti antall={24} />}
          {belonninger && straffet > 0 && melding?.straffet && <Konfetti key={straffet} antall={24} />}
          <button type="button" className="mobil-handtak" onClick={() => setArk('fremdrift')} aria-label={t.mobil.apneArk} />
          <div className="okt-dom" role="status">
            {/* Et riktig trekk motstanderen alt har svart på, står kort, med rekke og kombo ved siden av. */}
            {fase !== 'slutt' && (!melding || kortDom) && (
              <div className="mobil-rad">
                {melding && kortDom ? (
                  <span className="mobil-kortdom">
                    <span className="mobil-merke">✓ {t.utfall[domEtikettUtfall]}</span>
                    <span className="notasjon">{domTrekk}</span>
                  </span>
                ) : (
                  <span />
                )}
                {belonninger && (dager > 0 || kombo >= 2) && (
                  <span className="mobil-teller">
                    {dager > 0 && t.rekke(dager)}
                    {dager > 0 && kombo >= 2 && ' · '}
                    {kombo >= 2 && b.kombo(kombo)}
                  </span>
                )}
              </div>
            )}
            {melding && !kortDom && domVisning}
            {/* Et godkjent trekk som ikke er den beste teorien: de bedre trekkene som små brikker i dommen. */}
            {bedre.length > 0 && (
              <div className={`mobil-bedre dom-${domEtikettUtfall}`}>
                <ul aria-label={alternativTittel}>
                  {bedre.map((s) => (
                    <li key={s}>
                      <button type="button" aria-pressed={forhand === s} onClick={() => setForhand((f) => (f === s ? null : s))}>
                        {t.san(s)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {/* Etter et feil trekk: teorien som brikker. Første trykk viser trekket på brettet, knappen spiller det. */}
            {teoribrikker && melding && (
              <div className="mobil-valg">
                <p className="mobil-valg-tittel">
                  {visForhand && forhand
                    ? `${t.san(forhand)}${valgtNavn ? ` · ${t.apningsnavn(valgtNavn)}` : ''}`
                    : alternativTittel}
                </p>
                <ul>
                  {visteAlternativer.map((a) => {
                    const ditt = a.s === melding.trekk;
                    return (
                      <li key={a.s}>
                        <button
                          type="button"
                          aria-pressed={forhand === a.s}
                          disabled={ditt}
                          onClick={() => setForhand((f) => (f === a.s ? null : a.s))}
                        >
                          <span className="mobil-valg-trekk">{t.san(a.s)}</span>
                          {!utenTall && (
                            <span className="stolpe" aria-hidden="true">
                              <span style={{ width: prosent(a.andel).replace(' ', '') }} />
                            </span>
                          )}
                          <span className="mobil-valg-andel">{ditt ? t.avvik.dittTrekk : utenTall ? '' : prosent(a.andel)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {fase === 'slutt' ? (
              <div className="mobil-slutt">
                <div className="mobil-rad">
                  <h2>{t.linjenFerdig}</h2>
                  {belonninger && plettfri && <span className="mobil-merke messing">{b.feilfri}</span>}
                </div>
                {telte.length ? (
                  <dl className="mobil-tall">
                    {tallene.map((x) => (
                      <div key={x.navn}>
                        <dt>{x.navn}</dt>
                        <dd>{x.tall}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mobil-hjelp">{t.ingenTelte}</p>
                )}
                {snart.length > 0 && <p className="mobil-hjelp">{t.tilbakeSnart(snart)}</p>}
                {neste && <Stegmaler neste={neste} grad={grad} belonninger={belonninger && !utgang.length} />}
                <p className="mobil-hjelp">
                  {sluttGrunn === 'dybde' ? t.sluttDybde(linjensDybde, LINJE_KLART, DYBDE_STEG) : t.slutt}
                </p>
              </div>
            ) : (
              !teoribrikker && (
                <p className="oppgave">
                  {repeterer && (
                    <>
                      <span className="liten-tittel">{t.repeterer}</span>{' '}
                    </>
                  )}
                  {fase === 'din'
                    ? nyttForsok
                      ? t.provIgjen
                      : besvart.has(epd(pos))
                        ? t.provAnnet
                        : sisteTrekk && !domHer
                          ? t.dinTurEtter(sisteTrekk)
                          : t.dinTur(t[farge])
                    : fase === 'vurderer'
                      ? t.vurderer
                      : t.motstanderTenker}
                </p>
              )
            )}
            {dypere && fase === 'din' && <p className="hjelptekst">{t.dypere(linjensDybde)}</p>}
            {hjelpTekst && <p className="hjelptekst">{hjelpTekst}</p>}
            {fase === 'din' && !hjelpTekst && !dypere && (!melding || kortDom) && (
              <p className="mobil-hjelp">{t.mobil.flyttHjelp}</p>
            )}
            {forklaringKort && fase !== 'vurderer' && (
              <button type="button" className="mobil-lenke" onClick={() => setArk('forklaring')}>
                {t.mobil.omStillingen}
              </button>
            )}
          </div>
          {/* Knappene står alltid på samme sted. Det som ikke kan brukes nå, er grått. */}
          <div className="mobil-knapper">
            {fase === 'slutt' ? (
              <button type="button" className="knapp hoved" onClick={nyLinje} ref={nyLinjeKnapp}>
                {t.nyLinje}
              </button>
            ) : teoribrikker ? (
              <>
                <button
                  type="button"
                  className="knapp"
                  disabled={visteAlternativer[0]?.s === melding?.trekk}
                  onClick={() => setForhand(visteAlternativer[0]?.s ?? null)}
                >
                  {t.visSvaret}
                </button>
                <button
                  type="button"
                  className="knapp hoved"
                  disabled={!visForhand || !forhand}
                  onClick={() => forhand && bytt(forhand)}
                >
                  {visForhand && forhand ? t.mobil.spill(t.san(forhand)) : t.mobil.velgTrekk}
                </button>
              </>
            ) : visForhand && forhand ? (
              <button type="button" className="knapp hoved" onClick={() => bytt(forhand)}>
                {t.mobil.byttTil(t.san(forhand))}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="knapp"
                  disabled={!kanGaTilbake}
                  onClick={() => gaTilbake(tilbakepunkter[tilbakepunkter.length - 1])}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 14L4 9l5-5" />
                    <path d="M4 9h10.5a5.5 5.5 0 010 11H11" />
                  </svg>
                  {t.gaTilbake}
                </button>
                <button
                  type="button"
                  className="knapp"
                  disabled={!kanFaHjelp}
                  onClick={() => visHjelp(hjelpetrekk ? 'svar' : 'hint')}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                    <circle cx="12" cy="12" r="3.2" />
                  </svg>
                  {hjelpetrekk ? t.visSvaret : t.visHint}
                </button>
              </>
            )}
          </div>
        </section>

        {/* Arket med resten. Et trykk utenfor arket (på brettet over) lukker det. */}
        <dialog
          ref={arkRef}
          className="mobil-ark"
          aria-label={t.mobil.mer}
          onClose={() => setArk(null)}
          onClick={(e) => e.target === e.currentTarget && setArk(null)}
        >
          <div className="mobil-ark-inn">
            <button type="button" className="mobil-handtak" onClick={() => setArk(null)} aria-label={t.mobil.lukk} />
            <div className="mobil-faner" role="tablist">
              {fanene.map((f) => (
                <button key={f} type="button" role="tab" aria-selected={fane === f} onClick={() => setArk(f)}>
                  {t.mobil.faner[f]}
                </button>
              ))}
            </div>
            <div className="mobil-ark-innhold" role="tabpanel" onSubmit={() => setArk(null)}>
              {fane === 'fremdrift' && fremdriftKort}
              {fane === 'linjekart' && linjekartKort}
              {fane === 'trekk' && (
                <>
                  {skrivSkjema}
                  {trekklisteKort}
                </>
              )}
              {fane === 'forklaring' && forklaringKort}
            </div>
            <div className="mobil-ark-lenker">
              <Link to={tilListen} relative="path" className="knapp sekundar">
                {t.bytt}
              </Link>
              <Link to={INNSTILLINGER} className="knapp sekundar">
                {tekst.ramme.innstillinger}
              </Link>
            </div>
          </div>
        </dialog>
        {feiringer.length > 0 && (
          <Feiringskort feiring={feiringer[0]} flere={feiringer.length - 1} onLukk={lukkFeiring} />
        )}
      </div>
    );
  }

  return (
    <div className="okt">
      <div className="okt-topp">
        <div>
          <p className="stikk">
            {t.navn} · {t[farge]}
            {utgang.length > 0 && ` · ${t.egenUtgang}`}
          </p>
          <h1 className="tittel">{t.apningsnavn(data.navn)}</h1>
          {/* Varianten brettet står i nå. Linjen holdes også når navnet er det samme, så siden ikke hopper. */}
          <p className="navn-naa">
            {navn && navn.navn !== data.navn ? <Navn {...navn} /> : <span className="eco">{navn?.eco ?? data.eco}</span>}
          </p>
        </div>
        <Link to={tilListen} relative="path" className="knapp sekundar liten">
          {t.bytt}
        </Link>
      </div>

      <div
        className="okt-flate"
        ref={flateRef}
        style={flateTopp === null ? undefined : ({ '--brett-topp': `${flateTopp}px` } as CSSProperties)}
      >
        <div className={`okt-brett${visVurdering ? ' med-stolpe' : ''}`}>
          {visVurdering && (
            <Vurderingsstolpe
              vurdering={stolpe.vurdering}
              nederst={bruker}
              gammel={stolpe.gammel || stolpeFen !== visning.fen}
            />
          )}
          {belonninger && blink > 0 && <span key={blink} className="brett-blink" aria-hidden="true" />}
          <Brett
            fen={visning.fen}
            nederst={bruker}
            iTrekket={visning.iTrekket}
            lovlige={lovlige}
            sisteTrekk={visning.sisteTrekk}
            piler={piler}
            markerte={markerte}
            onTrekk={onTrekk}
            versjon={versjon}
          />
        </div>

        {/* Status og siste dom står rett ved brettet, så resultatet av trekket alltid er synlig. */}
        <section className="kort okt-status">
          {belonninger && (
            <div className="belonningsrad">
              <Rekkestripe status={rekken} />
              <Kombo antall={kombo} />
            </div>
          )}
          {belonninger && plettfri && <Konfetti antall={24} />}
          {belonninger && straffet > 0 && melding?.straffet && <Konfetti key={straffet} antall={24} />}
          <div className="okt-dom" role="status">
            {/*
              Dommen over brukerens siste trekk, samlet på ett sted: trekket med merket fra trekklisten,
              utfallet, hvorfor, og hva teorien heller sier. Den står til brukeren har spilt neste trekk.
            */}
            {domVisning}
            {fase === 'slutt' ? (
              <>
                <h2 className="liten-tittel">
                  {t.linjenFerdig}
                  {belonninger && plettfri && <span className="feilfri"> {b.feilfri}</span>}
                </h2>
                <p className="linjetall">{telte.length ? t.linjeTall(antallGodkjent, antallMedHjelp, antallFeil) : t.ingenTelte}</p>
                {snart.length > 0 && <p>{t.tilbakeSnart(snart)}</p>}
                {neste && (
                  <div className="neste-steg">
                    <Stegmaler neste={neste} grad={grad} belonninger={belonninger && !utgang.length} />
                    <p className="dempet">{t.hvaMangler[neste.mangler]}</p>
                  </div>
                )}
                <p className="dempet">{sluttGrunn === 'dybde' ? t.sluttDybde(linjensDybde, LINJE_KLART, DYBDE_STEG) : t.slutt}</p>
              </>
            ) : (
              // Hva brukeren skal gjøre nå. Trekket det skal svares på, står her i stedet for på en egen linje.
              // Etiketten vises bare når stillingen er en repetisjon.
              <p className="oppgave">
                {repeterer && (
                  <>
                    <span className="liten-tittel">{t.repeterer}</span>{' '}
                  </>
                )}
                {fase === 'din'
                  ? nyttForsok
                    ? t.provIgjen
                    : besvart.has(epd(pos))
                      ? t.provAnnet
                      : sisteTrekk && !domHer
                        ? t.dinTurEtter(sisteTrekk)
                        : t.dinTur(t[farge])
                  : fase === 'vurderer'
                    ? t.vurderer
                    : t.motstanderTenker}
              </p>
            )}
            {dypere && fase === 'din' && <p className="hjelptekst">{t.dypere(linjensDybde)}</p>}
            {hjelpTekst && <p className="hjelptekst">{hjelpTekst}</p>}
          </div>
          {(fase === 'slutt' || kanFaHjelp || tilbakepunkter.length > 0) && (
            <div className="knapperad">
              {fase === 'slutt' && (
                <button type="button" className="knapp" onClick={nyLinje} ref={nyLinjeKnapp}>
                  {t.nyLinje}
                </button>
              )}
              {kanFaHjelp && (
                <button
                  type="button"
                  className="knapp sekundar liten"
                  onClick={() => visHjelp(hjelpetrekk ? 'svar' : 'hint')}
                >
                  {hjelpetrekk ? t.visSvaret : t.visHint}
                </button>
              )}
              {tilbakepunkter.length > 0 && (
                <button
                  type="button"
                  className="knapp sekundar liten"
                  disabled={!kanGaTilbake}
                  onClick={() => gaTilbake(tilbakepunkter[tilbakepunkter.length - 1])}
                  title={t.gaTilbakeHjelp}
                >
                  {t.gaTilbake}
                </button>
              )}
            </div>
          )}
          {fase === 'slutt' && <p className="dempet hint">{t.nyLinjeHjelp}</p>}
        </section>

        <aside className="okt-panel">
          {/* Uten å dra brikker: trekket kan skrives, med norske eller engelske brikkebokstaver. Skrus på i innstillingene. */}
          {skrivSkjema}

          {/* Teorien i stillingen brukeren svarte i. Herfra kan brukeren gå videre med et annet trekk. */}
          {melding && visteAlternativer.length > 0 && (
            <section className="kort">
              {visteAlternativer.length > 0 && (
                <div>
                  <h2 className="liten-tittel">{alternativTittel}</h2>
                  <ul className="alternativer">
                    {visteAlternativer.map((a) => {
                      const merke =
                        melding.avvik && a.s === melding.trekk
                          ? t.avvik.dittTrekk
                          : melding.avvik && melding.avvik.slag !== 'utenfor' && melding.avvik.trekk.includes(a.s)
                            ? t.avvik.bedreMerke
                            : null;
                      const innhold = (
                        <>
                          <span className="alternativ-trekk">
                            <span className="notasjon">{t.san(a.s)}</span>
                            {merke && (
                              <span className={`trekkmerke${a.s === melding.trekk ? ' trekkmerke-ditt' : ''}`}>{merke}</span>
                            )}
                          </span>
                          {!utenTall && (
                            <>
                              <span className="stolpe" aria-hidden="true">
                                <span style={{ width: prosent(a.andel).replace(' ', '') }} />
                              </span>
                              <span className="dempet">{prosent(a.andel)}</span>
                            </>
                          )}
                          {navnEtter.has(a.s) && <span className="alternativ-navn">{t.apningsnavn(navnEtter.get(a.s)!)}</span>}
                        </>
                      );
                      return (
                        <li key={a.s} className={a.s === melding.trekk ? 'valgt' : undefined}>
                          {byttbar && a.s !== melding.trekk ? (
                            // Musen forhåndsviser ved å holde over, tastaturet ved fokus. På berøringsskjerm
                            // forhåndsviser første trykk, og et nytt trykk på samme trekk spiller det.
                            <button
                              type="button"
                              className="alternativ"
                              onPointerEnter={(e) => e.pointerType === 'mouse' && setForhand(a.s)}
                              onPointerLeave={(e) => e.pointerType === 'mouse' && setForhand((f) => (f === a.s ? null : f))}
                              onFocus={() => peker.current === 'tastatur' && setForhand(a.s)}
                              onBlur={() => setForhand((f) => (f === a.s ? null : f))}
                              onClick={() => {
                                if (peker.current === 'beroring' && forhand !== a.s) return setForhand(a.s);
                                bytt(a.s);
                              }}
                            >
                              {innhold}
                              {forhand === a.s && utenHover && (
                                <span className="alternativ-navn trykk-igjen">{t.trykkIgjen}</span>
                              )}
                            </button>
                          ) : (
                            innhold
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {byttbar && <p className="dempet hint">{utenHover ? t.velgTeoriBeroring : t.velgTeori}</p>}
                </div>
              )}
            </section>
          )}

          {forklaringKort}

          {trekklisteKort}

          {fremdriftKort}

          {linjekartKort}
        </aside>
      </div>
      {feiringer.length > 0 && (
        <Feiringskort feiring={feiringer[0]} flere={feiringer.length - 1} onLukk={lukkFeiring} />
      )}
    </div>
  );
}

/** En bonde i brikkefargen, tegnet som i et diagram: den hvite med strek rundt, den sorte fylt. */
function Bonde({ farge }: { farge: 'hvit' | 'sort' }) {
  return (
    <svg className={`bonde ${farge}`} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="12" cy="6.5" r="3.3" />
      <path d="M9.4 10.6h5.2l-.9 1.3c1 1.7 1.7 3.7 2 5.7H8.3c.3-2 1-4 2-5.7z" />
      <rect x="5.8" y="17.6" width="12.4" height="3.6" rx="1.2" />
    </svg>
  );
}

/** En prosentmåler med en kort, synlig forklaring under. `krav`: et merke der neste steg krever at måleren står. */
function Maler({ navn, hjelp, verdi, krav }: { navn: string; hjelp: string; verdi: number; krav?: number }) {
  const id = useId();
  return (
    <div className="maler">
      <div className="maler-topp">
        <span>{navn}</span>
        <span className="notasjon">{prosent(verdi)}</span>
      </div>
      <div
        className="stolpe"
        role="meter"
        aria-label={navn}
        aria-describedby={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(verdi * 100)}
      >
        <span style={{ width: `${verdi * 100}%` }} />
        {krav !== undefined && <span className="stolpe-krav" style={{ left: `${krav * 100}%` }} />}
      </div>
      <p className="dempet maler-hjelp" id={id}>
        {hjelp}
      </p>
    </div>
  );
}
