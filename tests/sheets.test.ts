import { describe, expect, it } from 'vitest';
import { applyCopy, exportProgress, fromLink, readCopy, toLink } from '../src/backup';
import { cleanSheet, fitSize, isChordLine, putSheet, removeSheet } from '../src/guitar/sheets';
import { loadProgress } from '../src/storage';

const fresh = () => loadProgress(undefined);

describe('Cifras', () => {
  it('reconhece a linha de acordes e não confunde com letra', () => {
    for (const l of ['G   D/F#   Em7', '  Am  (C)  | D7M |', 'Bb  F#m7(b5)  Esus4', 'C°  Gº', 'E', 'A  D  x2', 'G7+  C7(9)'])
      expect(isChordLine(l), l).toBe(true);
    for (const l of ['A casa caiu', 'E agora', 'Dama da noite', '', '   ', 'Refrão', '-----', 'E|---0---|']) expect(isChordLine(l), l).toBe(false);
  });

  it('limpa o texto colado sem mexer no alinhamento', () => {
    expect(cleanSheet('\r\n\r\n  G   D  \r\nla la\r\n\r\n\r\n\r\nC\r\n')).toBe('  G   D\nla la\n\nC');
  });

  it('a linha mais longa cabe, sem letra minúscula nem enorme', () => {
    expect(fitSize('x'.repeat(40), 360)).toBe(15);
    expect(fitSize('x'.repeat(200), 360)).toBe(14);
    expect(fitSize('x', 360)).toBe(18);
  });

  it('guarda, troca e apaga', () => {
    const p = fresh();
    putSheet(p, { id: 'a', title: 'Um', text: 'G', speed: 3 });
    putSheet(p, { id: 'a', title: 'Dois', text: 'G', speed: 3 });
    expect(p.sheets!.map((s) => s.title)).toEqual(['Dois']);
    removeSheet(p, 'a');
    expect(p.sheets).toEqual([]);
  });
});

describe('Cópia do progresso', () => {
  it('vai e volta, sem levar o atraso do microfone', () => {
    const a = fresh();
    Object.assign(a.hits, { l1: 2 });
    a.lag = 0.3;
    a.sheets = [{ id: 'c1', title: 'X', text: 'G D', speed: 4 }];
    const c = readCopy(exportProgress(a, new Date('2026-12-13T12:00:00Z')))!;
    expect(c.date.toISOString()).toBe('2026-12-13T12:00:00.000Z');
    const b = applyCopy({ ...fresh(), lag: 0.1, sheets: [{ id: 'c2', title: 'Y', text: 'A', speed: 3 }] }, c);
    expect(b.hits).toEqual({ l1: 2 });
    expect(b.lag).toBe(0.1);
    expect(b.sheets!.map((s) => s.id)).toEqual(['c1', 'c2']);
  });

  it('recusa outro arquivo e ignora campos estranhos', () => {
    for (const t of ['', 'oi', '{}', 'null', '{"app":"outro","progress":{}}']) expect(readCopy(t)).toBeNull();
    const c = readCopy('{"app":"estudo-musical","progress":{"hits":[],"best":{"l1":3},"x":1,"songs":[{"id":"\\"><b","title":"t","text":"4"},null]}}')!;
    expect(c.progress).toEqual({ best: { l1: 3 }, songs: [] });
  });

  it('vai pelo link, com acentos, sem a lista de cifras', async () => {
    const a = fresh();
    a.hits['v:1'] = 3;
    a.songs = [{ id: 'c9', title: 'Canção ♪', text: '4 -4' } as never];
    a.sheets = [{ id: 'c1', title: 'Minha', text: 'G', speed: 3 }, { id: 'a0123456789', title: 'Da lista', text: 'G', speed: 3 }];
    const code = await toLink(a, new Date());
    expect(code).toMatch(/^[\w-]+$/);
    const c = (await fromLink(code))!;
    expect(c.progress.hits).toEqual({ 'v:1': 3 });
    expect(c.progress.songs![0].title).toBe('Canção ♪');
    expect(c.progress.sheets!.map((x) => x.id)).toEqual(['c1']);
    expect(await fromLink(code.slice(0, 20))).toBeNull();
    expect(await fromLink('%%%')).toBeNull();
  });
});
