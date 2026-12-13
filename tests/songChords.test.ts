import { describe, expect, it } from 'vitest';
import { chordPositions } from '../src/guitar/chords';
import { OPEN } from '../src/guitar/guitar';
import { addSheets, readSheets, wrapSheet } from '../src/guitar/sheets';
import { missing, readChord, songInfo } from '../src/guitar/songChords';
import { loadProgress } from '../src/storage';

const ROOT = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const TONES: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], '7M': [0, 4, 7, 11], '4': [0, 5, 7], '9': [0, 2, 4, 7] };

describe('Acordes da cifra', () => {
  it('todo desenho soa as notas do acorde', () => {
    for (const [r, root] of Object.entries(ROOT)) for (const [q, tones] of Object.entries(TONES)) {
      const c = readChord(r + q)!;
      if (!c.shape) continue;
      expect(c.shape.fingers.length).toBe(6);
      const got = new Set(chordPositions(c.shape).map((p) => (OPEN[p.s] + p.f - root + 120) % 12));
      for (const n of got) expect(tones, `${c.name}: ${[...got]}`).toContain(n);
      expect(got.has(0), c.name).toBe(true);
      if (tones.length === 4 && q !== '9') expect(got.has(tones[3]), c.name).toBe(true);
    }
  });

  it('entende os vários jeitos de escrever', () => {
    const n = (t: string) => readChord(t)?.name;
    expect(['F7+', 'Fmaj7', 'F7M', 'G/B', 'Asus4', 'A#m', 'D5', '(Am)'].map(n)).toEqual(['F7M', 'F7M', 'F7M', 'G', 'A4', 'Bbm', 'D', 'Am']);
    expect(readChord('A7(13)')).toMatchObject({ level: 'hard', instead: 'A7' });
    expect(readChord('F#m7(b5)')!.shape).toBeNull();
    expect(readChord('Refrão')).toBeNull();
  });

  it('dá o grau e diz o que falta', () => {
    const easy = songInfo('Intro: Am  G\nA casa\nC  D');
    expect(easy.chords.map((c) => c.name)).toEqual(['Am', 'G', 'C', 'D']);
    expect(easy.grade).toBe(0);
    expect(missing(easy, { Am: true, G: true, C: false })).toEqual(['C', 'D']);
    expect(songInfo('D Bm G A').grade).toBe(1);
    expect(songInfo('Cm Fm Bb Eb').grade).toBe(2);
  });
});

describe('Cifra larga e lista', () => {
  it('quebra acorde e letra no mesmo ponto', () => {
    const t = 'Am          G          C\num dois tres quatro cinco seis';
    const r = wrapSheet(t, 16);
    expect(r.every((l) => l.length <= 16)).toBe(true);
    expect(r.join(' ').replace(/\s+/g, ' ')).toContain('um dois');
    expect(r.join('').match(/Am|G|C/g)).toEqual(['Am', 'G', 'C']);
    expect(r.filter((l) => /[a-z]{3}/.test(l)).join(' ')).toBe('um dois tres quatro cinco seis');
    expect(wrapSheet('e|-----3-----3------|', 8)).toEqual(['e|-----3-----3------|']);
    expect(wrapSheet('x'.repeat(50), 20).join('')).toBe('x'.repeat(50));
  });

  it('abre a lista sem repetir nem aceitar lixo', () => {
    const l = readSheets('{"app":"estudo-musical","cifras":[{"id":"a1","title":"T","artist":"X","text":"G"},{"id":"\\"x","title":"","text":""},null]}')!;
    expect(l).toEqual([{ id: 'a1', title: 'T', artist: 'X', text: 'G', speed: 3 }]);
    const p = loadProgress(undefined);
    expect([addSheets(p, l), addSheets(p, l), p.sheets!.length]).toEqual([1, 0, 1]);
    for (const t of ['', '{}', '{"app":"estudo-musical","progress":{}}']) expect(readSheets(t)).toBeNull();
  });
});
