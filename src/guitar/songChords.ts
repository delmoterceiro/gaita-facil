// Acordes de uma cifra: quais são, como se montam e o grau de dificuldade. Sem DOM.
import { CHORD, type ChordShape } from './chords';
import { isChordLine } from './sheets';

const LETTERS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SPOKEN = ['Dó', 'Dó sustenido', 'Ré', 'Ré sustenido', 'Mi', 'Fá', 'Fá sustenido', 'Sol', 'Sol sustenido', 'Lá', 'Lá sustenido', 'Si'];
const FLATS: Record<string, string> = { 'D#': 'Eb', 'G#': 'Ab', 'A#': 'Bb' };
const KINDS: Record<string, string> = { '': 'maior', m: 'menor', '7': 'com sétima', m7: 'menor com sétima', '7M': 'com sétima maior', '4': 'com quarta', '9': 'com nona' };

const S = (name: string, say: string, frets: string, fingers: string): ChordShape => ({
  name, say,
  frets: frets.split(' ').map((f) => (f === 'x' ? null : Number(f))),
  fingers: fingers.split(' ').map(Number),
});
/** Acordes abertos, sem pestana, pelo nome usado aqui. */
const OPEN: Record<string, ChordShape> = Object.fromEntries([
  ...['Em', 'E', 'A', 'D', 'G', 'C', 'Am', 'B7'].map((n) => CHORD[n]),
  { ...CHORD.Fmaj7, name: 'F7M' },
  S('Dm', 'Ré menor', 'x x 0 2 3 1', '0 0 0 2 3 1'),
  S('E7', 'Mi com sétima', '0 2 0 1 0 0', '0 2 0 1 0 0'),
  S('A7', 'Lá com sétima', 'x 0 2 0 2 0', '0 0 2 0 3 0'),
  S('D7', 'Ré com sétima', 'x x 0 2 1 2', '0 0 0 2 1 3'),
  S('G7', 'Sol com sétima', '3 2 0 0 0 1', '3 2 0 0 0 1'),
  S('C7', 'Dó com sétima', 'x 3 2 3 1 0', '0 3 2 4 1 0'),
  S('Am7', 'Lá menor com sétima', 'x 0 2 0 1 0', '0 0 2 0 1 0'),
  S('Em7', 'Mi menor com sétima', '0 2 0 0 0 0', '0 2 0 0 0 0'),
  S('A7M', 'Lá com sétima maior', 'x 0 2 1 2 0', '0 0 2 1 3 0'),
  S('D7M', 'Ré com sétima maior', 'x x 0 2 2 2', '0 0 0 1 2 3'),
  S('C7M', 'Dó com sétima maior', 'x 3 2 0 0 0', '0 3 2 0 0 0'),
  S('E7M', 'Mi com sétima maior', '0 2 1 1 0 0', '0 3 1 2 0 0'),
  S('G7M', 'Sol com sétima maior', '3 2 0 0 0 2', '3 1 0 0 0 2'),
  S('E4', 'Mi com quarta', '0 2 2 2 0 0', '0 2 3 4 0 0'),
  S('A4', 'Lá com quarta', 'x 0 2 2 3 0', '0 0 1 2 3 0'),
  S('D4', 'Ré com quarta', 'x x 0 2 3 3', '0 0 0 1 3 4'),
  S('A9', 'Lá com nona', 'x 0 2 2 0 0', '0 0 1 2 0 0'),
  S('D9', 'Ré com nona', 'x x 0 2 3 0', '0 0 0 1 3 0'),
  S('C9', 'Dó com nona', 'x 3 2 0 3 0', '0 2 1 0 3 0'),
].map((c) => [c.name, c]));

/** Desenhos com pestana que andam pelo braço: casas a partir da pestana, e dedos. */
const ON_6: Record<string, [string, string]> = {
  '': ['0 2 2 1 0 0', '1 3 4 2 1 1'], m: ['0 2 2 0 0 0', '1 3 4 1 1 1'], '7': ['0 2 0 1 0 0', '1 3 1 2 1 1'], m7: ['0 2 0 0 0 0', '1 3 1 1 1 1'],
};
const ON_5: Record<string, [string, string]> = {
  '': ['x 0 2 2 2 0', '0 1 2 3 4 1'], m: ['x 0 2 2 1 0', '0 1 3 4 2 1'], '7': ['x 0 2 0 2 0', '0 1 3 1 4 1'], m7: ['x 0 2 0 1 0', '0 1 3 1 2 1'], '7M': ['x 0 2 1 2 0', '0 1 3 2 4 1'],
};

export interface SongChord {
  /** Nome simples, sem o baixo: "G/B" vira "G". */
  name: string;
  /** null: acorde que o app não sabe desenhar. */
  shape: ChordShape | null;
  /** Acorde mais simples que serve no lugar; o desenho é dele. */
  instead?: string;
  level: 'open' | 'barre' | 'hard';
}

/** Lê um acorde da cifra; null = não é acorde. */
export function readChord(text: string): SongChord | null {
  const m = text.replace(/[(),.]/g, '').match(/^([A-G])([#b]?)(.*?)(?:\/[A-G][#b]?)?$/);
  if (!m) return null;
  const root = (LETTERS.indexOf(m[1]) + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
  const q = m[3].replace(/^min|^-(?!\d)/, 'm').replace(/^maj7|^7\+|^M7|^7maj/, '7M').replace(/^sus4?$|^4sus$/, '4').replace(/^sus2$|^add9$/, '9').replace(/^5$|^maj$|^M$/, '');
  const letter = FLATS[LETTERS[root]] ?? LETTERS[root];
  const name = letter + q;
  if (OPEN[name]) return { name, shape: OPEN[name], level: 'open' };
  const barre = KINDS[q] && (ON_6[q] || ON_5[q]);
  if (!barre) {
    // sem desenho para o acorde cheio: sugere o mais simples da mesma família
    const base = /°|º|dim|aug|5/.test(q) ? null : /^m(?!aj)/.test(q) ? (/7|9|11|13/.test(q) ? 'm7' : 'm') : /^7M/.test(q) ? '7M' : /^7|13|11/.test(q) ? '7' : /^[69]/.test(q) ? '' : null;
    const easy = base === null ? null : readChord(letter + base);
    return { name, shape: easy?.shape ?? null, instead: easy?.name, level: 'hard' };
  }
  const at6 = (root - 4 + 12) % 12 || 12;
  const at5 = (root - 9 + 12) % 12 || 12;
  const low = ON_6[q] && (!ON_5[q] || at6 <= at5);
  const fret = low ? at6 : at5;
  const [frets, fingers] = (low ? ON_6 : ON_5)[q];
  const shape = S(name, `${letter.endsWith('b') ? SPOKEN[(root + 1) % 12].replace(/ .*/, '') + ' bemol' : SPOKEN[root]} ${KINDS[q]}, com pestana`, frets, fingers);
  shape.frets = shape.frets.map((f) => (f === null ? null : f + fret));
  shape.barre = { fret, to: low ? 6 : 5 };
  return { name, shape, level: 'barre' };
}

export const GRADES = ['Fácil', 'Médio', 'Difícil'] as const;
export interface SongInfo {
  chords: SongChord[];
  /** Índice em GRADES. */
  grade: number;
}

/** Acordes na ordem em que aparecem e uma estimativa do grau, só pela mão esquerda. */
export function songInfo(text: string): SongInfo {
  const found = new Map<string, SongChord>();
  for (const line of text.split('\n')) {
    // "Intro: Am G" também conta
    const body = line.replace(/^\s*(?:[\p{L}\d ()ºª]{2,24}:|\(?(?:intro|introdução|refrão|instrumental|solo|fim)\)?(?=\s))/iu, '');
    if (!isChordLine(body)) continue;
    for (const w of body.trim().split(/\s+/)) {
      const c = readChord(w.replace(/^\(/, '').replace(/(^[^(]*)\)$/, '$1'));
      if (c) found.set(c.name, c);
    }
  }
  const chords = [...found.values()];
  const count = (l: SongChord['level']): number => chords.filter((c) => c.level === l).length;
  const barre = count('barre');
  const hard = count('hard');
  const grade = !barre && !hard && chords.length <= 6 ? 0 : barre <= 2 && hard <= 1 && chords.length <= 9 ? 1 : 2;
  return { chords, grade };
}

/** Acordes da música que faltam aprender. */
export const missing = (i: SongInfo, known: Readonly<Record<string, boolean>>): string[] => i.chords.filter((c) => !known[c.name]).map((c) => c.name);
