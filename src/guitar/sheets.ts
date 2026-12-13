// Cifras coladas pelo usuário: ficam só no aparelho. Sem DOM.
import type { Progress } from '../storage';

export interface Sheet {
  id: string;
  title: string;
  artist?: string;
  text: string;
  /** Velocidade da rolagem, 1 a 10. */
  speed: number;
  /** Tamanho da letra escolhido; sem ele, a linha mais longa cabe na tela. */
  size?: number;
}
export const SPEEDS = { min: 1, max: 10, start: 3 };
export const SIZES = { min: 10, max: 30 };

const CHORD = /^\(?[A-G](#|b)?(maj|min|dim|aug|sus|add|m|M|º|°|\+|-|\d|#|b|[()/,]|[A-G])*\)?$/;
const MARK = /^([()[\]]|\||\|\||%|-|[x×]\d+|\d+[x×]|\(\d*[x×]?\d*\))$/i;

/** Linha só de acordes: "G   D/F#   Em7". Uma frase que começa com "A" ou "E" não conta. */
export function isChordLine(line: string): boolean {
  const words = line.trim().split(/\s+/);
  return words.some((w) => CHORD.test(w)) && words.every((w) => CHORD.test(w) || MARK.test(w));
}

/** Texto colado sem sobras: tabulação vira espaço, sem linhas vazias repetidas. */
export const cleanSheet = (t: string): string =>
  t.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/[  ]+$/gm, '').replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');

/** Tamanho de letra em que a linha mais longa cabe, sem ficar pequena demais. `ratio`: largura da letra, em relação à altura. */
export function fitSize(text: string, width: number, ratio = 0.6): number {
  const longest = Math.max(1, ...text.split('\n').map((l) => l.length));
  return Math.max(14, Math.min(18, Math.floor(width / (longest * ratio))));
}

/** Linha de tablatura: quebrada, perde o sentido. */
const TAB = /-{3,}.*\||\|.*-{3,}/;

/** Quebra as linhas largas; acorde e letra são cortados no mesmo ponto, para o acorde não sair do lugar. */
export function wrapSheet(text: string, cols: number): string[] {
  const lines = text.split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (TAB.test(lines[i])) {
      out.push(lines[i]);
      continue;
    }
    const pair = isChordLine(lines[i]) && lines[i + 1]?.trim() && !isChordLine(lines[i + 1]) && !TAB.test(lines[i + 1]);
    let a = pair ? [lines[i], lines[++i]] : [lines[i]];
    while (Math.max(...a.map((l) => l.trimEnd().length)) > cols) {
      const free = (at: number): boolean => a.every((l) => (l[at] ?? ' ') === ' ' || (l[at - 1] ?? ' ') === ' ');
      let at = cols;
      while (at > cols / 3 && !free(at)) at--;
      if (!free(at)) at = cols;
      const head = a.map((l) => l.slice(0, at).trimEnd());
      out.push(...(head.some((l) => l) ? head.filter((l, k) => l || !k) : []));
      a = a.map((l) => l.slice(at));
      // a continuação começa na margem
      const pad = Math.min(...a.filter((l) => l.trim()).map((l) => l.search(/\S/)));
      a = a.map((l) => l.slice(pad));
    }
    out.push(...a.map((l) => l.trimEnd()));
  }
  return out;
}

/** Lista de cifras em arquivo, montada fora do app. null = não é uma lista. */
export function readSheets(text: string): Sheet[] | null {
  let x: { app?: unknown; cifras?: unknown } | null;
  try {
    x = JSON.parse(text);
  } catch {
    return null;
  }
  if (x?.app !== 'estudo-musical' || !Array.isArray(x.cifras)) return null;
  return x.cifras.flatMap((s) =>
    s && typeof s.title === 'string' && typeof s.text === 'string' && typeof s.id === 'string' && /^\w+$/.test(s.id)
      ? [{ id: s.id, title: s.title, text: s.text, speed: SPEEDS.start, ...(typeof s.artist === 'string' && s.artist && { artist: s.artist }) }]
      : []);
}

/** Junta as novas às do aparelho, sem tocar nas que já existem. Devolve quantas entraram. */
export function addSheets(p: Progress, list: Sheet[]): number {
  const have = new Set((p.sheets ?? []).map((s) => s.id));
  const fresh = list.filter((s) => !have.has(s.id) && !!have.add(s.id));
  p.sheets = [...(p.sheets ?? []), ...fresh];
  return fresh.length;
}

export function putSheet(p: Progress, s: Sheet): void {
  const list = (p.sheets ??= []);
  const i = list.findIndex((x) => x.id === s.id);
  if (i < 0) list.push(s);
  else list[i] = s;
}
export function removeSheet(p: Progress, id: string): void {
  p.sheets = (p.sheets ?? []).filter((s) => s.id !== id);
}
