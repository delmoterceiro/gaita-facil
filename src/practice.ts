// Tempo de estudo por dia, meta e dias seguidos. Sem DOM.

/** Segundos por dia e por aparelho: "2026-12-14|a3f9". Cada aparelho só mexe na sua parte, e assim juntar nunca conta duas vezes. */
export type Days = Record<string, number>;

export const GOALS = [5, 10, 15, 20, 30, 45, 60];
export const GOAL = 15;
/** Minutos para o dia contar na sequência: menos que a meta, para um dia corrido não zerar tudo. */
export const MIN_DAY = 5;

/** Dia no fuso do aparelho. */
export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** `back` dias antes. */
export const daysAgo = (now: Date, back: number): Date => new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, 12);

export function addSeconds(days: Days, now: Date, device: string, s: number): void {
  const k = `${dayKey(now)}|${device}`;
  days[k] = (days[k] ?? 0) + s;
}

/** Segundos de cada dia, somando os aparelhos. */
export function totals(days: Days = {}): Map<string, number> {
  const out = new Map<string, number>();
  for (const [k, s] of Object.entries(days)) {
    const day = k.split('|')[0];
    out.set(day, (out.get(day) ?? 0) + s);
  }
  return out;
}

/** Dias seguidos de estudo. Hoje ainda sem estudo não quebra a sequência. */
export function streak(days: Days | undefined, now: Date): number {
  const t = totals(days);
  const counts = (back: number): boolean => (t.get(dayKey(daysAgo(now, back))) ?? 0) >= MIN_DAY * 60;
  let n = counts(0) ? 1 : 0;
  for (let back = 1; counts(back); back++) n++;
  return n;
}

/** Os últimos `n` dias, do mais antigo até hoje. */
export function lastDays(days: Days | undefined, now: Date, n: number): { date: Date; seconds: number }[] {
  const t = totals(days);
  return Array.from({ length: n }, (_, i) => {
    const date = daysAgo(now, n - 1 - i);
    return { date, seconds: t.get(dayKey(date)) ?? 0 };
  });
}

/** Meta repartida: aquecer, lição e música. */
export function plan(goal: number): [number, number, number] {
  const warm = Math.max(1, Math.round(goal * 0.2));
  const song = Math.max(1, Math.round(goal * 0.3));
  return [warm, goal - warm - song, song];
}

export const spell = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
};
