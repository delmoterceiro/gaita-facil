import { afterEach, describe, expect, it } from 'vitest';
import { missingIn, missingText, type Stop } from '../src/lessons/place';
import { loadProgress, onSaveFailed, saveProgress, trySave } from '../src/storage';

const full = { setItem() { throw new Error('cheio'); }, getItem: () => null } as unknown as Storage;
const free = { setItem() {}, getItem: () => null } as unknown as Storage;

describe('falta de espaço', () => {
  afterEach(() => onSaveFailed(() => {}));
  it('avisa ao falhar e tira o aviso quando volta a salvar', () => {
    const seen: boolean[] = [];
    onSaveFailed((f) => seen.push(f));
    const p = loadProgress(free);
    expect(saveProgress(p, full)).toBe(false);
    expect(saveProgress(p, free)).toBe(true);
    expect(seen).toEqual([true, false]);
  });
  it('quem desfaz a mudança não dispara o aviso geral', () => {
    const seen: boolean[] = [];
    onSaveFailed((f) => seen.push(f));
    expect(trySave(loadProgress(free), full)).toBe(false);
    expect(seen).toEqual([]);
  });
});

describe('fim do módulo', () => {
  const list: Stop[] = [{ key: 'a|1', id: '1', need: 3 }, { key: 'a|t', id: 't', need: 1, optional: true }, { key: 'a|2', id: '2', need: 1 }];
  it('conta as lições puladas, mas não a leitura', () => {
    const p = loadProgress(free);
    p.hits['2'] = 1;
    expect(missingIn(p, list).map((s) => s.id)).toEqual(['1']);
    p.done = { 1: true };
    expect(missingIn(p, list)).toEqual([]);
  });
  it('singular e plural', () => {
    expect([missingText(1), missingText(2)]).toEqual(['Falta 1 lição', 'Faltam 2 lições']);
  });
});
