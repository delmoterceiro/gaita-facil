// Mede o atraso do microfone: o app toca bipes e vê quando os escuta.
import { getAudioContext } from './context';

export const BEEP_HZ = 880;
const BEEPS = 6;
const GAP = 0.7;
const LIMITS = [0.03, 0.35];

/** Atraso mediano (s) entre os bipes e a hora em que foram ouvidos; null = poucos ouvidos. */
export function estimateLag(starts: number[], heard: number[], outputDelay = 0): number | null {
  const d = starts
    .map((s) => heard.find((h) => h > s && h < s + GAP * 0.9))
    .flatMap((h, i) => (h === undefined ? [] : [h - starts[i]]))
    .sort((a, b) => a - b);
  if (d.length < BEEPS - 2) return null;
  const mid = d[d.length >> 1];
  // medidas muito espalhadas: havia outro som no ambiente
  if (d.at(-2)! - d[1] > 0.08) return null;
  return Math.min(LIMITS[1], Math.max(LIMITS[0], mid - outputDelay));
}

/** Uma medição em andamento: recebe cada leitura do microfone até terminar. */
export class LagMeter {
  private starts: number[] = [];
  private heard: number[] = [];
  private on = false;
  private end: number;

  constructor(private onDone: (lag: number | null) => void) {
    const ac = getAudioContext();
    const t0 = ac.currentTime + 0.5;
    for (let i = 0; i < BEEPS; i++) {
      const t = t0 + i * GAP;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = BEEP_HZ;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.7, t + 0.005);
      g.gain.setValueAtTime(0.7, t + 0.2);
      g.gain.linearRampToValueAtTime(0, t + 0.22);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.25);
      this.starts.push(t);
    }
    this.end = t0 + BEEPS * GAP;
  }

  /** Devolve true quando a medição acabou. */
  push(f: number): boolean {
    const ac = getAudioContext();
    const beep = f > 0 && Math.abs(1200 * Math.log2(f / BEEP_HZ)) < 60;
    if (beep && !this.on) this.heard.push(ac.currentTime);
    this.on = beep;
    if (ac.currentTime < this.end) return false;
    // só o atraso da entrada interessa: o aluno toca olhando a pauta
    this.onDone(estimateLag(this.starts, this.heard, ac.outputLatency || ac.baseLatency || 0));
    return true;
  }
}
