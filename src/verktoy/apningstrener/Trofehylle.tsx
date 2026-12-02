// Trofé-hylla: rekken, de felles trofeene og stigen i hver åpning, på en egen side.
// Reglene ligger i trofeer.ts; tegningene i Belonninger.tsx.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { tekst } from '../../tekst';
import { useTittel } from '../../ramme/tittel';
import { type Stigestatus, alleSvar, alleTrofeer, hentStiger, hentValg, lagreStiger, lagreTrofeer, stigemerke, synkroniser } from './lager';
import {
  type Apningsinfo,
  type Farge,
  type Forklaringstekst,
  type Stillingslager,
  type Svar,
  lagApning,
  milepaeler,
  nesteSteg,
  rekkestatus,
  repetisjoner,
} from './logikk';
import { ALLE_FUNN, BILDEKRAV, bildeFor, bildestillinger, bildetittel, bildetrofe, fraBilder, type Stige, type Trofe, FIGURER, apningstrofe, fraMilepaeler, fellesPaHylla, fraSvar, gradFor, nye, stiger } from './trofeer';
import { Brikkefigur, Rekkestripe, Trofemerke, hentBilder, trofetekst, useTrofebilde } from './Belonninger';
import { Stegmaler } from './Stegmaler';
import { hentStillingslager } from './stillingslager';
import './trofehylle.css';

const t = tekst.apningstrener.belonninger;
const DATA = `${import.meta.env.BASE_URL}data`;

// Listen og stillingene hentes én gang per sidevisning av appen, som i Apningstrener.tsx (ADR 0006).
// Mislykkes en henting, glemmes den, så neste besøk prøver igjen.
const hentJson = <T,>(sti: string) =>
  fetch(`${DATA}/${sti}`).then((r) => {
    if (!r.ok) throw new Error(`${sti}: ${r.status}`);
    return r.json() as Promise<T>;
  });
let apningene: Promise<Apningsinfo[]> | null = null;
const hentApninger = () =>
  (apningene ??= hentJson<{ apninger: Apningsinfo[] }>('apninger.json')
    .then((d) => d.apninger)
    .catch((e) => {
      apningene = null;
      throw e;
    }));
let lageret: Promise<Stillingslager> | null = null;
const hentLager = () =>
  (lageret ??= hentJson<Record<string, Forklaringstekst>>('tekster.json')
    .then((tekster) => hentStillingslager(`${DATA}/stillinger.bin`, tekster))
    .catch((e) => {
      lageret = null;
      throw e;
    }));

/** Gir nettleseren pusterom mellom tunge utregninger, så siden kan brukes mens de går. */
const pust = () => new Promise<void>((ok) => setTimeout(ok));

/**
 * Id-en til trofeet som viser stigen: det høyeste steget. Blant trofeene med stigens høyeste grad
 * vinner det sist vunne; vunnet samtidig, det lengst opp på stigen.
 */
function toppen(stige: Stige, trofeer: Trofe[]): string {
  const plass = (steg: string) => (steg === 'ferdig' ? Infinity : steg === 'k' ? 0 : Number(steg.slice(1)));
  let best: { id: string; tid: number; plass: number } | null = null;
  for (const tr of trofeer) {
    const a = apningstrofe(tr.id);
    if (!a || a.apning !== stige.apning || a.farge !== stige.farge || gradFor(a.steg) !== stige.grad) continue;
    const p = plass(a.steg);
    if (!best || tr.tid > best.tid || (tr.tid === best.tid && p > best.plass)) best = { id: tr.id, tid: tr.tid, plass: p };
  }
  return best?.id ?? `apning:${stige.farge}:ferdig:${stige.apning}`;
}

/** Et trofé slik det vises på hylla og når det åpnes. `status`: det som står under når det ikke er vunnet. */
type Visning = { id: string; navn: string; krav: string; tid?: number; status: string; storrelse: number };

/** Et trofé i nettet på hylla. Det er en knapp som åpner trofeet stort. */
function Trofekort({ v, onApne }: { v: Visning; onApne: (v: Visning) => void }) {
  const last = v.tid === undefined;
  return (
    <li className={`trofe${last ? ' last' : ''}`}>
      <button type="button" className="trofe-knapp" onClick={() => onApne(v)} aria-haspopup="dialog">
        <Trofemerke id={v.id} storrelse={v.storrelse} last={last} />
        <span className="trofe-navn">{v.navn}</span>
        {last ? (
          <span className="dempet">
            <span className="kun-skjermleser">{t.ikkeVunnet}. </span>
            {v.status}
          </span>
        ) : (
          <span className="dempet">
            <span className="kun-skjermleser">{t.vunnet} </span>
            {t.dato(v.tid!)}
          </span>
        )}
      </button>
    </li>
  );
}

/**
 * Et åpnet trofé: bildet stort, hva som skal til, og når det ble vunnet. Lukkes med knappen, Escape
 * eller klikk utenfor. Bildet vises ikke før trofeet er vunnet, som på hylla.
 */
function Trofevisning({ v, onLukk }: { v: Visning; onLukk: () => void }) {
  const vindu = useRef<HTMLDialogElement>(null);
  const last = v.tid === undefined;
  const foto = useTrofebilde(v.id);
  useEffect(() => {
    const d = vindu.current;
    if (d && !d.open) d.showModal();
  }, []);
  const lukk = () => vindu.current?.close();
  return (
    <dialog
      ref={vindu}
      className="trofevisning"
      aria-labelledby="trofevisning-navn"
      onClose={onLukk}
      onClick={(e) => e.target === e.currentTarget && lukk()}
    >
      <div className="trofevisning-bilde">
        {foto && !last ? (
          <img className="trofevisning-foto" src={foto} alt="" width={320} height={320} />
        ) : (
          <Trofemerke id={v.id} storrelse={200} last={last} />
        )}
      </div>
      <h2 id="trofevisning-navn" className="trofevisning-navn">
        {v.navn}
      </h2>
      <p className="dempet">{v.krav}</p>
      <p className="trofevisning-status">
        {last ? (v.status === v.krav ? t.ikkeVunnet : `${t.ikkeVunnet} · ${v.status}`) : t.dato(v.tid!)}
      </p>
      <button type="button" className="knapp" onClick={lukk} autoFocus>
        {t.lukk}
      </button>
    </dialog>
  );
}

export default function Trofehylle() {
  useTittel(t.trofeer, tekst.apningstrener.navn);
  const [svar, setSvar] = useState<Svar[] | null>(null);
  const [trofeer, setTrofeer] = useState<Trofe[]>([]);
  const [apninger, setApninger] = useState<Apningsinfo[]>([]);
  const [bildene, setBildene] = useState<ReadonlySet<string>>(new Set());
  const [stigestatus, setStigestatus] = useState(() => hentStiger());

  useEffect(() => {
    let avbrutt = false;
    hentApninger().then(
      (a) => !avbrutt && setApninger(a),
      () => undefined,
    );
    hentBilder().then((b) => !avbrutt && setBildene(b));

    const last = async () => {
      let alle: Svar[] = [];
      let har: Trofe[] = [];
      try {
        [alle, har] = await Promise.all([alleSvar(), alleTrofeer()]);
      } catch {
        // Uten databasen er hylla tom, men siden vises.
      }
      if (avbrutt) return;
      setSvar(alle);
      setTrofeer(har);
      const vunnet = new Set(har.map((x) => x.id));

      // Etterutdeling i det stille: trofeer brukeren alt har fortjent, uten feiring.
      const del = async (fortjent: string[]) => {
        const nyeTrofeer = nye(vunnet, fortjent, Date.now());
        if (!nyeTrofeer.length) return;
        await lagreTrofeer(nyeTrofeer);
        nyeTrofeer.forEach((x) => vunnet.add(x.id));
        const oppdatert = await alleTrofeer();
        if (!avbrutt) setTrofeer(oppdatert);
      };
      try {
        await del(fraSvar(alle, Date.now()));
      } catch {
        // Kan ikke trofeene lagres, vises de som var der.
      }
      if (!alle.length) return;

      // Åpningsbildene trenger bare navnene på åpningene og listen over bilder.
      try {
        const [info, bilder] = await Promise.all([hentApninger(), hentBilder()]);
        const navnFor = new Map(info.map((a) => [a.id, a.navn]));
        await del(fraBilder(alle, (id) => navnFor.get(id), bilder));
      } catch {
        // Som over.
      }

      // Stigene i åpningene krever stillingslageret (16 MB), så de deles ut i bakgrunnen.
      let info: Apningsinfo[];
      let lager: Stillingslager;
      try {
        [info, lager] = await Promise.all([hentApninger(), hentLager()]);
      } catch {
        return;
      }
      if (avbrutt) return;
      const etterId = new Map(info.map((a) => [a.id, a]));
      const par = new Map<string, { apning: Apningsinfo; farge: Farge }>();
      for (const s of alle) {
        const a = etterId.get(s.apning);
        if (a) par.set(`${s.farge} ${s.apning}`, { apning: a, farge: s.farge });
      }
      const rep = repetisjoner(alle);
      const { niva } = hentValg();
      const merker = { hvit: stigemerke(alle, 'hvit', niva), sort: stigemerke(alle, 'sort', niva) };
      const fortjent: string[] = [];
      const utregnet: Record<string, Stigestatus> = {};
      for (const { apning, farge } of par.values()) {
        await pust();
        if (avbrutt) return;
        const m = milepaeler(lagApning(apning, lager), farge, niva, rep);
        fortjent.push(...fraMilepaeler(apning.id, farge, m));
        utregnet[`${apning.id}/${farge}`] = { ...m, merke: merker[farge] };
      }
      lagreStiger(utregnet);
      setStigestatus(hentStiger());
      try {
        await del(fortjent);
      } catch {
        // Som over.
      }
    };
    // Det som ligger her, vises med en gang. Er fremdriften koblet til en konto, hentes det på nytt når kopien
    // er byttet ut med det kontoen har (ADR 0010).
    void last()
      .then(() => synkroniser())
      .then((byttet) => {
        if (byttet && !avbrutt) return last();
      });

    return () => {
      avbrutt = true;
    };
  }, []);

  // Rekken regnes fra da siden ble åpnet; den endrer seg ikke mens hylla står åpen.
  const [na] = useState(() => Date.now());
  const status = useMemo(() => rekkestatus(svar ?? [], na), [svar, na]);
  const vunne = useMemo(() => new Map(trofeer.map((x) => [x.id, x.tid])), [trofeer]);
  const stigene = useMemo(() => stiger(trofeer), [trofeer]);
  // Åpningene brukeren trener, fra første svar, med stigen om den er begynt. Sist brukt først.
  const apningene = useMemo(() => {
    const per = new Map<string, { apning: string; farge: Farge; sist: number; stige?: Stige }>();
    const hent = (apning: string, farge: Farge) => {
      const n = `${apning}/${farge}`;
      const x = per.get(n) ?? { apning, farge, sist: 0 };
      per.set(n, x);
      return x;
    };
    for (const s of svar ?? []) {
      const x = hent(s.apning, s.farge);
      x.sist = Math.max(x.sist, s.tid);
    }
    // Et trofé mistes aldri, så en stige står også om svarene i åpningen er slettet.
    for (const st of stigene) {
      const x = hent(st.apning, st.farge);
      x.stige = st;
      x.sist = Math.max(x.sist, st.sist);
    }
    return [...per.entries()].sort((a, b) => b[1].sist - a[1].sist);
  }, [svar, stigene]);
  const navn = useMemo(() => new Map(apninger.map((a) => [a.id, a.navn])), [apninger]);
  const felles = fellesPaHylla((id) => vunne.has(id));
  const antallFelles = felles.filter((id) => vunne.has(id)).length;
  const [apnet, setApnet] = useState<Visning | null>(null);
  // Åpningsbildene som finnes, de mest spilte først, med hvor langt brukeren har kommet mot hvert.
  const apningsbilder = useMemo(() => {
    const per = new Map<string, { bilde: string; tittel: string; partier: number }>();
    for (const a of apninger) {
      const bilde = bildeFor(a.navn);
      if (!bildene.has(bilde)) continue;
      const b = per.get(bilde) ?? { bilde, tittel: bildetittel(a.navn), partier: 0 };
      b.partier += a.partier;
      per.set(bilde, b);
    }
    const antall = bildestillinger(svar ?? [], (id) => navn.get(id));
    return [...per.values()]
      .sort((a, b) => b.partier - a.partier)
      .map((b) => ({ ...b, sitter: antall.get(b.bilde) ?? 0, tid: vunne.get(bildetrofe(b.bilde)) }));
  }, [apninger, bildene, svar, navn, vunne]);

  return (
    <div className="velg trofehylle belonning">
      <div className="hylle-topp">
        <div>
          <p className="stikk">{tekst.apningstrener.navn}</p>
          <h1 className="tittel">{t.trofeer}</h1>
        </div>
        <Link to=".." relative="path" className="knapp sekundar liten">
          <span aria-hidden="true">←</span> {t.tilbake}
        </Link>
      </div>

      {svar && (
        <>
          <section aria-labelledby="hylle-rekke">
            <h2 id="hylle-rekke" className="seksjonstittel">
              {t.hylleRekke}
            </h2>
            <div className="kort hylle-rekke">
              <Rekkestripe status={status} stor />
              <p className="dempet">
                {t.lengst(status.lengst)} · {t.fridager(status.fridager)}
              </p>
              <ol className="figurstige" aria-label={t.figurene}>
                {FIGURER.map((f) => {
                  const nadd = status.lengst >= f.fra;
                  return (
                    <li key={f.brikke} className={nadd ? 'nadd' : undefined}>
                      <Brikkefigur brikke={f.brikke} storrelse={44} last={!nadd} />
                      <span className="figur-navn">
                        {t.brikker[f.brikke]}
                        <span className="kun-skjermleser">, {nadd ? t.nadd : t.ikkeNadd}</span>
                      </span>
                      <span className="dempet">{t.dager(f.fra)}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>

          {apningsbilder.length > 0 && (
            <section aria-labelledby="hylle-bilder">
              <h2 id="hylle-bilder" className="seksjonstittel">
                {t.hylleBilder}{' '}
                <span className="hylle-telt">
                  {t.telt(apningsbilder.filter((b) => b.tid !== undefined).length, apningsbilder.length)}
                </span>
              </h2>
              <p className="dempet hylle-hjelp">{t.hylleBilderHjelp(BILDEKRAV)}</p>
              <ul className="trofenett">
                {apningsbilder.map((b) => (
                  <Trofekort
                    key={b.bilde}
                    onApne={setApnet}
                    v={{
                      id: bildetrofe(b.bilde),
                      navn: tekst.apningstrener.apningsnavn(b.tittel),
                      krav: t.bildeKrav(BILDEKRAV),
                      tid: b.tid,
                      status: t.telt(Math.min(b.sitter, BILDEKRAV), BILDEKRAV),
                      storrelse: 96,
                    }}
                  />
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="hylle-felles">
            <h2 id="hylle-felles" className="seksjonstittel">
              {t.hylleFelles} <span className="hylle-telt">{t.telt(antallFelles, felles.length)}</span>
            </h2>
            <ul className="trofenett">
              {felles.map((id) => {
                const { navn, krav } = trofetekst(id);
                return <Trofekort key={id} onApne={setApnet} v={{ id, navn, krav, tid: vunne.get(id), status: krav, storrelse: 64 }} />;
              })}
            </ul>
          </section>

          <section aria-labelledby="hylle-funn">
            <h2 id="hylle-funn" className="seksjonstittel">
              {t.hylleFunn}{' '}
              <span className="hylle-telt">{t.telt(ALLE_FUNN.filter((id) => vunne.has(id)).length, ALLE_FUNN.length)}</span>
            </h2>
            <p className="dempet hylle-hjelp">{t.hylleFunnHjelp}</p>
            <ul className="trofenett">
              {ALLE_FUNN.map((id) => {
                const { navn, krav } = trofetekst(id);
                return <Trofekort key={id} onApne={setApnet} v={{ id, navn, krav, tid: vunne.get(id), status: krav, storrelse: 96 }} />;
              })}
            </ul>
          </section>

          <section aria-labelledby="hylle-apninger">
            <h2 id="hylle-apninger" className="seksjonstittel">
              {t.hylleApninger}
            </h2>
            <p className="dempet hylle-hjelp">{t.hylleApningerHjelp}</p>
            {apningene.length === 0 ? (
              <p className="dempet">{t.ingenApninger}</p>
            ) : (
              <ul className="stigeliste">
                {apningene.map(([n, s]) => {
                  const apningsnavn = tekst.apningstrener.apningsnavn(navn.get(s.apning) ?? s.apning);
                  const farge = tekst.apningstrener[s.farge];
                  const status = stigestatus[n];
                  return (
                    <li key={n} className="kort stigekort">
                      {/* Før første steg står det første trofeet låst, som et mål. */}
                      <Trofemerke
                        id={s.stige ? toppen(s.stige, trofeer) : `apning:${s.farge}:d1:${s.apning}`}
                        apningsnavn={navn.get(s.apning)}
                        storrelse={56}
                        last={!s.stige}
                      />
                      <div className="stigekort-tekst">
                        <h3>{apningsnavn}</h3>
                        <p className="dempet">
                          {farge} · {s.stige ? t.stige(t.grader[s.stige.grad], s.stige.steg) : t.paVei}
                        </p>
                        {status && <Stegmaler neste={nesteSteg(status)} grad={s.stige?.grad} belonninger />}
                      </div>
                      <Link
                        to={`../${s.apning}/${s.farge}`}
                        relative="path"
                        className="knapp sekundar liten"
                        aria-label={tekst.apningstrener.fortsettHjelp(apningsnavn, farge)}
                      >
                        {tekst.apningstrener.fortsett}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
      {apnet && <Trofevisning key={apnet.id} v={apnet} onLukk={() => setApnet(null)} />}
    </div>
  );
}
