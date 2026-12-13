import { describe, expect, it } from 'vitest';
import { countInOf, songHoles } from '../src/lessons/course';
import { mySongs, parseSong, putSong, removeSong } from '../src/lessons/mySongs';
import { TRAINING_SONGS, buildTraining } from '../src/lessons/training';
import { loadProgress, saveProgress } from '../src/storage';

function memory(): Storage {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage;
}

describe('Minhas canções', () => {
  it('lê furos, durações, pausas e quebras de linha, e fecha os compassos', () => {
    const p = parseSong('4 −4 5:2\n+6:1,5 P:0.5 10 -10');
    expect(p).toMatchObject({ error: '', notes: 6 });
    expect(p.bars.map((b) => b.map((n) => [n.hole, n.beats]))).toEqual([
      [['4', 1], ['-4', 1], ['5', 2]], [['6', 1.5], ['', 0.5], ['10', 1], ['-10', 1]],
    ]);
  });

  it('"|" fecha o compasso da entrada, e a contagem acompanha', () => {
    const { bars } = parseSong('4 4 | 5 5 5 5');
    expect(bars.map((b) => b.length)).toEqual([2, 4]);
    expect(countInOf({ bars })).toBe(6);
    expect(parseSong('4 5 6 4 5 6', 3).bars).toHaveLength(2);
  });

  it.each([['', 'duas notas'], ['4', 'duas notas'], ['p p p', 'duas notas'], ['4 11', 'não existe'], ['4 0', 'não existe'], ['4 x5', 'x5'], ["4 -3'", 'bend'],
    ['4 5:0', 'Duração'], ['4 5:0,3', 'Duração'], ['4 5:', '5:'], ['4 - 5', '"-"'], ['4 '.repeat(401), 'máximo']])('explica o erro em "%.12s"', (t, msg) => {
    expect(parseSong(t).error).toContain(msg);
  });

  it('reescrever uma música do app dá as mesmas notas e o mesmo treino', () => {
    for (const s of TRAINING_SONGS) {
      const text = s.bars.map((b) => b.map((n) => `${n.hole || 'p'}:${String(n.beats).replace('.', ',')}`).join(' ')).join(' | ');
      const { bars, error } = parseSong(text, s.meter);
      expect(error, s.title).toBe('');
      expect(songHoles({ ...s, bars }), s.title).toEqual(songHoles(s));
      expect(buildTraining({ ...s, bars }).map((c) => c.seq), s.title).toEqual(buildTraining(s).map((c) => c.seq));
    }
  });

  it('o treino nunca tem etapa vazia, mesmo com canção curta ou cheia de pausas', () => {
    for (const t of ['4 4', '4 5', '4 5 | 6', 'p:4 p:4 4 4 4 4 5:4 p:4 p:4 p:4 p:4 6:4', '4 -4 5 '.repeat(130)])
      for (const c of buildTraining({ id: 'u', title: 't', bars: parseSong(t).bars })) expect(c.seq.length, `${t.slice(0, 20)} ${c.label}`).toBeGreaterThan(0);
  });

  it('salva, edita e apaga no aparelho, sem deixar restos nem mexer nas outras', () => {
    const st = memory();
    const p = loadProgress(st);
    const song = { id: 'u1', title: 'Teste', meter: 4, text: '4 5 6 6' };
    putSong(p, song);
    Object.assign(p.hits, { 'm:u1:0': 3, 'm:brilha:0': 2 });
    p.runs.u1 = [];
    p.level.u1 = 1;
    expect(saveProgress(p, st)).toBe(true);
    expect(mySongs(loadProgress(st))[0]).toMatchObject({ id: 'u1', title: 'Teste' });
    putSong(p, { ...song, title: 'Outro nome' }); // só o nome: mantém os acertos
    expect(p.hits['m:u1:0']).toBe(3);
    putSong(p, { ...song, text: '4 5 6 7' });
    expect(p.songs).toHaveLength(1);
    expect(p.hits).toEqual({ 'm:brilha:0': 2 });
    p.song = 'u1';
    removeSong(p, 'u1');
    expect(mySongs(p)).toEqual([]);
    expect([p.song, p.runs.u1, p.level.u1]).toEqual([undefined, undefined, undefined]);
  });

  it('avisa quando o aparelho não deixa gravar, e ignora canção ilegível', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('cheio'); } } as unknown as Storage;
    expect(saveProgress(loadProgress(full), full)).toBe(false);
    const p = loadProgress(memory());
    p.songs = [{ id: 'u1', title: 'x', meter: 4, text: '???' }, { id: 'u2', title: 'y', meter: 4, text: '4 5' }];
    expect(mySongs(p).map((s) => s.id)).toEqual(['u2']);
  });
});
