// Módulos do curso, além do primeiro: ritmo, gaita inteira, som, ouvido e, à parte, partitura.
import { COURSE, bar, songHoles, type CourseItem, type Song, type SongNote } from './course';
import { FREE_SONGS } from './songs';
import { MODULE_THEORY, written } from './moduleTheory';
import { bend, chord, echo, findNote, holdSteady, improvise, legato, readNotes, readRandom, softLoud, vibrato, type SkillSession } from './skills';

export interface Module {
  id: string;
  title: string;
  items: CourseItem[];
}

const rhythm = (id: string, label: string, text: string, bars: SongNote[][]): CourseItem => ({ kind: 'rhythm', id, label, text, bars, seq: [] });
const holes = (id: string, t: string, text: string, seq: string): CourseItem => {
  const s = seq.split(' ');
  return { kind: 'lesson', id, label: t, text, seq: s, lesson: { id, t, seq: s } };
};
const skill = (id: string, label: string, text: string, make: () => SkillSession, backing?: number[][]): CourseItem =>
  ({ kind: 'skill', id, label, text, make, backing, seq: [] });
const song = (s: Song): CourseItem => ({ kind: 'song', id: s.id, label: 'Canção · ' + s.title, seq: songHoles(s), song: s });
const free = (id: string): CourseItem => song(FREE_SONGS.find((s) => s.id === id)!);

const about = (id: string): CourseItem => {
  const t = MODULE_THEORY.find((x) => x.id === id)!;
  return { kind: 'theory', id, label: 'Teoria · ' + t.title, seq: t.seq, theory: t };
};

const RHYTHM: CourseItem[] = [
  about('rt1'),
  rhythm('r1', '1 · Uma batida', 'Cada nota dura uma batida. Separe as notas com a língua, como em "tá, tá, tá, tá". Toque em "Ouvir" e depois em "No tempo".',
    [bar('4 4 4 4'), bar('4 4 4 4')]),
  rhythm('r2', '2 · Duas batidas', 'Agora cada nota dura duas batidas. Segure enquanto conta "um, dois" e só então toque a próxima.',
    [bar('4:2 4:2'), bar('4:2 4:2')]),
  rhythm('r3', '3 · Misturando 1 e 2', 'Duas notas curtas e uma longa: "tá, tá, tááá". A barrinha atrás da nota mostra quanto ela dura.',
    [bar('4 4 4:2'), bar('4 4 4:2'), bar('4:2 4 4'), bar('4:4')]),
  about('rt2'),
  rhythm('r4', '4 · Pausa', 'Pausa é silêncio contado. Pare o ar, mas continue contando por dentro.',
    [bar('4 4 4 r'), bar('4 r 4 r'), bar('4 4 4 r')]),
  rhythm('r5', '5 · Meia batida', 'Duas notas na mesma batida: conte "um-e, dois-e". Use a língua: "tá-tá".',
    [bar('4 4 4:0.5 4:0.5 4'), bar('4 4 4:0.5 4:0.5 4')]),
  about('rt3'),
  rhythm('r6', '6 · Nota pontuada', 'O ponto aumenta a nota pela metade: uma batida e meia, e logo uma curtinha. "Tááá-a, tá".',
    [bar('4:1.5 4:0.5 4 4'), bar('4:1.5 4:0.5 4:2')]),
  rhythm('r7', '7 · Trocando o ar no tempo', 'O mesmo ritmo, agora alternando 4 e -4. A troca do ar acontece junto com a batida.',
    [bar('4 -4 4 -4'), bar('4:2 -4:2'), bar('4 -4 4:0.5 -4:0.5 4')]),
  about('rt4'),
  rhythm('r8', '8 · Juntando tudo', 'Curtas, longas, pausa e ponto, em dois furos. Comece em 45 se parecer rápido.',
    [bar('4:1.5 -4:0.5 5 r'), bar('5:0.5 -4:0.5 4 -4:2'), bar('4:1.5 -4:0.5 5 r'), bar('5 -4 4:2')]),
];

/** Músicas já conhecidas, numa região nova da gaita. */
const region = (id: string, title: string, bars: SongNote[][]): Song => ({ id, title, bars });

const WHOLE: CourseItem[] = [
  about('gt1'),
  holes('g1', '1 · Depois do 7, o ar se inverte', 'Do 7 em diante, aspirar dá uma nota mais grave que soprar no furo seguinte. Compare: -7 e 7; depois, -8 e 8.', '-7 7 -8 8 -8 7'),
  holes('g2', '2 · Subindo do 7 ao 9', 'Região aguda: pouco ar e boca pequena. Se a nota não sair, sopre ainda mais leve.', '7 -8 8 -9 9'),
  holes('g3', '3 · Até o 10', 'Os furos 9 e 10 pedem um fio de ar. Na região aguda falta o Si: do -10 (Lá) vai direto ao 10 (Dó).', '7 -8 8 -9 9 -10 10'),
  song(region('g4', 'Brilha, Brilha no agudo', [
    bar('7 7 9 9'), bar('-10 -10 9:2'), bar('-9 -9 8 8'), bar('-8 -8 7:2'),
  ])),
  free('parabens'),
  holes('g5', '4 · Descendo ao 3', 'Região grave: mais ar, devagar, com a boca relaxada. O 3 é o Sol abaixo do 4.', '4 3 4 -3 3 4'),
  holes('g6', '5 · Furos 1 e 2', 'Relaxe o queixo e deixe o ar vir da barriga. O 2 aspirado costuma custar a sair: isso é normal.', '1 -1 2 -1 1'),
  about('gt2'),
  holes('g7', '6 · O acorde de Dó, do 1 ao 4', 'Só soprando: Dó, Mi, Sol e Dó. No grave faltam o Fá e o Lá, que só saem com bend.', '1 2 3 4 3 2 1'),
  song(region('g8', 'Maria e o Carneirinho no grave', [
    bar('2 -1 1 -1'), bar('2 2 2:2'), bar('-1 -1 -1:2'), bar('2 3 3:2'),
  ])),
  free('silencio'),
  free('ciranda'),
  holes('g9', '7 · A gaita toda, soprando', 'Do 1 ao 10 sem parar: a cada região, menos ar. São só três notas, Dó, Mi e Sol, que se repetem.', '1 2 3 4 5 6 7 8 9 10'),
];

const SOUND: CourseItem[] = [
  about('st1'),
  skill('e1', '1 · Nota longa e firme', 'A base do som bonito: uma nota de 5 segundos, sem balançar. Ar pouco e constante.', () => holdSteady('4')),
  skill('e2', '2 · Nota longa aspirando', 'O mesmo, aspirando. Puxe o ar devagar, como se bebesse por um canudo largo.', () => holdSteady('-4')),
  skill('e3', '3 · Fraco e forte', 'A mesma nota, primeiro bem fraca e depois forte. A altura não muda, só a quantidade de ar.', () => softLoud('4')),
  about('st2'),
  holes('e4', '4 · Separar com a língua', 'Para repetir uma nota, a língua corta o ar: "tá, tá, tá". O app só aceita se houver separação.', '4 4 4 4 5 5 5 5'),
  skill('e5', '5 · Ligar as notas', 'O contrário: um ar só, e a gaita desliza. Não pode haver silêncio entre as notas.', () => legato(['4', '5', '6', '5', '4'])),
  skill('e6', '6 · Dois furos juntos', 'Agora é de propósito: abra um pouco a boca e sopre o 4 e o 5 ao mesmo tempo.', () => chord(['4', '5'])),
  skill('e7', '7 · Acorde de Dó', 'Três furos juntos, 4, 5 e 6, formam o acorde de Dó. Serve para acompanhar quem canta.', () => chord(['4', '5', '6'])),
  skill('e8', '8 · Acorde aspirado', 'Aspire 4, 5 e 6 juntos: é o acorde de Ré menor. Alternar os dois já soa como acompanhamento.', () => chord(['-4', '-5', '-6'])),
  about('st3'),
  skill('e9', '9 · Vibrato', 'Vibrato são ondas regulares no som. Segure a nota e faça o ar pulsar devagar, com a garganta ou abrindo e fechando a mão.', () => vibrato('-4')),
  skill('e10', '10 · Primeiro bend: -4', 'Bend faz a nota descer sem trocar de furo. Aspire o 4 e mova a língua de "i" para "ô". Leva dias ou semanas: se cansar, pare e volte amanhã.', () => bend('-4')),
  skill('e11', '11 · Bend no -3', 'O -3 desce até três meios tons; aqui basta o primeiro. Controle é mais importante que força.', () => bend('-3')),
];

/** Escala de cinco notas: qualquer ordem soa bem. */
const PENTA = ['4', '-4', '5', '6', '-6', '7'];
/** Dó, Lá menor, Fá e Sol, uma oitava abaixo da gaita. */
const BACKING = [[48, 60, 64, 67], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]];

const EAR: CourseItem[] = [
  about('ot1'),
  skill('o1', '1 · Ache a nota: 4, 5 ou 6', 'O app toca uma nota escondida e você procura na gaita. Toque em "Ouvir" quantas vezes quiser.', () => findNote(['4', '5', '6'])),
  skill('o2', '2 · Ache a nota: do 4 ao 6', 'Agora entram também as aspiradas. Cante a nota antes de procurar: ajuda muito.', () => findNote(['4', '-4', '5', '-5', '6'])),
  skill('o3', '3 · Eco de 3 notas', 'Ouça a frase e repita. Só a primeira nota aparece; as outras surgem quando você acerta.', () => echo(['4', '-4', '5', '-5', '6'], 3)),
  skill('o4', '4 · Eco de 4 notas', 'Frases um pouco maiores, do 4 ao 7. Guarde o desenho: sobe, desce ou repete?', () => echo(['4', '-4', '5', '-5', '6', '-6', '-7', '7'], 4)),
  about('ot2'),
  skill('o5', '5 · Crie sozinho', 'Com estas seis notas, nada soa errado. Invente uma melodia e termine no 4, que é a "casa".', () => improvise(PENTA, '4')),
  skill('o6', '6 · Crie com acompanhamento', 'Toque em "Ouvir" para a base começar e invente por cima. Com a base tocando, o app não confere nada. Depois, crie sem ela para concluir.', () => improvise(PENTA, '4', 16), BACKING),
];

const READING: CourseItem[] = [
  about('pt1'),
  skill('p1', '1 · Do Dó ao Sol', 'A nota aparece sem o número. Dó no 3º espaço, Ré na 4ª linha, Mi no 4º espaço, Fá na 5ª linha e Sol logo acima da pauta.', () => readNotes(bar('4 -4 5 -5 6 -5 5 -4 4'))),
  skill('p2', '2 · Lá, Si e Dó agudo', 'Acima da pauta entram linhas curtas, só para aquela nota. O Lá fica na primeira, o Si logo acima dela e o Dó na segunda.', () => readNotes(bar('6 -6 -7 7 -7 -6 6'))),
  skill('p3', '3 · Saltos', 'Agora fora de ordem. Conte linhas e espaços a partir de uma nota que você já conhece.', () => readNotes(bar('4 5 6 4 -5 -4 7 6 5 4'))),
  about('pt2'),
  { kind: 'rhythm', id: 'p4', label: '4 · Ler o ritmo', text: 'Só o furo 4, com as figuras da partitura. Quem manda é o desenho: cheia, vazada, bandeirinha ou pausa.', seq: [],
    bars: written([bar('4 4 4:2'), bar('4 4 4:0.5 4:0.5 r'), bar('4:2 4 r'), bar('4:4')]) },
  about('pt3'),
  about('pt4'),
  skill('p5', '5 · Abaixo da pauta', 'O Sol do furo 3 fica na 2ª linha, e o Mi do 2, na 1ª. Para baixo, o Ré e o Dó do furo 1 usam o espaço e a linha curta.', () => readNotes(bar('4 3 2 -1 1 -1 2 3 4'))),
  skill('p6', '6 · Bem acima da pauta', 'Do 7 ao 9. Com tantas linhas curtas, conte de duas em duas.', () => readNotes(bar('7 -8 8 -9 9 -9 8 -8 7'))),
  about('pt5'),
  skill('p7', '7 · Que música é esta?', 'Leia do começo ao fim, sem os números. Você já conhece a melodia: veja se descobre qual é.', () => readNotes([...bar('5 5 -5 6'), ...bar('6 -5 5 -4'), ...bar('4 4 -4 5'), ...bar('5:1.5 -4:0.5 -4:2')], 'Era a Ode à Alegria, de Beethoven. Você leu uma música inteira!')),
  skill('p8', '8 · Treino rápido', 'Oito notas sorteadas, do 4 ao 7, diferentes a cada vez. Cinco minutos por dia valem mais que uma hora no domingo.', () => readRandom(['4', '-4', '5', '-5', '6', '-6', '-7', '7'], 8)),
];

export const MODULES: Module[] = [
  { id: 'lic', title: '1 · Primeiros furos', items: COURSE },
  { id: 'rit', title: '2 · Ritmo', items: RHYTHM },
  { id: 'gai', title: '3 · Gaita inteira', items: WHOLE },
  { id: 'som', title: '4 · Som e expressão', items: SOUND },
  { id: 'ouv', title: '5 · Ouvido e criação', items: EAR },
  // não é requisito: bom depois do Ritmo
  { id: 'par', title: 'Extra · Ler partitura', items: READING },
];
