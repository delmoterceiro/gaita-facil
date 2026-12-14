import { describe, expect, it } from 'vitest';
import { BEATS, strokes } from '../src/guitar/beats';
import { CHORD, chordPositions } from '../src/guitar/chords';
import { COURSE_SONGS, chordAt, countIn, lyricParts, melody, nextChord, songChords } from '../src/guitar/courseSongs';
import { midiOf } from '../src/guitar/guitar';
import { GUITAR_LESSONS, GUITAR_MODULES } from '../src/guitar/lessons';
import { GROUPS, beatTag, groupOf } from '../src/guitar/sheetGroups';
import { songInfo } from '../src/guitar/songChords';

describe('Músicas do violão', () => {
  it.each(COURSE_SONGS)('$title: compassos completos e letra no lugar', (s) => {
    const { meter } = BEATS[s.beat];
    for (const [i, b] of s.bars.entries()) {
      expect(b.notes.reduce((a, n) => a + n.beats, 0), `compasso ${i + 1}`).toBe(meter);
      for (const c of b.chords) expect(CHORD[c], c).toBeTruthy();
    }
    const sung = melody(s).length;
    const syllables = lyricParts(s).flatMap((p) => p.syllables);
    expect(syllables.length).toBeGreaterThanOrEqual(sung - 4); // notas esticadas na mesma sílaba
    expect(syllables.length).toBeLessThanOrEqual(sung);
    expect(syllables.map((x) => x.at)).toEqual([...syllables.map((x) => x.at)].sort((a, b) => a - b));
    expect(countIn(s) + syllables[0].at).toBeGreaterThanOrEqual(meter);
  });

  it.each(COURSE_SONGS)('$title: só com acordes e batida já ensinados', (s) => {
    const before = GUITAR_LESSONS.slice(0, GUITAR_LESSONS.findIndex((l) => l.kind === 'read' && l.course === s.module));
    expect(before.length).toBeGreaterThan(0);
    const chords = new Set(before.flatMap((l) => (l.kind === 'notes' ? l.chords ?? [] : [])));
    for (const c of songChords(s)) expect(chords.has(c), c).toBe(true);
    expect(before.some((l) => l.kind === 'play' && l.pattern === BEATS[s.beat].pattern)).toBe(true);
    expect(GUITAR_MODULES.some((m) => m.id === s.module)).toBe(true);
  });

  it.each(COURSE_SONGS)('$title: o acorde combina com a nota do tempo 1', (s) => {
    const { meter } = BEATS[s.beat];
    const fits = s.bars.filter((b, i) => {
      const n = melody(s).find((x) => x.at === i * meter);
      const seventh = b.chords[0] === 'E' && n && n.midi % 12 === 2; // o Ré sobre o E é a sétima, comum na melodia
      return !n || seventh || chordPositions(CHORD[b.chords[0]]).some((p) => (midiOf(p) - n.midi) % 12 === 0);
    }).length;
    expect(fits / s.bars.length).toBeGreaterThanOrEqual(0.6);
  });

  it('troca no meio do compasso e próximo acorde', () => {
    const s = COURSE_SONGS.find((x) => x.id === 'bahia')!;
    expect([chordAt(s, 24), chordAt(s, 26), chordAt(s, 28)]).toEqual(['A', 'E', 'A']);
    expect(nextChord(s, 0)).toBe('E');
    expect(nextChord(s, s.bars.length * 4 - 1)).toBeNull();
  });
});

describe('Batidas', () => {
  it('a mão desce no número e sobe no "e", mesmo no ar', () => {
    const b = strokes(BEATS.balada.pattern, 4);
    expect(b.map((s) => s.arrow).join('')).toBe('↓↑↓↑↓↑↓↑');
    expect(b.map((s) => s.count).join(' ')).toBe('1 e 2 e 3 e 4 e');
    expect(b.filter((s) => s.air)).toHaveLength(2);
    expect(b[2].finger).toBe('ma');
  });
});

describe('Cifras por módulo', () => {
  const at = (t: string): string => GROUPS[groupOf(songInfo(t), t)];
  it('vai para o módulo que ensina o último acorde e a batida', () => {
    expect(at('A D E')).toMatch(/^Módulo 3/);
    expect(at('Ritmo: Rápido\nA D E')).toMatch(/^Módulo 5/);
    expect(at('Ritmo: Lento\nAm G')).toMatch(/^Módulo 7/);
    expect(at('G C Am B7')).toMatch(/^Módulo 6/);
    expect(at('C Dm')).toMatch(/abertos/);
    expect(at('G Bm')).toMatch(/pestana ou/);
    expect(at('só letra')).toBe('Sem acordes');
    expect(beatTag('Ritmo: Rápido (tocar devagar)')).toBe('rápida');
  });
});
