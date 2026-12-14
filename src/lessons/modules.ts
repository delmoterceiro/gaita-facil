// Módulos do curso: teoria curta, prática, músicas para aprender e músicas de aprovação.
import { bar, lesson, song, songHoles, theory, type CourseItem, type Song, type SongNote } from './course';
import { FREE_SONGS } from './songs';
import { EXAM, TRAINING_SONGS } from './training';
import { MODULE_THEORY, written } from './moduleTheory';
import { bend, chord, echo, findNote, holdSteady, improvise, legato, readNotes, readRandom, softLoud, vibrato, type SkillSession } from './skills';

export interface Module {
  id: string;
  title: string;
  items: CourseItem[];
}

const rhythm = (id: string, label: string, text: string, bars: SongNote[][], meter?: number): CourseItem =>
  ({ kind: 'rhythm', id, label, text, bars, seq: [], ...(meter && { meter }) });
const holes = (id: string, t: string, text: string, seq: string): CourseItem => {
  const s = seq.split(' ');
  return { kind: 'lesson', id, label: t, text, seq: s, lesson: { id, t, seq: s } };
};
const skill = (id: string, label: string, text: string, make: () => SkillSession, backing?: number[][]): CourseItem =>
  ({ kind: 'skill', id, label, text, make, backing, seq: [] });
const piece = (s: Song): CourseItem => ({ kind: 'song', id: s.id, label: 'Canção · ' + s.title, seq: songHoles(s), song: s });
const free = (id: string): CourseItem => piece(FREE_SONGS.find((s) => s.id === id)!);

const about = (id: string): CourseItem => {
  const t = MODULE_THEORY.find((x) => x.id === id)!;
  return { kind: 'theory', id, label: 'Teoria · ' + t.title, seq: t.seq, theory: t };
};

/** Música de aprovação. Reprovar não tranca o módulo seguinte. */
const exam = (id: string, how: 'free' | 'time'): CourseItem => {
  const s = TRAINING_SONGS.find((x) => x.id === id)!;
  return {
    kind: 'song', id: EXAM + id, label: 'Aprovação · ' + s.title, seq: songHoles(s), song: s, exam: how,
    text: how === 'free' ? 'Música de aprovação: toque do começo ao fim, no seu ritmo. Ela espera por você.'
      : 'Música de aprovação: aprenda sem pressa e depois toque em "No tempo", a 60. Passa com 80% de acerto; se não der hoje, siga em frente e volte outro dia.',
  };
};

const FIRST: CourseItem[] = [
  theory('tg'),
  holes('n1', 'Nota limpa', 'Faça um bico, como quem vai assobiar, com os lábios úmidos e soltos. Só soprando, um furo de cada vez. Se soarem dois juntos, feche mais o bico.', '4 5 6 5 4'),
  skill('n2', 'Nota longa', 'Sopre o 4 por 3 segundos, com pouco ar e sem empurrar. É normal balançar no começo.', () => holdSteady('4', 3000, 20)),
  theory('tr'),
  lesson(0), theory('t1'), lesson(1), lesson(2),
  holes('e4', 'Separar com a língua', 'Para repetir uma nota, a língua corta o ar: "tá, tá, tá". O app só aceita se houver separação.', '4 4 4 4 5 5 5 5'),
  song('s2'),
  exam('rhody', 'free'), exam('lightly', 'free'),
];

const PULSE: CourseItem[] = [
  theory('t3'), theory('tm'),
  about('rt1'),
  rhythm('r1', 'Uma batida', 'Cada nota dura uma batida. Separe as notas com a língua, como em "tá, tá, tá, tá". Toque em "Ouvir" e depois em "No tempo".',
    [bar('4 4 4 4'), bar('4 4 4 4')]),
  rhythm('r2', 'Duas batidas', 'Agora cada nota dura duas batidas. Segure enquanto conta "um, dois" e só então toque a próxima.',
    [bar('4:2 4:2'), bar('4:2 4:2')]),
  rhythm('r3', 'Misturando 1 e 2', 'Duas notas curtas e uma longa: "tá, tá, tááá". A barrinha atrás da nota mostra quanto ela dura.',
    [bar('4 4 4:2'), bar('4 4 4:2'), bar('4:2 4 4'), bar('4:4')]),
  about('rt2'),
  rhythm('r4', 'Pausa', 'Pausa é silêncio contado. Pare o ar, mas continue contando por dentro.',
    [bar('4 4 4 r'), bar('4 r 4 r'), bar('4 4 4 r')]),
  holes('n3', 'O -6 e o salto do 4 ao 6', 'O -6 é o Lá: a boca fica no 6 e só o ar se inverte. No salto, deslize a gaita sem tirar os lábios.', '6 -6 6 4 6 -6 6'),
  song('s3'),
  exam('brilha', 'time'), exam('marcha', 'time'),
];

const SCALE: CourseItem[] = [
  theory('t2'), about('et1'), lesson(3), theory('t4'),
  about('rt5'),
  rhythm('r5', 'Meia batida', 'Duas notas na mesma batida: conte "um-e, dois-e". Use a língua: "tá-tá".',
    [bar('4 4 4:0.5 4:0.5 4'), bar('4 4 4:0.5 4:0.5 4')]),
  about('rt3'),
  rhythm('r6', 'Nota pontuada', 'O ponto aumenta a nota pela metade: uma batida e meia, e logo uma curtinha. "Tááá-a, tá".',
    [bar('4:1.5 4:0.5 4 4'), bar('4:1.5 4:0.5 4:2')]),
  song('s1'),
  rhythm('r7', 'Trocando o ar no tempo', 'O mesmo ritmo, agora alternando 4 e -4. A troca do ar acontece junto com a batida.',
    [bar('4 -4 4 -4'), bar('4:2 -4:2'), bar('4 -4 4:0.5 -4:0.5 4')]),
  rhythm('r8', 'Juntando tudo', 'Curtas, longas, pausa e ponto, em dois furos. Comece em 45 se parecer rápido.',
    [bar('4:1.5 -4:0.5 5 r'), bar('5:0.5 -4:0.5 4 -4:2'), bar('4:1.5 -4:0.5 5 r'), bar('5 -4 4:2')]),
  song('s4'),
  exam('jingle', 'time'), exam('gato', 'time'),
];

const ENTRY: CourseItem[] = [
  about('rt4'),
  rhythm('r9', 'Contar a entrada', 'A música começa no 4. Espere por dentro: "1, 2, 3", e entre. O último compasso fica mais curto, porque devolve essa batida.',
    [bar('4'), bar('5 5 4 4'), bar('-4 -4 4 4'), bar('5 5 4 4'), bar('-4 -4 4')]),
  free('caibalao'), free('saints'),
  about('rt7'),
  rhythm('r10', 'Valsa', 'Conte 1, 2, 3. A nota do 1 leva um pouco mais de ar; as do 2 e do 3 são leves.',
    [bar('4 5 5'), bar('4 -4 -4'), bar('4 5 5'), bar('-4:3'), bar('4 5 5'), bar('4 -4 -4'), bar('5:2 -4'), bar('4:3')], 3),
  exam('peixe', 'time'), exam('smoky', 'time'),
];

/** Músicas já conhecidas, numa região nova da gaita. */
const region = (id: string, title: string, bars: SongNote[][]): Song => ({ id, title, bars });

const HIGH: CourseItem[] = [
  about('gt1'),
  holes('g1', 'Depois do 7, o ar se inverte', 'Do 7 em diante, aspirar dá uma nota mais grave que soprar no mesmo furo. Compare: -7 e 7; depois, -8 e 8.', '-7 7 -8 8 -8 7'),
  holes('g2', 'Subindo do 7 ao 9', 'Região aguda: pouco ar e boca pequena. Se a nota não sair, sopre ainda mais leve.', '7 -8 8 -9 9'),
  holes('g3', 'Até o 10', 'Os furos 9 e 10 pedem um fio de ar. Na região aguda falta o Si: do -10 (Lá) vai direto ao 10 (Dó).', '7 -8 8 -9 9 -10 10'),
  piece(region('g4', 'Brilha, Brilha no agudo', [
    bar('7 7 9 9'), bar('-10 -10 9:2'), bar('-9 -9 8 8'), bar('-8 -8 7:2'),
  ])),
  free('parabens'),
  exam('canoa', 'time'), exam('grace', 'time'),
];

const LOW: CourseItem[] = [
  holes('g5', 'Descendo ao 3', 'Região grave: mais ar, devagar, com a boca relaxada. O 3 é o Sol abaixo do 4.', '4 3 4 -3 3 4'),
  holes('g6', 'Furos 1 e 2', 'Relaxe o queixo e deixe o ar vir da barriga. O 2 aspirado costuma custar a sair: isso é normal.', '1 -1 2 -1 1'),
  about('gt2'),
  holes('g7', 'O acorde de Dó, do 1 ao 4', 'Só soprando: Dó, Mi, Sol e Dó. No grave faltam o Fá e o Lá, que só saem com bend.', '1 2 3 4 3 2 1'),
  piece(region('g8', 'Maria e o Carneirinho no grave', [
    bar('2 -1 1 -1'), bar('2 2 2:2'), bar('-1 -1 -1:2'), bar('2 3 3:2'),
  ])),
  free('silencio'),
  free('ciranda'),
  holes('g9', 'A gaita toda, soprando', 'Do 1 ao 10 sem parar: a cada região, menos ar. São só três notas, Dó, Mi e Sol, que se repetem.', '1 2 3 4 5 6 7 8 9 10'),
  exam('ode', 'time'), exam('clementine', 'time'),
];

const SOUND: CourseItem[] = [
  about('st1'),
  skill('e1', 'Nota longa e firme', 'A base do som bonito: uma nota de 5 segundos, sem balançar. Ar pouco e constante.', () => holdSteady('4')),
  skill('e2', 'Nota longa aspirando', 'O mesmo, aspirando. Puxe o ar devagar, como se bebesse por um canudo largo.', () => holdSteady('-4')),
  skill('e3', 'Fraco e forte', 'A mesma nota, primeiro bem fraca e depois forte. A altura não muda, só a quantidade de ar.', () => softLoud('4')),
  about('st2'),
  skill('e5', 'Ligar as notas', 'O contrário: um ar só, e a gaita desliza. Não pode haver silêncio entre as notas.', () => legato(['4', '5', '6', '5', '4'])),
  free('largo'),
  skill('e6', 'Dois furos juntos', 'Agora é de propósito: abra um pouco a boca e sopre o 4 e o 5 ao mesmo tempo.', () => chord(['4', '5'])),
  skill('e7', 'Acorde de Dó', 'Três furos juntos, 4, 5 e 6, formam o acorde de Dó. Serve para acompanhar quem canta.', () => chord(['4', '5', '6'])),
  skill('e8', 'Acorde aspirado', 'Aspire 4, 5 e 6 juntos: é o acorde de Ré menor. Alternar os dois já soa como acompanhamento.', () => chord(['-4', '-5', '-6'])),
  about('st3'),
  skill('e9', 'Vibrato', 'Vibrato são ondas regulares no som. Segure a nota e faça o ar pulsar devagar, com a garganta ou abrindo e fechando a mão.', () => vibrato('-4')),
  exam('lullaby', 'time'), exam('luar', 'time'),
];

/** À parte: leva semanas, e nenhuma música depende dele. */
const BENDS: CourseItem[] = [
  about('bt1'),
  skill('e10', 'Primeiro bend: -4', 'Bend faz a nota descer sem trocar de furo. Aspire o 4 e mova a língua de "i" para "ô". Leva dias ou semanas: se cansar, pare e volte amanhã.', () => bend('-4')),
  skill('e11', 'Bend no -3', 'O -3 desce até três meios tons; aqui basta o primeiro. Controle é mais importante que força.', () => bend('-3')),
];

/** Escala de cinco notas: qualquer ordem soa bem. */
const PENTA = ['4', '-4', '5', '6', '-6', '7'];
/** Dó, Lá menor, Fá e Sol, uma oitava abaixo da gaita. */
const BACKING = [[48, 60, 64, 67], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]];

const EAR: CourseItem[] = [
  about('ot1'),
  skill('o1', 'Ache a nota: 4, 5 ou 6', 'O app toca uma nota escondida e você procura na gaita. Toque em "Ouvir" quantas vezes quiser.', () => findNote(['4', '5', '6'])),
  skill('o2', 'Ache a nota: do 4 ao 6', 'Agora entram também as aspiradas. Cante a nota antes de procurar: ajuda muito.', () => findNote(['4', '-4', '5', '-5', '6'])),
  about('ot3'),
  skill('o7', 'Qual foi o salto?', 'O app toca o 4 e mais uma nota; repita as duas. Pense no tamanho do salto: segunda, terça, quinta ou oitava?', () => echo(['-4', '5', '6', '7'], 2, 4, Math.random, '4')),
  skill('o3', 'Eco de 3 notas', 'Ouça a frase e repita. Só a primeira nota aparece; as outras surgem quando você acerta.', () => echo(['4', '-4', '5', '-5', '6'], 3)),
  skill('o4', 'Eco de 4 notas', 'Frases um pouco maiores, do 4 ao 7. Guarde o desenho: sobe, desce ou repete?', () => echo(['4', '-4', '5', '-5', '6', '-6', '-7', '7'], 4)),
  free('jacques'),
  about('ot2'),
  skill('o5', 'Crie sozinho', 'Com estas seis notas, nada soa errado. Invente uma melodia e termine no 4, que é a "casa".', () => improvise(PENTA, '4')),
  skill('o6', 'Crie com acompanhamento', 'Toque em "Ouvir" para a base começar e invente por cima. Com a base tocando, o app não confere nada. Depois, crie sem ela para concluir.', () => improvise(PENTA, '4', 16), BACKING),
  about('rt6'),
  exam('swing', 'time'), exam('boi', 'time'),
];

const READING: CourseItem[] = [
  about('pt1'),
  skill('p1', 'Do Dó ao Sol', 'A nota aparece sem o número. Dó no 3º espaço, Ré na 4ª linha, Mi no 4º espaço, Fá na 5ª linha e Sol logo acima da pauta.', () => readNotes(bar('4 -4 5 -5 6 -5 5 -4 4'))),
  skill('p2', 'Lá, Si e Dó agudo', 'Acima da pauta entram linhas curtas, só para aquela nota. O Lá fica na primeira, o Si logo acima dela e o Dó na segunda.', () => readNotes(bar('6 -6 -7 7 -7 -6 6'))),
  skill('p3', 'Saltos', 'Agora fora de ordem. Conte linhas e espaços a partir de uma nota que você já conhece.', () => readNotes(bar('4 5 6 4 -5 -4 7 6 5 4'))),
  about('pt2'),
  { kind: 'rhythm', id: 'p4', label: 'Ler o ritmo', text: 'Só o furo 4, com as figuras da partitura. Quem manda é o desenho: cheia, vazada, bandeirinha ou pausa.', seq: [],
    bars: written([bar('4 4 4:2'), bar('4 4 4:0.5 4:0.5 r'), bar('4:2 4 r'), bar('4:4')]) },
  about('pt3'),
  about('pt4'),
  skill('p5', 'Abaixo da pauta', 'O Sol do furo 3 fica na 2ª linha, e o Mi do 2, na 1ª. Para baixo, o Ré e o Dó do furo 1 usam o espaço e a linha curta.', () => readNotes(bar('4 3 2 -1 1 -1 2 3 4'))),
  skill('p6', 'Bem acima da pauta', 'Do 7 ao 9. Com tantas linhas curtas, conte de duas em duas.', () => readNotes(bar('7 -8 8 -9 9 -9 8 -8 7'))),
  about('pt5'),
  skill('p7', 'Que música é esta?', 'Leia do começo ao fim, sem os números. Você já conhece a melodia: veja se descobre qual é.', () => readNotes([...bar('5 5 -5 6'), ...bar('6 -5 5 -4'), ...bar('4 4 -4 5'), ...bar('5:1.5 -4:0.5 -4:2')], 'Era a Ode à Alegria, de Beethoven. Você leu uma música inteira!')),
  skill('p8', 'Treino rápido', 'Oito notas sorteadas, do 4 ao 7, diferentes a cada vez. Cinco minutos por dia valem mais que uma hora no domingo.', () => readRandom(['4', '-4', '5', '-5', '6', '-6', '-7', '7'], 8)),
];

/** Numera as lições na ordem do módulo; teoria e música não têm número. */
function numbered(items: CourseItem[]): CourseItem[] {
  let n = 0;
  return items.map((c) => (c.kind === 'theory' || c.kind === 'song' ? c : { ...c, label: `${++n} · ${c.label}` }));
}

export const MODULES: Module[] = [
  { id: 'lic', title: '1 · Primeiro som', items: FIRST },
  { id: 'rit', title: '2 · Pulso', items: PULSE },
  { id: 'esc', title: '3 · Escala e notas curtas', items: SCALE },
  { id: 'ent', title: '4 · Entrada e compasso de três', items: ENTRY },
  { id: 'gai', title: '5 · Agudos', items: HIGH },
  { id: 'gra', title: '6 · Graves', items: LOW },
  { id: 'som', title: '7 · Som e expressão', items: SOUND },
  { id: 'ouv', title: '8 · Ouvido e criação', items: EAR },
  // não são requisito: partitura é boa depois do módulo 3; bend, quando quiser
  { id: 'par', title: 'Extra · Ler partitura', items: READING },
  { id: 'ben', title: 'Extra · Bend', items: BENDS },
].map((m) => ({ ...m, items: numbered(m.items) }));
