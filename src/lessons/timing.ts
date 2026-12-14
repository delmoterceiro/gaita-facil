// Confere as notas com a música andando ("No tempo"). Sem DOM nem áudio.
import { HOLE_TO_MIDI } from '../harmonica/harmonica';
import type { SongNote } from './course';

export interface Level {
  name: string;
  /** Quanto a entrada pode adiantar ou atrasar, em batidas. */
  slack: number;
  /** Parte da nota que precisa soar certa. */
  sounding: number;
}
export const LEVELS: Level[] = [
  { name: 'Iniciante', slack: 1 / 3, sounding: 1 / 3 },
  { name: 'Intermediário', slack: 1 / 4, sounding: 1 / 2 },
  { name: 'Avançado', slack: 1 / 6, sounding: 2 / 3 },
];
/** A folga nunca fica menor que isto (s): abaixo, o erro de medida pesaria mais que o do aluno. */
export const MIN_SLACK_SEC = 0.12;
/** Atraso do microfone e da detecção, em segundos, enquanto não for medido no aparelho. */
export const DETECTION_LAG = 0.1;
/** Intervalo maior entre quadros = microfone parado. */
const MAX_GAP = 0.25;
/** Uma entrada só é ligada a uma nota se estiver a menos que isto dela, em batidas. */
const NEAR = 0.5;

export type Mark = boolean | null;
export type Reason =
  | 'wrong' // soou outra nota
  | 'silent' // não soou
  | 'short' // entrou bem e soltou cedo
  | 'early' | 'late'
  | 'joined' // emendou na nota igual anterior
  | 'noise'; // tocou na pausa

export interface JudgeOptions {
  level?: Level;
  /** Exercício de ritmo: confere também as pausas, as entradas adiantadas e as notas repetidas. */
  strict?: boolean;
  lag?: number;
}

interface Slot {
  midi: number | null;
  beats: number;
  at: number;
  from: number;
  to: number;
  tied: boolean;
  right: number;
  other: number;
  listened: number;
  /** Quanto durou cada nota errada. */
  played: Map<number, number>;
  onTime: boolean;
}

export class TimingJudge {
  /** true = acertou, false = errou, null = não conferida (pausa, microfone desligado ou ainda não passou). */
  readonly marks: Mark[];
  readonly reasons: (Reason | null)[];
  /** O que soou no lugar da nota errada, ou durante a pausa. */
  readonly heard: (number | null)[];
  private slots: Slot[];
  private settled = 0;
  private last: number | null = null;
  private lag: number;
  private slack: number;
  private level: Level;
  private strict: boolean;
  /** Momentos em que uma nota começou. */
  private attacks: { t: number; midi: number }[] = [];
  /** Trechos de cada nota em que o som certo soou, de 0 a 1. */
  private sung: [number, number][][];
  private prev: number | null = null;
  private dipped = false;

  constructor(notes: SongNote[], readonly bpm: number, opt: JudgeOptions = {}) {
    this.level = opt.level ?? LEVELS[0];
    this.strict = !!opt.strict;
    this.lag = ((opt.lag ?? DETECTION_LAG) * bpm) / 60;
    this.slack = Math.max(this.level.slack, (MIN_SLACK_SEC * bpm) / 60);
    this.marks = notes.map(() => null);
    this.reasons = notes.map(() => null);
    this.heard = notes.map(() => null);
    this.sung = notes.map(() => []);
    let at = 0;
    this.slots = notes.map((n, i) => {
      // nota curta: sem folga nas pontas, um pequeno atraso já a engoliria
      const slack = n.hole && n.beats < 1 ? this.slack : 0;
      const tied = i > 0 && !!n.hole && notes[i - 1].hole === n.hole;
      const s: Slot = {
        midi: n.hole ? HOLE_TO_MIDI[n.hole] : null, beats: n.beats, at, tied,
        from: at - slack, to: at + n.beats + slack, right: 0, other: 0, listened: 0, played: new Map(), onTime: false,
      };
      at += n.beats;
      return s;
    });
  }

  /** Quadro do microfone; `midi` null = silêncio. Devolve a nota da vez, se foi ela que soou. */
  hear(beats: number, midi: number | null, cents: number, tol: number, dip = false): number | null {
    const t = beats - this.lag;
    const dt = this.last === null ? 0 : t - this.last;
    this.last = t;
    // nova entrada: depois de silêncio, de outra nota ou de uma queda de volume (língua)
    if (midi !== null && !dip && (midi !== this.prev || this.dipped)) this.attacks.push({ t, midi });
    this.dipped = dip && midi !== null;
    this.prev = midi;
    if (dt <= 0 || (dt * 60) / this.bpm > MAX_GAP) return null;
    for (let i = this.settled; i < this.slots.length && this.slots[i].from <= t; i++) {
      const s = this.slots[i];
      if (t >= s.to) continue;
      // a sobra da nota igual anterior não conta como adiantamento desta
      if (s.tied && t < s.at && !((this.attacks.at(-1)?.t ?? -Infinity) >= s.from)) continue;
      s.listened += dt;
      if (midi === null) continue;
      if (s.midi === null || midi !== s.midi || Math.abs(cents) > tol) {
        s.other += dt;
        s.played.set(midi, (s.played.get(midi) ?? 0) + dt);
        continue;
      }
      s.right += dt;
      if (t <= s.at + this.slack) s.onTime = true;
    }
    return midi !== null && Math.abs(cents) <= tol ? this.fill(t, dt, midi) : null;
  }

  /** Anota que a nota da vez soou certa entre `t - dt` e `t`. */
  private fill(t: number, dt: number, midi: number): number | null {
    const i = this.slots.findIndex((s) => t >= s.at && t < s.at + s.beats);
    const s = this.slots[i];
    if (!s || s.midi !== midi) return null;
    const from = Math.max(0, (t - dt - s.at) / s.beats);
    const to = (t - s.at) / s.beats;
    const last = this.sung[i].at(-1);
    if (last && from - last[1] < 0.02) last[1] = to;
    else this.sung[i].push([from, to]);
    return i;
  }
  /** Trechos da nota que soaram certos, de 0 (começo) a 1 (fim). */
  sounded(i: number): readonly [number, number][] {
    return this.sung[i];
  }

  /** Distância da entrada até a hora certa, em batidas; null = não houve entrada perto. */
  private offset(i: number): number | null {
    const s = this.slots[i];
    const before = Math.min(NEAR, i ? this.slots[i - 1].beats / 2 : NEAR);
    const after = Math.min(NEAR, s.beats / 2);
    let best: number | null = null;
    for (const a of this.attacks) {
      const d = a.t - s.at;
      if (a.midi === s.midi && d > -before && d <= after && (best === null || Math.abs(d) < Math.abs(best))) best = d;
    }
    return best;
  }

  private judge(i: number): Reason | null {
    const s = this.slots[i];
    const off = this.offset(i);
    // no Iniciante, adiantar numa canção não conta como erro
    const early = off !== null && off < -this.slack && (this.strict || this.level !== LEVELS[0]);
    const enough = s.right >= s.beats * this.level.sounding;
    if (!enough) return s.other >= Math.max(s.right, s.beats * 0.3) ? 'wrong' : !s.right || (off === null && s.right < s.beats * 0.2) ? 'silent' : early ? 'early' : s.onTime ? 'short' : 'late';
    if (this.strict && off === null) return s.tied ? 'joined' : s.onTime ? 'early' : 'late';
    if (early) return 'early';
    if (this.strict && off! > this.slack) return 'late';
    return s.onTime ? null : 'late';
  }

  /** Fecha as notas que já passaram e devolve os índices delas. */
  settle(beats: number): number[] {
    const out: number[] = [];
    while (this.settled < this.slots.length && beats - this.lag >= this.slots[this.settled].to) {
      const i = this.settled;
      const s = this.slots[i];
      // microfone ligado no meio da nota: não dá para julgar
      if (s.listened >= s.beats / 2) {
        if (s.midi !== null) {
          this.reasons[i] = this.judge(i);
          this.marks[i] = !this.reasons[i];
        } else if (this.strict) {
          this.marks[i] = s.other <= s.beats / 2;
          if (!this.marks[i]) this.reasons[i] = 'noise';
        }
        const r = this.reasons[i];
        if (r === 'wrong' || r === 'noise') this.heard[i] = [...s.played].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      }
      out.push(this.settled++);
    }
    return out;
  }

  score(): { right: number; total: number } {
    const judged = this.marks.filter((m) => m !== null);
    return { right: judged.filter(Boolean).length, total: judged.length };
  }
}

export const REASON_TEXT: Record<Reason, string> = {
  wrong: 'outra nota', silent: 'sem som', short: 'soltou cedo', early: 'entrou cedo', late: 'entrou tarde',
  joined: 'emendou na anterior', noise: 'tocou na pausa',
};

/** Como corrigir. */
export const REASON_TIP: Record<Reason, string> = {
  wrong: 'Confira o furo e se é para soprar ou aspirar.',
  silent: 'Faltou som em algumas notas. Acompanhe a linha e toque perto do microfone.',
  short: 'Você soltou antes da hora. Use menos ar e segure até a faixa acabar.',
  early: 'Você se adiantou. Espere a nota chegar à linha.',
  late: 'Você entrou depois da batida. Prepare o ar antes de a nota chegar à linha.',
  joined: 'Notas iguais ficaram emendadas. Separe com a língua: "tá, tá".',
  noise: 'Você tocou na pausa. Solte o ar e continue contando.',
};

/** O erro que mais aparece; null = nenhum. */
export function mainReason(reasons: (Reason | null)[]): Reason | null {
  const n = new Map<Reason, number>();
  for (const r of reasons) if (r) n.set(r, (n.get(r) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** A palavra curta que cabe junto da nota. */
export const REASON_WORD: Record<Reason, string> = {
  wrong: 'afine', silent: 'sem som', short: 'curta', early: 'cedo', late: 'tarde', joined: 'colada', noise: 'tocou',
};

/** "entrou tarde: 3 · outra nota: 1", do mais comum ao menos comum. */
export function summarize(reasons: (Reason | null)[]): string {
  const n = new Map<Reason, number>();
  for (const r of reasons) if (r) n.set(r, (n.get(r) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([r, k]) => `${REASON_TEXT[r]}: ${k}`).join(' · ');
}
