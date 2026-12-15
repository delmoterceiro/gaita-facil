import { describe, expect, it } from 'vitest';
import { TESTS, resultText } from '../src/appTests';
import { BPM_MAX, BPM_MIN, TapTempo, clampBpm, clicksUntil, type Click } from '../src/audio/metronome';
import { BEATS, strokes } from '../src/guitar/beats';
import { CHORD, chordPositions } from '../src/guitar/chords';
import { COURSE_SONGS, chordAt, melody } from '../src/guitar/courseSongs';
import { midiOf } from '../src/guitar/guitar';
import { addSeconds, dayKey, spell, studySummary, totals, type Days } from '../src/practice';
import { applyCopy, exportProgress, readCopy } from '../src/backup';
import { merge } from '../src/sync/merge';
import { CHAPTERS } from '../src/theory/chapters';
import { replaceProgress, saveProgress, type Progress } from '../src/storage';

const at = (d: string): Date => new Date(`${d}T20:00:00`);

describe('Metrônomo', () => {
  const start: Click = { at: 0, beat: 0, off: false };
  it('intervalos exatos e o 1 no lugar, mesmo agendando aos pedaços', () => {
    for (const bpm of [40, 60, 97, 208]) for (const meter of [1, 2, 3, 4]) for (const half of [false, true]) {
      const all: Click[] = [];
      let c = start;
      for (let t = 0.1; t < 60; t += 0.025) {
        const r = clicksUntil(c, { bpm, meter, half }, t);
        all.push(...r.due);
        c = r.next;
      }
      const step = (half ? 30 : 60) / bpm;
      all.forEach((x, i) => {
        expect(x.at).toBeCloseTo(i * step, 6);
        expect(x.beat).toBe(Math.floor(half ? i / 2 : i) % meter);
        expect(x.off).toBe(half && i % 2 === 1);
      });
    }
  });
  it('encurtar o compasso no meio não passa do último número', () => {
    const r = clicksUntil({ at: 0, beat: 3, off: false }, { bpm: 60, meter: 2, half: false }, 5);
    expect(r.due.every((c) => c.beat < 2)).toBe(true);
  });
  it('marcar com o dedo: média, recomeço e limites', () => {
    const t = new TapTempo();
    expect(t.tap(0)).toBeNull();
    expect(t.tap(510)).toBe(118);
    expect(t.tap(990)).toBe(121);
    expect(t.tap(1500)).toBe(120);
    expect(t.tap(9000)).toBeNull(); // parou e recomeçou
    expect(t.tap(10000)).toBe(60);
    expect([clampBpm(1), clampBpm(999)]).toEqual([BPM_MIN, BPM_MAX]);
  });
});

describe('Resumo de estudo', () => {
  it('separa prática e teoria, soma os aparelhos e sabe desde quando', () => {
    const d: Days = { '2026-12-14|x': 60 }; // tempo guardado antes do resumo: prática
    addSeconds(d, new Date(2026, 11, 15, 0, 1), 'a', 30);
    addSeconds(d, new Date(2026, 11, 15, 0, 2), 'b', 30, 'theory');
    addSeconds(d, new Date(2026, 11, 16, 0, 2), 'b', 5, 'theory');
    expect(totals(d)).toEqual({ since: '2026-12-14', practice: 90, theory: 35 });
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
  it('diz só o que foi feito', () => {
    expect(studySummary(undefined)).toEqual(['Ainda não há um minuto registrado.']);
    expect(studySummary({ '2026-12-14|a': 5460, '2026-12-20|a|t': 600 })).toEqual(['Desde 14/12/2026:', '1 h 31 min de prática', '10 min de teoria']);
    expect([spell(59), spell(3600), spell(5460)]).toEqual(['0 min', '1 h', '1 h 31 min']);
  });
  it('juntar aparelhos soma uma vez só, mesmo repetindo', () => {
    const cell = { days: { '2026-12-14|a': 600 } };
    const tab = { days: { '2026-12-14|b': 300 } };
    const one = merge({}, cell, tab);
    const two = merge({}, { days: { '2026-12-14|a': 660 } }, one); // a conta já tem os dois, o aparelho ainda não sabe
    expect(totals(one.days).practice).toBe(900);
    expect(totals(two.days).practice).toBe(960);
    expect(merge({}, two, two)).toEqual(two);
  });
  it('vai na cópia de segurança', () => {
    const p = { best: {}, hits: {}, at: {}, runs: {}, level: {}, days: { '2026-12-14|a': 5 }, checks: { G1: { ok: true, at: 1 } } } as Progress;
    expect(readCopy(exportProgress(p, new Date()))!.progress).toEqual(p);
  });
});

describe('Progresso que chega de fora', () => {
  const empty = (x: Partial<Progress>): Progress => ({ best: {}, hits: {}, at: {}, runs: {}, level: {}, ...x });
  it('a cópia de outro aparelho não apaga o tempo deste', () => {
    const p = empty({ days: { '2026-12-14|a': 60 } });
    expect(applyCopy(p, { date: new Date(), progress: { days: { '2026-12-14|b': 30 } } }).days).toEqual({ '2026-12-14|a': 60, '2026-12-14|b': 30 });
  });
  it('depois de trocado, o que estava na memória não grava por cima', () => {
    let disk = '';
    let full = true;
    const s = { setItem(_: string, v: string) { if (full) throw new Error('cheio'); disk = v; }, getItem: () => disk } as unknown as Storage;
    expect(replaceProgress(empty({ last: 'novo' }), s)).toBe(false);
    full = false;
    expect(saveProgress(empty({ last: 'velho' }), s)).toBe(true); // a troca falhou: continua gravando
    expect(replaceProgress(empty({ last: 'novo' }), s)).toBe(true);
    saveProgress(empty({ last: 'velho' }), s); // ao sair da página
    expect(JSON.parse(disk).last).toBe('novo');
  });
});

describe('Testes do app', () => {
  it('códigos únicos e textos completos', () => {
    expect(new Set(TESTS.map((t) => t.id)).size).toBe(TESTS.length);
    for (const t of TESTS) {
      expect(t.id).toMatch(/^[AGV]\d+$/);
      expect(t.do.endsWith('.') && t.see.length > 5, t.id).toBe(true);
    }
  });
  it('resposta em texto; entre dois aparelhos vale a mais nova', () => {
    const c = { G1: { ok: false, note: 'mostrou Fá', at: at('2026-12-14').getTime() } };
    expect(resultText(c, 'v')).toContain('G1 (Detector: sopre o furo 6 várias vezes): falhou, em 14/12/2026. mostrou Fá');
    expect(merge({}, { checks: c }, { checks: { G1: { ok: true, at: 1 } } }).checks!.G1.ok).toBe(false);
  });
});

describe('Músicas novas do violão', () => {
  it('os três módulos têm duas músicas cada', () => {
    for (const m of ['v5', 'v6', 'v8']) expect(COURSE_SONGS.filter((s) => s.module === m)).toHaveLength(2);
  });
  it('The Saints em Dó é a mesma música, três semitons acima, menos uma oitava', () => {
    const a = COURSE_SONGS.find((s) => s.id === 'saints')!;
    const c = COURSE_SONGS.find((s) => s.id === 'saints2')!;
    expect(melody(c).map((n) => n.midi)).toEqual(melody(a).map((n) => n.midi + 3 - 12));
    expect(c.bars.map((b) => b.chords.join('+'))).toEqual(a.bars.map((b) => b.chords.map((x) => ({ A: 'C', D: 'Fá pequeno', E: 'G' })[x]).join('+')));
  });
  it('começam e terminam no acorde do tom, e a última nota é a casa', () => {
    for (const s of COURSE_SONGS.filter((x) => ['v5', 'v6', 'v8'].includes(x.module))) {
      const home = s.module === 'v8' ? 'C' : 'G';
      expect([chordAt(s, 0), s.bars.at(-1)!.chords.at(-1)], s.id).toEqual([home, home]);
      expect(melody(s).at(-1)!.midi % 12, s.id).toBe(home === 'C' ? 0 : 7);
    }
  });
  it('quase toda nota longa está no acorde', () => {
    for (const s of COURSE_SONGS.filter((x) => ['v5', 'v6', 'v8'].includes(x.module))) {
      const long = melody(s).filter((n) => n.at >= 0 && n.beats >= 2);
      const out = long.filter((n) => !chordPositions(CHORD[chordAt(s, n.at)]).some((p) => (midiOf(p) - n.midi) % 12 === 0));
      expect(out.length / long.length, `${s.id}: ${out.map((n) => n.at)}`).toBeLessThan(0.15);
    }
  });
  it('valsa e dedilhado contam três', () => {
    expect(strokes(BEATS.valsa.pattern, 3).map((x) => x.count).join(' ')).toBe('1 2 3');
    expect(strokes(BEATS.dedilhado.pattern, 3).map((x) => x.count).join(' ')).toBe('1 e 2 e 3 e');
  });
});

it('segunda posição e campo harmônico: as notas dos exemplos estão certas', () => {
  const ch = (id: string) => CHAPTERS.find((c) => c.id === id)!;
  const family = ch('4.6').examples[0].notes.map((n) => n.chord!);
  const scale = [0, 2, 4, 5, 7, 9, 11];
  expect(family.flat().every((m) => scale.includes(m % 12))).toBe(true);
  expect(family.map(([a, b, c]) => `${b - a}${c - b}`)).toEqual(['43', '34', '34', '43', '43', '34', '33', '43']);
  expect(ch('G.5').examples[1].notes.at(-1)!.midi! % 12).toBe(7);
});

describe('Abrir o exercício de cada teste', () => {
  it('todo lugar existe no app', async () => {
    const { TEST_PLACE, TESTS } = await import('../src/appTests');
    const { MODULES } = await import('../src/lessons/modules');
    const { GUITAR_LESSONS } = await import('../src/guitar/lessons');
    const { COURSE_SONGS } = await import('../src/guitar/courseSongs');
    const { CHAPTERS } = await import('../src/theory/chapters');
    const chapters = JSON.stringify(CHAPTERS);
    for (const [id, to] of Object.entries(TEST_PLACE)) {
      expect(TESTS.some((t) => t.id === id), id).toBe(true);
      const [k, ...r] = to.split(':');
      const x = r.join(':');
      if (k === 'g') expect(MODULES.some((m) => m.items.some((c) => c.id === x)), to).toBe(true);
      else if (k === 'v') expect(GUITAR_LESSONS.some((l) => l.id === x), to).toBe(true);
      else if (k === 's') expect(COURSE_SONGS.some((s) => s.id === x), to).toBe(true);
      else if (k === 't') expect(chapters, to).toContain(`"id":"${x}"`);
      else if (k === 'd') expect(['today', 'metro', 'cfg', 'find', 'abc'], to).toContain(x);
      else expect(['det', 'lic', 'mus', 'afi', 'cif'], to).toContain(k);
    }
  });
});
