// Junta o progresso deste aparelho com o da conta. Sem DOM nem rede.
// `base` é o que os dois tinham em comum na última sincronização: mostra quem mudou o quê.
import { FROM_LIST } from '../backup';
import { MAX_RUNS } from '../lessons/advice';
import type { Progress } from '../storage';
import type { Check } from '../appTests';

export type Shared = Partial<Progress>;
type Rec = Record<string, unknown>;

const RECORDS = ['best', 'hits', 'at', 'runs', 'level', 'known', 'done', 'stop', 'days', 'checks'] as const;
const LISTS = ['songs', 'sheets'] as const;
const VALUES = ['last', 'song', 'theory', 'inst', 'guide', 'module', 'tol', 'goal'] as const;

/** Texto igual para conteúdo igual, sem depender da ordem dos campos. */
export const stable = (v: unknown): string =>
  JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(Object.entries(x as Rec).sort(([a], [b]) => (a < b ? -1 : 1))) : x)) ?? '';
const same = (a: unknown, b: unknown): boolean => stable(a) === stable(b);

/** O que vai para a conta: tudo, menos o atraso do microfone, as músicas das apostilas e as cifras abertas de uma lista. */
export function shared(p: Progress): Shared {
  const { lag: _, tabs: __, ...rest } = p;
  const s: Shared = JSON.parse(JSON.stringify(rest));
  if (s.sheets) s.sheets = s.sheets.filter((x) => !FROM_LIST.test(x.id));
  return merge({}, s, {}); // sem campos vazios nem desconhecidos
}

/** Devolve ao progresso o que é só deste aparelho. */
export function withLocal(s: Shared, p: Progress): Progress {
  const mine = (p.sheets ?? []).filter((x) => FROM_LIST.test(x.id));
  const sheets = [...(s.sheets ?? []), ...mine];
  return {
    best: {}, hits: {}, at: {}, runs: {}, level: {}, ...s,
    ...(p.lag !== undefined && { lag: p.lag }),
    ...(sheets.length && { sheets }),
    ...(p.tabs?.length && { tabs: p.tabs }),
  };
}

/** Só um lado mudou: vale ele. Um campo que sumiu nunca apaga o do outro. */
function pick<T>(base: T | undefined, mine: T | undefined, theirs: T | undefined, both: (a: T, b: T) => T): T | undefined {
  if (mine === undefined) return theirs;
  if (theirs === undefined || same(mine, theirs) || same(theirs, base)) return mine;
  return same(mine, base) ? theirs : both(mine, theirs);
}

/** Quando os dois lados mudaram a mesma lição. */
const BOTH: Record<(typeof RECORDS)[number], (a: never, b: never) => unknown> = {
  best: (a: number, b: number) => Math.min(a, b), // tempo: o menor é o melhor
  hits: (a: number, b: number) => Math.max(a, b),
  at: (a: string) => a,
  level: (a: number, b: number) => Math.max(a, b),
  known: (a: boolean, b: boolean) => a || b,
  done: (a: boolean, b: boolean) => a || b,
  stop: (a: string) => a,
  days: (a: number, b: number) => Math.max(a, b), // cada aparelho tem a sua parte do dia
  checks: (a: Check, b: Check) => (a.at >= b.at ? a : b), // vale a resposta mais nova
  runs: (a: unknown[], b: unknown[]) => [...b, ...a.filter((x) => !b.some((y) => same(x, y)))].slice(-MAX_RUNS),
};

type Item = { id: string; title: string };
/** Canções e cifras: apagar vale se o outro lado não mexeu; editadas nos dois, ficam as duas. */
function mergeList<T extends Item>(base: T[] = [], mine: T[] = [], theirs: T[] = []): T[] {
  const find = (l: T[], id: string): T | undefined => l.find((x) => x.id === id);
  const out: T[] = [];
  for (const id of new Set([...theirs, ...mine].map((x) => x.id))) {
    const b = find(base, id), m = find(mine, id), t = find(theirs, id);
    if (m && t) {
      if (same(m, t) || same(t, b)) out.push(m);
      else if (same(m, b)) out.push(t);
      else out.push(t, { ...m, id: id + '_2', title: m.title + ' (2)' });
    } else {
      const only = (m ?? t)!;
      if (!b || !same(only, b)) out.push(only);
    }
  }
  return out.filter((x, i) => out.findIndex((y) => y.id === x.id) === i);
}

export function merge(base: Shared, mine: Shared, theirs: Shared): Shared {
  const out: Rec = {};
  for (const k of RECORDS) {
    const b = (base[k] ?? {}) as Rec, m = (mine[k] ?? {}) as Rec, t = (theirs[k] ?? {}) as Rec;
    const rec: Rec = {};
    for (const id of new Set([...Object.keys(t), ...Object.keys(m)])) rec[id] = pick(b[id], m[id], t[id], BOTH[k] as (a: unknown, b: unknown) => unknown);
    if (Object.keys(rec).length) out[k] = rec;
  }
  for (const k of LISTS) {
    const list = mergeList<Item>(base[k], mine[k], theirs[k]);
    if (list.length) out[k] = list;
  }
  for (const k of VALUES) {
    const v = pick<unknown>(base[k], mine[k], theirs[k], (a) => a);
    if (v !== undefined) out[k] = v;
  }
  const n = base.sessions ?? 0, m = mine.sessions ?? 0, t = theirs.sessions ?? 0;
  const total = Math.max(m, t, m + t - n); // soma o que cada aparelho fez
  if (total) out.sessions = total;
  return out as Shared;
}
