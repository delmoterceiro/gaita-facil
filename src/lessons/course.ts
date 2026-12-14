// Caminho do curso: lições, teoria curta e canções.
import { LESSONS, type Lesson } from './lessons';
import type { SkillSession } from './skills';

/** Acertos para concluir uma lição. */
export const HITS_TO_PASS = 3;

export interface Theory {
  id: string;
  title: string;
  text: string;
  seq: string[];
  /** Prática guiada pelo pulso, no lugar do exemplo conferido pelo microfone. */
  practice?: PracticeStep[];
  /** Mensagem ao concluir a prática. */
  done?: string;
}

export interface PracticeStep {
  /** Para que serve o passo: "Objetivo: …". */
  goal: string;
  text: string;
  /** Mensagem enquanto o passo toca. */
  cue: string;
  /** false: começa direto, sem "espere". */
  countIn: boolean;
  /** Toca também a melodia: passo só para ouvir. */
  melody?: boolean;
  /** Batidas por compasso (padrão 4). */
  meter?: number;
  bars: SongNote[][];
}

export interface SongNote {
  /** Vazio: pausa. */
  hole: string;
  beats: number;
  /** Sílaba cantada nesta nota. */
  syllable?: string;
  /** Furos tocados juntos. */
  chord?: string[];
  /** A nota existe, mas o aluno precisa descobri-la. */
  secret?: boolean;
  /** Desenhada como na partitura, sem o número do furo. */
  written?: boolean;
  /** Com `written`: mostra o número mesmo assim (ajuda). */
  told?: boolean;
}

export interface Song {
  id: string;
  title: string;
  /** Passagens a treinar, se escolhidas à mão (senão, são achadas por regra). */
  passages?: string[][];
  /** Batidas por compasso (padrão 4). */
  meter?: number;
  /** 1 = fácil, 2 = média, 3 = usa a gaita inteira. */
  level?: 1 | 2 | 3;
  /** Sem duração conhecida: treina nota por nota, sem "No tempo"; cada compasso é uma frase. */
  untimed?: boolean;
  /** Com `untimed`: a letra ou parte que cada frase acompanha. */
  cues?: string[];
  /** Autor e tom, mostrados em todas as etapas. */
  about?: string;
  /** O que a música treina. */
  trains?: string;
  /** Compassos; o primeiro pode ser incompleto (a música começa antes do tempo 1). */
  bars: SongNote[][];
}

/** "5 5 -5:2 r" → notas; "r" = pausa; sem ":", a nota dura uma batida. Sílabas separadas por espaço; "_" vira espaço. */
export const bar = (s: string, lyric = ''): SongNote[] => {
  const syl = lyric ? lyric.split(' ') : [];
  return s.split(' ').map((x, i) => {
    const [hole, beats] = x.split(':');
    return { hole: hole === 'r' ? '' : hole, beats: beats ? Number(beats) : 1, ...(syl[i] ? { syllable: syl[i].replace(/_/g, ' ') } : {}) };
  });
};
const silentBar: SongNote[] = Array.from({ length: 4 }, () => ({ hole: '', beats: 1 }));

export const THEORY: Theory[] = [
  { id: 'tg', title: 'Conheça a gaita', seq: ['4', '5', '6'],
    text: 'São dez furos: os graves ficam à esquerda, e os agudos, à direita. Número sem sinal é para soprar; com o sinal de menos, para aspirar. Aqui você usa o meio da gaita, do 4 ao 7. Sopre o 4, o 5 e o 6.' },
  { id: 't1', title: 'Grave e agudo', seq: ['4', '-4'],
    text: 'Sons podem ser graves (grossos) ou agudos (finos). O -4 (Ré) é um pouco mais agudo que o 4 (Dó). Toque os dois e ouça a diferença.' },
  { id: 'tr', title: 'Como respirar na gaita', seq: ['4', '-4', '4', '-4'],
    text: 'Sopre com ar quente, como quem embaça um vidro. Aspire com a garganta aberta, como num "A", sem sugar. Toque devagar, deixando o ar vir da barriga.' },
  { id: 't2', title: 'O nome das notas', seq: ['4', '-4', '5', '-5', '6'],
    text: 'Cada furo tem sua nota. 4, -4, 5, -5 e 6 são Dó, Ré, Mi, Fá e Sol. Toque pensando no nome de cada uma.' },
  { id: 't3', title: 'Pulso e duração', seq: ['5', '5', '-5', '6'],
    text: 'A música tem uma batida regular, o pulso. Algumas notas duram uma batida; outras duram mais. Bata o pé e toque uma nota por batida.' },
  { id: 'tm', title: 'Como usar o metrônomo', seq: [], done: 'Agora você já sabe seguir o pulso!',
    text: 'O metrônomo marca batidas iguais: 1, 2, 3, 4, e de novo. Os quatro primeiros números são só para esperar. Comece a tocar no 1 seguinte.',
    practice: [
      { goal: 'sentir a batida. Não precisa tocar.', text: 'Passo 1 de 3: só ouça e bata o pé a cada número.', cue: 'Bata o pé: 1, 2, 3, 4.', countIn: false, bars: [silentBar, silentBar] },
      { goal: 'começar cada nota na hora certa.', text: 'Passo 2 de 3: espere a contagem e toque o 4 uma vez por batida: "tá, tá, tá, tá".', cue: 'Toque! Uma vez por batida.', countIn: true, bars: [bar('4 4 4 4'), bar('4 4 4 4')] },
      { goal: 'segurar até o fim: a duração conta.', text: 'Passo 3 de 3: toque "tááá, tááá". Sopre até a faixa atrás do 4 acabar: são duas batidas.', cue: 'Sopre até a faixa acabar: "tááá".', countIn: true, bars: [bar('4:2 4:2'), bar('4:2 4:2')] },
    ] },
  { id: 't4', title: 'Escala, oitava e salto', seq: ['4', '7', '4', '6'],
    text: 'O 4 e o 7 são Dó: um grave e um agudo, a uma oitava de distância. A melodia pode andar nota a nota ou saltar. Toque 4 e 7; depois, o salto do 4 ao 6.' },
];

// Melodias tradicionais ou em domínio público; versos escritos para este app.
export const SONGS: Song[] = [
  { id: 's1', title: 'Ode à Alegria (Beethoven)', bars: [
    bar('5 5 -5 6', 'Vem to- car co-'), bar('6 -5 5 -4', 'mi- go_a- go- ra,'),
    bar('4 4 -4 5', 'so- pra le- ve,'), bar('5:1.5 -4:0.5 -4:2', 'sem cor- rer.'),
  ] },
  { id: 's2', title: 'Maria Tinha um Carneirinho', bars: [
    bar('5 -4 4 -4', 'Mi- nha gai- ta'), bar('5 5 5:2', 'vai can- tar,'),
    bar('-4 -4 -4:2', 'de- va- gar'), bar('5 6 6:2', 'vai so- ar.'),
  ] },
  { id: 's3', title: 'Brilha, Brilha, Estrelinha', bars: [
    bar('4 4 6 6', 'Lá no al- to,'), bar('-6 -6 6:2', 've- jo_a luz,'),
    bar('-5 -5 5 5', 'cla- ra, man- sa,'), bar('-4 -4 4:2', 'que con- duz.'),
  ] },
  // Frase final do verso, sem as duas notas de entrada
  { id: 's4', title: 'Oh! Susanna (Stephen Foster)', level: 2, trains: 'notas pontuadas', bars: [
    bar('5 6 6:1.5 -6:0.5', 'Vou sa- in- do'), bar('6 5 4:1.5 -4:0.5', 'pe- la_es- tra- da,'),
    bar('5 5 -4 -4', 'com a gai- ta_na'), bar('4:4', 'mão.'),
  ] },
];

export const songHoles = (s: Song): string[] => s.bars.flat().map((n) => n.hole).filter(Boolean);

export type CourseItem =
  | { kind: 'lesson'; id: string; label: string; seq: string[]; lesson: Lesson; text?: string }
  /** Ritmo: só "No tempo", com conferência rígida. */
  | { kind: 'rhythm'; id: string; label: string; seq: string[]; text: string; bars: SongNote[][]; meter?: number }
  /** Som, expressão, ouvido e criação; `backing`: acordes para tocar por cima. */
  | { kind: 'skill'; id: string; label: string; seq: string[]; text: string; make: () => SkillSession; backing?: number[][] }
  | { kind: 'theory'; id: string; label: string; seq: string[]; theory: Theory }
  /** `exam`: música de aprovação do módulo; 'free' = do começo ao fim, 'time' = no tempo, com 80% de acerto. */
  | { kind: 'song'; id: string; label: string; seq: string[]; song: Song; exam?: 'free' | 'time'; text?: string }
  | {
      kind: 'drill'; id: string; label: string; seq: string[]; text?: string;
      /** Etapa do treino da música, 1 a 4. */
      stage: number;
      title: string;
      tip: string;
      bars: SongNote[][];
    };

export const lesson = (i: number): CourseItem => ({ kind: 'lesson', id: LESSONS[i].id, label: LESSONS[i].t, seq: LESSONS[i].seq, lesson: LESSONS[i] });
export const theory = (id: string): CourseItem => {
  const t = THEORY.find((x) => x.id === id)!;
  return { kind: 'theory', id, label: 'Teoria · ' + t.title, seq: t.seq, theory: t };
};
export const song = (id: string): CourseItem => {
  const s = SONGS.find((x) => x.id === id)!;
  return { kind: 'song', id, label: 'Canção · ' + s.title, seq: songHoles(s), song: s };
};

/** Confere notas repetidas em gravação: a análise junta "5 5" em um 5 só. */
export function collapseRepeats(seq: string[]): { seq: string[]; index: number[] } {
  const out: string[] = [];
  const index = seq.map((h) => {
    if (out[out.length - 1] !== h) out.push(h);
    return out.length - 1;
  });
  return { seq: out, index };
}

export const BEATS_PER_BAR = 4;
type Timed = Pick<Song, 'bars' | 'meter'>;

/** Contagem antes da música: um compasso, mais o que falta no compasso incompleto do início. */
export function countInOf(s: Timed): number {
  const meter = s.meter ?? BEATS_PER_BAR;
  const first = s.bars[0].reduce((a, n) => a + n.beats, 0);
  return s.bars.length > 1 && first < meter ? 2 * meter - first : meter;
}

export interface SongPosition {
  /** Batida do compasso, a partir de 1. */
  beat: number;
  /** Ainda na contagem inicial. */
  counting: boolean;
  /** Índice da nota atual. */
  note: number;
}

/** Onde a canção está `beats` batidas após o início (a contagem vem antes), ou null se acabou. */
export function positionAt(song: Timed, beats: number, countIn = countInOf(song)): SongPosition | null {
  const beat = (Math.floor(beats) % (song.meter ?? BEATS_PER_BAR)) + 1;
  if (beats < countIn) return { beat, counting: true, note: 0 };
  let end = countIn;
  const notes = song.bars.flat();
  for (let i = 0; i < notes.length; i++) {
    end += notes[i].beats;
    if (beats < end) return { beat, counting: false, note: i };
  }
  return null;
}
