import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { songHoles } from '../src/lessons/course';
import { creditText, originOf } from '../src/lessons/credits';
import { difficulty, findSongs, knownHoles } from '../src/lessons/finder';
import { MODULES } from '../src/lessons/modules';
import { mySongs, putSong } from '../src/lessons/mySongs';
import { TRAINING_SONGS, hitsToPass } from '../src/lessons/training';
import { loadProgress, type Progress } from '../src/storage';

const empty = (): Progress => loadProgress({ getItem: () => null, setItem: () => {} } as unknown as Storage);
const all = { text: '', max: 5, onlyKnown: false };
const find = (q: Partial<typeof all>, p = empty()) => findSongs(TRAINING_SONGS, knownHoles(p, TRAINING_SONGS), { ...all, ...q });

describe('Busca de músicas', () => {
  it('dificuldade de 1 a 5, sem contradizer os grupos da lista', () => {
    for (const s of TRAINING_SONGS) {
      expect(difficulty(s), s.title).toBeGreaterThanOrEqual(s.level ?? 1);
      expect(difficulty(s)).toBeLessThanOrEqual(5);
    }
    const of = (id: string) => difficulty(TRAINING_SONGS.find((s) => s.id === id)!);
    expect(of('buns')).toBe(1);
    expect(of('minueto')).toBe(5);
    expect(new Set(TRAINING_SONGS.map(difficulty)).size).toBe(5);
  });

  it('acha por nome ou origem, sem acento e em qualquer ordem', () => {
    expect(find({ text: 'cancao NINAR' }).map((f) => f.song.id)).toEqual(['lullaby']);
    expect(find({ text: 'beethoven' }).map((f) => f.song.id).sort()).toEqual(['ode', 's1']);
    expect(find({ text: 'brasileira' }).length).toBeGreaterThan(15);
    expect(find({ text: 'xyz' })).toEqual([]);
    expect(find({})).toHaveLength(TRAINING_SONGS.length);
  });

  it('ordena e limita pela dificuldade', () => {
    const l = find({ max: 2 }).map((f) => f.level);
    expect(l).toEqual([...l].sort());
    expect(l.at(-1)).toBe(2);
  });

  it('sem nada concluído não há furo sabido; teoria não conta', () => {
    const p = empty();
    p.hits.tg = 1;
    p.hits.t2 = 1;
    expect(knownHoles(p, TRAINING_SONGS).size).toBe(0);
    expect(find({ onlyKnown: true })).toEqual([]);
  });

  it('depois do módulo 1, só aparecem músicas com aqueles furos', () => {
    const p = empty();
    for (const c of MODULES[0].items) p.hits[c.id] = hitsToPass(c);
    const known = knownHoles(p, TRAINING_SONGS);
    const got = find({ onlyKnown: true }, p);
    expect(got.length).toBeGreaterThan(3);
    for (const f of got) for (const h of songHoles(f.song)) expect(known.has(h)).toBe(true);
    const far = find({ text: 'luar' }, p)[0];
    expect(far.missing.length).toBeGreaterThan(0);
    expect(far.missing.every((h) => !known.has(h))).toBe(true);
  });

  it('a primeira etapa do treino ensina os furos da música', () => {
    const p = empty();
    p.hits['m:buns:0'] = 1;
    expect([...knownHoles(p, TRAINING_SONGS)].sort()).toEqual(['-4', '4', '5']);
  });

  it('toda música do app tem origem e está em CREDITS.md', () => {
    const file = readFileSync('CREDITS.md', 'utf8');
    for (const s of TRAINING_SONGS) {
      expect(originOf(s), s.title).toBeTruthy();
      expect(file).toContain(`| ${originOf(s)} |`);
      expect(file, s.title).toContain('| ' + s.title.replace(/ \((?!inteira)[^()]*\)$/, '') + ' |');
    }
    expect(creditText(TRAINING_SONGS.find((s) => s.id === 'limao')!)).toContain('1916');
  });

  it('a música importada guarda de onde veio; as outras não mudam', () => {
    const p = empty();
    putSong(p, { id: 'u1', title: 'Importada', meter: 4, text: '4 -4 5 6', about: 'Veio de um arquivo ABC.' });
    putSong(p, { id: 'u2', title: 'Minha', meter: 4, text: '4 -4 5 6' });
    const [a, b] = mySongs(p);
    expect(a.about).toContain('ABC');
    expect('about' in b).toBe(false);
    expect(creditText(b)).toBe('');
    expect(findSongs([a, b], new Set(), { ...all, text: 'abc' }).map((f) => f.song.id)).toEqual(['u1']);
  });
});
