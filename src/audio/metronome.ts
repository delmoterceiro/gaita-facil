// Metrônomo avulso: cada clique é agendado pelo relógio do áudio, que não atrasa quando a tela demora.
import { getAudioContext } from './context';
import { beep, silence } from './voice';

export const BPM_MIN = 40;
export const BPM_MAX = 208;
export const clampBpm = (n: number): number => Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(n)));

/** Segundos agendados à frente: curto, para a velocidade nova valer logo. */
const AHEAD = 0.15;

export interface Pace { bpm: number; meter: number; half: boolean }
export interface Click { at: number; beat: number; off: boolean }

/** Próximos cliques a partir de `c`, até `until`. `beat` começa em 0; `off` é o "e" entre duas batidas. */
export function clicksUntil(c: Click, p: Pace, until: number): { due: Click[]; next: Click } {
  const due: Click[] = [];
  let { at, beat, off } = c;
  beat %= p.meter; // o compasso pode ter encurtado
  while (at < until) {
    if (!off || p.half) due.push({ at, beat, off });
    at += 30 / p.bpm;
    if (off) beat = (beat + 1) % p.meter;
    off = !off;
  }
  return { due, next: { at, beat, off } };
}

/** Velocidade pelo toque do dedo: média dos últimos intervalos; null com menos de 2 toques. */
export class TapTempo {
  private taps: number[] = [];
  /** `ms`: hora do toque. */
  tap(ms: number): number | null {
    if (this.taps.length && ms - this.taps[this.taps.length - 1] > 2000) this.taps = [];
    this.taps = [...this.taps, ms].slice(-5);
    const n = this.taps.length - 1;
    return n < 1 ? null : clampBpm((60000 * n) / (ms - this.taps[0]));
  }
}

export class Metronome {
  private timer = 0;
  private raf = 0;
  private next: Click = { at: 0, beat: 0, off: false };
  private nodes: OscillatorNode[] = [];
  private shown: Click[] = [];

  /** `onBeat`: na hora em que a batida soa. */
  constructor(private pace: () => Pace, private onBeat: (beat: number) => void) {}

  get playing(): boolean {
    return !!this.timer;
  }
  start(): void {
    this.stop();
    const ac = getAudioContext();
    this.next = { at: ac.currentTime + 0.1, beat: 0, off: false };
    const feed = (): void => {
      // a página ficou parada: recomeça daqui, em vez de soltar os cliques atrasados
      if (this.next.at < ac.currentTime - 0.1) this.next = { ...this.next, at: ac.currentTime + 0.05 };
      const { due, next } = clicksUntil(this.next, this.pace(), ac.currentTime + AHEAD);
      this.next = next;
      const { meter } = this.pace();
      for (const c of due) {
        const n = beep(ac, 'square', c.off ? 650 : meter > 1 && !c.beat ? 1300 : 900, Math.max(c.at, ac.currentTime), 0.05, c.off ? 0.05 : 0.12);
        n.onended = () => void (this.nodes = this.nodes.filter((x) => x !== n));
        this.nodes.push(n);
        if (!c.off) this.shown.push(c);
      }
    };
    this.timer = window.setInterval(feed, 25);
    feed();
    const draw = (): void => {
      while (this.shown.length && this.shown[0].at <= ac.currentTime) this.onBeat(this.shown.shift()!.beat);
      this.raf = requestAnimationFrame(draw);
    };
    draw();
  }
  stop(): void {
    clearInterval(this.timer);
    cancelAnimationFrame(this.raf);
    this.timer = 0;
    silence(this.nodes);
    this.nodes = [];
    this.shown = [];
  }
}
