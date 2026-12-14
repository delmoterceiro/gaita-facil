// Músicas das apostilas do usuário: lidas de um arquivo local, ficam só no aparelho. Sem DOM.
import { HOLE_TO_MIDI } from '../harmonica/harmonica';
import type { Song } from './course';
import { passageDifficulty } from './training';
import type { Progress } from '../storage';

export interface TabSong {
  id: string;
  title: string;
  artist?: string;
  /** A gaita em Dó soa igual à gravação original. */
  same?: boolean;
  /** Uma frase por linha: "4 -4 5 | dica". A apostila não traz a duração das notas. */
  text: string;
}

const phrase = (line: string): { holes: string[]; cue: string } => {
  const [a, cue = ''] = line.split('|');
  return { holes: a.trim().split(/\s+/).filter(Boolean), cue: cue.trim() };
};
const readable = (text: string): boolean => {
  const lines = text.split('\n').map(phrase);
  return lines.flatMap((l) => l.holes).length > 1 && lines.every((l) => l.holes.length && l.holes.every((h) => h in HOLE_TO_MIDI));
};

/** null = não é o arquivo das músicas de gaita. */
export function readTabs(text: string): TabSong[] | null {
  let x: { app?: unknown; gaita?: unknown } | null;
  try {
    x = JSON.parse(text);
  } catch {
    return null;
  }
  if (x?.app !== 'estudo-musical' || !Array.isArray(x.gaita)) return null;
  return x.gaita.flatMap((s) =>
    s && typeof s.title === 'string' && typeof s.text === 'string' && typeof s.id === 'string' && /^g\w+$/.test(s.id) && readable(s.text)
      ? [{ id: s.id, title: s.title, text: s.text, same: s.same === true, ...(typeof s.artist === 'string' && { artist: s.artist }) }]
      : []);
}

/** Junta ao aparelho; uma música que já existe é trocada pela do arquivo. Devolve quantas são novas. */
export function addTabs(p: Progress, list: TabSong[]): number {
  const old = p.tabs ?? [];
  const fresh = list.filter((s) => !old.some((o) => o.id === s.id));
  p.tabs = [...old.map((o) => list.find((s) => s.id === o.id) ?? o), ...fresh];
  return fresh.length;
}

/** Saltos e trocas de ar em média, mais o que sai dos furos 4 a 7. */
export function tabDifficulty(holes: string[]): number {
  let steps = 0;
  for (let i = 1; i < holes.length; i++) if (holes[i] !== holes[i - 1]) steps += passageDifficulty(holes[i - 1], holes[i]);
  const far = holes.filter((h) => Math.abs(Number(h)) < 4 || Math.abs(Number(h)) > 7).length;
  return steps / holes.length + (4 * far) / holes.length + holes.length / 100;
}

/** Prontas para o treino, da mais fácil à mais difícil. */
export function tabSongs(p: Progress): Song[] {
  return (p.tabs ?? [])
    .filter((s) => typeof s.text === 'string' && readable(s.text))
    .map((s) => {
      const lines = s.text.split('\n').map(phrase);
      const song: Song = {
        id: s.id, title: s.title, untimed: true, cues: lines.map((l) => l.cue),
        about: (s.artist ? s.artist + '. ' : '') + (s.same ? 'Na gaita em Dó, combina com a gravação.' : 'Na gaita em Dó, soa em outro tom que a gravação.'),
        bars: lines.map((l) => l.holes.map((hole) => ({ hole, beats: 1 }))),
      };
      return { song, hard: tabDifficulty(lines.flatMap((l) => l.holes)) };
    })
    .sort((a, b) => a.hard - b.hard)
    .map((x) => x.song);
}
