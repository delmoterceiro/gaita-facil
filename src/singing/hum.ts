// Melodia cantada ("tu, tu, tu") → furos e durações da gaita em Dó. Sem DOM.
import { freqToMidiFloat } from '../detection/pitch';
import { HOLE_TO_MIDI } from '../harmonica/harmonica';

/** Um quadro do microfone: instante (ms), frequência (0 = sem nota) e volume. */
export interface HumFrame { t: number; f: number; level: number }

/** Nota cantada: altura MIDI com fração, início e fim em ms. */
export interface SungNote { m: number; start: number; end: number }

/** Tom e andamento da primeira frase, para a seguinte combinar com ela. */
export interface HumKey { shift: number; beat: number }

export interface HumResult {
  text: string;
  notes: number;
  /** Posições (a partir de 1) das notas que ficaram entre dois furos. */
  doubtful: number[];
  key: HumKey;
}

const MIN_NOTE_MS = 100;
/** Mudança de altura sem pausa: precisa durar isto para virar outra nota. */
const CHANGE_MS = 90;
const CHANGE_SEMITONES = 0.7;
/** O "t" de "tu" derruba o volume por um instante. */
const DIP_RATIO = 0.45;
const DIP_WINDOW_MS = 180;
const DOUBT_SEMITONES = 0.35;
/** Silêncio, em batidas, que vira pausa escrita. */
const REST_BEATS = 0.75;
const DURATIONS: [number, number][] = [[1, 0], [0.5, 0.02], [2, 0.02], [1.5, 0.05], [3, 0.05], [4, 0.06]];

/** Só notas sem bend; o Sol repetido fica no 3 soprado. */
const PLAYABLE: [number, string][] = Object.entries(HOLE_TO_MIDI)
  .filter(([hole]) => hole !== '-2')
  .map(([hole, m]): [number, string] => [m, hole])
  .sort((a, b) => a[0] - b[0]);

const median = (v: number[]): number => [...v].sort((a, b) => a - b)[v.length >> 1];
const nearest = (m: number): [number, string] => PLAYABLE.reduce((best, p) => (Math.abs(p[0] - m) < Math.abs(best[0] - m) ? p : best));

/** Separa as notas pelo "t" (queda de volume), pelo silêncio ou pela mudança de altura. */
export function sungNotes(frames: HumFrame[]): SungNote[] {
  const notes: SungNote[] = [];
  let seg: { t: number; m: number }[] = [];
  /** Quadros que já fogem da nota atual. */
  let away: { t: number; m: number }[] = [];
  const close = (end: number): void => {
    if (seg.length && end - seg[0].t >= MIN_NOTE_MS) {
      // o começo costuma escorregar até a nota
      const from = seg[0].t + (end - seg[0].t) * 0.3;
      notes.push({ m: median(seg.filter((x) => x.t >= from).map((x) => x.m)), start: seg[0].t, end });
    }
    seg = [];
  };
  let lo = 0;
  let hi = 0;
  for (const x of frames) {
    while (frames[lo].t < x.t - DIP_WINDOW_MS) lo++;
    while (hi < frames.length && frames[hi].t <= x.t + DIP_WINDOW_MS) hi++;
    let peak = 0;
    for (let k = lo; k < hi; k++) peak = Math.max(peak, frames[k].level);
    if (!x.f || x.level < peak * DIP_RATIO) {
      close(x.t);
      away = [];
      continue;
    }
    const p = { t: x.t, m: freqToMidiFloat(x.f) };
    if (!seg.length || Math.abs(p.m - median(seg.slice(-12).map((s) => s.m))) < CHANGE_SEMITONES) {
      seg.push(p);
      away = [];
      continue;
    }
    away.push(p);
    if (p.t - away[0].t < CHANGE_MS) continue;
    close(away[0].t);
    seg = away;
    away = [];
  }
  if (frames.length) close(frames[frames.length - 1].t);
  return fixOctaves(notes);
}

/** O detector às vezes erra por uma oitava exata: traz a nota para perto das outras. */
function fixOctaves(notes: SungNote[]): SungNote[] {
  const mid = notes.length ? median(notes.map((n) => n.m)) : 0;
  return notes.map((n) => {
    const d = n.m - mid;
    return Math.abs(d) > 9 ? { ...n, m: n.m - Math.sign(d) * 12 } : n;
  });
}

/** Quanto subir a voz para as notas caírem nos furos, de preferência do 4 ao 7. */
function findShift(notes: SungNote[], near?: number): number {
  let best = 0;
  let min = Infinity;
  const mid = median(notes.map((n) => n.m));
  const from = near === undefined ? Math.floor(60 - mid) : near - 0.6;
  const to = near === undefined ? Math.ceil(96 - mid) : near + 0.6;
  for (let s = from; s <= to + 1e-6; s += 0.05) {
    let cost = 0;
    let weight = 0;
    for (const n of notes) {
      const m = n.m + s;
      const w = Math.min(600, n.end - n.start);
      const d = m - nearest(m)[0];
      const out = Math.max(0, 72 - m, m - 84);
      cost += w * (Math.min(4, d * d) + (near === undefined ? 0.012 * out : 0));
      weight += w;
    }
    if (cost / weight < min - 1e-9) {
      min = cost / weight;
      best = s;
    }
  }
  return best;
}

const quantize = (beats: number): [number, number] => {
  let best: [number, number] = [1, Infinity];
  for (const [d, extra] of DURATIONS) {
    const e = Math.log2(beats / d) ** 2 + extra;
    if (e < best[1]) best = [d, e];
  }
  return best;
};

/** Duração de uma batida (ms) que deixa as notas mais próximas de 1, ½, 2… */
function findBeat(lengths: number[], near?: number): number {
  let best = near ?? 600;
  let min = Infinity;
  const from = near ? near * 0.85 : 250;
  const to = near ? near * 1.15 : 1500;
  for (let b = from; b <= to; b *= 1.01) {
    let cost = 0;
    for (const l of lengths) cost += Math.min(1, quantize(l / b)[1]);
    cost = cost / lengths.length + (near ? 0 : 0.01 * Math.log2(b / 600) ** 2);
    if (cost < min) {
      min = cost;
      best = b;
    }
  }
  return best;
}

/** null: não ouviu pelo menos duas notas. `key`: tom e andamento da frase anterior da mesma canção. */
export function humToHoles(frames: HumFrame[], key?: HumKey): HumResult | null {
  const notes = sungNotes(frames);
  if (notes.length < 2) return null;
  const shift = findShift(notes, key?.shift);
  // de um começo ao outro; a última dura o que foi cantado
  const span = notes.map((n, i) => (i + 1 < notes.length ? notes[i + 1].start : n.end) - n.start);
  const beat = findBeat(span.length > 2 ? span.slice(0, -1) : span, key?.beat);
  const doubtful: number[] = [];
  const words: string[] = [];
  const write = (what: string, beats: number): void => void words.push(what + (beats === 1 ? '' : ':' + String(beats).replace('.', ',')));
  notes.forEach((n, i) => {
    const [m, hole] = nearest(n.m + shift);
    if (Math.abs(n.m + shift - m) > DOUBT_SEMITONES) doubtful.push(i + 1);
    const next = notes[i + 1];
    const silent = next ? (next.start - n.end) / beat : 0;
    if (silent >= REST_BEATS) {
      const held = quantize((n.end - n.start) / beat)[0];
      write(hole, held);
      write('p', quantize(Math.max(0.5, span[i] / beat - held))[0]);
    } else write(hole, quantize(span[i] / beat)[0]);
  });
  return { text: words.join(' '), notes: notes.length, doubtful, key: key ?? { shift, beat } };
}
