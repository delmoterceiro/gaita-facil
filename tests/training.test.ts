import { describe, expect, it } from 'vitest';
import { Coach, STUCK_MS } from '../src/lessons/coach';
import { HOLE_TO_MIDI } from '../src/harmonica/harmonica';
import { songHoles } from '../src/lessons/course';
import { TRAINING_SONGS, buildTraining, hardPassages, passageDifficulty, stageOf } from '../src/lessons/training';

describe('Treino de músicas', () => {
  it.each(TRAINING_SONGS.map((s) => [s.title, s] as const))('%s: etapas em ordem, do furo à música inteira', (_, s) => {
    const t = buildTraining(s);
    const stages = t.map(stageOf);
    expect(stages).toEqual([...stages].sort());
    expect(stages[0]).toBe(1);
    expect(t.at(-1)).toMatchObject({ kind: 'song', seq: songHoles(s) });
    expect(t.length).toBeLessThanOrEqual(16);
    expect(new Set(t.map((c) => c.id)).size).toBe(t.length);
    expect(new Set(t.map((c) => c.seq.join(' '))).size).toBe(t.length); // nada repetido
    expect(new Set(t[0].seq)).toEqual(new Set(songHoles(s)));
    const meter = s.meter ?? 4;
    const sums = s.bars.map((b) => b.reduce((a, n) => a + n.beats, 0));
    expect(sums[0]).toBeLessThanOrEqual(meter); // pode começar antes do tempo 1
    for (const x of sums.slice(1, -1)) expect(x).toBe(meter);
    // o último compasso completa o primeiro, ou é inteiro
    expect([meter, meter - sums[0]]).toContain(sums.at(-1));
    const notes = s.bars.flat().filter((n) => n.hole);
    expect([0, notes.length]).toContain(notes.filter((n) => n.syllable).length); // letra inteira ou nenhuma
  });

  it('a dificuldade indicada bate com os furos usados', () => {
    for (const s of TRAINING_SONGS) {
      const basic = songHoles(s).every((h) => Math.abs(Number(h)) >= 4 && Math.abs(Number(h)) <= 7);
      expect((s.level ?? 1) < 3, s.title).toBe(basic);
      for (const h of songHoles(s)) expect(HOLE_TO_MIDI[h], `${s.title} ${h}`).toBeTruthy();
    }
  });

  it('toda passagem treinada aparece mesmo na música', () => {
    for (const s of TRAINING_SONGS)
      for (const c of buildTraining(s))
        if (stageOf(c) === 2) expect(' ' + songHoles(s).join(' ') + ' ').toContain(' ' + c.seq.join(' ') + ' ');
  });

  it('Brilha, Brilha inteira tem 42 notas e treina o salto 4 → 6', () => {
    const s = TRAINING_SONGS[0];
    expect(songHoles(s)).toHaveLength(42);
    expect(buildTraining(s).map((c) => c.seq.join(' '))).toContain('4 6');
  });

  it('salto é mais difícil que mudar de furo e ar, que é mais difícil que só trocar o ar', () => {
    expect(passageDifficulty('4', '6')).toBeGreaterThan(passageDifficulty('-5', '6'));
    expect(passageDifficulty('-5', '6')).toBeGreaterThan(passageDifficulty('4', '-4'));
    expect(hardPassages(['5', '5', '4', '6'])).toEqual([['5', '5'], ['5', '4'], ['4', '6']]);
  });

  it('a primeira dificuldade num trecho já leva à passagem daquele ponto', () => {
    const c = new Coach(['4', '4', '6'], new Map(), true, 0);
    let now = 0;
    const go = (midi: number, ms: number, dip = false) => {
      for (let t = 0; t < ms; t += 50) c.sound({ midi, cents: 0, diagnosis: null, dt: 50, tol: 30, now: (now += 50), dip });
    };
    go(72, 400);
    go(72, 50, true);
    go(72, 400);
    expect(c.state.step).toBe(2);
    go(48, STUCK_MS);
    expect(c.phase).toBe('passage');
    expect(c.state.seq).toEqual(['4', '6']);
  });
});
