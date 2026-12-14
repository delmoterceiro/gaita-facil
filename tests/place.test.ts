import { describe, expect, it } from 'vitest';
import { GUITAR_LESSONS, rightHand, type NotesLesson } from '../src/guitar/lessons';
import { isDone, practiced, resumeAt, skippedAt, type Stop } from '../src/lessons/place';
import type { Progress } from '../src/storage';
import { merge } from '../src/sync/merge';
import { readCopy } from '../src/backup';
import { fretboard } from '../src/ui/guitarArt';

const fresh = (x: Partial<Progress> = {}): Progress => ({ best: {}, hits: {}, at: {}, runs: {}, level: {}, ...x });
const list: Stop[] = ['a', 'b', 'c', 'd'].map((id) => ({ key: id, id, need: 3 }));

describe('Onde parou', () => {
  it('sem treino não há lugar; abrir uma lição não conta', () => {
    expect(resumeAt(fresh({ at: { vio: 'd' }, last: 'd' }), 'vio', list)).toBeNull();
  });
  it('fica na lição com acerto e passa para a próxima ao concluir', () => {
    const p = fresh();
    practiced(p, 'vio', list[0], false);
    expect(resumeAt(p, 'vio', list)).toBe(0);
    practiced(p, 'vio', list[0], true);
    expect(resumeAt(p, 'vio', list)).toBe(1);
  });
  it('refazer uma lição antiga não muda o lugar', () => {
    const p = fresh({ done: { a: true, b: true }, stop: { vio: 'c' } });
    practiced(p, 'vio', list[0], true);
    expect(resumeAt(p, 'vio', list)).toBe(2);
    expect(isDone(p, 'a', 3)).toBe(true);
  });
  it('lição que mudou de módulo continua sendo o lugar', () => {
    const l: Stop[] = list.map((s) => ({ ...s, key: 'novo|' + s.id }));
    expect(resumeAt(fresh({ stop: { gai: 'antigo|c' }, hits: { d: 1 } }), 'gai', l)).toBe(2);
  });
  it('aproveita o progresso antigo, mesmo com acertos zerados', () => {
    expect(resumeAt(fresh({ hits: { a: 3, b: 0 }, best: { b: 12 } }), 'gai', list)).toBe(1);
    expect(resumeAt(fresh({ hits: { a: 3, b: 3 } }), 'vio', list)).toBe(2);
    expect(resumeAt(fresh({ done: { d: true }, stop: { vio: 'd' } }), 'vio', list)).toBe(3);
  });
});

describe('Ficaram para trás', () => {
  it('conta as puladas antes de onde parou, sem as leituras', () => {
    const l: Stop[] = list.map((s) => ({ ...s, optional: s.id === 'b' }));
    const p = fresh({ done: { a: true }, stop: { gai: 'd' } });
    expect(skippedAt(p, 'gai', l)).toEqual([2]);
    expect(skippedAt(fresh(), 'gai', l)).toEqual([]);
  });
  it('voltar à pulada leva de novo adiante', () => {
    const p = fresh({ done: { a: true, b: true, d: true }, stop: { gai: 'd' } });
    practiced(p, 'gai', list[2], true);
    expect(skippedAt(p, 'gai', list)).toEqual([]);
    expect(resumeAt(p, 'gai', list)).toBe(3);
  });
});

describe('Mão direita', () => {
  const get = (id: string): NotesLesson => GUITAR_LESSONS.find((l) => l.id === id) as NotesLesson;
  it('polegar nas grossas, dedos alternados na melodia e um por corda no acorde', () => {
    expect(rightHand(get('v:1'))).toEqual(['i', 'm', 'i', 'm', 'i']);
    expect(rightHand(get('v:2'))).toEqual(['p', 'p', 'p', 'p', 'p']);
    expect(rightHand(get('v:em'))).toEqual(['p', 'p', 'p', 'i', 'm', 'a']);
    expect(rightHand(get('v:p1'))).toEqual(['p', 'i', 'm', 'a', 'm', 'i']);
    for (const l of GUITAR_LESSONS) if (l.kind === 'notes') expect(rightHand(l)).toHaveLength(l.seq.length);
  });
  it('todas as casas das melodias cabem no desenho', () => {
    for (const l of GUITAR_LESSONS) if (l.kind === 'notes' && !l.chords) for (const p of l.seq) expect(p.f).toBeLessThanOrEqual(5);
    const y = (s: number): number => Number(fretboard({ s, f: 0 }, 'i').match(/class="open" cx="\d+" cy="(\d+)"/)![1]);
    expect(y(6)).toBeLessThan(y(1)); // a 1ª fica embaixo, perto do chão
  });
});

describe('Onde parou entre aparelhos', () => {
  it('a sincronização e a cópia levam as concluídas e o lugar', () => {
    const base = { done: { a: true }, stop: { vio: 'a' } };
    const r = merge(base, { done: { a: true, b: true }, stop: { vio: 'b' } }, { done: { a: true, c: true }, stop: { vio: 'a', gai: 'lic|l2' } });
    expect(r).toEqual({ done: { a: true, b: true, c: true }, stop: { vio: 'b', gai: 'lic|l2' } });
    expect(readCopy(JSON.stringify({ app: 'estudo-musical', progress: base }))!.progress).toMatchObject(base);
  });
});
