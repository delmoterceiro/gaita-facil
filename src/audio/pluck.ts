// Cordas do violão, uma depois da outra.
import { getAudioContext } from './context';
import { string } from './voice';

const SECONDS = 1.6;

/** Toca as notas em sequência e devolve até quando (performance.now) não se deve escutar. */
export function pluck(midis: number[], gap = 0.6): number {
  const ac = getAudioContext();
  midis.forEach((m, i) => string(ac, m, ac.currentTime + 0.03 + i * gap, SECONDS, 0.3));
  return performance.now() + ((midis.length - 1) * gap + SECONDS + 0.15) * 1000;
}
