import { describe, expect, it } from 'vitest';
import { HOLE_TO_MIDI } from '../src/harmonica/harmonica';
import { bar, type SongNote } from '../src/lessons/course';
import { DETECTION_LAG, LEVELS, TimingJudge, summarize, type JudgeOptions, type Mark, type Reason } from '../src/lessons/timing';
import { TRAINING_SONGS } from '../src/lessons/training';

type Sound = { hole: string; cents?: number } | null;

/** Toca `play(batida)` para o juiz, a 60 quadros por segundo e com o atraso da detecção. */
function run(notes: SongNote[], bpm: number, play: (b: number) => Sound, listen: (b: number) => boolean = () => true): Mark[] {
  return judge(notes, bpm, play, listen).marks;
}
function judge(notes: SongNote[], bpm: number, play: (b: number) => Sound, listen: (b: number) => boolean = () => true, opt: JudgeOptions = {}): TimingJudge {
  const j = new TimingJudge(notes, bpm, opt);
  const total = notes.reduce((a, n) => a + n.beats, 0);
  const lag = (DETECTION_LAG * bpm) / 60;
  for (let b = -4; b < total; b += bpm / 3600) {
    const s = play(b - lag);
    if (listen(b)) j.hear(b, s && HOLE_TO_MIDI[s.hole], s?.cents ?? 0, 30);
    j.settle(b);
  }
  j.settle(Infinity);
  return j;
}
const why = (notes: SongNote[], play: (b: number) => Sound, opt: JudgeOptions = {}): (Reason | null)[] => judge(notes, 60, play, undefined, opt).reasons;
/** Toca a música certa, deslocada em batidas. */
const follow = (notes: SongNote[], shift = 0, gap = 0.1) => (b: number): Sound => {
  let at = shift;
  for (const n of notes) {
    if (b >= at && b < at + n.beats - gap) return n.hole ? { hole: n.hole } : null;
    at += n.beats;
  }
  return null;
};
const four = bar('4 -4 5 -5');

describe('No tempo', () => {
  it('aceita todas as músicas bem tocadas, em todas as velocidades e com pequeno atraso ou adianto', () => {
    for (const s of TRAINING_SONGS)
      for (const bpm of [45, 60, 75, 90])
        for (const shift of [-0.25, 0, 0.25])
          expect(run(s.bars.flat(), bpm, follow(s.bars.flat(), shift)), `${s.id} ${bpm} ${shift}`).toEqual(s.bars.flat().map((n) => (n.hole ? true : null)));
  });

  it('silêncio com o microfone ligado é erro; desligado, não é conferido', () => {
    expect(run(four, 60, () => null)).toEqual([false, false, false, false]);
    expect(run(four, 60, follow(four), () => false)).toEqual([null, null, null, null]);
  });

  it('microfone ligado no meio: confere só dali em diante', () => {
    expect(run(four, 60, follow(four), (b) => b > 1.9)).toEqual([null, null, true, true]);
  });

  it('furo errado é erro só na nota errada', () => {
    const p = follow(four);
    expect(run(four, 60, (b) => (b >= 1 && b < 2 ? { hole: '4' } : p(b)))).toEqual([true, false, true, true]);
  });

  it('tolera esbarrão curto no vizinho e nota solta antes do fim', () => {
    expect(run(four, 60, (b) => (b >= 2 && b < 2.2 ? { hole: '4' } : follow(four)(b)))).toEqual([true, true, true, true]);
    expect(run(four, 60, follow(four, 0, 0.55))).toEqual([true, true, true, true]);
    expect(run(four, 60, follow(four, 0, 0.8))).toEqual([false, false, false, false]);
  });

  it('entrada muito atrasada é erro', () => {
    expect(run(four, 60, follow(four, 0.5))).toEqual([false, false, false, false]);
  });

  it('muito desafinado é erro', () => {
    expect(run(bar('4:4'), 60, () => ({ hole: '4', cents: 45 }))).toEqual([false]);
  });

  it('nota repetida: emendar vale, deixar de tocar a segunda não', () => {
    const two = bar('4 4 5:2');
    expect(run(two, 60, follow(two, 0, 0))).toEqual([true, true, true]);
    expect(run(two, 60, (b) => (b >= 1 && b < 2 ? null : follow(two)(b)))).toEqual([true, false, true]);
    const short = bar('4:1.5 4:0.5 5:2');
    expect(run(short, 60, (b) => (b >= 1.5 && b < 2 ? null : follow(short, 0, 0)(b)))).toEqual([true, false, true]);
  });

  it('pausa não conta na nota final', () => {
    const j = new TimingJudge([{ hole: '', beats: 1 }, ...bar('4')], 60);
    for (let b = 0; b < 2.2; b += 1 / 60) j.hear(b, HOLE_TO_MIDI['4'], 0, 30);
    expect(j.settle(Infinity)).toEqual([0, 1]);
    expect(j.score()).toEqual({ right: 1, total: 1 });
  });
});

describe('Motivo do erro e níveis', () => {
  it('diz por que a nota não valeu', () => {
    const p = follow(four);
    expect(why(four, (b) => (b >= 1 && b < 2 ? { hole: '6' } : p(b)))[1]).toBe('wrong');
    expect(why(four, () => null)).toEqual(['silent', 'silent', 'silent', 'silent']);
    expect(why(four, follow(four, 0.5))[0]).toBe('late');
    expect(why(four, follow(four, 0, 0.8))[0]).toBe('short');
  });

  it('cada nível aceita menos folga que o anterior', () => {
    const at = (level: number, shift: number) => why(four, follow(four, shift, 0.1), { level: LEVELS[level] })[1];
    expect([0, 1, 2].map((l) => at(l, 0.29))).toEqual([null, 'late', 'late']);
    expect([0, 1, 2].map((l) => at(l, 0.2))).toEqual([null, null, 'late']);
    expect([0, 1, 2].map((l) => at(l, 0.08))).toEqual([null, null, null]);
    // adiantar: tolerado numa canção no Iniciante, não nos outros
    expect([0, 1, 2].map((l) => at(l, -0.4))).toEqual([null, 'early', 'early']);
  });

  it('todas as músicas passam no Avançado com erro humano pequeno', () => {
    for (const s of TRAINING_SONGS)
      for (const bpm of [45, 60, 75, 90])
        for (const shift of [-0.08, 0.08]) {
          const j = judge(s.bars.flat(), bpm, follow(s.bars.flat(), shift, 0.06), undefined, { level: LEVELS[2] });
          expect(j.reasons.filter(Boolean), `${s.id} ${bpm} ${shift}`).toEqual([]);
        }
  });

  it('atraso medido do aparelho é descontado', () => {
    const j = new TimingJudge(four, 60, { level: LEVELS[2], lag: 0.3 });
    const p = follow(four);
    for (let b = -1; b < 4.4; b += 1 / 60) {
      const s = p(b - 0.3);
      j.hear(b, s && HOLE_TO_MIDI[s.hole], 0, 30);
    }
    j.settle(Infinity);
    expect(j.marks).toEqual([true, true, true, true]);
  });

  it('resume os motivos, do mais comum ao menos comum', () => {
    expect(summarize(['late', null, 'wrong', 'late'])).toBe('entrou tarde: 2 · outra nota: 1');
  });
});

describe('Exercício de ritmo (conferência rígida)', () => {
  const strict = { strict: true };
  const four4 = bar('4 4 4 4');
  it('notas repetidas precisam ser separadas', () => {
    expect(why(four4, follow(four4), strict)).toEqual([null, null, null, null]);
    expect(why(four4, follow(four4, 0, 0), strict)).toEqual([null, 'joined', 'joined', 'joined']);
  });
  it('a queda de volume da língua também separa', () => {
    const j = new TimingJudge(four4, 60, strict);
    for (let b = 0; b < 4.2; b += 1 / 60) {
      const t = b - DETECTION_LAG;
      j.hear(b, t >= 0 ? HOLE_TO_MIDI['4'] : null, 0, 30, t % 1 > 0.93);
    }
    j.settle(Infinity);
    expect(j.reasons).toEqual([null, null, null, null]);
  });
  it('diz se entrou cedo ou tarde', () => {
    expect(why(four4, follow(four4, 0.4), strict).slice(0, 3)).toEqual(['late', 'late', 'late']);
    expect(why(four4, follow(four4, -0.4), strict).slice(0, 3)).toEqual(['early', 'early', 'early']);
  });
  it('pausa: silêncio certo, som errado', () => {
    const r = bar('4 r 4 r');
    expect(why(r, follow(r), strict)).toEqual([null, null, null, null]);
    expect(why(r, () => ({ hole: '4' }), strict)[1]).toBe('noise');
    expect(judge(r, 60, follow(r), undefined, strict).score()).toEqual({ right: 4, total: 4 });
  });

  it('diz qual furo soou no lugar do certo e na pausa', () => {
    const p = follow(four);
    const j = judge(four, 60, (b) => (b >= 1 && b < 2 ? { hole: b < 1.3 ? '6' : '5' } : p(b)));
    expect(j.marks).toEqual([true, false, true, true]);
    expect(j.heard).toEqual([null, HOLE_TO_MIDI['5'], null, null]);
    const r = judge(bar('4 r 4 r'), 60, () => ({ hole: '4' }), undefined, { strict: true });
    expect([r.marks[1], r.heard[1]]).toEqual([false, HOLE_TO_MIDI['4']]);
  });

  it('entrada tarde ou silêncio não apontam furo errado', () => {
    expect(judge(four, 60, () => null).heard).toEqual([null, null, null, null]);
    const same = judge(bar('4 4 4 4'), 60, follow(bar('4 4 4 4'), 0.45, 0.2), undefined, { strict: true });
    expect(same.marks).toEqual([false, false, false, false]);
    expect(same.heard).toEqual([null, null, null, null]);
  });
});

describe('Aula do metrônomo', () => {
  it('batida sem tocar é "sem som", mesmo com a próxima nota um pouco adiantada', () => {
    const c = HOLE_TO_MIDI['4'];
    const j = new TimingJudge([1, 2, 3].map(() => ({ hole: '4', beats: 1 })), 60, { strict: true, lag: 0 });
    for (let t = 0; t < 3.1; t += 0.02) j.hear(t, (t > 0.03 && t < 0.7) || (t > 1.9 && t < 2.7) ? c : null, 0, 30);
    j.settle(Infinity);
    expect(j.marks).toEqual([true, false, true]);
    expect(j.reasons[1]).toBe('silent');
  });
});
