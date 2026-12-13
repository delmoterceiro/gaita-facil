import { describe, expect, it } from 'vitest';
import { rms } from '../src/detection/dip';
import { MedianSmoother } from '../src/detection/pitch';
import { yin } from '../src/detection/yin';
import { parseSong } from '../src/lessons/mySongs';
import { humToHoles, sungNotes, type HumFrame, type HumKey } from '../src/singing/hum';
import { VOICE_U, concat, noteTone, rng, silence } from './synth';

const SR = 48000;
/** Como no app: um bloco de 2048 amostras a cada quadro da tela, com a mediana. */
function hear(audio: Float32Array): HumFrame[] {
  const smooth = new MedianSmoother(5, 3);
  const out: HumFrame[] = [];
  for (let p = 0; p + 2048 < audio.length; p += 800) {
    const b = audio.subarray(p, p + 2048);
    out.push({ t: (p / SR) * 1000, f: smooth.push(yin(b, SR, 70, 2200)), level: rms(b) });
  }
  return out;
}

/** [altura, batidas]; "t" de 70 ms entre as notas. `wobble`: desafinação em semitons. */
function sing(notes: [number, number][], o: { beat?: number; up?: number; wobble?: number; gap?: number; seed?: number } = {}): Float32Array {
  const { beat = 0.6, up = 0, wobble = 0, gap = 0.07, seed = 3 } = o;
  const rand = rng(seed);
  return concat([silence(0.4, SR), ...notes.flatMap(([m, b], i) => m
    ? [noteTone(m + up + (rand() * 2 - 1) * wobble, { sr: SR, seconds: b * beat - gap, harmonics: VOICE_U, vibratoCents: 20, noise: 0.004, seed: i + 1 }), silence(gap, SR)]
    : [silence(b * beat, SR)]), silence(0.5, SR)]);
}

/** Entra 2,5 semitons abaixo, chega na nota e cai 2 no fim, como voz sem treino. */
function slide(m: number, seconds: number): Float32Array {
  const n = Math.round(SR * seconds);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const off = -2.5 * Math.max(0, 1 - t / 0.1) - 2 * Math.max(0, 1 - (seconds - t) / 0.08);
    ph += (2 * Math.PI * 440 * 2 ** ((m + off - 69) / 12)) / SR;
    out[i] = 0.25 * VOICE_U.reduce((a, h, k) => a + h * Math.sin(ph * (k + 1)), 0);
  }
  return out;
}

// escala e saltos inventados, na região de uma voz grave
const PHRASE: [number, number][] = [[48, 1], [50, 1], [52, 1], [48, 1], [55, 2], [53, 1], [52, 1], [50, 1], [48, 2]];
const HOLES = '4 -4 5 4 6:2 -5 5 -4 4:2';

describe('Cantar e achar os furos', () => {
  it('escreve furos e durações, e o texto serve para salvar', () => {
    const r = humToHoles(hear(sing(PHRASE)))!;
    expect(r.text).toBe(HOLES);
    expect(r.doubtful).toEqual([]);
    expect(parseSong(r.text).error).toBe('');
  });

  it.each([-5, -3, 1.5, 4, 6.3, 12, 19])('vale em qualquer tom (%s semitons)', (up) => {
    expect(humToHoles(hear(sing(PHRASE, { up })))!.text).toBe(HOLES);
  });

  it.each([0.4, 0.5, 0.75, 0.95])('vale em qualquer andamento (batida de %s s)', (beat) => {
    expect(humToHoles(hear(sing(PHRASE, { beat })))!.text).toBe(HOLES);
  });

  it('tolera voz um pouco desafinada', () => {
    for (let seed = 1; seed <= 8; seed++) expect(humToHoles(hear(sing(PHRASE, { wobble: 0.25, seed })))!.text, `voz ${seed}`).toBe(HOLES);
  });

  it('separa notas iguais e reconhece notas ligadas', () => {
    expect(humToHoles(hear(sing([[55, 1], [55, 1], [57, 1], [55, 1], [60, 1], [59, 1]])))!.notes).toBe(6);
    expect(humToHoles(hear(sing(PHRASE, { gap: 0 })))!.text).toBe(HOLES);
  });

  it('voz que escorrega até a nota e cai no fim dela não estraga a frase', () => {
    for (const up of [0, 2.4, 7]) {
      const audio = concat([silence(0.3, SR), ...PHRASE.map(([m, b]) => concat([slide(m + up, b * 0.6 - 0.07), silence(0.07, SR)])), silence(0.4, SR)]);
      expect(humToHoles(hear(audio))!.text, `tom ${up}`).toBe(HOLES);
    }
  });

  it('som sem nota firme nunca vira conta quebrada', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const rand = rng(seed);
      const frames: HumFrame[] = Array.from({ length: 400 }, (_, i) => ({ t: i * 16, f: rand() < 0.12 ? 0 : 110 * 2 ** ((rand() * 3 + 3 * Math.sin(i / (4 + seed))) / 12), level: 0.1 + rand() * 0.1 }));
      for (const n of sungNotes(frames)) expect(Number.isFinite(n.m), `som ${seed}`).toBe(true);
    }
  });

  it('silêncio longo vira pausa', () => {
    expect(humToHoles(hear(sing([[48, 1], [50, 1], [52, 1], [0, 1], [53, 1], [55, 1], [52, 1], [48, 1]])))!.text).toBe('4 -4 5 p -5 6 5 4');
  });

  it('a segunda frase fica no tom e no andamento da primeira', () => {
    const key: HumKey = humToHoles(hear(sing(PHRASE, { up: 2.2 })))!.key;
    // sozinha, esta frase caberia em mais de um tom e em outra batida
    expect(humToHoles(hear(sing([[52, 2], [50, 2], [48, 2]], { up: 2.3 })), key)!.text).toBe('5:2 -4:2 4:2');
  });

  it('silêncio, estalo ou uma nota só não viram canção', () => {
    expect(humToHoles([])).toBeNull();
    expect(humToHoles(hear(silence(2, SR)))).toBeNull();
    expect(humToHoles(hear(concat([noteTone(50, { sr: SR, seconds: 1 }), silence(0.3, SR), noteTone(60, { sr: SR, seconds: 0.04 }), silence(0.5, SR)])))).toBeNull();
  });
});

describe('Letra colada no lugar dos furos', () => {
  it('explica o que vai ali, sem confundir com um furo errado', () => {
    expect(parseSong('Batatinha quando nasce').error).toContain('Cantar e achar os furos');
    expect(parseSong('A canoa virou').error).toContain('números dos furos');
    expect(parseSong('4 x 5').error).toBe('Não entendi "x".');
    expect(parseSong('4 p:2 r -4').error).toBe('');
  });
});
