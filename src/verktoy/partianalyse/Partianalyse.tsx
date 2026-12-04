import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { Chess } from 'chessops/chess';
import { chessgroundDests } from 'chessops/compat';
import { parseFen } from 'chessops/fen';
import { Brett, type Pil } from '../../brett/Brett';
import { Vurderingsstolpe } from '../../brett/Vurderingsstolpe';
import { fraHvit, hvitsAndel } from '../../brett/vurdering';
import { useTittel } from '../../ramme/tittel';
import { prosent, tekst } from '../../tekst';
import { menneskelig } from '../../motor/maia';
import {
  type Kandidat,
  type Merke,
  type Parti,
  type Partitrekk,
  besteInnenRekkevidde,
  innenRekkevidde,
  lesPgn,
  sanAv,
  snu,
  spillFraBrettet,
  spillUci,
} from './analyse';
import { type Analysetilstand, type Eloer, type Stillingsanalyse, stillingerI, useAnalyse, useStilling } from './kjoring';
import './partianalyse.css';

/** Ratingen som brukes når partiet ikke har noen. */
const STANDARD_ELO = 1500;
const MIN_ELO = 400;
const MAKS_ELO = 2800;
/** Ratingene man kan velge før analysen, for begge spillerne. Ellers brukes ratingene i partiet. */
const RATINGER = [800, 1100, 1400, 1700, 2000, 2300];
// Som i en sjakkbok: «?» for en feil, i parentes når den er forståelig, og «!» for et godt trekk.
const SYMBOL: Record<Merke, string> = { glipp: '?', naturlig: '(?)', funnet: '!' };
const MERKER: Merke[] = ['glipp', 'naturlig', 'funnet'];

/** Partianalysen: lim inn et parti, og gå gjennom det trekk for trekk (ADR 0015). Ingenting lagres. */
export default function Partianalyse() {
  const t = tekst.partianalyse;
  // Hvert parti som limes inn, får sin egen visning, også om det er det samme som sist.
  const [valgt, setValgt] = useState<{ parti: Parti; eloer: Eloer; nr: number } | null>(null);
  // Ratingen som er valgt, huskes mens siden er åpen, så neste parti får det samme.
  const [rating, setRating] = useState<number | null>(null);
  const parti = valgt?.parti;
  useTittel(parti && [parti.hvit, parti.sort].filter(Boolean).join(' – '), t.navn);
  if (!valgt)
    return (
      <Innliming
        rating={rating}
        onRating={setRating}
        onParti={(p) =>
          setValgt({
            parti: p,
            eloer: { hvit: begrens(rating ?? p.hvitElo ?? STANDARD_ELO), sort: begrens(rating ?? p.sortElo ?? STANDARD_ELO) },
            nr: Date.now(),
          })
        }
      />
    );
  return <Analysevisning key={valgt.nr} parti={valgt.parti} startEloer={valgt.eloer} onNytt={() => setValgt(null)} />;
}

function Innliming({
  rating,
  onRating,
  onParti,
}: {
  rating: number | null;
  onRating: (rating: number | null) => void;
  onParti: (p: Parti) => void;
}) {
  const t = tekst.partianalyse;
  const [pgn, setPgn] = useState('');
  const [feil, setFeil] = useState<string | null>(null);
  const les = () => {
    const svar = lesPgn(pgn);
    if ('feil' in svar) setFeil(svar.feil === 'tom' ? t.tom : t.ulovlig(svar.nummer, svar.farge === 'white', svar.san));
    else onParti(svar);
  };
  return (
    <div className="analyse-start smal">
      <header>
        <p className="stikk">{t.navn}</p>
        <h1 className="tittel">{t.tittel}</h1>
      </header>
      <p className="ingress">{t.forklaring}</p>
      <form
        className="kort analyse-skjema"
        onSubmit={(e) => {
          e.preventDefault();
          les();
        }}
      >
        <label className="felt">
          {t.pgn}
          <textarea
            value={pgn}
            onChange={(e) => {
              setPgn(e.target.value);
              setFeil(null);
            }}
            rows={10}
            spellCheck={false}
            autoFocus
            placeholder={'[White "…"]\n[Black "…"]\n\n1. e4 e5 2. Nf3 …'}
            aria-describedby="pgn-hjelp"
            aria-invalid={feil !== null}
          />
        </label>
        <p id="pgn-hjelp" className="dempet analyse-hjelp">
          {t.pgnHjelp}
        </p>
        <fieldset className="veksler analyse-ratinger" aria-describedby="rating-valg-hjelp">
          <legend>{t.ratingValg}</legend>
          {[null, ...RATINGER].map((n) => (
            <label key={n ?? 'partiet'}>
              <input type="radio" name="rating" checked={rating === n} onChange={() => onRating(n)} />
              <span>{n ?? t.fraPartiet}</span>
            </label>
          ))}
        </fieldset>
        <p id="rating-valg-hjelp" className="dempet analyse-hjelp">
          {t.ratingValgHjelp}
        </p>
        {feil && (
          <p className="analyse-feil" role="alert">
            {feil}
          </p>
        )}
        <div className="knapperad">
          <button type="submit" className="knapp" disabled={!pgn.trim()}>
            {t.analyser}
          </button>
        </div>
      </form>
      <p className="dempet analyse-kreditering">{t.kreditering}</p>
    </div>
  );
}

const begrens = (elo: number) => Math.min(MAKS_ELO, Math.max(MIN_ELO, Math.round(elo)));

/**
 * En sidelinje brukeren spiller ut fra stillingen `start` i partiet. `peker` er hvor mange av trekkene
 * som er spilt på brettet nå, minst 1.
 */
type Sidelinje = { start: number; trekk: Partitrekk[]; peker: number };

/** Hvor lenge motstanderen venter før den svarer i en sidelinje, så man ser sitt eget trekk først. */
const SVARTID = 400;

const hvitITrekket = (fen: string) => fen.split(' ')[1] === 'w';

function Analysevisning({ parti, startEloer, onNytt }: { parti: Parti; startEloer: Eloer; onNytt: () => void }) {
  const t = tekst.partianalyse;
  const [eloer, setEloer] = useState<Eloer>(startEloer);
  const analyse = useAnalyse(parti, eloer);
  const fens = useMemo(() => stillingerI(parti), [parti]);
  // Stillingen der trekk nummer `valgt` ble spilt. Etter siste trekk er det sluttstillingen.
  const [valgt, setValgt] = useState(0);
  const [sidelinje, setSidelinje] = useState<Sidelinje | null>(null);
  const [nederst, setNederst] = useState<'white' | 'black'>('white');
  const siste = parti.trekk.length;
  const ga = (i: number) => {
    setSidelinje(null);
    setValgt(Math.min(siste, Math.max(0, i)));
  };
  /** Til et trekk i sidelinjen. Før første trekk er man tilbake i partiet. */
  const gaISidelinjen = (s: Sidelinje, peker: number) =>
    peker < 1 ? ga(s.start) : setSidelinje({ ...s, peker: Math.min(s.trekk.length, peker) });

  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      if (sidelinje && e.key === 'ArrowLeft') gaISidelinjen(sidelinje, sidelinje.peker - 1);
      else if (sidelinje && e.key === 'ArrowRight') gaISidelinjen(sidelinje, sidelinje.peker + 1);
      else ga({ ArrowLeft: valgt - 1, ArrowRight: valgt + 1, Home: 0, End: siste }[e.key]!);
    };
    window.addEventListener('keydown', tast);
    return () => window.removeEventListener('keydown', tast);
  });

  const spiltISidelinjen = sidelinje ? sidelinje.trekk.slice(0, sidelinje.peker) : [];
  const fen = sidelinje ? spiltISidelinjen[spiltISidelinjen.length - 1].fenEtter : fens[valgt];
  const hvit = hvitITrekket(fen);
  const [eloHer, eloMot] = hvit ? [eloer.hvit, eloer.sort] : [eloer.sort, eloer.hvit];
  const iSidelinjen = useStilling(sidelinje ? fen : null, eloHer, eloMot);
  const her = sidelinje ? iSidelinjen : analyse.stillinger[valgt];
  const beste = her?.linjer?.[0];
  const vurdering = beste ? fraHvit(beste, hvit) : null;
  const forrige = sidelinje ? spiltISidelinjen[spiltISidelinjen.length - 1] : parti.trekk[valgt - 1];
  // Trekket som ble spilt herfra, i partiet eller i sidelinjen, fremheves i messing.
  const neste = sidelinje ? sidelinje.trekk[sidelinje.peker] : parti.trekk[valgt];
  const kandidater = kandidaterI(her);
  const storst = Math.max(...kandidater.map((k) => k.andel), 0.01);
  // Trekkene innen rekkevidde i grønt eller rødt etter om de holder, og trekket som ble spilt i messing.
  const piler: Pil[] = [
    ...kandidater
      .filter((k) => k.holder !== null && k.uci !== neste?.uci)
      .map((k) => ({ fra: k.uci.slice(0, 2), til: k.uci.slice(2, 4), styrke: k.andel / storst, farge: k.holder ? 'god' : 'feil' }) as Pil),
    ...(neste ? [{ fra: neste.fra, til: neste.til, styrke: 1, farge: 'fremhevet' } as Pil] : []),
  ];
  const lovlige = useMemo(() => chessgroundDests(Chess.fromSetup(parseFen(fen).unwrap()).unwrap()), [fen]);

  /**
   * Spiller et trekk på brettet. Er det trekket som ble spilt videre, går man bare frem. Ellers blir
   * det en sidelinje, og motstanderen svarer med det som er vanligst på nivået.
   */
  function spill(trekk: Partitrekk) {
    if (!sidelinje && trekk.uci === parti.trekk[valgt]?.uci) return ga(valgt + 1);
    if (sidelinje && sidelinje.trekk[sidelinje.peker]?.uci === trekk.uci) return gaISidelinjen(sidelinje, sidelinje.peker + 1);
    const start = sidelinje?.start ?? valgt;
    const ny = { start, trekk: [...spiltISidelinjen, trekk], peker: spiltISidelinjen.length + 1 };
    setSidelinje(ny);
    // Den som utforsker, er den som var i trekket der sidelinjen begynte. Motstanderen svarer selv.
    if (hvitITrekket(trekk.fenEtter) === hvitITrekket(fens[start])) return;
    const [egen, mot] = hvitITrekket(trekk.fenEtter) ? [eloer.hvit, eloer.sort] : [eloer.sort, eloer.hvit];
    Promise.all([menneskelig(trekk.fenEtter, egen, mot), new Promise((ok) => setTimeout(ok, SVARTID))])
      .then(([m]) => {
        const svar = m.trekk[0] && spillUci(trekk.fenEtter, m.trekk[0].uci);
        if (!svar) return;
        // Bare hvis brukeren fortsatt står på trekket sitt i den samme sidelinjen.
        setSidelinje((s) =>
          s && s.peker === s.trekk.length && s.trekk[s.trekk.length - 1].fenEtter === trekk.fenEtter
            ? { ...s, trekk: [...s.trekk, svar], peker: s.peker + 1 }
            : s,
        );
      })
      .catch(() => {});
  }
  const prov = (uci: string) => {
    const trekk = spillUci(fen, uci);
    if (trekk) spill(trekk);
  };

  return (
    <div className="analyse">
      <header className="analyse-topp">
        <div>
          <p className="stikk">{t.navn}</p>
          <h1 className="tittel">
            {parti.hvit || t.hvit} – {parti.sort || t.sort}
            {parti.resultat && <span className="analyse-resultat"> {parti.resultat.replace('1/2', '½')}</span>}
          </h1>
        </div>
        <button type="button" className="knapp sekundar liten" onClick={onNytt}>
          {t.nytt}
        </button>
      </header>

      <div className="analyse-flate">
        <div className="analyse-brettside">
          <div className={`analyse-brett${sidelinje ? ' i-sidelinje' : ''}`}>
            <Vurderingsstolpe vurdering={vurdering} nederst={nederst} />
            <Brett
              fen={fen}
              nederst={nederst}
              iTrekket={hvit ? 'white' : 'black'}
              lovlige={lovlige}
              sisteTrekk={forrige ? [forrige.fra, forrige.til] : undefined}
              piler={piler}
              onTrekk={(fra, til) => {
                const trekk = spillFraBrettet(fen, fra, til);
                if (trekk) spill(trekk);
              }}
            />
          </div>
          <p className="dempet analyse-hjelp">
            {kandidater.length > 0 && `${t.pilene(eloHer)} `}
            {t.provHjelp}
          </p>
          <div className="knapperad analyse-styring">
            {sidelinje ? (
              <>
                <Styreknapp tekst={t.forrige} onClick={() => gaISidelinjen(sidelinje, sidelinje.peker - 1)} disabled={false} tegn="◀" />
                <Styreknapp tekst={t.neste} onClick={() => gaISidelinjen(sidelinje, sidelinje.peker + 1)} disabled={sidelinje.peker >= sidelinje.trekk.length} tegn="▶" />
              </>
            ) : (
              <>
                <Styreknapp tekst={t.start} onClick={() => ga(0)} disabled={valgt <= 0} tegn="⏮" />
                <Styreknapp tekst={t.forrige} onClick={() => ga(valgt - 1)} disabled={valgt <= 0} tegn="◀" />
                <Styreknapp tekst={t.neste} onClick={() => ga(valgt + 1)} disabled={valgt >= siste} tegn="▶" />
                <Styreknapp tekst={t.slutt} onClick={() => ga(siste)} disabled={valgt >= siste} tegn="⏭" />
              </>
            )}
            <button type="button" className="knapp sekundar liten" onClick={() => setNederst(nederst === 'white' ? 'black' : 'white')}>
              {t.snu}
            </button>
          </div>
        </div>

        <div className="analyse-panel">
          <Spillere parti={parti} eloer={eloer} onEloer={setEloer} analyse={analyse} />
          <Fremdrift analyse={analyse} antall={parti.trekk.length} />
          <Kurve analyse={analyse} parti={parti} valgt={sidelinje?.start ?? valgt} onVelg={ga} />
          {sidelinje ? (
            <Sidelinjekort
              sidelinje={sidelinje}
              parti={parti}
              analyse={her}
              elo={eloHer}
              onVelg={(peker) => gaISidelinjen(sidelinje, peker)}
              onTilbake={() => ga(sidelinje.start)}
              onProv={prov}
            />
          ) : (
            <Valget i={valgt} parti={parti} analyse={analyse} eloer={eloer} onProv={prov} />
          )}
          <Trekkliste parti={parti} analyse={analyse} valgt={sidelinje ? -1 : valgt} onVelg={ga} />
          <p className="dempet analyse-kreditering">{t.kreditering}</p>
        </div>
      </div>
    </div>
  );
}

/** Trekkene innen rekkevidde i en analysert stilling. Tom før Stockfish og Maia har svart. */
function kandidaterI(analyse: Stillingsanalyse | null | undefined): Kandidat[] {
  const beste = analyse?.linjer?.[0];
  if (!analyse?.menneskelig || !beste?.uci) return [];
  const vurderinger = analyse.vurderinger ?? new Map(analyse.linjer!.map((l) => [l.uci, l]));
  return innenRekkevidde(analyse.menneskelig, vurderinger, beste);
}

function Styreknapp({ tekst: navn, tegn, onClick, disabled }: { tekst: string; tegn: string; onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" className="knapp sekundar liten analyse-pil" onClick={onClick} disabled={disabled} aria-label={navn} title={navn}>
      <span aria-hidden="true">{tegn}</span>
    </button>
  );
}

/** Navnene, ratingene og hvor mange av hvert merke hver spiller har fått. */
function Spillere({
  parti,
  eloer,
  onEloer,
  analyse,
}: {
  parti: Parti;
  eloer: Eloer;
  onEloer: (e: Eloer) => void;
  analyse: Analysetilstand;
}) {
  const t = tekst.partianalyse;
  const telling = (farge: 'white' | 'black') =>
    Object.fromEntries(
      MERKER.map((m) => [m, parti.trekk.filter((tr, i) => tr.farge === farge && analyse.stillinger[i]?.dom?.merke === m).length]),
    ) as Record<Merke, number>;
  return (
    <div className="kort analyse-spillere">
      {(['white', 'black'] as const).map((farge) => {
        const hvit = farge === 'white';
        const navn = (hvit ? parti.hvit : parti.sort) || (hvit ? t.hvit : t.sort);
        const n = telling(farge);
        return (
          <div key={farge} className="analyse-spiller">
            <span className={`analyse-farge ${farge}`} aria-hidden="true" />
            <span className="analyse-navn">{navn}</span>
            <Rating
              // Ny rating gir et nytt felt, så utkastet starter fra den.
              key={hvit ? eloer.hvit : eloer.sort}
              verdi={hvit ? eloer.hvit : eloer.sort}
              etikett={t.rating(hvit ? t.hvit : t.sort)}
              onEndre={(elo) => onEloer(hvit ? { ...eloer, hvit: elo } : { ...eloer, sort: elo })}
            />
            <span className="analyse-telling">
              {MERKER.filter((m) => n[m] > 0).map((m) => (
                <span key={m} className={`analyse-lapp ${m}`} title={t.merkeHjelp[m]}>
                  {t.antall[m](n[m])}
                </span>
              ))}
            </span>
          </div>
        );
      })}
      <p className="dempet analyse-hjelp">{t.ratingHjelp}</p>
    </div>
  );
}

/** Ratingen kan endres. Den tas i bruk når feltet forlates eller Enter trykkes, ikke for hvert tall. */
function Rating({ verdi, etikett, onEndre }: { verdi: number; etikett: string; onEndre: (elo: number) => void }) {
  const [utkast, setUtkast] = useState(String(verdi));
  const bruk = () => {
    const tall = Number(utkast);
    if (!utkast.trim() || !Number.isFinite(tall)) return setUtkast(String(verdi));
    const elo = begrens(tall);
    setUtkast(String(elo));
    if (elo !== verdi) onEndre(elo);
  };
  return (
    <input
      className="analyse-rating"
      type="number"
      inputMode="numeric"
      min={MIN_ELO}
      max={MAKS_ELO}
      step={50}
      value={utkast}
      aria-label={etikett}
      onChange={(e) => setUtkast(e.target.value)}
      onBlur={bruk}
      onKeyDown={(e) => e.key === 'Enter' && bruk()}
    />
  );
}

function Fremdrift({ analyse, antall }: { analyse: Analysetilstand; antall: number }) {
  const t = tekst.partianalyse;
  const ferdig = analyse.ferdige >= antall;
  return (
    <div className="analyse-fremdrift" role="status">
      {analyse.feil.stockfish && <p className="analyse-feil">{t.stockfishFeil}</p>}
      {analyse.feil.maia && <p className="analyse-feil">{t.maiaFeil}</p>}
      <p className="dempet">{ferdig ? t.ferdig(antall) : t.analyserer(Math.min(analyse.ferdige + 1, antall), antall)}</p>
      {!ferdig && (
        <span className="analyse-stolpe" style={{ '--andel': analyse.ferdige / Math.max(1, antall) } as CSSProperties} />
      )}
    </div>
  );
}

/** Stockfish sin vurdering gjennom partiet, med merkene som prikker. Et trykk går til trekket. */
function Kurve({ analyse, parti, valgt, onVelg }: { analyse: Analysetilstand; parti: Parti; valgt: number; onVelg: (i: number) => void }) {
  const fens = stillingerI(parti);
  const n = fens.length - 1;
  const punkter = analyse.stillinger.map((s, i) => {
    const v = s.linjer?.[0];
    return v ? hvitsAndel(fraHvit(v, fens[i].split(' ')[1] === 'w')) : null;
  });
  if (n < 1 || punkter.every((p) => p === null)) return null;
  const B = 600;
  const H = 80;
  const x = (i: number) => (i / n) * B;
  const y = (andel: number) => (1 - andel) * H;
  const kjente = punkter.flatMap((p, i) => (p === null ? [] : [[x(i), y(p)] as const]));
  const omrade = `M0,${H} ${kjente.map(([a, b]) => `L${a.toFixed(1)},${b.toFixed(1)}`).join(' ')} L${kjente[kjente.length - 1][0].toFixed(1)},${H} Z`;
  return (
    <svg
      className="analyse-kurve"
      viewBox={`0 0 ${B} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onVelg(Math.min(n, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * n))));
      }}
    >
      <path className="kurve-hvit" d={omrade} />
      <line className="kurve-midt" x1="0" x2={B} y1={H / 2} y2={H / 2} />
      <line className="kurve-valgt" x1={x(valgt)} x2={x(valgt)} y1="0" y2={H} />
      {parti.trekk.map((_, i) => {
        const merke = analyse.stillinger[i]?.dom?.merke;
        const p = punkter[i];
        return merke && p !== null ? <circle key={i} className={`kurve-merke ${merke}`} cx={x(i)} cy={y(p)} r="4" vectorEffect="non-scaling-stroke" /> : null;
      })}
    </svg>
  );
}

/** Hva som ble spilt i stillingen på brettet, og om det var en feil. */
function Valget({
  i,
  parti,
  analyse,
  eloer,
  onProv,
}: {
  i: number;
  parti: Parti;
  analyse: Analysetilstand;
  eloer: Eloer;
  onProv: (uci: string) => void;
}) {
  const t = tekst.partianalyse;
  const trekk = parti.trekk[i];
  if (!trekk) return <p className="analyse-dom dempet">{t.sluttstilling}</p>;
  const s = analyse.stillinger[i];
  const hvit = trekk.farge === 'white';
  const elo = hvit ? eloer.hvit : eloer.sort;
  const d = s?.dom;
  const etter = analyse.stillinger[i + 1]?.linjer?.[0];
  return (
    <section className={`kort analyse-dom${d?.merke ? ` ${d.merke}` : ''}`} aria-live="polite">
      <h2 className="analyse-dom-tittel">
        <span className="notasjon">{t.trekk(trekk.nummer, hvit, trekk.san)}</span>
        {d?.merke && <span className={`analyse-lapp ${d.merke}`}>{t.merker[d.merke]}</span>}
      </h2>
      {d === undefined && <p className="dempet">{t.venter}</p>}
      {d?.merke === 'glipp' && <p>{t.forklarMerke.glipp(d.holder, elo)}</p>}
      {d?.merke === 'naturlig' && <p>{t.forklarMerke.naturlig(d.holder, elo)}</p>}
      {d?.merke === 'funnet' && <p>{t.forklarMerke.funnet(d.feiler, elo)}</p>}
      <Kandidatliste
        fen={trekk.fenFor}
        analyse={s}
        elo={elo}
        spilt={trekk}
        spiltLapp={t.spilt}
        etter={etter && snu(etter)}
        onProv={onProv}
      />
    </section>
  );
}

/** Sidelinjen brukeren spiller ut, med trekkene innen rekkevidde i stillingen på brettet. */
function Sidelinjekort({
  sidelinje,
  parti,
  analyse,
  elo,
  onVelg,
  onTilbake,
  onProv,
}: {
  sidelinje: Sidelinje;
  parti: Parti;
  analyse: Stillingsanalyse | null;
  elo: number;
  onVelg: (peker: number) => void;
  onTilbake: () => void;
  onProv: (uci: string) => void;
}) {
  const t = tekst.partianalyse;
  const iPartiet = parti.trekk[sidelinje.start];
  const sist = sidelinje.trekk[sidelinje.peker - 1];
  const neste = sidelinje.trekk[sidelinje.peker];
  return (
    <section className="kort analyse-dom analyse-sidelinje" aria-live="polite">
      <div className="analyse-sidelinje-topp">
        <h2 className="analyse-dom-tittel">{t.sidelinje}</h2>
        <button type="button" className="knapp sekundar liten" onClick={onTilbake}>
          {t.tilbake}
        </button>
      </div>
      <p className="dempet">
        {iPartiet ? t.iStedetFor(t.trekk(iPartiet.nummer, iPartiet.farge === 'white', iPartiet.san)) : t.etterPartiet}
      </p>
      <ol className="analyse-sidelinje-trekk notasjon" aria-label={t.sidelinje}>
        {sidelinje.trekk.map((tr, i) => (
          <li key={i}>
            {(tr.farge === 'white' || i === 0) && (
              <span className="analyse-nummer">
                {tr.nummer}
                {tr.farge === 'white' ? '.' : '…'}
              </span>
            )}
            <button type="button" className="analyse-trekk" aria-current={i === sidelinje.peker - 1 ? 'true' : undefined} onClick={() => onVelg(i + 1)}>
              {t.san(tr.san)}
            </button>
          </li>
        ))}
      </ol>
      {sist.fenEtter && (
        <Kandidatliste
          fen={sist.fenEtter}
          analyse={analyse}
          elo={elo}
          spilt={neste}
          spiltLapp={t.iSidelinjen}
          onProv={onProv}
        />
      )}
    </section>
  );
}

/**
 * Trekkene innen rekkevidde i en stilling: om de holder, hvor mange på nivået som spiller dem, og
 * Stockfish sin vurdering. Et trykk på et trekk spiller det som en sidelinje. Det spilte trekket står
 * alltid med, også når det er sjeldent.
 */
function Kandidatliste({
  fen,
  analyse,
  elo,
  spilt,
  spiltLapp,
  etter,
  onProv,
}: {
  fen: string;
  analyse: Stillingsanalyse | null | undefined;
  elo: number;
  spilt?: Partitrekk;
  spiltLapp: string;
  /** Vurderingen etter det spilte trekket, sett fra den som trakk. */
  etter?: { cp: number; matt?: number };
  onProv: (uci: string) => void;
}) {
  const t = tekst.partianalyse;
  const hvit = hvitITrekket(fen);
  const pos = Chess.fromSetup(parseFen(fen).unwrap()).unwrap();
  const san = (uci: string) => t.san(sanAv(pos, uci) ?? uci);
  const kandidater = kandidaterI(analyse);
  if (!analyse) return <p className="dempet">{t.venter}</p>;
  const beste = analyse.linjer?.[0];
  if (kandidater.length === 0 || !beste?.uci) return null;
  const godt = besteInnenRekkevidde(kandidater);
  const andel = (uci: string | undefined) => analyse.menneskelig?.trekk.find((m) => m.uci === uci)?.andel;
  const vurderingAv = (uci: string) => analyse.vurderinger?.get(uci) ?? null;
  const rader: Kandidat[] =
    !spilt || kandidater.some((k) => k.uci === spilt.uci)
      ? kandidater
      : [
          ...kandidater,
          ...innenRekkevidde(
            { ...analyse.menneskelig!, trekk: [{ uci: spilt.uci, andel: andel(spilt.uci) ?? 0 }] },
            new Map(vurderingAv(spilt.uci) ? [[spilt.uci, vurderingAv(spilt.uci)!]] : []),
            beste,
          ),
        ];
  return (
    <>
      <h3 className="liten-tittel analyse-underoverskrift">{t.innenRekkevidde(elo)}</h3>
      <ul className="analyse-kandidater">
        {rader.map((k) => (
          <li key={k.uci} className={k.holder === null ? undefined : k.holder ? 'holder' : 'feil'}>
            <span className="analyse-kandidat-tegn" aria-hidden="true">
              {k.holder === null ? '·' : k.holder ? '✓' : '✗'}
            </span>
            <button type="button" className="notasjon analyse-kandidat-trekk" title={t.prov(san(k.uci))} onClick={() => onProv(k.uci)}>
              {san(k.uci)}
            </button>
            <span className="analyse-andel" style={{ '--andel': k.andel } as CSSProperties} aria-hidden="true" />
            <span className="analyse-prosent">{prosent(k.andel)}</span>
            <span className="analyse-eval">{k.vurdering ? tekst.brett.vurdering(fraHvit(k.vurdering, hvit)) : '…'}</span>
            <span className="kun-skjermleser">{k.holder === null ? '' : k.holder ? t.holder : t.feil}</span>
            <span className="analyse-kandidat-lapper">
              {k === godt && <span className="analyse-lapp funnet">{t.besteInnenRekkevidde}</span>}
              {k.uci === spilt?.uci && <span className="analyse-lapp spilt">{spiltLapp}</span>}
            </span>
          </li>
        ))}
      </ul>
      {analyse.vurderinger && !godt && <p>{t.ingenHolder}</p>}
      <p className="dempet analyse-stockfish">
        {t.stockfish(san(beste.uci), fraHvit(beste, hvit), andel(beste.uci))}{' '}
        {spilt && etter && t.etterTrekket(t.san(spilt.san), fraHvit(etter, hvit))}
      </p>
    </>
  );
}

function Trekkliste({ parti, analyse, valgt, onVelg }: { parti: Parti; analyse: Analysetilstand; valgt: number; onVelg: (i: number) => void }) {
  const t = tekst.partianalyse;
  // Radene følger trekknummeret. Begynner partiet med sort i trekket, står hvits plass tom i første rad.
  const rader: { nummer: number; hvit?: number; sort?: number }[] = [];
  parti.trekk.forEach((tr, i) => {
    const rad = rader[rader.length - 1];
    if (tr.farge === 'white' || !rad || rad.nummer !== tr.nummer) rader.push({ nummer: tr.nummer, [tr.farge === 'white' ? 'hvit' : 'sort']: i });
    else rad.sort = i;
  });
  const knapp = (i: number | undefined) => {
    if (i === undefined) return <span className="analyse-trekk tom" />;
    const merke = analyse.stillinger[i]?.dom?.merke;
    return (
      <button
        type="button"
        className={`analyse-trekk${merke ? ` ${merke}` : ''}`}
        aria-current={i === valgt ? 'true' : undefined}
        onClick={() => onVelg(i)}
        title={merke ? t.merker[merke] : undefined}
      >
        {t.san(parti.trekk[i].san)}
        {merke && <span className="analyse-symbol">{SYMBOL[merke]}</span>}
      </button>
    );
  };
  return (
    <nav aria-label={t.trekkliste}>
      <ol className="analyse-trekkliste notasjon">
        {rader.map((r) => (
          <li key={`${r.nummer}-${r.hvit ?? ''}`}>
            <span className="analyse-nummer">{r.nummer}.</span>
            {knapp(r.hvit)}
            {knapp(r.sort)}
          </li>
        ))}
      </ol>
      <ul className="analyse-tegnforklaring">
        {MERKER.map((m) => (
          <li key={m}>
            <span className={`analyse-merke ${m}`} aria-hidden="true">
              {SYMBOL[m]}
            </span>{' '}
            <strong>{t.merker[m]}:</strong> {t.merkeHjelp[m].toLowerCase()}
          </li>
        ))}
      </ul>
    </nav>
  );
}
