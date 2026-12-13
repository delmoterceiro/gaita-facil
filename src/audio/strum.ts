// Som da mão direita: batida no acorde, dedilhado e cordas abafadas.
import { string } from './voice';
import { OPEN, STRINGS, midiOf } from '../guitar/guitar';
import { chordPositions, type ChordShape } from '../guitar/chords';
import { FINGER_STRING } from '../guitar/lessons';

/** Toca uma parte da batida. `slot` e `spb`: duração da parte e da batida, em segundos. */
export function strum(ac: AudioContext, c: ChordShape, token: string, at: number, slot: number, spb: number, vol = 1): OscillatorNode[] {
  if (token === '·') return [];
  const all = chordPositions(c);
  const hand = token[0] === '↓' || token[0] === '↑';
  if (!all.length) // cordas abafadas: só o "tchac"
    return STRINGS.map((s, k) => string(ac, OPEN[s], at + k * 0.006, 0.07, 0.06 * vol));
  const part = token === '↓p' ? all.slice(0, 3) : token === '↓ma' ? all.slice(-4) : token[0] === '↓' ? all : token[0] === '↑' ? all.slice(-3).reverse()
    : token === 'p' ? [all[0]] : all.filter((p) => p.s === FINGER_STRING[token]);
  return part.map((p, k) => string(ac, midiOf(p), at + k * 0.015, hand ? slot * 1.8 : spb * 1.5, (part.length > 1 ? 0.1 : 0.25) * vol));
}
