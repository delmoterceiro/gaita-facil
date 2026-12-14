import { describe, expect, it } from 'vitest';
import { THEORY, bar } from '../src/lessons/course';
import { HOLE_TO_MIDI } from '../src/harmonica/harmonica';
import { MODULES } from '../src/lessons/modules';
import { StepFlow } from '../src/lessons/stepFlow';
import { REASON_TIP, REASON_WORD, TimingJudge, mainReason } from '../src/lessons/timing';

describe('Passos das aulas', () => {
  it('dois acertos de 80% levam adiante, mesmo com um erro no meio', () => {
    const f = new StepFlow();
    expect(f.finish(7, 8, true)).toBe('again');
    expect(f.finish(6, 8, true)).toBe('retry');
    expect(f.finish(8, 10, true)).toBe('next');
  });
  it('para depois de 3 erros seguidos e volta a contar do zero', () => {
    const f = new StepFlow();
    expect([1, 2, 3, 4].map(() => f.finish(3, 8, true))).toEqual(['retry', 'retry', 'tired', 'retry']);
    const g = new StepFlow();
    expect([3, 3, 8, 3, 3].map((r) => g.finish(r, 8, true))).toEqual(['retry', 'retry', 'again', 'retry', 'retry']);
  });
  it('sem som ou sem microfone, não repete nem conta', () => {
    const f = new StepFlow();
    expect(f.finish(0, 8, false)).toBe('deaf');
    expect(f.finish(0, 0, false)).toBe('deaf');
    expect(f.hits).toBe(0);
  });
  it('todo passo diz o objetivo, curto e terminado em ponto', () => {
    const all = [...THEORY, ...MODULES.flatMap((m) => m.items.flatMap((c) => (c.kind === 'theory' ? [c.theory] : [])))];
    const steps = all.flatMap((t) => t.practice ?? []);
    expect(steps.length).toBeGreaterThan(20);
    for (const s of steps) {
      expect(s.goal, s.text).toMatch(/^[a-zç].{8,60}\.$/);
      expect(s.text).not.toContain(s.goal);
    }
  });
  it('todo erro tem dica, e vale o mais comum', () => {
    expect(Object.keys(REASON_TIP).sort()).toEqual(Object.keys(REASON_WORD).sort());
    expect(mainReason([null, 'short', 'late', 'short'])).toBe('short');
    expect(mainReason([null, null])).toBeNull();
  });
});

describe('Faixa da nota', () => {
  /** Toca o furo entre as batidas `from` e `to`, com o atraso do microfone já somado. */
  const play = (hole: string, from: number, to: number, notes = bar('4:2 4:2')) => {
    const j = new TimingJudge(notes, 60, { strict: true, lag: 0.1 });
    const touched = new Set<number>();
    for (let b = -1; b < 4.3; b += 0.02) {
      const i = j.hear(b + 0.1, b >= from && b < to ? HOLE_TO_MIDI[hole] : null, 0, 35);
      if (i !== null) touched.add(i);
    }
    return { j, touched: [...touched] };
  };
  it('enche até onde o sopro foi', () => {
    const { j, touched } = play('4', 0, 1);
    expect(touched).toEqual([0]);
    expect(j.sounded(0)).toHaveLength(1);
    expect(j.sounded(0)[0][0]).toBeCloseTo(0, 1);
    expect(j.sounded(0)[0][1]).toBeCloseTo(0.5, 1);
    expect(j.sounded(1)).toEqual([]);
  });
  it('inteira quando segura até o fim; nada quando o furo é outro', () => {
    expect(play('4', 0, 2).j.sounded(0)[0][1]).toBeGreaterThan(0.97);
    expect(play('-4', 0, 2).touched).toEqual([]);
  });
  it('mostra o buraco de quem parou no meio', () => {
    const j = new TimingJudge(bar('4:2 4:2'), 60, { lag: 0 });
    for (let b = 0; b < 2; b += 0.02) j.hear(b, b > 0.8 && b < 1.2 ? null : 72, 0, 35);
    expect(j.sounded(0)).toHaveLength(2);
  });
});
