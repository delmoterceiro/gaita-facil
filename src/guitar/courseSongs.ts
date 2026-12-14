// Músicas do curso de violão: cantigas e canções tradicionais, de domínio público, com acordes deste app. Sem DOM nem áudio.
import { HOLE_TO_MIDI } from '../harmonica/harmonica';
import { bar, type SongNote } from '../lessons/course';
import { BEATS, type BeatId } from './beats';

export interface CourseSong {
  id: string;
  title: string;
  /** Módulo em que todos os acordes e a batida já foram ensinados. */
  module: string;
  beat: BeatId;
  bpm: number;
  /** Semitons entre a melodia escrita e o tom do violão. */
  shift: number;
  /** Notas cantadas antes do primeiro compasso. */
  pickup: SongNote[];
  bars: { chords: string[]; notes: SongNote[] }[];
  tip: string;
}

/** Cada linha: "acorde | melodia | letra"; "A+E" troca no meio do compasso. Acorde "-" = entrada antes do 1. */
function song(x: Omit<CourseSong, 'pickup' | 'bars'>, text: string): CourseSong {
  const rows = text.trim().split('\n').map((l) => l.split('|').map((t) => t.trim()));
  const [, entry, words] = rows[0][0] === '-' ? rows.shift()! : [];
  const pickup = entry ? bar(entry, words) : [];
  return {
    ...x, pickup,
    bars: rows.map(([c, notes, lyric]) => {
      const syl = lyric ? lyric.split(' ') : [];
      const list = bar(notes);
      // pausas não gastam sílaba
      for (const n of list) if (n.hole) { const s = syl.shift(); if (s && s !== '_') n.syllable = s.replace(/_/g, ' '); }
      return { chords: c.split('+'), notes: list };
    }),
  };
}

const MARCHA = `
A | 6:2 6 5 | Mar- cha sol-
A | 4:2 4 5 | da- do, ca-
A | 6 6 6 5 | be- ça de pa-
E | -4:2 r 5 | pel, se
E | -5 -5 -5 -4 | não mar- char di-
A | 6:2 6 -6 | rei- to, vai
E | 6 -5 5 -4 | pre- so pro quar-
A | 4:4 | tel.`;
const LONDON = `
D | 6:1.5 -6:0.5 6 -5 | Lon- don Bridge is
D | 5 -5 6:2 | fall- ing down,
A | -4 5 -5:2 | fall- ing down,
D | 5 -5 6:2 | fall- ing down.
D | 6:1.5 -6:0.5 6 -5 | Lon- don Bridge is
D | 5 -5 6:2 | fall- ing down,
A | -4:2 6:2 | my fair
D | 5 4:3 | la- dy.`;
const BAHIA = `
A | 4 4 5 5 | Na Ba- hi- a
A | 6:4 | tem,
E | -5:2 5:2 | tem, tem,
E | -4:4 | tem.
D | -6 -6 -7 -6 | Co- co de vin-
A | 6:0.5 6 5:0.5 4 4 | tém, ô bai- a- na,
A+E | 5 5 -4 -4 | na Ba- hi- a
A | 4:4 | tem.`;
const SAILOR = `
Em | 71 71:0.5 71:0.5 71 71:0.5 71:0.5 | What shall we do with the
Em | 71 64 67 71 | drunk- en sail- or,
D | 69 69:0.5 69:0.5 69 69:0.5 69:0.5 | what shall we do with the
D | 69 62 66 69 | drunk- en sail- or,
Em | 71 71:0.5 71:0.5 71 71:0.5 71:0.5 | what shall we do with the
Em | 71 73 74 76 | drunk- en sail- or,
D | 74 71 69 66 | ear- ly in the
Em | 64:2 64:2 | morn- ing?`;

const SAINTS = `
- | 4 5 -5 | Oh, when the
A | 6:4 | saints
A | r 4 5 -5 | go march- ing
A | 6:4 | in,
A | r 4 5 -5 | oh, when the
A | 6:2 5:2 | saints go
A | 4:2 5:2 | march- ing
E | -4:4 | in,
E | r 5 5 -4 | oh, Lord, I
A | 4:2 4:2 | want to
A | 5:2 6 6 | be in that
D | 6 -5:3 | num- ber,
D | r:2 5 -5 | when the
A | 6:2 5:2 | saints go
A+E | 4:2 -4:2 | march- ing
A | 4:4 | in.`;
/** A mesma música no tom de Dó: A vira C, D vira F e E vira G. */
const IN_C: Record<string, string> = { A: 'C', D: 'Fá pequeno', E: 'G' };
const SAINTS_C = SAINTS.replace(/^[A-E+]+(?= \|)/gm, (c) => c.split('+').map((x) => IN_C[x]).join('+'));
const GRACE = `
- | 6 | A-
G | 7:2 8:0.5 7:0.5 | ma- zing _
G | 8:2 -8 | grace, how
C | 7:2 -6 | sweet the
G | 6:2 6 | sound that
G | 7:2 8:0.5 7:0.5 | saved a _
G | 8:2 -8 | wretch like
D | 9:3 | me!
D | r:2 8 | I
G | 9:2 8:0.5 7:0.5 | once was _
G | 8:2 -8 | lost, but
C | 7:2 -6 | now am
G | 6:2 6 | found, was
G | 7:2 8:0.5 7:0.5 | blind, but _
D | 8:2 -8 | now I
G | 7:3 | see.
G | r:3 |`;

export const COURSE_SONGS: CourseSong[] = [
  song({ id: 'marcha', title: 'Marcha Soldado (cantiga brasileira)', module: 'v3', beat: 'uma', bpm: 80, shift: -3, tip: 'Só A e E. Toque no 1 e use as batidas 2, 3 e 4 para trocar.' }, MARCHA + MARCHA),
  song({ id: 'caibalao', title: 'Cai, Cai, Balão (cantiga brasileira)', module: 'v3', beat: 'uma', bpm: 80, shift: -3, tip: 'Só A e E. A letra começa antes do 1: o primeiro toque cai no segundo "cai".' }, `
- | 6 | Cai,
A | 6:1.5 -5:0.5 5 6 | cai, ba- lão, cai,
A | 6:1.5 -5:0.5 5 6 | cai, ba- lão, a-
E | -6 6 -5 5 | qui na mi- nha
E | -4:2 r -4:0.5 5:0.5 | mão. Não cai
E | -5 -4:0.5 5:0.5 -5 -4:0.5 5:0.5 | não, não cai não, não cai
E | -5:2 6 -6 | não, cai na
E | 6 -5 5 -4 | ru- a do sa-
A | 4:2 r 6 | bão. Cai,
A | 6:1.5 -5:0.5 5 6 | cai, ba- lão, cai,
A | 6:1.5 -5:0.5 5 6 | cai, ba- lão, a-
E | -6 6 -5 5 | qui na mi- nha
E | -4:2 r -4:0.5 5:0.5 | mão. Não cai
E | -5 -4:0.5 5:0.5 -5 -4:0.5 5:0.5 | não, não cai não, não cai
E | -5:2 6 -6 | não, cai na
E | 6 -5 5 -4 | ru- a do sa-
A | 4:4 | bão.`),
  song({ id: 'london', title: 'London Bridge (tradicional inglesa)', module: 'v3', beat: 'uma', bpm: 80, shift: 2, tip: 'D e A, com o dedo 1 parado na 3ª corda: só os outros se movem.' }, LONDON + LONDON),
  song({ id: 'sailor', title: 'Drunken Sailor (canção de marinheiros)', module: 'v4', beat: 'quatro', bpm: 80, shift: 0, tip: 'Em e D, com dois compassos em cada um. É o som mais escuro do acorde menor.' }, SAILOR + SAILOR),
  song({ id: 'peixe', title: 'Peixe Vivo (cantiga brasileira)', module: 'v4', beat: 'quatro', bpm: 80, shift: -3, tip: 'A, D e E. Comece a trocar na batida 4, como nas lições.' }, `
- | 5 6 | Co- mo
E | 6 -5 -5 -6 | po- de_o pei- xe
A | -6 6 5 6 | vi- vo vi- ver
E | 6 -5 -4 -5 | fo- ra d'á- gua
A | -5 5 5 6 | fri- a, co- mo
E | 6 -5 -5 -6 | po- de_o pei- xe
A | -6 6 5 6 | vi- vo vi- ver
E | 6 -5 -4 -5 | fo- ra d'á- gua
A | -5 5:3 | fri- a?
A | r:2 4 4 | Co- mo
D | -6:3 -7 | po- de-
D | 7:3 -7 | rei vi-
A | -6:2 6:2 | ver, _
A | r:2 4 4 | co- mo
D | -6:3 -7 | po- de-
D | 7:3 -7 | rei vi-
A | -6:2 6:2 | ver _
A | r:2 5 6 | sem a
E | 6 -5 -5 -6 | tu- a, sem a
A | -6 6 5 6 | tu- a, sem a
E | 6 -5 -4 -5 | tu- a com- pa-
A | -5 5 5 6 | nhi- a, sem a
E | 6 -5 -5 -6 | tu- a, sem a
A | -6 6 5 6 | tu- a, sem a
E | 6 -5 -4 -5 | tu- a com- pa-
A | -5 5:3 | nhi- a?`),
  song({ id: 'bahia', title: 'Na Bahia Tem (cantiga brasileira)', module: 'v4', beat: 'balada', bpm: 70, shift: -3, tip: 'No sétimo compasso, A e E dividem as quatro batidas: cada um leva uma volta da balada.' }, BAHIA + BAHIA),
  song({ id: 'michael', title: 'Michael, Row the Boat Ashore (tradicional)', module: 'v4', beat: 'balada', bpm: 70, shift: -3, tip: 'Cada compasso tem duas voltas da balada: polegar, mão aberta, indicador.' }, `
- | 4 5 | Mi- chael,
A | 6:1.5 5:0.5 6 -6 | row the boat a-
A | 6:2 5 6 | shore, hal- le-
D | -6:4 | lu-
A | 6:2 5 6 | jah! Mi- chael,
A | 6:1.5 5:0.5 -5 5 | row the boat a-
E | -4:2 4 -4 | shore, hal- le-
A+E | 5:2 -4:2 | lu- _
A | 4:4 | jah!`),
  song({ id: 'saints', title: 'When the Saints Go Marching In (tradicional)', module: 'v4', beat: 'balada', bpm: 80, shift: -3, tip: 'O A dura seis compassos: aproveite para pensar só na mão direita.' }, SAINTS),
  song({ id: 'smoky', title: 'On Top of Old Smoky (tradicional)', module: 'v5', beat: 'valsa', bpm: 80, shift: -5, tip: 'G, C e D. As trocas são espaçadas: o C dura quatro compassos e o G, outros quatro.' }, `
- | 4 | On
G | 4 5 6 | top of old
C | 7:3 | Smo-
C | -6:3 | ky,
C | r:2 -6 | all
C | -5 6 -6 | cov- ered with
G | 6:3 | snow,
G | r:3 |
G | r:2 6 | I
G | 4 5 6 | lost my true
D | 6:3 | lov-
D | -4:3 | er
D | r:2 5 | for
D | -5 5 -4 | court- in' too
G | 4:3 | slow.
G | r:3 |`),
  song({ id: 'grace', title: 'Amazing Grace (tradicional)', module: 'v5', beat: 'valsa', bpm: 70, shift: -17, tip: 'G, C e D. O C aparece um compasso só de cada vez: pense nele antes de chegar.' }, GRACE),
  song({ id: 'clementine', title: 'Oh My Darling, Clementine (P. Montrose)', module: 'v6', beat: 'dedilhado', bpm: 60, shift: -5, tip: 'Só G e D. O baixo do G é a 6ª corda; o do D, a 4ª.' }, `
- | 4:0.5 4:0.5 | In a
G | 4 3 5:0.5 5:0.5 | cav- ern, in a
G | 5 4 4:0.5 5:0.5 | can- yon, ex- ca-
G | 6:1.5 6:0.5 -5:0.5 5:0.5 | vat- ing for a
D | -4:2 -4:0.5 5:0.5 | mine, dwelt a
D | -5 -5 5:0.5 -4:0.5 | mi- ner, for- ty-
G | 5 4 4:0.5 5:0.5 | nin- er, and his
D | -4:1.5 3:0.5 -3:0.5 -4:0.5 | daugh- ter, Clem- en-
G | 4:2 4:0.5 4:0.5 | tine. Oh my
G | 4 3 5:0.5 5:0.5 | dar- ling, oh my
G | 5 4 4:0.5 5:0.5 | dar- ling, oh my
G | 6:1.5 6:0.5 -5:0.5 5:0.5 | dar- ling Clem- en-
D | -4:2 -4:0.5 5:0.5 | tine, you are
D | -5 -5 5:0.5 -4:0.5 | lost and gone for-
G | 5 4 4:0.5 5:0.5 | ev- er, dread- ful
D | -4:1.5 3:0.5 -3:0.5 -4:0.5 | sor- ry, Clem- en-
G | 4:3 | tine.`),
  song({ id: 'grace2', title: 'Amazing Grace, dedilhada (tradicional)', module: 'v6', beat: 'dedilhado', bpm: 60, shift: -17, tip: 'A mesma música do módulo 5. Agora a mão direita toca corda por corda: polegar, indicador, médio, anelar, médio, indicador.' }, GRACE),
  song({ id: 'saints2', title: 'When the Saints, em Dó (tradicional)', module: 'v8', beat: 'quatro', bpm: 80, shift: -12, tip: 'A do módulo 4, em outro tom. O Fá pequeno aparece uma vez só, por dois compassos: use apenas as quatro cordas finas.' }, SAINTS_C),
  song({ id: 'susanna', title: 'Oh! Susanna (Stephen Foster)', module: 'v8', beat: 'sobe', bpm: 80, shift: -12, tip: 'C, G e Fá pequeno. O Fá só entra no refrão, por dois compassos.' }, `
- | 4:0.5 -4:0.5 | Oh, I
C | 5 6 6:1.5 -6:0.5 | come from Al- a-
C | 6 5 4:1.5 -4:0.5 | ba- ma with my
C | 5 5 -4 4 | ban- jo on my
G | -4:3 4:0.5 -4:0.5 | knee, I'm _
C | 5 6 6:1.5 -6:0.5 | going to Lou'- si-
C | 6 5 4:1.5 -4:0.5 | an- a, my true
C+G | 5:2 -4 -4 | love for to
C | 4:4 | see.
Fá pequeno | -5:2 -5:2 | Oh! Su-
Fá pequeno | -6 -6:2 -6 | san- na, oh
C | 6 6 5 4 | don't you cry for
G | -4:3 4:0.5 -4:0.5 | me, for I
C | 5 6 6:1.5 -6:0.5 | come from Al- a-
C | 6 5 4:1.5 -4:0.5 | ba- ma with my
C+G | 5 5 -4 -4 | ban- jo on my
C | 4:4 | knee.`),
];

export const songChords = (s: CourseSong): string[] => [...new Set(s.bars.flatMap((b) => b.chords))];
/** Nota cantada; null = pausa. Números acima de 10 já são a nota. */
export const sungMidi = (s: CourseSong, n: SongNote): number | null => (!n.hole ? null : Number(n.hole) > 10 ? Number(n.hole) : HOLE_TO_MIDI[n.hole] + s.shift);

const sum = (l: SongNote[]): number => l.reduce((a, n) => a + n.beats, 0);
/** Batidas de espera: um compasso contado, e mais um quando a letra entra antes do 1. */
export const countIn = (s: CourseSong): number => BEATS[s.beat].meter * (s.pickup.length ? 2 : 1);

export interface Part { bar: number; chord: string; syllables: { at: number; text: string }[] }
/** Letra dividida por acorde, com a batida em que cada sílaba começa (negativa na entrada). */
export function lyricParts(s: CourseSong): Part[] {
  const { meter } = BEATS[s.beat];
  const place = (notes: SongNote[], from: number): Part['syllables'] => {
    let at = from;
    return notes.flatMap((n) => {
      const here = at;
      at += n.beats;
      return n.syllable ? [{ at: here, text: n.syllable }] : [];
    });
  };
  const out: Part[] = s.pickup.length ? [{ bar: -1, chord: '', syllables: place(s.pickup, -sum(s.pickup)) }] : [];
  s.bars.forEach((b, i) => {
    const all = place(b.notes, i * meter);
    const len = meter / b.chords.length;
    b.chords.forEach((chord, k) => {
      const from = i * meter + k * len;
      out.push({ bar: i, chord, syllables: all.filter((x) => x.at >= from && x.at < from + len) });
    });
  });
  return out;
}
/** Acorde em uma batida da música. */
export function chordAt(s: CourseSong, beat: number): string {
  const { meter } = BEATS[s.beat];
  const b = s.bars[Math.min(s.bars.length - 1, Math.max(0, Math.floor(beat / meter)))];
  return beat < 0 ? b.chords[0] : b.chords[Math.min(b.chords.length - 1, Math.floor(((beat % meter) / meter) * b.chords.length))];
}
/** Próximo acorde diferente do atual. */
export function nextChord(s: CourseSong, beat: number): string | null {
  const now = chordAt(s, beat);
  const end = s.bars.length * BEATS[s.beat].meter;
  for (let b = Math.max(0, Math.floor(beat)) + 1; b < end; b++) if (chordAt(s, b) !== now) return chordAt(s, b);
  return null;
}
/** Tudo o que soa, em batidas desde o primeiro compasso. */
export function melody(s: CourseSong): { at: number; beats: number; midi: number }[] {
  const { meter } = BEATS[s.beat];
  const run = (notes: SongNote[], from: number): { at: number; beats: number; midi: number }[] => {
    let at = from;
    return notes.flatMap((n) => {
      const midi = sungMidi(s, n);
      const x = { at, beats: n.beats, midi: midi ?? 0 };
      at += n.beats;
      return midi === null ? [] : [x];
    });
  };
  return [...run(s.pickup, -sum(s.pickup)), ...s.bars.flatMap((b, i) => run(b.notes, i * meter))];
}
