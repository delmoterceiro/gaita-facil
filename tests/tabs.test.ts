import { describe, expect, it } from 'vitest';
import { applyCopy, exportProgress, readCopy } from '../src/backup';
import { addTabs, readTabs, tabSongs } from '../src/lessons/tabs';
import { buildTraining } from '../src/lessons/training';
import { shared, withLocal } from '../src/sync/merge';
import type { Progress } from '../src/storage';

const fresh = (x: Partial<Progress> = {}): Progress => ({ best: {}, hits: {}, at: {}, runs: {}, level: {}, ...x });
const file = (gaita: unknown[]): string => JSON.stringify({ app: 'estudo-musical', gaita });
const easy = { id: 'g01', title: 'Fácil', artist: 'Teste', same: true, text: '4 4 -4 5 | começo\n5 -4 4' };
const hard = { id: 'g02', title: 'Difícil', same: false, text: '1 -10 4 10\n-2 9 -1 8' };

describe('Músicas das apostilas', () => {
  it('lê o arquivo e recusa o que não serve', () => {
    expect(readTabs('nada')).toBeNull();
    expect(readTabs('{"app":"estudo-musical","cifras":[]}')).toBeNull();
    const bad = [{ ...easy, id: 'x"1' }, { ...easy, id: 'g03', text: '4 11' }, { ...easy, id: 'g04', text: "4 -4'" }, { ...easy, id: 'g05', text: '' }, null];
    expect(readTabs(file([hard, ...bad, easy]))!.map((s) => s.id)).toEqual(['g02', 'g01']);
  });

  it('abrir de novo troca a música corrigida e não repete', () => {
    const p = fresh();
    expect(addTabs(p, readTabs(file([hard, easy]))!)).toBe(2);
    expect(addTabs(p, readTabs(file([{ ...easy, text: '4 5 6' }]))!)).toBe(0);
    expect(p.tabs!.map((s) => s.text)).toEqual([hard.text, '4 5 6']);
  });

  it('da mais fácil à mais difícil, por frases e sem "No tempo"', () => {
    const p = fresh({ tabs: readTabs(file([hard, easy]))! });
    const [a, b] = tabSongs(p);
    expect([a.title, b.title]).toEqual(['Fácil', 'Difícil']);
    const items = buildTraining(a);
    expect(items.every((c) => c.kind === 'drill')).toBe(true);
    expect(items.map((c) => c.label)).toContain('3 · Frase 1: começo');
    expect(items.at(-1)!.seq).toEqual(['4', '4', '-4', '5', '5', '-4', '4']);
    expect(new Set(items.map((c) => c.id)).size).toBe(items.length);
  });

  it('não vai para a conta, continua no aparelho e entra na cópia em arquivo', () => {
    const p = fresh({ tabs: [easy], hits: { 'm:g01:0': 2 } });
    expect(JSON.stringify(shared(p))).not.toContain('Fácil');
    expect(shared(p).hits).toEqual(p.hits);
    expect(withLocal(shared(p), p)).toEqual(p);
    expect(applyCopy(fresh(), readCopy(exportProgress(p, new Date()))!).tabs).toEqual([easy]);
  });
});
