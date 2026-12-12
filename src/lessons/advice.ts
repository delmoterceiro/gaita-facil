// Depois de tocar "No tempo": o que vale a pena fazer em seguida (sem DOM).
import type { Song } from './course';
import { LEVELS, type Reason } from './timing';
import { buildTraining, phrasesOf } from './training';

/** Uma execução completa, resumida para guardar no aparelho. */
export interface Run {
  bpm: number;
  level: number;
  right: number;
  total: number;
  /** Notas erradas: posição na música e motivo. */
  misses: [number, Reason][];
}
export const MAX_RUNS = 3;
export const BPMS = [45, 60, 75, 90];
/** Com isto em duas execuções, o próximo nível é oferecido. */
const MASTERY = 0.9;
const TIMING: Reason[] = ['early', 'late', 'short', 'joined'];

export type Advice =
  | { kind: 'train'; text: string; label: string; itemId: string }
  | { kind: 'slower'; text: string; label: string; bpm: number }
  | { kind: 'level'; text: string; label: string; level: number };

/** Uma recomendação só, ou nada: um erro isolado não gera conselho. */
export function advise(song: Song, runs: Run[]): Advice | null {
  const last = runs.at(-1);
  if (!last || runs.length < 2) return null;
  const good = runs.slice(-2).every((r) => r.level === last.level && r.total > 0 && r.right / r.total >= MASTERY);
  if (good && last.level < LEVELS.length - 1) {
    const name = LEVELS[last.level + 1].name;
    return { kind: 'level', level: last.level + 1, label: `Subir para ${name}`, text: `Duas vezes muito bem! Que tal o nível ${name}, com menos folga no tempo?` };
  }
  const misses = last.misses;
  const timing = misses.filter(([, r]) => TIMING.includes(r)).length;
  const slower = BPMS.filter((b) => b < last.bpm).at(-1);
  if (timing >= 3 && timing > misses.length / 2 && slower)
    return { kind: 'slower', bpm: slower, label: `Tentar em ${slower}`, text: 'As notas estão certas, mas fora do tempo. Tente mais devagar.' };

  const count = new Map<number, number>();
  for (const r of runs.slice(-MAX_RUNS)) for (const [i, why] of r.misses) if (!TIMING.includes(why)) count.set(i, (count.get(i) ?? 0) + 1);
  const repeated = [...count].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  if (!repeated.length) return null;

  const notes = song.bars.flat();
  const items = buildTraining(song);
  const find = (stage: number, seq: string[]) =>
    items.find((c) => c.kind === 'drill' && c.stage === stage && c.seq.join(' ') === seq.join(' '));
  // frase em que está cada nota
  let start = 0;
  const phrases = phrasesOf(song).map((bars) => {
    const p = { from: start, holes: bars.flat().map((n) => n.hole) };
    start += p.holes.length;
    return p;
  });
  const phraseAt = (i: number): (typeof phrases)[number] => phrases.filter((p) => p.from <= i).at(-1)!;
  const worst = repeated[0][0];
  const phrase = phraseAt(worst);
  const crowded = repeated.filter(([i]) => phraseAt(i) === phrase).length >= 3;
  if (!crowded) {
    const before = notes.slice(0, worst).filter((n) => n.hole).at(-1);
    const pass = before && find(2, [before.hole, notes[worst].hole]);
    if (pass) return { kind: 'train', itemId: pass.id, label: `Treinar ${pass.seq.join(' → ')}`, text: `A passagem ${pass.seq.join(' → ')} falhou mais de uma vez.` };
  }
  const item = find(3, phrase.holes.filter(Boolean));
  if (!item || item.kind !== 'drill') return null;
  return { kind: 'train', itemId: item.id, label: `Treinar a ${item.title.toLowerCase()}`, text: `Os erros se repetem na ${item.title.toLowerCase()}.` };
}

/** Guarda só as últimas execuções. */
export const addRun = (runs: Run[] = [], r: Run): Run[] => [...runs, r].slice(-MAX_RUNS);
