// Cópia do progresso em arquivo, para levar a outro aparelho ou endereço. Sem DOM.
import type { Progress } from './storage';

const MARK = 'estudo-musical';
/** Lista e tipo de cada campo que pode vir na cópia; o resto é ignorado. */
const SHAPE: Record<keyof Progress, 'object' | 'array' | 'string' | 'number' | 'boolean'> = {
  best: 'object', hits: 'object', at: 'object', runs: 'object', level: 'object', known: 'object', done: 'object', stop: 'object', days: 'object', checks: 'object',
  songs: 'array', sheets: 'array', tabs: 'array',
  last: 'string', song: 'string', theory: 'string', inst: 'string', module: 'string',
  sessions: 'number', goal: 'number', tol: 'number', lag: 'number', guide: 'boolean',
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
  if (progress.tabs) progress.tabs = texts(progress.tabs, ['id', 'title', 'text']);
  const date = new Date(String(x.date));
  return { date: isNaN(date.getTime()) ? new Date(0) : date, progress };
}

/** Troca o progresso pelo da cópia, mas guarda as canções e cifras que só existem aqui. */
export function applyCopy(p: Progress, c: Copy): Progress {
  const keep = <T extends { id: string }>(mine: T[] = [], theirs: T[] = []): T[] => [...theirs, ...mine.filter((m) => !theirs.some((t) => t.id === m.id))];
  const songs = keep(p.songs, c.progress.songs);
  const sheets = keep(p.sheets, c.progress.sheets);
  const tabs = keep(p.tabs, c.progress.tabs);
  // cada aparelho tem a sua parte do dia: ficam as duas
  const days = { ...p.days, ...c.progress.days };
  return {
    best: {}, hits: {}, at: {}, runs: {}, level: {}, ...c.progress,
    ...(Object.keys(days).length && { days }),
    ...(p.lag !== undefined && { lag: p.lag }),
    ...(songs.length && { songs }),
    ...(sheets.length && { sheets }),
    ...(tabs.length && { tabs }),
  };
}

/** Cifras abertas de uma lista (e as músicas das apostilas): pesam muito para um link e podem ser abertas de novo. */
export const FROM_LIST = /^a[0-9a-f]{10}$/;

const pipe = (b: Blob, t: CompressionStream | DecompressionStream): Promise<ArrayBuffer> =>
  new Response(b.stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array<ArrayBuffer>>)).arrayBuffer();

/** A cópia compactada, para ir no próprio link (depois do #, que não é enviado a nenhum servidor). */
export async function toLink(p: Progress, when: Date): Promise<string> {
  const light = { ...p, tabs: undefined, sheets: p.sheets?.filter((s) => !FROM_LIST.test(s.id)) };
  const bytes = new Uint8Array(await pipe(new Blob([exportProgress(light, when)]), new CompressionStream('deflate-raw')));
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function fromLink(code: string): Promise<Copy | null> {
  try {
    const raw = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    return readCopy(new TextDecoder().decode(await pipe(new Blob([bytes]), new DecompressionStream('deflate-raw'))));
  } catch {
    return null;
  }
}
