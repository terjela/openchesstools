import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useParams, useSearchParams } from 'react-router-dom';
import { chessgroundDests } from 'chessops/compat';
import { makeFen } from 'chessops/fen';
import { makeSan, parseSan } from 'chessops/san';
import { makeSquare, parseSquare, parseUci } from 'chessops/util';
import { Brett } from '../../brett/Brett';
import { prosent, tekst } from '../../tekst';
import { alleSvar, hentValg, lagreSvar, lagreValg } from './lager';
import {
  type Apning,
  type Apningsinfo,
  type Apningsregister,
  type Farge,
  type Forslag,
  type Motortrekk,
  type Navneliste,
  type Stillingslager,
  type Svar,
  type Utfall,
  OPPLASING,
  apningsnavn,
  epd,
  bedreTeori,
  erGodkjent,
  forfalte,
  forslag,
  fremdrift,
  mottrekk,
  motstanderensTrekk,
  navnI,
  norskSan,
  nyttNavn,
  opplasingstrinn,
  lagApning,
  lagApningsregister,
  pakkUt,
  plasser,
  rekke,
  rensSan,
  repetisjoner,
  spill,
  teori,
  velgMottrekk,
  vurderTrekk,
} from './logikk';
import { analyser, vurderStilling } from './motor';
import './apningstrener.css';

const t = tekst.apningstrener;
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
const hentLager = () =>
  (lageret ??= hentJson<Stillingslager>('stillinger.json').catch((e) => {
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

/** Åpningsnavnet med ECO-koden foran. */
function Navn({ eco, navn }: { eco: string; navn: string }) {
  return (
    <>
      <span className="eco">{eco}</span> {navn}
    </>
  );
}

/** Rammen gir treneren profilen, og bygger den på nytt når brukeren bytter profil. */
export default function Apningstrener({ profil }: { profil: string }) {
  return (
    <Routes>
      <Route index element={<Velg profil={profil} />} />
      <Route path=":id/:farge" element={<Okt profil={profil} />} />
    </Routes>
  );
}

// ------------------------------------------------------------------ velg åpning

function Velg({ profil }: { profil: string }) {
  const [oversikt, setOversikt] = useState<Oversikt | null | 'mangler'>(null);
  const [svar, setSvar] = useState<Svar[]>([]);
  const [valg, setValg] = useState(() => hentValg(profil));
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
    alleSvar(profil).then(setSvar);
  }, [profil]);

  // Stillingene trengs bare for å se om en oppsatt stilling har nok partier, så de hentes først da.
  const harOppsatt = oppsatt.length > 0;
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
    lagreValg(profil, nytt);
  };

  const pagaende = useMemo(() => {
    const rep = repetisjoner(svar);
    const sett = new Map<string, { apning: string; farge: Farge; forfalt: number }>();
    for (const s of svar) {
      const n = `${s.apning}/${s.farge}`;
      if (!sett.has(n)) sett.set(n, { apning: s.apning, farge: s.farge, forfalt: forfalte(rep, s.apning, s.farge, Date.now()).length });
    }
    return [...sett.values()];
  }, [svar]);

  if (oversikt === null) return null;
  if (oversikt === 'mangler') return <p className="smal">{t.manglerData}</p>;

  const navn = (id: string) => oversikt.apninger.find((a) => a.id === id)?.navn ?? id;
  const ord = sok.toLowerCase().trim();
  // Med en oppsatt stilling vises bare åpningene som går gjennom den.
  const utvalg = harOppsatt && register ? register.gjennom(epd(spill(oppsatt))) : oversikt.apninger;
  const treff = utvalg.filter((a) => !ord || `${a.navn} ${a.eco}`.toLowerCase().includes(ord));
  const VIS = 60;

  return (
    <div className="velg">
      <div>
        <p className="stikk">{tekst.hjem.verktoy}</p>
        <h1 className="tittel">{t.navn}</h1>
      </div>

      {pagaende.length > 0 && (
        <section>
          <h2 className="seksjonstittel">{t.pagaende}</h2>
          <div className="kortnett">
            {pagaende.map((p) => (
              <Link key={`${p.apning}/${p.farge}`} to={`${p.apning}/${p.farge}`} className="kort verktoykort">
                <h3>{navn(p.apning)}</h3>
                <p>
                  {t[p.farge]} · {t.tilRepetisjon(p.forfalt)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="velg-skjema">
        <h2 className="seksjonstittel">{t.velgApning}</h2>
        <div className="valgrad">
          <fieldset className="veksler">
            <legend>{t.farge}</legend>
            {(['hvit', 'sort'] as const).map((f) => (
              <label key={f}>
                <input type="radio" name="farge" checked={valg.farge === f} onChange={() => velg({ farge: f })} />
                <span>{t[f]}</span>
              </label>
            ))}
          </fieldset>
          <label className="felt">
            <span>{t.niva}</span>
            <select value={valg.niva} onChange={(e) => velg({ niva: Number(e.target.value) })}>
              {t.nivaer(oversikt.nivagrenser).map((n, i) => (
                <option key={n} value={i}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="felt bred">
            <span>{t.sok}</span>
            <input type="search" value={sok} onChange={(e) => setSok(e.target.value)} />
          </label>
        </div>

        {register && (
          <Oppsett
            trekk={oppsatt}
            settOpp={settOpp}
            register={register}
            navneliste={navneliste}
            lager={lager}
            farge={valg.farge}
            niva={valg.niva}
          />
        )}

        {harOppsatt && <h3 className="liten-tittel">{t.videreHerfra}</h3>}
        {treff.length > 0 && (
          <ul className="apningsliste">
            {treff.slice(0, VIS).map((a) => (
              <li key={a.id}>
                <Link to={`${a.id}/${valg.farge}`}>
                  <span className="apningsnavn">{a.navn}</span>
                  <span className="notasjon">{a.start.map(norskSan).join(' ')}</span>
                  <span className="dempet">{t.partier(a.partier)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {treff.length === 0 && <p className="dempet">{harOppsatt && !ord ? t.ingenVidere : t.ingenTreff}</p>}
        {treff.length > VIS && <p className="dempet">{t.viserForste(VIS)}</p>}
        <p className="dempet">{t.kilde(oversikt.kilde)}</p>
      </section>
    </div>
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
  niva,
}: {
  trekk: string[];
  settOpp: (trekk: string[]) => void;
  register: Apningsregister;
  navneliste: Navneliste;
  lager: Stillingslager | null;
  farge: Farge;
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
  const data = lager?.stillinger[epd(pos)];
  const stilling = data ? pakkUt(data) : undefined;
  const forSjelden =
    lager !== null && (!stilling || (pos.turn !== bruker && motstanderensTrekk(stilling, niva).length === 0));

  const adresse = plassering
    ? `${plassering.apning.id}/${farge}${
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
        <h3 className="liten-tittel">{t.settOpp}</h3>
        {!trekk.length ? (
          <p className="dempet">{t.settOppHjelp}</p>
        ) : (
          <>
            <p className="oppsett-navn">
              {navn ? <Navn {...navn} /> : plassering ? plassering.apning.navn : t.ingenApning}
            </p>
            {/* Varianten har ofte for få partier til å være en åpning man kan trene i. Da sies det
                hvilken åpning økten hører til. */}
            {plassering && navn && navn.navn !== plassering.apning.navn ? (
              <p className="dempet">{t.trenesSom(plassering.apning.navn, plassering.fra.length)}</p>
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
                    {norskSan(san)}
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
};
type Forklaring = { tekst: string; url: string };

function Okt({ profil }: { profil: string }) {
  const { id = '', farge: fargeParam } = useParams();
  const farge: Farge = fargeParam === 'sort' ? 'sort' : 'hvit';
  const bruker = farge === 'hvit' ? 'white' : 'black';
  const [niva] = useState(() => hentValg(profil).niva);
  // Trekkene fra åpningens startstilling til en utgangsstilling brukeren har satt opp selv.
  const [params] = useSearchParams();
  const fraParam = params.get('fra') ?? '';

  const [apning, setApning] = useState<Apning | null | 'mangler'>(null);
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
  const [versjon, setVersjon] = useState(0);
  const startet = useRef(false);

  useEffect(() => {
    startet.current = false;
    setApning(null);
    Promise.all([hentOversikt(), hentLager()])
      .then(([oversikt, lager]) => {
        const info = oversikt.apninger.find((a) => a.id === id);
        setApning(info ? lagApning(info, lager) : 'mangler');
      })
      .catch(() => setApning('mangler'));
    alleSvar(profil).then(setSvar);
  }, [id, profil]);
  useEffect(() => {
    hentNavn().then(setNavneliste);
  }, []);

  const data = apning && apning !== 'mangler' ? apning : null;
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
  const rep = useMemo(() => repetisjoner(svar ?? []), [svar]);
  const trinn = useMemo(
    () => (fraUtgang ? opplasingstrinn(fraUtgang, farge, niva, rep) : 0),
    [fraUtgang, farge, niva, rep],
  );
  const status = useMemo(
    () => (fraUtgang ? fremdrift(fraUtgang, farge, niva, trinn, rep) : null),
    [fraUtgang, farge, niva, trinn, rep],
  );
  const pos = useMemo(() => (data ? spill([...data.start, ...sti]) : null), [data, sti]);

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
    setSti(forfalt ? forfalt.siste.sti : utgang);
    setRepeterer(Boolean(forfalt));
    setMelding(null);
    setForklaring(null);
    setNyttForsok(false);
    setForsok(null);
    setForhand(null);
    setFase('motstander');
    setVersjon((v) => v + 1);
  }, [data, rep, farge, utgang]);

  useEffect(() => {
    if (data && svar && !startet.current) {
      startet.current = true;
      nyLinje();
    }
  }, [data, svar, nyLinje]);

  // Systemet trekker for motstanderen til det er brukerens tur eller linjen er slutt.
  useEffect(() => {
    if (fase !== 'motstander' || !data || !pos || !startet.current) return;
    // På brukerens tur slutter linjen aldri: teorien eller Stockfish kan alltid vurdere trekket.
    if (pos.turn === bruker) return setFase('din');
    // Motstanderen følger nivået, eller teorien når nivået ikke har statistikk. Uten noen av delene er linjen slutt.
    const stilling = data.stilling(epd(pos));
    const kandidater = stilling ? mottrekk(stilling, niva, trinn) : [];
    if (!kandidater.length) return setFase('slutt');
    const venter = setTimeout(() => setSti((s) => [...s, velgMottrekk(kandidater).s]), 500);
    return () => clearTimeout(venter);
    // trinn er med vilje ikke en avhengighet: opplåsing skal ikke avbryte et trekk som er underveis
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, data, pos, bruker, niva]);

  // Stockfish begynner på stillingen så snart det er brukerens tur, så vurderingen er klar når trekket kommer.
  useEffect(() => {
    if (fase === 'din' && pos) analyser(makeFen(pos.toSetup())).catch(() => undefined);
  }, [fase, pos]);

  const onTrekk = async (fra: string, til: string) => {
    if (fase !== 'din' || !data || !pos || !svar) return;
    const stilling = data.stilling(epd(pos));
    const brikke = pos.board.get(parseSquare(fra)!);
    const forvandling = brikke?.role === 'pawn' && /[18]$/.test(til) ? ('queen' as const) : undefined;
    const trekk = { from: parseSquare(fra)!, to: parseSquare(til)!, promotion: forvandling };
    const san = rensSan(makeSan(pos, trekk));
    const etter = pos.clone();
    etter.play(trekk);

    setFase('vurderer');
    setForhand(null);
    setForsok(san);
    // Tapet mot det beste trekket. Er trekket ikke blant de beste Stockfish fant, trengs ett søk til.
    let tap: number | null = null;
    let motor: Motortrekk[] | null = null;
    try {
      const analyse = await analyser(makeFen(pos.toSetup()));
      const beste = analyse[0]?.cp ?? 0;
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

    // Bare første forsøk i en stilling teller, og et trekk uten vurdering lagres ikke.
    if (utfall && !nyttForsok) {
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
      };
      await lagreSvar(profil, nytt);
      setSvar([...svar, nytt]);
    }

    const teorien = teori(stilling);
    const funnet = teorien?.find((a) => a.trekk.s === san);
    const iData = stilling?.m.find((m) => m.s === san);
    const vist = norskSan(san);
    const bedre = utfall === 'riktig' ? bedreTeori(stilling, san, tap, motor) : [];
    // Hvordan trekket scorer på nivåene. Dypt i teorien er det for få partier til å si noe.
    const partier = iData ? iData.r.reduce((a, b) => a + b, 0) : 0;
    const iPraksis =
      iData && partier >= 20 ? ((farge === 'hvit' ? iData.r[0] : iData.r[2]) + iData.r[1] / 2) / partier : null;
    setMelding({
      utfall: utfall ?? 'ukjent',
      trekk: san,
      stiFor: sti,
      utenTeori: !teorien,
      // Et annet teoritrekk kan velges når brukerens trekk ikke er teori, er tvilsomt, eller er
      // teori, men Stockfish mener et annet teoritrekk er klart bedre.
      kanBytte:
        (utfall === 'utenfor' && Boolean(teorien)) || utfall === 'tvilsomt' || (utfall === 'riktig' && bedre.length > 0),
      alternativer: forslag(stilling, niva, motor),
      tekst: {
        riktig: bedre.length
          ? `${t.riktig(vist, funnet?.andel ?? 0)} ${t.bedreTeori(bedre.map(norskSan))}`
          : t.riktig(vist, funnet?.andel ?? 0),
        tvilsomt: t.tvilsomt(vist, funnet?.andel ?? 0, tap ?? 0, iPraksis),
        utenfor: teorien ? t.utenfor(vist) : t.utenforUtenTeori(vist),
        feil: t.feil(vist),
        ukjent: t.ikkeVurdert(vist),
      }[utfall ?? 'ukjent'],
    });
    const nyForklaring = data.tekst(epd(etter)) ?? data.tekst(epd(pos));
    if (nyForklaring) setForklaring(nyForklaring);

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
    setMelding({ ...melding, utfall: 'byttet', trekk: san, tekst: t.byttet(norskSan(san)), kanBytte: false });
    const nyForklaring = data.tekst(epd(spill([san], for_))) ?? data.tekst(epd(for_));
    if (nyForklaring) setForklaring(nyForklaring);
    setSti([...melding.stiFor, san]);
    setFase('motstander');
    await lagreSvar(profil, nytt);
    setSvar((s) => [...(s ?? []), nytt]);
  };

  const byttbar = fase !== 'vurderer' && Boolean(melding?.kanBytte);
  const visForhand = byttbar && forhand !== null && melding !== null;

  const lovlige = useMemo(
    () => (pos && fase === 'din' && !visForhand ? chessgroundDests(pos) : undefined),
    [pos, fase, visForhand],
  );
  // Trekkene som står på brettet: linjen, trekket som vurderes, eller teoritrekket brukeren holder over.
  const alle = useMemo(
    () =>
      !data
        ? []
        : visForhand && melding && forhand
          ? [...data.start, ...melding.stiFor, forhand]
          : [...data.start, ...sti, ...(forsok ? [forsok] : [])],
    [data, sti, forsok, visForhand, melding, forhand],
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
  // Pilene er tydeligere jo oftere trekket spilles, målt mot det vanligste, så et trekk som spilles
  // langt oftere enn de andre skiller seg ut. Uten andeler å gå etter (forslag fra Stockfish dypt i
  // teorien) blir alle pilene like.
  const piler = useMemo(() => {
    if (melding?.utfall !== 'feil' || !pos) return undefined;
    const storst = Math.max(0, ...melding.alternativer.map((a) => a.andel));
    return melding.alternativer.slice(0, 3).flatMap((a) => {
      const m = parseSan(pos, a.s);
      if (!m || !('from' in m)) return [];
      return [{ fra: makeSquare(m.from), til: makeSquare(m.to), styrke: storst > 0 ? a.andel / storst : undefined }];
    });
  }, [melding, pos]);

  if (apning === 'mangler') return <p className="smal">{t.manglerData}</p>;
  if (!data || !pos || !visning || !status || !svar) return <p className="smal">{t.laster}</p>;

  const trekkliste = [...data.start, ...sti];
  const gitte = data.start.length + utgang.length;
  // Dypt i teorien har ingen på nivåene vært, så forslagene fra Stockfish har ingen andel å vise.
  const utenTall = Boolean(melding?.utenTeori && melding.alternativer.every((a) => a.andel === 0));

  return (
    <div className="okt">
      <div className="okt-topp">
        <div>
          <p className="stikk">
            {t.navn} · {t[farge]}
            {utgang.length > 0 && ` · ${t.egenUtgang}`}
          </p>
          <h1 className="tittel">{data.navn}</h1>
          {/* Varianten brettet står i nå. Linjen holdes også når navnet er det samme, så siden ikke hopper. */}
          <p className="navn-naa">
            {navn && navn.navn !== data.navn ? <Navn {...navn} /> : <span className="eco">{navn?.eco ?? data.eco}</span>}
          </p>
        </div>
        <Link
          to={{
            pathname: '../..',
            search: utgang.length ? `?${new URLSearchParams({ trekk: [...data.start, ...utgang].join(' ') })}` : '',
          }}
          relative="path"
          className="knapp sekundar liten"
        >
          {t.bytt}
        </Link>
      </div>

      <div className="okt-flate">
        <div className="okt-brett">
          <Brett
            fen={visning.fen}
            nederst={bruker}
            iTrekket={visning.iTrekket}
            lovlige={lovlige}
            sisteTrekk={visning.sisteTrekk}
            piler={piler}
            onTrekk={onTrekk}
            versjon={versjon}
          />
        </div>

        <aside className="okt-panel">
          <section className="kort">
            {fase === 'slutt' ? (
              <>
                <p>{t.slutt}</p>
                <button type="button" className="knapp" onClick={nyLinje}>
                  {t.nyLinje}
                </button>
              </>
            ) : (
              <>
                <p className="liten-tittel">{repeterer ? t.repeterer : t.oppgave}</p>
                <p className="oppgave">
                  {fase === 'din'
                    ? nyttForsok
                      ? t.provIgjen
                      : t.dinTur(t[farge])
                    : fase === 'vurderer'
                      ? t.vurderer
                      : t.motstanderTenker}
                </p>
              </>
            )}
          </section>

          {melding && (
            <section className="kort" aria-live="polite">
              <p className={`utfall utfall-${melding.utfall}`}>{t.utfall[melding.utfall]}</p>
              <p>{melding.tekst}</p>
              {melding.alternativer.length > 0 && (
                <div>
                  <h2 className="liten-tittel">
                    {!melding.utenTeori ? t.teoriHer : utenTall ? t.godeStockfish : t.godeHer}
                  </h2>
                  <ul className="alternativer">
                    {melding.alternativer.map((a) => {
                      const innhold = (
                        <>
                          <span className="notasjon">{norskSan(a.s)}</span>
                          {!utenTall && (
                            <>
                              <span className="stolpe" aria-hidden="true">
                                <span style={{ width: prosent(a.andel).replace(' ', '') }} />
                              </span>
                              <span className="dempet">{prosent(a.andel)}</span>
                            </>
                          )}
                          {navnEtter.has(a.s) && <span className="alternativ-navn">{navnEtter.get(a.s)}</span>}
                        </>
                      );
                      return (
                        <li key={a.s} className={a.s === melding.trekk ? 'valgt' : undefined}>
                          {byttbar && a.s !== melding.trekk ? (
                            <button
                              type="button"
                              className="alternativ"
                              onMouseEnter={() => setForhand(a.s)}
                              onMouseLeave={() => setForhand(null)}
                              onFocus={() => setForhand(a.s)}
                              onBlur={() => setForhand(null)}
                              onClick={() => bytt(a.s)}
                            >
                              {innhold}
                            </button>
                          ) : (
                            innhold
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {byttbar && <p className="dempet hint">{t.velgTeori}</p>}
                </div>
              )}
            </section>
          )}

          {forklaring && (
            <section className="kort">
              <h2 className="liten-tittel">{t.forklaring}</h2>
              <p className="forklaring" lang="en">
                {forklaring.tekst}
              </p>
              <a href={forklaring.url} target="_blank" rel="noreferrer" className="dempet">
                {t.kildeWikibooks}
              </a>
            </section>
          )}

          <section className="kort">
            <h2 className="liten-tittel">{t.trekk}</h2>
            <ol className="trekkliste notasjon">
              {Array.from({ length: Math.ceil(trekkliste.length / 2) }, (_, i) => (
                <li key={i}>
                  <span className="dempet">{i + 1}.</span>
                  <span className={i * 2 < gitte ? 'gitt' : undefined}>{norskSan(trekkliste[i * 2])}</span>
                  <span className={i * 2 + 1 < gitte ? 'gitt' : undefined}>
                    {trekkliste[i * 2 + 1] ? norskSan(trekkliste[i * 2 + 1]) : ''}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="kort">
            <Maler navn={t.dekning} hjelp={t.dekningHjelp} verdi={status.dekning} />
            <Maler navn={t.mestring} hjelp={t.mestringHjelp} verdi={status.mestring} />
            <p className="dempet" title={t.opplasingHjelp}>
              {t.opplasing(trinn, OPPLASING.length)} · {t.rekke(rekke(svar, Date.now()))}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Maler({ navn, hjelp, verdi }: { navn: string; hjelp: string; verdi: number }) {
  return (
    <div className="maler" title={hjelp}>
      <div className="maler-topp">
        <span>{navn}</span>
        <span className="notasjon">{prosent(verdi)}</span>
      </div>
      <div className="stolpe" role="meter" aria-label={navn} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(verdi * 100)}>
        <span style={{ width: `${verdi * 100}%` }} />
      </div>
    </div>
  );
}
