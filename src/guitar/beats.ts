// Batidas ensinadas no curso. Sem DOM nem áudio.

export interface Beat {
  name: string;
  /** Batidas por compasso. */
  meter: number;
  /** "↓p" polegar, "↓ma" mão aberta, "↑i" indicador, "↓" e "↑" sem dedo marcado, "·" a mão passa sem tocar. */
  pattern: string[];
}
const B = (name: string, pattern: string, meter = 4): Beat => ({ name, meter, pattern: pattern.split(' ') });

export const BEATS = {
  pendulo: B('Pêndulo', '↓ ↑ ↓ ↑ ↓ ↑ ↓ ↑'),
  uma: B('Uma descida por compasso', '↓ · · ·'),
  quatro: B('Quatro descidas', '↓ ↓ ↓ ↓'),
  sobe: B('Para baixo e para cima', '↓ · ↓ ↑ ↓ · ↓ ↑'),
  balada: B('Balada', '↓p · ↓ma ↑i ↓p · ↓ma ↑i'),
  valsa: B('Valsa', '↓p ↓ma ↓ma', 3),
  dedilhado: B('Dedilhado', 'p i m a m i', 3),
} satisfies Record<string, Beat>;
export type BeatId = keyof typeof BEATS;

export interface Stroke {
  /** O que a mão faz: seta, ou a letra do dedo no dedilhado. */
  arrow: string;
  finger: string;
  /** A mão passa sem encostar nas cordas. */
  air: boolean;
  /** "1", "e", "2"… */
  count: string;
}
/** Cada parte do compasso pronta para desenhar. A mão desce no número e sobe no "e", mesmo no ar. */
export function strokes(pattern: string[], meter: number): Stroke[] {
  const per = pattern.length / meter;
  const picking = pattern.includes('p');
  return pattern.map((t, i) => {
    const air = t === '·';
    const sign = /[↓↑]/.test(t) ? t[0] : '';
    return {
      arrow: air ? (picking ? '·' : i % per ? '↑' : '↓') : sign || t,
      finger: sign ? t.slice(1) : '',
      air,
      count: i % per ? 'e' : String(i / per + 1),
    };
  });
}
