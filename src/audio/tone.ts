// Nota de referência.
import { getAudioContext } from './context';
import { beep } from './voice';
import { midiToFreq } from '../detection/pitch';

/** Toca a nota e retorna até quando (performance.now) a detecção deve ignorar o som. */
export function playTone(m: number): number {
  const ac = getAudioContext();
  beep(ac, 'triangle', midiToFreq(m), ac.currentTime + 0.02, 1.2, 0.3);
  return performance.now() + 1500;
}
