// Busca de músicas: por nome ou origem, por dificuldade e pelos furos que o aluno já sabe. Sem DOM.
import type { Progress } from '../storage';
import { songHoles, type Song } from './course';
import { creditText } from './credits';
import { MODULES } from './modules';
import { isDone } from './place';
import { tabDifficulty } from './tabs';
import { buildTraining, hitsToPass, songDone } from './training';

/** Notas até as quais a música é 1, 2, 3 e 4; acima disso, 5. */
const STEPS = [1.45, 1.8, 2.2, 3];

/** 1 a 5: saltos, trocas de ar, notas curtas e tamanho. Sair dos furos 4 a 7 é pelo menos 3. */
export function difficulty(s: Song): number {
  const holes = songHoles(s);
  if (!holes.length) return 1;
  const short = s.untimed ? 0 : s.bars.flat().filter((n) => n.hole && n.beats < 1).length / holes.length;
  const score = tabDifficulty(holes) + short;
  const far = holes.some((h) => Math.abs(Number(h)) < 4 || Math.abs(Number(h)) > 7);
  return Math.max(s.level ?? 1, far ? 3 : 1, STEPS.filter((x) => score >= x).length + 1);
}

/** Furos que aparecem em lições e músicas já concluídas. Leitura não conta. */
export function knownHoles(p: Progress, songs: Song[]): Set<string> {
  const known = new Set<string>();
  for (const c of MODULES.flatMap((m) => m.items)) {
    if (c.kind === 'theory' || c.kind === 'skill' || !isDone(p, c.id, hitsToPass(c))) continue;
    for (const h of c.kind === 'rhythm' ? c.bars.flat().map((n) => n.hole) : c.seq) if (h) known.add(h);
  }
  for (const s of songs)
    if (songDone(p, s)) songHoles(s).forEach((h) => known.add(h));
    // a primeira etapa do treino é justamente "cada furo com som limpo"
    else if (isDone(p, buildTraining(s)[0].id, 1)) buildTraining(s)[0].seq.forEach((h) => known.add(h));
  return known;
}

export interface Found {
  song: Song;
  level: number;
  /** Furos que a música usa e o aluno ainda não treinou. */
  missing: string[];
}

const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const byHole = (a: string, b: string): number => Math.abs(Number(a)) - Math.abs(Number(b)) || Number(b) - Number(a);

/** Da mais fácil à mais difícil. `max` = maior dificuldade aceita. */
export function findSongs(songs: Song[], known: Set<string>, q: { text: string; max: number; onlyKnown: boolean }): Found[] {
  const words = fold(q.text).split(/\s+/).filter(Boolean);
  return songs
    .filter((s) => {
      const t = fold(`${s.title} ${creditText(s)} ${s.about ?? ''}`);
      return words.every((w) => t.includes(w));
    })
    .map((song) => ({ song, level: difficulty(song), missing: [...new Set(songHoles(song))].filter((h) => !known.has(h)).sort(byHole) }))
    .filter((f) => f.level <= q.max && (!q.onlyKnown || !f.missing.length))
    .sort((a, b) => a.level - b.level || a.missing.length - b.missing.length || a.song.title.localeCompare(b.song.title, 'pt-BR'));
}
