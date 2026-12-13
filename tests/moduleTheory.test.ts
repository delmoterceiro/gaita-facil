import { describe, expect, it } from 'vitest';
import { MODULES } from '../src/lessons/modules';
import { MODULE_THEORY } from '../src/lessons/moduleTheory';

describe('Teoria do módulo Ritmo', () => {
  it('cada tema vem logo antes do exercício que o usa', () => {
    const ids = MODULES.find((m) => m.id === 'rit')!.items.map((c) => c.id);
    for (const [t, r] of [['rt1', 'r1'], ['rt2', 'r4'], ['rt3', 'r6'], ['rt4', 'r8']]) expect(ids[ids.indexOf(t) + 1]).toBe(r);
  });
  it('compassos fechados; a entrada antes do 1 completa o último', () => {
    for (const t of MODULE_THEORY)
      for (const s of t.practice ?? []) {
        const meter = s.meter ?? 4;
        const sums = s.bars.map((b) => b.reduce((a, n) => a + n.beats, 0));
        if (sums[0] < meter) sums.push(sums.shift()! + sums.pop()!);
        for (const x of sums) expect(x, t.title).toBe(meter);
      }
  });
  it('toda teoria tem o que tocar, e todas estão em algum módulo', () => {
    const items = MODULES.flatMap((m) => m.items);
    for (const c of items) if (c.kind === 'theory') expect(c.seq.length + (c.theory.practice?.length ?? 0), c.id).toBeGreaterThan(0);
    for (const t of MODULE_THEORY) {
      expect(items.some((c) => c.id === t.id), t.id).toBe(true);
      expect(t.text.length, t.id).toBeLessThan(300);
    }
  });
});
