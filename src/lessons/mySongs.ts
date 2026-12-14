// Canções escritas pelo usuário: ficam só no aparelho. Texto com furos → compassos. Sem DOM.
import { HOLE_TO_MIDI } from '../harmonica/harmonica';
import { BEATS_PER_BAR, type Song, type SongNote } from './course';
import type { HumKey } from '../singing/hum';
import type { Progress } from '../storage';

export interface MySong {
  id: string;
  title: string;
  /** Batidas por compasso. */
  meter: number;
  /** Como foi digitada: "4 -4 5:2 p". */
  text: string;
  /** De onde veio, quando foi importada. */
  about?: string;
  /** Tom e andamento de quem cantou, para as próximas frases combinarem. */
  hum?: HumKey;
}

export const MAX_NOTES = 400;
const MIN_NOTES = 2;

export interface Parsed {
  bars: SongNote[][];
  notes: number;
  /** O que corrigir; vazio = pronta para salvar. */
  error: string;
}

/**
 * "4" sopra, "-4" aspira, "p" é pausa; ":2" = duas batidas (sem nada, uma).
 * Os compassos se fecham sozinhos; "|" fecha antes da hora (música que começa antes do tempo 1).
 */
export function parseSong(text: string, meter = BEATS_PER_BAR): Parsed {
  const bars: SongNote[][] = [];
  let bar: SongNote[] = [];
  let sum = 0;
  let notes = 0;
  const close = (): void => {
    if (bar.length) bars.push(bar);
    bar = [];
    sum = 0;
  };
  const fail = (error: string): Parsed => ({ bars: [], notes, error });
  const words = text.replace(/[−–—]/g, '-').replace(/\|/g, ' | ').split(/\s+/).filter(Boolean);
  for (const w of words) {
    if (w === '|') {
      close();
      continue;
    }
    const m = /^(?:\+?(-?\d+)|[pr])(?::(\d*[.,]?\d+))?$/i.exec(w);
    if (!m && /\p{L}{3}/u.test(text)) return fail('Aqui vão só os números dos furos. Para achar a melodia, toque em "Cantar e achar os furos".');
    if (!m) return fail(/^-?\d+'/.test(w) ? `"${w}" é um bend, que ainda não vale aqui.` : `Não entendi "${w}".`);
    const hole = m[1] ?? '';
    if (hole && !(hole in HOLE_TO_MIDI)) return fail(`O furo "${hole}" não existe: vão de 1 a 10.`);
    const beats = m[2] ? Number(m[2].replace(',', '.')) : 1;
    if (beats < 0.25 || beats > 16 || beats % 0.25) return fail(`Duração que não vale em "${w}": use 0,5, 1, 1,5, 2, 3 ou 4.`);
    bar.push({ hole, beats });
    if (hole) notes++;
    sum += beats;
    if (sum >= meter) close();
  }
  close();
  if (notes > MAX_NOTES) return fail(`São ${notes} notas; o máximo é ${MAX_NOTES}.`);
  return { bars, notes, error: notes < MIN_NOTES ? 'Escreva pelo menos duas notas.' : '' };
}

/** As canções salvas, prontas para o treino; uma que não dê para ler fica de fora. */
export function mySongs(p: Progress): Song[] {
  return (p.songs ?? []).flatMap((s) => {
    const { bars, error } = parseSong(s.text, s.meter);
    return error ? [] : [{ id: s.id, title: s.title, meter: s.meter, bars, ...(typeof s.about === 'string' && { about: s.about }) }];
  });
}

/** Esquece acertos, tentativas e etapa de uma canção (apagada, ou com notas trocadas). */
function forget(p: Progress, id: string): void {
  for (const k of Object.keys(p.hits)) if (k.startsWith(`m:${id}:`)) delete p.hits[k];
  delete p.runs[id];
  delete p.level[id];
  delete p.at[id];
}

export function putSong(p: Progress, song: MySong): void {
  const list = (p.songs ??= []);
  const i = list.findIndex((s) => s.id === song.id);
  if (i < 0) return void list.push(song);
  if (list[i].text !== song.text || list[i].meter !== song.meter) forget(p, song.id);
  list[i] = song;
}

export function removeSong(p: Progress, id: string): void {
  p.songs = (p.songs ?? []).filter((s) => s.id !== id);
  if (p.song === id) delete p.song;
  forget(p, id);
}
