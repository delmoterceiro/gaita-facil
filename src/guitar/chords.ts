// Acordes usados nas lições: casas e dedos de cada corda. Sem DOM.
import { STRINGS, type Pos } from './guitar';

export interface ChordShape {
  name: string;
  /** Nome falado: "Mi menor". */
  say: string;
  /** Casas, da 6ª à 1ª corda; null = não se toca. */
  frets: (number | null)[];
  /** Dedos, da 6ª à 1ª corda; 0 = nenhum. */
  fingers: number[];
  /** Pestana: casa e até que corda ela vai (6 = todas). */
  barre?: { fret: number; to: number };
}

const C = (name: string, say: string, frets: string, fingers: string, barre?: ChordShape['barre']): ChordShape => ({
  name, say, barre,
  frets: frets.split(' ').map((f) => (f === 'x' ? null : Number(f))),
  fingers: fingers.split(' ').map(Number),
});

const LIST: ChordShape[] = [
  // mão esquerda deitada de leve: nenhuma corda soa
  C('Abafado', 'Cordas abafadas', 'x x x x x x', '0 0 0 0 0 0'),
  C('Em', 'Mi menor', '0 2 2 0 0 0', '0 2 3 0 0 0'),
  C('E', 'Mi maior', '0 2 2 1 0 0', '0 2 3 1 0 0'),
  // dedo 1 na 3ª corda: é o dedo que guia as trocas entre A, D e E
  C('A', 'Lá maior', 'x 0 2 2 2 0', '0 0 2 1 3 0'),
  C('D', 'Ré maior', 'x x 0 2 3 2', '0 0 0 1 3 2'),
  C('G', 'Sol maior', '3 2 0 0 0 3', '3 2 0 0 0 4'),
  C('C', 'Dó maior', 'x 3 2 0 1 0', '0 3 2 0 1 0'),
  C('Am', 'Lá menor', 'x 0 2 2 1 0', '0 0 2 3 1 0'),
  C('B7', 'Si com sétima', 'x 2 1 2 0 2', '0 2 1 3 0 4'),
  C('Fmaj7', 'Fá com sétima maior', 'x x 3 2 1 0', '0 0 3 2 1 0'),
  C('Fá pequeno', 'Fá maior, só nas quatro cordas finas', 'x x 3 2 1 1', '0 0 3 2 1 1', { fret: 1, to: 2 }),
  C('F', 'Fá maior, com pestana', '1 3 3 2 1 1', '1 3 4 2 1 1', { fret: 1, to: 6 }),
  C('G com pestana', 'Sol maior, com pestana', '3 5 5 4 3 3', '1 3 4 2 1 1', { fret: 3, to: 6 }),
  C('Em na casa 7', 'Mi menor, na casa 7', 'x 7 9 9 8 7', '0 1 3 4 2 1', { fret: 7, to: 5 }),
  C('2 cordas na casa 5', 'Duas cordas na casa 5', 'x x x x 5 5', '0 0 0 0 1 1', { fret: 5, to: 2 }),
  C('3 cordas na casa 5', 'Três cordas na casa 5', 'x x x 5 5 5', '0 0 0 1 1 1', { fret: 5, to: 3 }),
  C('6 cordas na casa 5', 'Seis cordas na casa 5', '5 5 5 5 5 5', '1 1 1 1 1 1', { fret: 5, to: 6 }),
  C('6 cordas na casa 3', 'Seis cordas na casa 3', '3 3 3 3 3 3', '1 1 1 1 1 1', { fret: 3, to: 6 }),
  C('2 cordas na casa 1', 'Duas cordas na casa 1', 'x x x x 1 1', '0 0 0 0 1 1', { fret: 1, to: 2 }),
];

export const CHORD: Readonly<Record<string, ChordShape>> = Object.fromEntries(LIST.map((c) => [c.name, c]));

/** Cordas do acorde, da mais grossa à mais fina. */
export const chordPositions = (c: ChordShape): Pos[] => STRINGS.flatMap((s, i) => (c.frets[i] === null ? [] : [{ s, f: c.frets[i] }]));

