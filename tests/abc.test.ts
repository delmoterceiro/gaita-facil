import { describe, expect, it } from 'vitest';
import { readAbc, splitAbc } from '../src/lessons/abc';
import { parseSong } from '../src/lessons/mySongs';
import { HOLE_TO_MIDI } from '../src/harmonica/harmonica';

const one = (music: string, head = 'M:4/4\nL:1/4\nK:C') => readAbc(`X:1\nT:Teste\n${head}\n${music}`);
const holes = (r: { text: string; meter: number }) => parseSong(r.text, r.meter).bars.flat().map((n) => n.hole || 'p');
const beats = (r: { text: string; meter: number }) => parseSong(r.text, r.meter).bars.flat().map((n) => n.beats);
/** Saltos entre as notas: não mudam com o tom. */
const steps = (r: { text: string; meter: number }) => {
  const m = holes(r).filter((h) => h !== 'p').map((h) => HOLE_TO_MIDI[h]);
  return m.slice(1).map((x, i) => x - m[i]);
};

describe('Importar ABC', () => {
  it('escala de Dó cai nos furos 4 a 7', () => {
    const r = one('CDEF|GABc|');
    expect(r.error).toBe('');
    expect(r.text).toBe('4 -4 5 -5 6 -6 -7 7');
    expect(r.notes).toBe(8);
  });

  it('muda o tom e avisa: a escala de Ré vira a de Dó', () => {
    const r = one('DEFG|ABcd|', 'L:1/4\nK:D');
    expect(holes(r)).toEqual(['4', '-4', '5', '-5', '6', '-6', '-7', '7']);
    expect(r).toMatchObject({ from: 'Ré', to: 'Dó' });
    expect(r.changes.join()).toContain('tom de Ré para o de Dó');
  });

  it('Brilha, Brilha em Sol fica igual à do app', () => {
    const r = one('GG dd|ee d2|cc BB|AA G2|', 'M:4/4\nL:1/4\nK:G');
    expect(r.text).toBe('4 4 6 6 -6 -6 6:2 -5 -5 5 5\n-4 -4 4:2'.replace('\n', ' '));
  });

  it.each([['K:G', 'F', 6], ['K:Em', 'F', 6], ['K:Ador', 'F', 6], ['K:D mix', 'F', 6], ['K:F', 'B', 10], ['K:Dm', 'B', 10], ['K:Gmin', 'E', 3], ['K:C', 'F', 5], ['K:Bb major', 'E', 3], ['K:F#m', 'G', 8], ['K:C ^f', 'F', 6], ['K:HP', 'F', 6]])('armadura de %s vale em %s', (k, letter, semi) => {
    // distância até o Dó, escrito com bequadro
    const r = one(`=C ${letter} =C ${letter}|`, 'L:1/4\n' + k);
    const s = r.error ? null : steps(r)[0];
    if (s === null) expect(r.error).toContain('não cabe');
    else expect(s).toBe(semi);
  });

  it('sustenido escrito vale até o fim do compasso, em qualquer oitava, e a ligadura o carrega', () => {
    expect(steps(one('C ^E C e|C E C2|'))).toEqual([5, -5, 17, -17, 4, -4]);
    const r = one('G2 ^F2-|F2 G2|');
    expect(steps(r)).toEqual([-1, 1]);
  });

  it('durações: múltiplos, metades, ritmo quebrado e tercina', () => {
    expect(beats(one('C2 D/ E/ F|', 'M:4/4\nL:1/4\nK:C'))).toEqual([2, 0.5, 0.5, 1]);
    expect(beats(one('C3/2 D/2 E2|'))).toEqual([1.5, 0.5, 2]);
    expect(beats(one('C>D E<F|'))).toEqual([1.5, 0.5, 0.5, 1.5]);
    const t = one('(3CDE F2 G|', 'M:4/4\nL:1/8\nK:C');
    expect(beats(t).slice(0, 3).reduce((a, b) => a + b)).toBe(1);
    expect(t.changes.join()).toContain('Arredondei a duração de 3 notas');
    expect(beats(one('CDEF GABc|', 'M:4/4\nK:C'))).toEqual(Array(8).fill(0.5)); // sem L: colcheia
    expect(beats(one('CDEF GABc|', 'M:2/4\nK:C'))).toEqual(Array(8).fill(0.25)); // compasso curto: semicolcheia
    expect(one('C// D// E// F// G2|', 'M:4/4\nL:1/8\nK:C').error).toContain('rápidas demais');
  });

  it('entrada antes do tempo 1 e pausas', () => {
    const r = one('C|E E E E|z2 G2|C3|');
    expect(r.text).toBe('4 | 5 5 5 5 p:2 6:2 4:3');
    expect(parseSong(r.text, 4).bars.map((b) => b.length)).toEqual([1, 4, 2, 1]);
  });

  it('repete, com primeira e segunda vez', () => {
    expect(holes(one('|:C D:|E F|'))).toEqual(['4', '-4', '4', '-4', '5', '-5']);
    expect(holes(one('C D:|E F:|'))).toEqual(['4', '-4', '4', '-4', '5', '-5', '5', '-5']);
    expect(holes(one('|:C D::E F:|'))).toEqual(['4', '-4', '4', '-4', '5', '-5', '5', '-5']);
    expect(holes(one('|:C|1 D:|2 E|]'))).toEqual(['4', '-4', '4', '5']);
    expect(holes(one('|:C|[1 D:|[2 E||G:|'))).toEqual(['4', '-4', '4', '5', '6', '6']);
    expect(holes(one('|:C|1 D:|2 E|]\n|:F|1 G:|2 A|]'))).toEqual(['4', '-4', '4', '5', '-5', '6', '-5', '-6']);
  });

  it('a segunda vez com entrada mantém os compassos', () => {
    const r = one('|:C|DDDD|EEE:|');
    expect(parseSong(r.text, 4).bars.map((b) => b.reduce((a, n) => a + n.beats, 0))).toEqual([1, 4, 4, 4, 3]);
  });

  it('6/8 conta colcheias de 3 em 3', () => {
    const r = one('C|DEF G3|A2G E3-|E3 C3|', 'M:6/8\nL:1/8\nK:C');
    expect(r.meter).toBe(3);
    expect(beats(r).slice(0, 5)).toEqual([1, 1, 1, 1, 3]);
    expect(one('C6|D6|', 'M:6/8\nL:1/8\nK:C').text).toBe('4:6 -4:6');
    expect(one('DEFG|A3 G3|', 'M:6/8\nL:1/8\nK:C').text.startsWith('-4 | 5 -5 6 ')).toBe(true);
  });

  it('nota ligada de um compasso ao outro vira nota e pausa, sem desalinhar', () => {
    const r = one('C3 D-|D2 E2|');
    expect(r.text).toMatch(/^\d:3 -\d p:2 -?\d:2$/);
    expect(r.changes.join()).toContain('ligada');
    expect(one('C4-|C4|D4|').text).toBe('4:8 -4:4');
  });

  it('ignora cifras, enfeites, notinhas, letra e comentários', () => {
    const r = one('"Am"C !trill!D {cd}E (F|% resto\nw: la la la la\nG) .A ~B [M:4/4] [CEc]|');
    expect(holes(r)).toEqual(['4', '-4', '5', '-5', '6', '-6', '-7', '7']);
    expect(r.changes.join()).toContain('mais aguda');
  });

  it('fica com a primeira voz', () => {
    const r = one('V:1\nCDEF|\nV:2\nGGGG|\nV:1\nGABc|');
    expect(holes(r)).toEqual(['4', '-4', '5', '-5', '6', '-6', '-7', '7']);
    expect(r.changes.join()).toContain('mais de uma voz');
    expect(holes(one('[V:1]CDEF|\n[V:2]GGGG|'))).toHaveLength(4);
  });

  it('diz por que não dá: nota fora da gaita, compasso, texto estranho', () => {
    const chromatic = one('C^CD^D|E F^F G|^GA^AB|');
    expect(chromatic.error).toContain('não cabe na gaita em Dó');
    expect(chromatic.error).toContain('no compasso');
    expect(chromatic.text).toBe('');
    expect(one('CDEFG|', 'M:5/4\nK:C').error).toContain('5/4');
    expect(one('CDEF|[M:3/4]CDE|').error).toContain('muda de compasso');
    expect(one('CD @# EF|').error).toContain('Não entendi');
    expect(one('z4|').error).toContain('Não achei notas');
  });

  it('separa várias músicas, lê título, autor e acentos', () => {
    const t = splitAbc('%abc\nX:1\nT:Can\\c{c}\nK:C\nCD|\n\nX:2\nT:Can\\,c\\~ao\nC:Fulano\nZ:Beltrano\nK:C\nEF|\n');
    expect(t).toHaveLength(2);
    expect(readAbc(t[1])).toMatchObject({ title: 'Canção', about: 'Veio de um arquivo ABC. Autor: Fulano. Transcrição: Beltrano.' });
    expect(splitAbc('uma letra qualquer')).toEqual([]);
    expect(splitAbc('T:Sem X\nK:C\nCD|')).toHaveLength(1);
  });

  it('o texto sempre volta igual pelo leitor do editor', () => {
    for (const head of ['M:4/4\nL:1/8\nK:G', 'M:3/4\nL:1/8\nK:D', 'M:6/8\nL:1/8\nK:Am', 'M:9/8\nL:1/8\nK:Edor'])
      for (const m of ['GABc dBAG|E2D2 G4|', 'A|:G2B dcB|A>B c2 z2:|', 'E3- E2A|B3 z3|']) {
        const r = one(m, head);
        if (r.error) continue;
        const p = parseSong(r.text, r.meter);
        expect(p.error, r.text).toBe('');
        expect(p.notes).toBe(r.notes);
      }
  });
});
