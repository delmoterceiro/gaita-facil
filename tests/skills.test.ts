import { describe, expect, it } from 'vitest';
import { DipDetector, rms } from '../src/detection/dip';
import { MedianSmoother, toNote } from '../src/detection/pitch';
import { amplitudeNear } from '../src/detection/spectrum';
import { midiToFreq } from '../src/detection/pitch';
import { yin } from '../src/detection/yin';
import { HOLE_TO_MIDI } from '../src/harmonica/harmonica';
import { BEATS_PER_BAR, songHoles } from '../src/lessons/course';
import { MODULES } from '../src/lessons/modules';
import { LEVELS, TimingJudge } from '../src/lessons/timing';
import { bend, chord, echo, findNote, holdSteady, improvise, legato, readNotes, readRandom, softLoud, vibrato, waves, type SkillSession } from '../src/lessons/skills';
import { HARMONICA, concat, noteTone, rng, silence, tone, type ToneOpts } from './synth';

const SR = 44100;
/** Passa o áudio pelo mesmo caminho do microfone ao vivo e devolve as mensagens. */
function drive(s: SkillSession, audio: Float32Array): string[] {
  const smoother = new MedianSmoother(5, 3);
  const dips = new DipDetector();
  const out: string[] = [];
  const hop = Math.round(SR / 60);
  for (let p = 0; p + 2048 <= audio.length && !s.done; p += hop) {
    const b = audio.subarray(p, p + 2048);
    const f = smoother.push(yin(b, SR, 70, 2200));
    const level = rms(b);
    const n = f ? toNote(f) : null;
    const m = s.push({
      dt: 1000 / 60, midi: n?.midi ?? null, cents: n?.cents ?? 0, level, dip: dips.push(level), tol: 30,
      amp: (h) => amplitudeNear(b, SR, midiToFreq(HOLE_TO_MIDI[h])),
    });
    if (m) out.push(m);
  }
  return out;
}
const hole = (h: string, seconds: number, o: ToneOpts = {}): Float32Array => noteTone(HOLE_TO_MIDI[h], { seconds, harmonics: HARMONICA, ...o });
const mix = (parts: Float32Array[]): Float32Array => parts[0].map((_, i) => parts.reduce((a, p) => a + p[i], 0));
const quiet = silence(0.4);
/** Nota que desce `cents` depois de `at` segundos. */
function bent(h: string, cents: number, seconds = 2.5, at = 0.8): Float32Array {
  const f0 = midiToFreq(HOLE_TO_MIDI[h]);
  const out = new Float32Array(SR * seconds);
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    ph += (2 * Math.PI * f0 * 2 ** (-(cents * Math.min(1, Math.max(0, (t - at) / 0.3))) / 1200)) / SR;
    out[i] = HARMONICA.reduce((a, k, n) => a + k * Math.sin(ph * (n + 1)), 0) * 0.14;
  }
  return out;
}

describe('Som e expressão', () => {
  it('nota longa: aceita firme, recusa curta, trêmula ou outra nota', () => {
    const ok = holdSteady('4');
    expect(drive(ok, concat([quiet, hole('4', 5.5), quiet])).at(-1)).toContain('som firme');
    expect(ok.done).toBe(true);
    const short = holdSteady('4');
    expect(drive(short, concat([hole('4', 2), quiet]))[0]).toContain('Durou');
    expect(short.done).toBe(false);
    const shaky = holdSteady('4');
    expect(drive(shaky, hole('4', 5.5, { vibratoCents: 35 })).join()).toContain('balançou');
    expect(shaky.done).toBe(false);
    const wrong = holdSteady('4');
    drive(wrong, hole('5', 6));
    expect(wrong.done).toBe(false);
  });

  it('fraco e forte, nessa ordem', () => {
    const s = softLoud('4');
    drive(s, concat([hole('4', 0.8, { amp: 0.1 }), quiet, hole('4', 0.8, { amp: 0.5 }), quiet]));
    expect(s.done).toBe(true);
    const r = softLoud('4');
    expect(drive(r, concat([hole('4', 0.8, { amp: 0.5 }), quiet, hole('4', 0.8, { amp: 0.1 }), quiet])).at(-1)).toContain('contrário');
    expect(r.done).toBe(false);
  });

  it('ligar: sem silêncio entre as notas', () => {
    const seq = ['4', '5', '6', '5', '4'];
    const s = legato(seq);
    drive(s, concat([...seq.map((h) => hole(h, 0.6)), quiet]));
    expect(s.done).toBe(true);
    const cut = legato(seq);
    expect(drive(cut, concat(seq.flatMap((h) => [hole(h, 0.6), silence(0.35)]))).join()).toContain('silêncio');
    expect(cut.done).toBe(false);
  });

  it.each([[['4', '5']], [['4', '5', '6']], [['-4', '-5', '-6']]])('acorde %s: só com todos os furos', (holes) => {
    const ok = chord(holes);
    drive(ok, mix(holes.map((h, i) => hole(h, 2.2, { amp: 0.2 - i * 0.04, phase: i }))));
    expect(ok.done).toBe(true);
    for (const missing of holes) {
      const s = chord(holes);
      const rest = holes.filter((h) => h !== missing);
      const msgs = drive(s, mix(rest.map((h, i) => hole(h, 2.2, { amp: 0.2, phase: i }))));
      expect(s.done, `sem o ${missing}`).toBe(false);
      expect(msgs[0]).toContain(`Falta o ${missing.replace('-', '')}`);
    }
  });
  it('acorde com furo a mais avisa', () => {
    const s = chord(['4', '5']);
    expect(drive(s, mix(['4', '5', '6'].map((h, i) => hole(h, 2, { amp: 0.2, phase: i }))))[0]).toContain('Entrou também o 6');
    expect(s.done).toBe(false);
  });

  it('vibrato: aceita ondas na altura ou no volume, recusa nota reta e ruído leve', () => {
    const p = vibrato('-4');
    expect(drive(p, hole('-4', 5, { vibratoCents: 25 })).at(-1)).toMatch(/Cerca de [456] ondas/);
    const v = vibrato('-4');
    const wave = hole('-4', 5).map((x, i) => x * (0.7 + 0.3 * Math.sin((2 * Math.PI * 4 * i) / SR)));
    expect(drive(v, wave).at(-1)).toMatch(/Cerca de [345] ondas/);
    const flat = vibrato('-4');
    expect(drive(flat, hole('-4', 5, { noise: 0.02 })).join()).toContain('reto');
    expect(flat.done).toBe(false);
  });
  it('conta ondas mesmo com a altura subindo devagar', () => {
    const v = Array.from({ length: 72 }, (_, i) => i * 0.5 + 20 * Math.sin((2 * Math.PI * 5 * i) / 60));
    expect(waves(v, 1200).rate).toBeCloseTo(5, 0);
  });

  it('bend: aceita meio tom, diz quanto faltou, recusa trocar de furo', () => {
    for (const h of ['-4', '-3']) {
      const ok = bend(h);
      expect(drive(ok, bent(h, 100)).at(-1)).toContain('um bend');
    }
    const half = bend('-4');
    expect(drive(half, concat([bent('-4', 40), quiet])).at(-1)).toMatch(/Desceu (3|4)\d cents/);
    const none = bend('-4');
    expect(drive(none, concat([hole('-4', 2), quiet])).at(-1)).toContain('não desceu');
    const other = bend('-4');
    drive(other, concat([hole('-4', 1), hole('4', 1.5), quiet]));
    expect([half, none, other].some((s) => s.done)).toBe(false);
    const direct = bend('-4');
    drive(direct, noteTone(73, { seconds: 2, harmonics: HARMONICA }));
    expect(direct.done).toBe(false); // precisa partir da nota normal
  });
});

describe('Ouvido e criação', () => {
  it('achar a nota: guia para cima e para baixo, e nunca repete a mesma seguida', () => {
    const s = findNote(['4', '5', '6'], 5, rng(3));
    let last = -1;
    for (let k = 0; k < 5; k++) {
      const m = s.sound!.midis[0];
      expect(m).not.toBe(last);
      last = m;
      if (m !== 72) expect(drive(s, hole('4', 1.1)).join()).toContain('aguda');
      drive(s, concat([noteTone(m, { seconds: 0.7, harmonics: HARMONICA })]));
      expect(s.view().progress).toBeCloseTo((k + 1) / 5);
    }
    expect(s.done).toBe(true);
  });
  it('a nota escondida não aparece antes da hora', () => {
    const s = findNote(['4', '5', '6'], 5, rng(1));
    expect(s.view().targets).toEqual([]);
    expect(s.view().notes.at(-1)!.secret).toBe(true);
    const e = echo(['4', '-4', '5'], 3, 3, rng(1));
    expect(e.view().notes.map((n) => !!n.secret)).toEqual([false, true, true]);
  });
  it('eco: repetir a frase certa conclui; três erros mostram a frase', () => {
    const s = echo(['4', '-4', '5', '-5', '6'], 3, 3, rng(5));
    for (let k = 0; k < 3; k++) drive(s, concat(s.sound!.midis.map((m) => noteTone(m, { seconds: 0.6, harmonics: HARMONICA }))));
    expect(s.done).toBe(true);
    const e = echo(['4', '-4', '5', '-5', '6'], 3, 3, rng(5));
    expect(drive(e, noteTone(84, { seconds: 3, harmonics: HARMONICA })).join()).toContain('na tela');
    expect(e.view().notes.some((n) => n.secret)).toBe(false);
  });
  it('criar: pede variedade e o final em Dó', () => {
    const s = improvise(['4', '-4', '5', '6', '-6', '7'], '4', 8);
    drive(s, concat(Array.from({ length: 12 }, () => hole('4', 0.3))));
    expect(s.done).toBe(false);
    drive(s, concat(['4', '-4', '5', '6', '-6', '7', '6', '5', '-4'].map((h) => hole(h, 0.35))));
    expect(s.done).toBe(false);
    drive(s, hole('4', 1.5));
    expect(s.done).toBe(true);
  });
});

describe('Ler partitura', () => {
  it('lê sem números, com nota repetida, e conclui', () => {
    const s = readNotes([{ hole: '4', beats: 1 }, { hole: '4', beats: 1 }, { hole: '-4', beats: 1 }]);
    const held = concat([hole('4', 1.2), silence(0.1)]);
    drive(s, held);
    expect(s.view().step).toBe(1); // uma nota longa não vale por duas
    drive(s, concat([silence(0.2), hole('4', 0.7), silence(0.2), hole('-4', 0.7), silence(0.1)]));
    expect(s.done).toBe(true);
  });
  it('erro diz para onde ir e, no terceiro, mostra o furo', () => {
    const s = readNotes([{ hole: '6', beats: 1 }]);
    const said = drive(s, hole('4', 3));
    expect(said[0]).toContain('mais acima');
    expect(said[2]).toContain('É o 6');
    expect(s.view().notes[0].told).toBe(true);
  });
  it('sorteia sem repetir a nota anterior', () => {
    const notes = readRandom(['4', '5', '6'], 30, rng(7)).view().notes.map((n) => n.hole);
    expect(notes.every((h, i) => !i || h !== notes[i - 1])).toBe(true);
  });
});

describe('Módulos do curso', () => {
  const all = MODULES.flatMap((m) => m.items);
  it('ids únicos e textos curtos', () => {
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    expect(new Set(MODULES.map((m) => m.id)).size).toBe(MODULES.length);
    for (const c of all) if ('text' in c && c.text) expect(c.text.length, c.id).toBeLessThan(200);
  });
  it('todos os furos existem', () => {
    for (const c of all) for (const h of c.seq) expect(HOLE_TO_MIDI[h], `${c.id} ${h}`).toBeTruthy();
    for (const c of all) if (c.kind === 'song') expect(c.seq).toEqual(songHoles(c.song));
  });
  it('ritmo: compassos certos, só furos conhecidos e possível de acertar em todas as velocidades', () => {
    for (const c of all) {
      if (c.kind !== 'rhythm') continue;
      const notes = c.bars.flat();
      const meter = c.meter ?? BEATS_PER_BAR;
      const sums = c.bars.map((b) => b.reduce((a, n) => a + n.beats, 0));
      if (sums[0] < meter) sums.push(sums.shift()! + sums.pop()!); // entrada antes do 1
      for (const x of sums) expect(x, c.id).toBe(meter);
      for (const n of notes) expect(['', '4', '-4', '5']).toContain(n.hole);
      for (const bpm of [45, 60, 75, 90]) {
        const j = new TimingJudge(notes, bpm, { strict: true, level: LEVELS[0] });
        const total = notes.reduce((a, n) => a + n.beats, 0);
        for (let b = -4; b < total + 1; b += bpm / 3600) {
          let at = 0.05;
          let midi: number | null = null;
          for (const n of notes) {
            if (n.hole && b >= at && b < at + n.beats - 0.12) midi = HOLE_TO_MIDI[n.hole];
            at += n.beats;
          }
          j.hear(b, midi, 0, 30);
        }
        j.settle(Infinity);
        expect(j.reasons.filter(Boolean), `${c.id} ${bpm}`).toEqual([]);
      }
    }
  });
  it('gaita inteira: passa por todos os furos e a detecção acerta cada um', () => {
    const items = MODULES.filter((m) => m.id === 'gai' || m.id === 'gra').flatMap((m) => m.items);
    const used = new Set(items.flatMap((c) => c.seq));
    for (let n = 1; n <= 10; n++) expect(used.has(String(n)), `furo ${n}`).toBe(true);
    for (const h of used)
      for (const amp of [0.08, 0.5]) {
        const f = yin(hole(h, 0.1, { amp }).subarray(0, 2048), SR, 70, 2200);
        expect(toNote(f).midi, h).toBe(HOLE_TO_MIDI[h]);
      }
  });
  it('salto: começa sempre no 4 e não repete o anterior', () => {
    const s = all.find((c) => c.id === 'o7')!;
    if (s.kind !== 'skill') throw new Error('o7');
    const x = s.make();
    let old = 0;
    for (let r = 0; r < 4; r++) {
      const m = x.sound!.midis;
      expect(m[0]).toBe(72);
      expect([74, 76, 79, 84]).toContain(m[1]);
      expect(m[1]).not.toBe(old);
      old = m[1];
      for (const midi of m) for (let t = 0; t < 400; t += 20) x.push({ dt: 20, midi, cents: 0, level: 0.1, dip: false, tol: 30, amp: () => 0 });
    }
    expect(x.done).toBe(true);
  });
  it('cada exercício começa do zero e tem o que mostrar', () => {
    for (const c of all) {
      if (c.kind !== 'skill') continue;
      const s = c.make();
      expect(s.done).toBe(false);
      expect(s.view().notes.length, c.id).toBeGreaterThan(0);
      expect(s.view().inst).toBeTruthy();
      for (const ch of c.backing ?? []) expect(ch).toHaveLength(4);
    }
  });
  it('um som que não é gaita não conclui exercício de som', () => {
    for (const c of MODULES.filter((m) => m.id === 'som' || m.id === 'ben').flatMap((m) => m.items)) {
      if (c.kind !== 'skill') continue;
      const s = c.make();
      drive(s, concat([tone(180, { seconds: 3, harmonics: HARMONICA, vibratoCents: 20 }), silence(0.3)]));
      expect(s.done, c.id).toBe(false);
    }
  });
});
