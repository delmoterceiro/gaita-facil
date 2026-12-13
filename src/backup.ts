// Cópia do progresso em arquivo, para levar a outro aparelho ou endereço. Sem DOM.
import type { Progress } from './storage';

const MARK = 'estudo-musical';
/** Lista e tipo de cada campo que pode vir na cópia; o resto é ignorado. */
const SHAPE: Record<keyof Progress, 'object' | 'array' | 'string' | 'number' | 'boolean'> = {
  best: 'object', hits: 'object', at: 'object', runs: 'object', level: 'object', known: 'object',
  songs: 'array', sheets: 'array',
  last: 'string', song: 'string', theory: 'string', inst: 'string', module: 'string',
  sessions: 'number', tol: 'number', lag: 'number', guide: 'boolean',
};

export const exportProgress = (p: Progress, when: Date): string => JSON.stringify({ app: MARK, date: when.toISOString(), progress: p });

export interface Copy { date: Date; progress: Partial<Progress> }

/** Lê uma cópia; null = não é deste app. O atraso do microfone é de cada aparelho e fica de fora. */
export function readCopy(text: string): Copy | null {
  let x: { app?: unknown; date?: unknown; progress?: Record<string, unknown> } | null;
  try {
    x = JSON.parse(text);
  } catch {
    return null;
  }
  if (x?.app !== MARK || !x.progress || typeof x.progress !== 'object') return null;
  const progress: Record<string, unknown> = {};
  for (const [key, type] of Object.entries(SHAPE)) {
    const v = x.progress[key];
    const is = Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
    if (key !== 'lag' && is === type) progress[key] = v;
  }
  const texts = (list: unknown, keys: string[]): unknown[] =>
    (Array.isArray(list) ? list : []).filter((s) => s && keys.every((k) => typeof s[k] === 'string') && /^\w+$/.test(s.id));
  if (progress.songs) progress.songs = texts(progress.songs, ['id', 'title', 'text']);
  if (progress.sheets) progress.sheets = texts(progress.sheets, ['id', 'title', 'text']);
  const date = new Date(String(x.date));
  return { date: isNaN(date.getTime()) ? new Date(0) : date, progress };
}

/** Troca o progresso pelo da cópia, mas guarda as canções e cifras que só existem aqui. */
export function applyCopy(p: Progress, c: Copy): Progress {
  const keep = <T extends { id: string }>(mine: T[] = [], theirs: T[] = []): T[] => [...theirs, ...mine.filter((m) => !theirs.some((t) => t.id === m.id))];
  const songs = keep(p.songs, c.progress.songs);
  const sheets = keep(p.sheets, c.progress.sheets);
  return {
    best: {}, hits: {}, at: {}, runs: {}, level: {}, ...c.progress,
    ...(p.lag !== undefined && { lag: p.lag }),
    ...(songs.length && { songs }),
    ...(sheets.length && { sheets }),
  };
}
