import { describe, expect, it } from 'vitest';
import { rms } from '../src/detection/dip';
import { MedianSmoother, midiToFreq } from '../src/detection/pitch';
import { noteName } from '../src/harmonica/harmonica';
import { yin } from '../src/detection/yin';
import { GUITAR_FLOOR, OPEN, PluckChecker, STRINGS, Tuner, midiOf, parsePos, type PluckEvent } from '../src/guitar/guitar';
import { CHORD, chordPositions } from '../src/guitar/chords';
import { GUITAR_LESSONS, GUITAR_MODULES, numbered, playPosition, type NotesLesson, type PlayLesson } from '../src/guitar/lessons';
import { CHAPTERS } from '../src/theory/chapters';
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

const NOTES = GUITAR_LESSONS.filter((l): l is NotesLesson => l.kind === 'notes');
const PLAYS = GUITAR_LESSONS.filter((l): l is PlayLesson => l.kind === 'play');

describe('Lições de violão', () => {
  it.each(NOTES.map((l) => [l.title, l] as const))('%s: tocada certa, conclui', (_, l) => {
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
    for (const l of NOTES) for (const p of l.seq) expect(p.s >= 1 && p.s <= 6 && p.f >= 0 && p.f <= 5).toBe(true);
  });
});

describe('Acordes e módulos', () => {
  /** Notas de cada acorde, por nome. */
  const NAMES: Record<string, string> = {
    Em: 'Mi Sol Si', E: 'Mi Sol# Si', A: 'Dó# Mi Lá', D: 'Fá# Lá Ré', G: 'Ré Si Sol', C: 'Dó Mi Sol', Am: 'Dó Mi Lá', B7: 'Fá# Lá Ré# Si',
    Fmaj7: 'Dó Mi Fá Lá', 'Fá pequeno': 'Dó Fá Lá', F: 'Dó Fá Lá', 'G com pestana': 'Ré Si Sol',
  };
  it.each(Object.entries(NAMES))('%s tem as notas certas', (name, notes) => {
    const got = new Set(chordPositions(CHORD[name]).map((p) => noteName(midiOf(p))));
    expect([...got].sort()).toEqual(notes.split(' ').sort());
  });

  it('cada dedo aperta um lugar só, salvo na pestana', () => {
    for (const c of Object.values(CHORD)) {
      c.frets.forEach((f, i) => expect(!!f, c.name).toBe(!!c.fingers[i]));
      const used = c.fingers.filter((x) => x && !(c.barre && x === 1));
      expect(new Set(used).size, c.name).toBe(used.length);
    }
  });

  it('os acordes do app existem e a pestana só aparece no último módulo', () => {
    GUITAR_MODULES.forEach((m, i) => {
      for (const l of m.items) {
        const names = l.kind === 'play' ? l.bars : l.kind === 'notes' ? l.chords ?? [] : [];
        for (const n of names) {
          expect(CHORD[n], n).toBeTruthy();
          if (i < GUITAR_MODULES.length - 1) expect(CHORD[n].barre, l.title).toBeUndefined();
        }
      }
    });
  });

  it('textos curtos, capítulos que existem e números em ordem', () => {
    for (const l of GUITAR_LESSONS) {
      expect(l.text.length, l.title).toBeLessThan(300);
      if (l.kind === 'read') for (const c of l.chapters) expect(CHAPTERS.some((x) => x.id === c), c).toBe(true);
    }
    expect(numbered(GUITAR_MODULES[0])[1]).toBe('1 · As cordas finas');
  });

  it('no tempo: conta um compasso, anda pelos acordes e termina', () => {
    const l = PLAYS.find((x) => x.id === 'v:p5')!;
    expect(playPosition(l, 0)).toEqual({ counting: true, beat: 1, bar: 0, slot: -1 });
    expect(playPosition(l, 3)).toEqual({ counting: false, beat: 1, bar: 0, slot: 0 });
    expect(playPosition(l, 5.5)).toEqual({ counting: false, beat: 3, bar: 0, slot: 5 });
    expect(playPosition(l, 6)).toMatchObject({ bar: 1, slot: 0 });
    expect(playPosition(l, 3 + l.bars.length * 3)).toBeNull();
    for (const p of PLAYS) expect(p.pattern.length % p.meter, p.title).toBe(0);
  });
});
