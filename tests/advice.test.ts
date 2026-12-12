import { describe, expect, it } from 'vitest';
import { estimateLag } from '../src/audio/latency';
import { addRun, advise, type Run } from '../src/lessons/advice';
import type { Reason } from '../src/lessons/timing';
import { TRAINING_SONGS, buildTraining } from '../src/lessons/training';

const song = TRAINING_SONGS.find((s) => s.id === 'brilha')!;
const run = (misses: [number, Reason][], o: Partial<Run> = {}): Run => ({ bpm: 60, level: 0, total: 42, right: 42 - misses.length, misses, ...o });
const many = (from: number, n: number, r: Reason): [number, Reason][] => Array.from({ length: n }, (_, i) => [from + i, r]);

describe('Recomendação depois do "No tempo"', () => {
  it('erro isolado ou primeira vez não gera conselho', () => {
    expect(advise(song, [])).toBeNull();
    expect(advise(song, [run(many(0, 10, 'wrong'))])).toBeNull();
    expect(advise(song, [run(many(0, 5, 'wrong')), run(many(20, 5, 'wrong'))])).toBeNull();
  });
  it('mesma nota errada duas vezes: treina a passagem até ela', () => {
    const m: [number, Reason][] = [[2, 'wrong'], [30, 'silent'], [35, 'wrong'], [38, 'wrong'], [40, 'wrong']];
    const a = advise(song, [run(m), run([[2, 'wrong'], [8, 'wrong'], [12, 'wrong'], [18, 'wrong'], [25, 'wrong']])])!;
    expect(a).toMatchObject({ kind: 'train', label: 'Treinar 4 → 6' });
    expect(buildTraining(song).some((c) => a.kind === 'train' && c.id === a.itemId)).toBe(true);
  });
  it('vários erros na mesma frase: treina a frase', () => {
    const m = many(7, 5, 'wrong');
    expect(advise(song, [run(m), run(m)])).toMatchObject({ kind: 'train', label: 'Treinar a frase 2' });
  });
  it('notas certas fora do tempo: mais devagar; em 45 não há mais o que baixar', () => {
    const m = many(0, 6, 'late');
    expect(advise(song, [run(m), run(m)])).toMatchObject({ kind: 'slower', bpm: 45 });
    expect(advise(song, [run(m, { bpm: 45 }), run(m, { bpm: 45 })])).toBeNull();
  });
  it('90% duas vezes no mesmo nível: oferece o próximo; no último, nada', () => {
    expect(advise(song, [run([]), run([[3, 'late']])])).toMatchObject({ kind: 'level', level: 1 });
    expect(advise(song, [run([]), run([], { level: 1 })])).toBeNull();
    expect(advise(song, [run([], { level: 2 }), run([], { level: 2 })])).toBeNull();
  });
  it('qualquer nota repetida como erro leva a um treino que existe, em todas as músicas', () => {
    for (const s of TRAINING_SONGS) {
      const ids = new Set(buildTraining(s).map((c) => c.id));
      s.bars.flat().forEach((n, i) => {
        if (!n.hole) return;
        const total = 10;
        const a = advise(s, [run([[i, 'wrong']], { total, right: 5 }), run([[i, 'wrong']], { total, right: 5 })]);
        expect(a?.kind === 'train' && ids.has(a.itemId), `${s.id} nota ${i}`).toBe(true);
      });
    }
  });
  it('guarda só as 3 últimas execuções', () => {
    let r: Run[] = [];
    for (let i = 0; i < 5; i++) r = addRun(r, run([], { bpm: i }));
    expect(r.map((x) => x.bpm)).toEqual([2, 3, 4]);
  });
});

describe('Atraso do microfone', () => {
  const s = [1, 1.7, 2.4, 3.1, 3.8, 4.5];
  it('usa a mediana e desconta a saída de som', () => {
    expect(estimateLag(s, s.map((x) => x + 0.15))).toBeCloseTo(0.15);
    expect(estimateLag(s, s.map((x) => x + 0.15), 0.04)).toBeCloseTo(0.11);
    expect(estimateLag(s, [0.2, ...s.slice(1).map((x) => x + 0.12)])).toBeCloseTo(0.12);
  });
  it('recusa medida duvidosa', () => {
    expect(estimateLag(s, [1.1, 1.8])).toBeNull();
    expect(estimateLag(s, s.map((x, i) => x + 0.05 + i * 0.08))).toBeNull();
  });
});
