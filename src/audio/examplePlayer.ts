// Toca os exemplos da Teoria: notas com volume, timbre, pausa e batida.
import { getAudioContext } from './context';
import { beep, silence, string } from './voice';
import { midiToFreq } from '../detection/pitch';
import type { Example } from '../theory/chapters';

export class ExamplePlayer {
  private nodes: OscillatorNode[] = [];
  private timers: number[] = [];
  private onEnd: (() => void) | null = null;

  get playing(): boolean {
    return !!this.onEnd;
  }

  play(ex: Example, onNote: (midi: number | null) => void, onEnd: () => void): void {
    this.stop();
    this.onEnd = onEnd;
    const ac = getAudioContext();
    const spb = 60 / (ex.bpm ?? 60);
    const t0 = ac.currentTime + 0.1;
    let at = 0;
    for (const n of ex.notes) {
      const start = t0 + at * spb;
      const dur = n.beats * spb;
      if (n.midi !== null) this.nodes.push(ex.guitar ? string(ac, n.midi, start, dur + 0.8, 0.3) : beep(ac, n.wave ?? 'triangle', midiToFreq(n.midi), start, dur * 0.85, n.vol ?? 0.3));
      // no violão, a mão passa pelas cordas: uma logo depois da outra
      (n.chord ?? []).forEach((m, k) => this.nodes.push(ex.guitar ? string(ac, m, start + k * 0.02, dur, 0.1) : beep(ac, 'triangle', midiToFreq(m), start, dur * 0.95, 0.1)));
      this.timers.push(window.setTimeout(() => onNote(n.midi), (0.1 + at * spb) * 1000));
      at += n.beats;
    }
    if (ex.click) for (let b = 0; b < at; b++) this.nodes.push(beep(ac, 'square', b % 4 ? 900 : 1300, t0 + b * spb, 0.05, 0.06));
    this.timers.push(window.setTimeout(() => this.stop(), (0.2 + at * spb) * 1000));
  }

  stop(): void {
    this.timers.forEach(clearTimeout);
    silence(this.nodes);
    this.timers = [];
    const end = this.onEnd;
    this.onEnd = null;
    end?.();
  }
}
