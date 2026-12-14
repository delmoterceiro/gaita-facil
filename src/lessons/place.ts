// Onde o aluno parou de verdade: vale a lição em que ele acertou algo, não a que só abriu. Sem DOM.
import type { Progress } from '../storage';

type Course = 'gai' | 'vio';
/** Uma lição na ordem do curso; `need` = acertos para concluir. */
export interface Stop { key: string; id: string; need: number; /** Leitura: não conta como pulada. */ optional?: boolean }

/** `done` não volta atrás: refazer uma lição não apaga a conclusão. */
export const isDone = (p: Progress, id: string, need: number): boolean => !!p.done?.[id] || (need > 0 && (p.hits[id] || 0) >= need);

/** Conta um acerto ou a conclusão. Refazer uma lição já concluída não muda onde o aluno parou. */
export function practiced(p: Progress, course: Course, s: Stop, finished: boolean): void {
  if (!p.done?.[s.id]) (p.stop ??= {})[course] = s.key;
  if (finished) (p.done ??= {})[s.id] = true;
}

/** Índice da lição em que o aluno deve continuar; null = ainda não treinou nada. */
export function resumeAt(p: Progress, course: Course, list: Stop[]): number | null {
  const stop = p.stop?.[course];
  let i = list.findIndex((s) => s.key === stop);
  // a lição mudou de módulo desde então
  if (i < 0 && stop) i = list.findIndex((s) => s.id === stop.split('|').at(-1));
  // progresso de antes deste registro: a última em que há algum acerto ou tempo
  if (i < 0) i = list.findLastIndex((s) => p.hits[s.id] > 0 || p.best[s.id] > 0);
  if (i < 0) return null;
  while (i < list.length - 1 && isDone(p, list[i].id, list[i].need)) i++;
  return i;
}

/** Índices das lições não concluídas antes de onde o aluno está. */
export function skippedAt(p: Progress, course: Course, list: Stop[]): number[] {
  const at = resumeAt(p, course, list) ?? 0;
  return list.flatMap((s, i) => (i < at && !s.optional && !isDone(p, s.id, s.need) ? [i] : []));
}

/** Lições de `list` ainda por concluir (leitura não conta). */
export const missingIn = (p: Progress, list: Stop[]): Stop[] => list.filter((s) => !s.optional && !isDone(p, s.id, s.need));

/** "Faltam 2 lições" / "Falta 1 lição". */
export const missingText = (n: number): string => (n === 1 ? 'Falta 1 lição' : `Faltam ${n} lições`);
