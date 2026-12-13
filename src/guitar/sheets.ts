// Cifras coladas pelo usuário: ficam só no aparelho. Sem DOM.
import type { Progress } from '../storage';

export interface Sheet {
  id: string;
  title: string;
  text: string;
  /** Velocidade da rolagem, 1 a 10. */
  speed: number;
  /** Tamanho da letra escolhido; sem ele, a linha mais longa cabe na tela. */
  size?: number;
}
export const SPEEDS = { min: 1, max: 10, start: 3 };
export const SIZES = { min: 10, max: 30 };

const CHORD = /^\(?[A-G](#|b)?(maj|min|dim|aug|sus|add|m|M|º|°|\+|-|\d|#|b|[()/,]|[A-G])*\)?$/;
const MARK = /^(\||\|\||%|-|[x×]\d+|\d+[x×]|\(\d*[x×]?\d*\))$/i;

/** Linha só de acordes: "G   D/F#   Em7". Uma frase que começa com "A" ou "E" não conta. */
export function isChordLine(line: string): boolean {
  const words = line.trim().split(/\s+/);
  return words.some((w) => CHORD.test(w)) && words.every((w) => CHORD.test(w) || MARK.test(w));
}

/** Texto colado sem sobras: tabulação vira espaço, sem linhas vazias repetidas. */
export const cleanSheet = (t: string): string =>
  t.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/[  ]+$/gm, '').replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');

/** Tamanho de letra em que a linha mais longa cabe. `ratio`: largura da letra, em relação à altura. */
export function fitSize(text: string, width: number, ratio = 0.6): number {
  const longest = Math.max(1, ...text.split('\n').map((l) => l.length));
  return Math.max(12, Math.min(18, Math.floor(width / (longest * ratio))));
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
