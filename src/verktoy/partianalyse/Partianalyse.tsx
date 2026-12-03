import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { Chess } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { Brett } from '../../brett/Brett';
import { Vurderingsstolpe } from '../../brett/Vurderingsstolpe';
import { type Vurdering, fraHvit, hvitsAndel } from '../../brett/vurdering';
import { useTittel } from '../../ramme/tittel';
import { tekst } from '../../tekst';
import { type Merke, type Parti, type Partitrekk, lesPgn, sanAv, snu } from './analyse';
import { type Analysetilstand, type Eloer, type Stillingsanalyse, stillingerI, useAnalyse } from './kjoring';
import './partianalyse.css';

/** Ratingen som brukes når partiet ikke har noen. */
const STANDARD_ELO = 1500;
const MIN_ELO = 400;
const MAKS_ELO = 2800;
// Som i en sjakkbok: «?» for en feil, i parentes når den er forståelig, og «!» for et godt trekk.
const SYMBOL: Record<Merke, string> = { glipp: '?', naturlig: '(?)', funnet: '!' };
const MERKER: Merke[] = ['glipp', 'naturlig', 'funnet'];

/** Partianalysen: lim inn et parti, og gå gjennom det trekk for trekk (ADR 0015). Ingenting lagres. */
export default function Partianalyse() {
  const t = tekst.partianalyse;
  // Hvert parti som limes inn, får sin egen visning, også om det er det samme som sist.
  const [valgt, setValgt] = useState<{ parti: Parti; nr: number } | null>(null);
  const parti = valgt?.parti;
  useTittel(parti && [parti.hvit, parti.sort].filter(Boolean).join(' – '), t.navn);
  if (!valgt) return <Innliming onParti={(p) => setValgt({ parti: p, nr: Date.now() })} />;
  return <Analysevisning key={valgt.nr} parti={valgt.parti} onNytt={() => setValgt(null)} />;
}

function Innliming({ onParti }: { onParti: (p: Parti) => void }) {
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

function Analysevisning({ parti, onNytt }: { parti: Parti; onNytt: () => void }) {
  const t = tekst.partianalyse;
  const [eloer, setEloer] = useState<Eloer>(() => ({
    hvit: begrens(parti.hvitElo ?? STANDARD_ELO),
    sort: begrens(parti.sortElo ?? STANDARD_ELO),
  }));
  const analyse = useAnalyse(parti, eloer);
  const fens = useMemo(() => stillingerI(parti), [parti]);
  // -1 er stillingen før første trekk; ellers stillingen etter trekk nummer `valgt`.
  const [valgt, setValgt] = useState(-1);
  const [nederst, setNederst] = useState<'white' | 'black'>('white');
  const siste = parti.trekk.length - 1;
  const ga = (i: number) => setValgt(Math.min(siste, Math.max(-1, i)));

  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const til = { ArrowLeft: valgt - 1, ArrowRight: valgt + 1, Home: -1, End: siste }[e.key];
      if (til === undefined) return;
      e.preventDefault();
      setValgt(Math.min(siste, Math.max(-1, til)));
    };
    window.addEventListener('keydown', tast);
    return () => window.removeEventListener('keydown', tast);
  }, [valgt, siste]);

  const fen = fens[valgt + 1];
  const hvitITrekket = fen.split(' ')[1] === 'w';
  const her = analyse.stillinger[valgt + 1];
  const beste = her?.linjer?.[0];
  const vurdering = beste ? fraHvit(beste, hvitITrekket) : null;
  const eloHer = hvitITrekket ? eloer.hvit : eloer.sort;
  const piler = (her?.menneskelig?.trekk ?? [])
    .slice(0, 3)
    .filter((m) => m.andel >= 0.05)
    .map((m, _, alle) => ({ fra: m.uci.slice(0, 2), til: m.uci.slice(2, 4), styrke: m.andel / alle[0].andel }));
  const trekk = valgt >= 0 ? parti.trekk[valgt] : null;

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
          <div className="analyse-brett">
            <Vurderingsstolpe vurdering={vurdering} nederst={nederst} />
            <Brett
              fen={fen}
              nederst={nederst}
              iTrekket={hvitITrekket ? 'white' : 'black'}
              sisteTrekk={trekk ? [trekk.fra, trekk.til] : undefined}
              piler={piler}
            />
          </div>
          {piler.length > 0 && <p className="dempet analyse-hjelp">{t.pilene(eloHer)}</p>}
          <div className="knapperad analyse-styring">
            <Styreknapp tekst={t.start} onClick={() => ga(-1)} disabled={valgt < 0} tegn="⏮" />
            <Styreknapp tekst={t.forrige} onClick={() => ga(valgt - 1)} disabled={valgt < 0} tegn="◀" />
            <Styreknapp tekst={t.neste} onClick={() => ga(valgt + 1)} disabled={valgt >= siste} tegn="▶" />
            <Styreknapp tekst={t.slutt} onClick={() => ga(siste)} disabled={valgt >= siste} tegn="⏭" />
            <button type="button" className="knapp sekundar liten" onClick={() => setNederst(nederst === 'white' ? 'black' : 'white')}>
              {t.snu}
            </button>
          </div>
        </div>

        <div className="analyse-panel">
          <Spillere parti={parti} eloer={eloer} onEloer={setEloer} analyse={analyse} />
          <Fremdrift analyse={analyse} antall={parti.trekk.length} />
          <Kurve analyse={analyse} parti={parti} valgt={valgt} onVelg={setValgt} />
          <Dommen trekk={trekk} for_={analyse.stillinger[valgt]} etter={her} eloer={eloer} />
          <Trekkliste parti={parti} analyse={analyse} valgt={valgt} onVelg={setValgt} />
          <p className="dempet analyse-kreditering">{t.kreditering}</p>
        </div>
      </div>
    </div>
  );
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
        onVelg(Math.round(((e.clientX - r.left) / r.width) * n) - 1);
      }}
    >
      <path className="kurve-hvit" d={omrade} />
      <line className="kurve-midt" x1="0" x2={B} y1={H / 2} y2={H / 2} />
      <line className="kurve-valgt" x1={x(valgt + 1)} x2={x(valgt + 1)} y1="0" y2={H} />
      {parti.trekk.map((_, i) => {
        const merke = analyse.stillinger[i]?.dom?.merke;
        const p = punkter[i + 1];
        return merke && p !== null ? <circle key={i} className={`kurve-merke ${merke}`} cx={x(i + 1)} cy={y(p)} r="4" vectorEffect="non-scaling-stroke" /> : null;
      })}
    </svg>
  );
}

/** Hva analysen sier om trekket som førte til stillingen på brettet. */
function Dommen({
  trekk,
  for_,
  etter,
  eloer,
}: {
  trekk: Partitrekk | null;
  for_: Stillingsanalyse | undefined;
  etter: Stillingsanalyse | undefined;
  eloer: Eloer;
}) {
  const t = tekst.partianalyse;
  if (!trekk || !for_) return <p className="analyse-dom dempet">{tekst.partianalyse.utgangsstilling}</p>;
  const hvit = trekk.farge === 'white';
  const elo = hvit ? eloer.hvit : eloer.sort;
  const pos = Chess.fromSetup(parseFen(trekk.fenFor).unwrap()).unwrap();
  const d = for_.dom;
  const beste = for_.linjer?.[0];
  const etterV = etter?.linjer?.[0];
  const somHvit = (v: { cp: number; matt?: number }, hvitITrekket: boolean): Vurdering => fraHvit(v, hvitITrekket);
  const spilt = for_.menneskelig?.trekk.find((m) => m.uci === trekk.uci);
  const vanligst = (for_.menneskelig?.trekk ?? []).slice(0, 3).flatMap((m) => {
    const san = sanAv(pos, m.uci);
    return san ? [{ san, andel: m.andel }] : [];
  });
  const besteSan = beste?.uci ? sanAv(pos, beste.uci) : null;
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
      {beste && (
        <p>
          {besteSan && beste.uci !== trekk.uci ? t.stockfishBeste(besteSan, somHvit(beste, hvit)) : t.stockfishEnig}{' '}
          {etterV && t.etterTrekket(somHvit(snu(etterV), hvit))}
        </p>
      )}
      {for_.menneskelig && (
        <p className="dempet">
          {spilt && t.spilles(spilt.andel, elo)} {t.vanligst(vanligst)}
        </p>
      )}
    </section>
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
