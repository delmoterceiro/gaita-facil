import { describe, expect, it } from 'vitest';
import { TRAINING_SONGS, buildTraining, hitsToPass, songDone } from '../src/lessons/training';
import { bar, type Song } from '../src/lessons/course';
import { isOldHome, newHome } from '../src/ui/moved';
import type { Progress } from '../src/storage';

const fresh = (x: Partial<Progress> = {}): Progress => ({ best: {}, hits: {}, at: {}, runs: {}, level: {}, ...x });

describe('Acertos por etapa', () => {
  it('notas e passagens pedem um; frases e emendas, três; música inteira, um', () => {
    for (const s of TRAINING_SONGS)
      for (const c of buildTraining(s)) expect(hitsToPass(c)).toBe(c.kind === 'drill' && c.stage > 2 ? 3 : 1);
    const free: Song = { id: 't1', title: 'x', untimed: true, bars: [bar('4 5'), bar('5 6'), bar('6 5')] };
    expect(hitsToPass(buildTraining(free).at(-1)!)).toBe(1);
  });
  it('a música ganha ✓ só quando foi tocada inteira', () => {
    const s = TRAINING_SONGS.find((x) => x.id === 's1')!;
    expect(songDone(fresh({ hits: { 'm:s1:0': 3 } }), s)).toBe(false);
    expect(songDone(fresh({ hits: { 'm:s1:inteira': 1 } }), s)).toBe(true);
    expect(songDone(fresh({ hits: { s1: 1 } }), s)).toBe(true);
    const free: Song = { id: 't1', title: 'x', untimed: true, bars: [bar('4 5'), bar('5 6')] };
    expect(songDone(fresh({ hits: { 'm:t1:0': 1 } }), free)).toBe(false);
    expect(songDone(fresh({ hits: { [buildTraining(free).at(-1)!.id]: 1 } }), free)).toBe(true);
  });
});

describe('Endereço antigo', () => {
  it('reconhece só o antigo', () => {
    expect(isOldHome('alguem.github.io')).toBe(true);
    expect(isOldHome('estudo-musical.vercel.app')).toBe(false);
  });
  it('leva a cópia só quando há o que levar', async () => {
    expect(await newHome(fresh())).toBe('https://estudo-musical.vercel.app/');
    expect(await newHome(fresh({ hits: { l1: 2 } }))).toMatch(/app\/#copia=.{20,}/);
  });
});
