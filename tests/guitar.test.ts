import { describe, expect, it } from 'vitest';
import { rms } from '../src/detection/dip';
import { MedianSmoother, midiToFreq } from '../src/detection/pitch';
import { yin } from '../src/detection/yin';
import { GUITAR_FLOOR, OPEN, PluckChecker, STRINGS, Tuner, midiOf, parsePos, type PluckEvent } from '../src/guitar/guitar';
import { GUITAR_LESSONS } from '../src/guitar/lessons';
import { centsOff, rng } from './synth';

const SR = 48000;
/** Corda de nylon puxada: os harmônicos agudos somem antes, e o celular quase não grava o grave. */
function pluckInto(out: Float32Array, midi: number, at: number, o: { amp?: number; cents?: number } = {}): void {
  const f = midiToFreq(midi) * 2 ** ((o.cents ?? 0) / 1200);
  const bass = f < 110 ? 0.25 : f < 160 ? 0.6 : 1;
  for (let i = Math.round(at * SR); i < out.length; i++) {
    const t = i / SR - at;
    let s = 0;
    for (let k = 1; k <= 8; k++) s += ((k === 1 ? bass : 1) / k ** 1.2) * Math.exp(-t * (1.1 + 0.9 * k)) * Math.sin(2 * Math.PI * f * k * t);
    out[i] += (o.amp ?? 0.12) * Math.min(1, t / 0.004) * s;
  }
}
function drive(audio: Float32Array, fn: (f: number, level: number, dt: number) => void): void {
  const sm = new MedianSmoother(5, 3);
  const rand = rng(3);
  const noisy = audio.map((x) => x + 0.0008 * (rand() * 2 - 1));
  for (let p = 0; p + 2048 <= noisy.length; p += 800) {
    const b = noisy.subarray(p, p + 2048);
    fn(sm.push(yin(b, SR, 70, 2200, GUITAR_FLOOR)), rms(b), 1000 / 60);
  }
}
function play(seq: string[], gap = 0.8): { c: PluckChecker; ev: PluckEvent[] } {
  return check(seq, seq, gap);
}
function check(want: string[], played: string[], gap = 0.8): { c: PluckChecker; ev: PluckEvent[] } {
  const audio = new Float32Array(SR * (played.length * gap + 0.8));
  played.forEach((p, i) => pluckInto(audio, midiOf(parsePos(p)), 0.1 + i * gap));
  const c = new PluckChecker(want.map(parsePos));
  const ev: PluckEvent[] = [];
  drive(audio, (f, l, dt) => {
    const e = c.push(f, l, dt, 30);
    if (e) ev.push(e);
  });
  return { c, ev };
}

describe('Afinador', () => {
  it.each([...STRINGS])('corda %i: mede com erro menor que 4 cents, mesmo com grave fraco', (s) => {
    for (const cents of [-30, 0, 18]) {
      const a = new Float32Array(SR * 1.2);
      pluckInto(a, OPEN[s], 0, { cents });
      const read: number[] = [];
      drive(a, (f) => f && read.push(centsOff(f, midiToFreq(OPEN[s]))));
      const mid = read.sort((x, y) => x - y)[read.length >> 1];
      expect(Math.abs(mid - cents)).toBeLessThan(4);
    }
  });

  it('acha a corda sozinho, diz para que lado girar e confirma quando afina', () => {
    const t = new Tuner();
    expect(t.push(midiToFreq(OPEN[5]) * 2 ** (-40 / 1200), 16)).toMatchObject({ s: 5, state: 'low' });
    expect(t.push(midiToFreq(OPEN[2]) * 2 ** (40 / 1200), 16)).toMatchObject({ s: 2, state: 'high' });
    for (let i = 0; i < 50; i++) t.push(midiToFreq(OPEN[4]), 16);
    expect([...t.done]).toEqual([4]);
    t.push(midiToFreq(OPEN[4]) * 2 ** (30 / 1200), 16);
    expect(t.done.size).toBe(0);
  });

  it('corda travada e som de outra: não manda apertar', () => {
    const t = new Tuner();
    t.chosen = 6;
    expect(t.push(midiToFreq(OPEN[1]), 16)).toMatchObject({ s: 6, state: 'far' });
  });
});

describe('Lições de violão', () => {
  it.each(GUITAR_LESSONS.map((l) => [l.title, l] as const))('%s: tocada certa, conclui', (_, l) => {
    const r = play(l.seq.map((p) => `${p.s}:${p.f}`));
    expect(r.c.step).toBe(l.seq.length);
    expect(r.ev.filter((e) => e.type === 'hint')).toEqual([]);
  });

  it('uma nota só que fica soando não conta como repetida', () => {
    expect(check(['1:0', '1:0'], ['1:0'], 2.5).c.step).toBe(1);
    expect(check(['1:0', '1:0'], ['1:0', '1:0']).c.step).toBe(2);
  });

  it('nota errada não avança e diz o que ouviu', () => {
    const r = check(['1:3'], ['1:1']);
    expect(r.c.step).toBe(0);
    expect(r.ev[0]).toEqual({ type: 'hint', text: 'Ouvi Fá. Nesta corda, seria a casa 1.' });
  });

  it('ids únicos e só as cinco primeiras casas', () => {
    expect(new Set(GUITAR_LESSONS.map((l) => l.id)).size).toBe(GUITAR_LESSONS.length);
    for (const l of GUITAR_LESSONS) for (const p of l.seq) expect(p.s >= 1 && p.s <= 6 && p.f >= 0 && p.f <= 5).toBe(true);
  });
});
