// Violão: cordas, casas, afinação e conferência de notas soltas. Sem DOM nem áudio.
import { freqToMidiFloat } from '../detection/pitch';
import { noteName } from '../harmonica/harmonica';

/** Corda solta → nota MIDI (1 = mais fina). */
export const OPEN: Readonly<Record<number, number>> = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
export const STRINGS = [6, 5, 4, 3, 2, 1] as const;
/** Som de violão gravado pelo celular chega fraco, sobretudo nas cordas graves. */
export const GUITAR_FLOOR = 0.004;

export interface Pos { s: number; f: number }
/** "2:3" = 2ª corda, casa 3; casa 0 = solta. */
export const parsePos = (t: string): Pos => {
  const [s, f] = t.split(':').map(Number);
  return { s, f };
};
export const midiOf = (p: Pos): number => OPEN[p.s] + p.f;
export const posName = (p: Pos): string => `${p.s}ª corda, ${p.f ? 'casa ' + p.f : 'solta'}`;

// ----- afinador -----
/** Faltando ou sobrando até isto, a corda está afinada. */
export const TUNED_CENTS = 6;
const TUNED_MS = 600;
/** Mais longe que isto da corda escolhida, pode ser a corda errada. */
const FAR_CENTS = 350;

export interface Tuning { s: number; cents: number; text: string; state: 'low' | 'high' | 'ok' | 'far' }

export class Tuner {
  /** Corda escolhida; null = descobre pela altura do som. */
  chosen: number | null = null;
  readonly done = new Set<number>();
  private held = 0;
  private last = 0;

  push(f: number, dt: number): Tuning | null {
    if (!f) {
      this.held = 0;
      return null;
    }
    const m = freqToMidiFloat(f);
    const s = this.chosen ?? STRINGS.reduce<number>((a, b) => (Math.abs(m - OPEN[b]) < Math.abs(m - OPEN[a]) ? b : a), 6);
    const cents = Math.round((m - OPEN[s]) * 100);
    const off = Math.abs(cents);
    if (s !== this.last) this.held = 0;
    this.last = s;
    this.held = off <= TUNED_CENTS ? this.held + dt : 0;
    if (off > FAR_CENTS) return { s, cents, state: 'far', text: `Está longe do ${noteName(OPEN[s])}. Confira se é mesmo a ${s}ª corda antes de girar.` };
    if (off <= TUNED_CENTS) {
      if (this.held >= TUNED_MS) this.done.add(s);
      return { s, cents, state: 'ok', text: this.done.has(s) ? 'Afinada!' : 'Quase lá, deixe soar…' };
    }
    // desafinou de novo
    if (off > TUNED_CENTS * 2) this.done.delete(s);
    const little = off < 25 ? ' só um pouquinho' : '';
    return cents < 0
      ? { s, cents, state: 'low', text: `Está grave: aperte${little}.` }
      : { s, cents, state: 'high', text: `Está aguda: afrouxe${little}.` };
  }
}

// ----- notas tocadas uma a uma -----
const HOLD_MS = 110;
const WRONG_MS = 260;
/** Depois de um aviso, espera isto antes de repetir. */
const HINT_GAP_MS = 1200;
/** A mesma nota de novo só vale se o som tiver crescido: é a corda tocada outra vez. */
const ATTACK_RATIO = 1.5;

export type PluckEvent = { type: 'step' | 'done' } | { type: 'hint'; text: string };

export class PluckChecker {
  step = 0;
  private held = 0;
  private wrong = 0;
  private wrongMidi = 0;
  private prev: number | null = null;
  private low = Infinity;
  private fresh = true;

  constructor(readonly seq: Pos[]) {}

  get done(): boolean {
    return this.step >= this.seq.length;
  }

  push(f: number, level: number, dt: number, tol: number): PluckEvent | null {
    if (this.done) return null;
    if (level > this.low * ATTACK_RATIO) this.fresh = true;
    this.low = Math.min(this.low, level);
    if (!f) {
      this.held = this.wrong = 0;
      this.fresh = true;
      return null;
    }
    const pos = this.seq[this.step];
    const want = midiOf(pos);
    const m = freqToMidiFloat(f);
    if (Math.abs(m - want) * 100 <= Math.max(tol, 30) + 10) {
      this.wrong = 0;
      if (want === this.prev && !this.fresh) return null;
      this.held += dt;
      if (this.held < HOLD_MS) return null;
      this.prev = want;
      this.held = 0;
      this.fresh = false;
      this.low = level;
      this.step++;
      return { type: this.done ? 'done' : 'step' };
    }
    this.held = 0;
    const heard = Math.round(m);
    // a corda anterior ainda está soando
    if (heard === this.prev) return null;
    this.wrong = heard === this.wrongMidi ? this.wrong + dt : 0;
    this.wrongMidi = heard;
    if (this.wrong < WRONG_MS) return null;
    this.wrong = -HINT_GAP_MS;
    if (heard === want) return { type: 'hint', text: 'A nota está certa, mas a corda parece desafinada. Passe no Afinador.' };
    const fret = heard - OPEN[pos.s];
    const where = fret >= 0 && fret <= 12 ? `Nesta corda, seria ${fret ? 'a casa ' + fret : 'ela solta'}.` : 'Deve ser outra corda.';
    return { type: 'hint', text: `Ouvi ${noteName(heard)}. ${where}` };
  }
}
