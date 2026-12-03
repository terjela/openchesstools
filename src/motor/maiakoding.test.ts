import { Chess } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { parseSquare } from 'chessops/util';
import { describe, expect, it } from 'vitest';
import { ORDFORRAD, kodStilling, lovligeTrekk, tolk, trekkindeks } from './maiakoding';

const stilling = (fen: string) => Chess.fromSetup(parseFen(fen).unwrap()).unwrap();
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const felt = (navn: string) => parseSquare(navn)!;
/** Kanalen som er satt på et felt, eller -1. */
const kanal = (t: Float32Array, navn: string) => [...t.slice(felt(navn) * 12, felt(navn) * 12 + 12)].indexOf(1);

describe('koding av stillingen', () => {
  it('gir egne brikker kanal 0–5 og motstanderens 6–11', () => {
    const t = kodStilling(stilling(START));
    expect(kanal(t, 'e2')).toBe(0);
    expect(kanal(t, 'g1')).toBe(1);
    expect(kanal(t, 'e1')).toBe(5);
    expect(kanal(t, 'e8')).toBe(11);
    expect(kanal(t, 'e4')).toBe(-1);
    expect(t.reduce((a, b) => a + b, 0)).toBe(32);
  });

  it('speiler brettet når sort er i trekket', () => {
    const t = kodStilling(stilling('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'));
    // Sorts konge på e8 står på e1 sett fra sort, og hvits bonde på e4 på e5.
    expect(kanal(t, 'e1')).toBe(5);
    expect(kanal(t, 'e5')).toBe(6);
    expect(kanal(t, 'e8')).toBe(11);
  });
});

describe('ordforrådet', () => {
  it('har fra–til-par og forvandlinger', () => {
    expect(ORDFORRAD).toBe(4352);
    expect(trekkindeks(felt('e2'), felt('e4'), undefined, false)).toBe(12 * 64 + 28);
    expect(trekkindeks(felt('a7'), felt('a8'), 'queen', false)).toBe(4096);
    expect(trekkindeks(felt('h7'), felt('g8'), 'knight', false)).toBe(4096 + (7 * 8 + 6) * 4 + 3);
  });

  it('speiler trekkene til sort', () => {
    expect(trekkindeks(felt('e7'), felt('e5'), undefined, true)).toBe(trekkindeks(felt('e2'), felt('e4'), undefined, false));
    expect(trekkindeks(felt('b2'), felt('a1'), 'queen', true)).toBe(trekkindeks(felt('b7'), felt('a8'), 'queen', false));
  });

  it('skriver rokade som kongen to felt, én gang', () => {
    const trekk = lovligeTrekk(stilling('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1')).map((m) => m.uci);
    expect(trekk).toContain('e8g8');
    expect(trekk).toContain('e8c8');
    expect(trekk).not.toContain('e8h8');
    expect(new Set(trekk).size).toBe(trekk.length);
  });

  it('har alle fire forvandlingene', () => {
    const trekk = lovligeTrekk(stilling('8/P5k1/8/8/8/8/6K1/8 w - - 0 1')).map((m) => m.uci);
    expect(trekk.filter((m) => m.startsWith('a7a8'))).toEqual(['a7a8q', 'a7a8r', 'a7a8b', 'a7a8n']);
  });
});

describe('tolkningen', () => {
  it('gir andeler for de lovlige trekkene, vanligst først', () => {
    const pos = stilling(START);
    const logits = new Float32Array(ORDFORRAD).fill(-50);
    logits[trekkindeks(felt('e2'), felt('e4'), undefined, false)] = 2;
    logits[trekkindeks(felt('d2'), felt('d4'), undefined, false)] = 1;
    // Et ulovlig trekk teller ikke, uansett hvor høyt det står.
    logits[trekkindeks(felt('e1'), felt('e8'), undefined, false)] = 10;
    const svar = tolk(pos, logits, [0, 0, Math.log(2)]);
    expect(svar.trekk).toHaveLength(20);
    expect(svar.trekk[0].uci).toBe('e2e4');
    expect(svar.trekk[1].uci).toBe('d2d4');
    expect(svar.trekk.reduce((a, m) => a + m.andel, 0)).toBeCloseTo(1);
    expect(svar.gevinst).toBeCloseTo(0.5);
    expect(svar.tap).toBeCloseTo(0.25);
  });
});
