// Som de corda puxada, com harmônicos para se ouvir até em alto-falante de celular.
import { getAudioContext } from './context';
import { midiToFreq } from '../detection/pitch';

const SECONDS = 1.6;

/** Toca as notas em sequência e devolve até quando (performance.now) não se deve escutar. */
export function pluck(midis: number[], gap = 0.6): number {
  const ac = getAudioContext();
  midis.forEach((m, i) => {
    const at = ac.currentTime + 0.03 + i * gap;
    const f = midiToFreq(m);
    const o = ac.createOscillator();
    const lp = ac.createBiquadFilter();
    const g = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.value = f;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.max(1400, f * 6), at);
    lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 1.5), at + SECONDS);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.3, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, at + SECONDS);
    o.connect(lp).connect(g).connect(ac.destination);
    o.start(at);
    o.stop(at + SECONDS);
  });
  return performance.now() + ((midis.length - 1) * gap + SECONDS + 0.15) * 1000;
}
