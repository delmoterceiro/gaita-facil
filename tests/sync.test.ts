import { describe, expect, it } from 'vitest';
import { merge, shared, stable, withLocal, type Shared } from '../src/sync/merge';
import type { Progress } from '../src/storage';

const fresh = (x: Partial<Progress> = {}): Progress => ({ best: {}, hits: {}, at: {}, runs: {}, level: {}, ...x });
const song = (id: string, text = '4', title = 'T') => ({ id, title, text }) as never;

describe('Juntar aparelhos', () => {
  it('na primeira vez fica o melhor dos dois e nada some', () => {
    const r = merge({}, { hits: { a: 3, b: 1 }, best: { a: 20 }, songs: [song('c1')], sessions: 4 }, { hits: { b: 2, c: 1 }, best: { a: 15 }, songs: [song('c2')], sessions: 3 });
    expect(r.hits).toEqual({ a: 3, b: 2, c: 1 });
    expect(r.best).toEqual({ a: 15 });
    expect(r.songs!.map((s) => s.id).sort()).toEqual(['c1', 'c2']);
    expect(r.sessions).toBe(7);
  });
  it('depois vale quem mudou', () => {
    const base: Shared = { hits: { a: 3 }, last: 'a', sessions: 5 };
    const r = merge(base, { hits: { a: 0 }, last: 'a', sessions: 6 }, { hits: { a: 3, b: 2 }, last: 'b', sessions: 7 });
    expect(r).toEqual({ hits: { a: 0, b: 2 }, last: 'b', sessions: 8 });
  });
  it('aparelho vazio não apaga a conta', () => {
    const t: Shared = { hits: { a: 3 }, best: { a: 9 }, at: { vio: 'v:2' }, known: { G: true }, last: 'a', sessions: 2 };
    expect(merge(t, shared(fresh()), t)).toEqual(t);
    expect(merge({}, shared(fresh()), t)).toEqual(t);
  });
  it('canção apagada some; editada nos dois lados, ficam as duas', () => {
    const base: Shared = { songs: [song('c1'), song('c2')] };
    expect(merge(base, { songs: [song('c2')] }, base).songs!.map((s) => s.id)).toEqual(['c2']);
    expect(merge(base, {}, base).songs).toBeUndefined();
    expect(merge(base, { songs: [song('c2')] }, { songs: [song('c1', '5'), song('c2')] }).songs!.map((s) => s.id)).toEqual(['c1', 'c2']);
    const two = merge(base, { songs: [song('c1', '6')] }, { songs: [song('c1', '5')] }).songs!;
    expect(two.map((s) => [s.id, s.title])).toEqual([['c1', 'T'], ['c1_2', 'T (2)']]);
  });
  it('juntar de novo não muda nada', () => {
    const a = shared(fresh({ hits: { a: 1 }, known: {}, runs: { m: [{ bpm: 60 } as never] }, sessions: 2, ...({ velho: 1 } as object) }));
    const all = merge({}, a, { hits: { b: 2 }, sessions: 1 });
    expect(stable(merge(all, all, all))).toBe(stable(all));
    expect(stable(shared(withLocal(all, fresh({ lag: 0.2 }))))).toBe(stable(all));
    expect('velho' in a).toBe(false);
  });
  it('a lista de cifras e o atraso do microfone ficam no aparelho', () => {
    const p = fresh({ lag: 0.2, sheets: [{ id: 'c1', title: 'Minha', text: 'G', speed: 3 }, { id: 'a0123456789', title: 'Da lista', text: 'G', speed: 3 }] });
    const s = shared(p);
    expect(s.lag).toBeUndefined();
    expect(s.sheets!.map((x) => x.id)).toEqual(['c1']);
    const back = withLocal({}, p);
    expect(back.lag).toBe(0.2);
    expect(back.sheets!.map((x) => x.id)).toEqual(['a0123456789']);
  });
});
