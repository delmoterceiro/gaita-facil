// Tempo de estudo, só para o resumo que a pessoa pede em Ajustes: sem meta nem cobrança. Sem DOM.

/**
 * Segundos por dia e por aparelho: "2026-12-14|a3f9"; teoria leva "|t" no fim.
 * Cada aparelho só mexe na sua parte, e assim juntar nunca conta duas vezes.
 */
export type Days = Record<string, number>;
export type Study = 'practice' | 'theory';

/** Teoria aberta sem nenhum toque por este tempo não conta mais como leitura. */
export const READING_MS = 2 * 60_000;

/** Dia no fuso do aparelho. */
export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function addSeconds(days: Days, now: Date, device: string, s: number, what: Study = 'practice'): void {
  const k = `${dayKey(now)}|${device}${what === 'theory' ? '|t' : ''}`;
  days[k] = (days[k] ?? 0) + s;
}

/** Tudo somado, de todos os aparelhos; `since` é o primeiro dia registrado. */
export function totals(days: Days = {}): { since: string | null; practice: number; theory: number } {
  const out = { since: null as string | null, practice: 0, theory: 0 };
  for (const [k, s] of Object.entries(days)) {
    const [day, , theory] = k.split('|');
    out[theory === 't' ? 'theory' : 'practice'] += s;
    if (!out.since || day < out.since) out.since = day;
  }
  return out;
}

export const spell = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
};

/** O resumo: só o que já foi feito, sem médias, dias vazios nem comparação. */
export function studySummary(days: Days | undefined): string[] {
  const { since, practice, theory } = totals(days);
  if (!since || practice + theory < 60) return ['Ainda não há um minuto registrado.'];
  return [`Desde ${since.split('-').reverse().join('/')}:`, `${spell(practice)} de prática`, `${spell(theory)} de teoria`];
}
