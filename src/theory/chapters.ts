// Capítulos da aba Teoria: leitura curta, exemplo em som e exercício opcional.
import { bar, type SongNote } from '../lessons/course';

export interface ExampleNote {
  /** null = pausa. */
  midi: number | null;
  beats: number;
  /** 0 a 1 (padrão 0,3). */
  vol?: number;
  wave?: OscillatorType;
  /** Acorde de fundo, no lugar da nota. */
  chord?: number[];
}

export interface Example {
  label: string;
  notes: ExampleNote[];
  bpm?: number;
  /** Marca a batida junto. */
  click?: boolean;
  /** Som de corda, em vez de sopro. */
  guitar?: boolean;
}

export type Exercise =
  /** O app confere a sequência. */
  | { kind: 'seq'; task: string; seq: string[]; done: string }
  /** A mesma nota, fraca e depois forte. */
  | { kind: 'volume'; task: string; hole: string }
  /** A mesma nota, curta e depois longa. */
  | { kind: 'duration'; task: string; hole: string }
  /** Guiado pelo pulso; as notas são conferidas no tempo. */
  | { kind: 'pulse'; task: string; bars: SongNote[][] }
  /** Comparação de ouvido, sem conferência. */
  | { kind: 'ear'; task: string };

export interface Chapter {
  /** Número fixo, citado nas lições. */
  id: string;
  title: string;
  text: string;
  /** Como isso aparece em cada instrumento. */
  gaita?: string;
  violao?: string;
  /** Desenho que acompanha o texto. */
  art?: 'violao' | 'acorde' | 'gaita';
  examples: Example[];
  /** Exercício com a gaita. */
  exercise?: Exercise;
}

/** Notas seguidas, todas com a mesma duração. */
const run = (midis: number[], beats = 1): ExampleNote[] => midis.map((midi) => ({ midi, beats }));
const SCALE = [72, 74, 76, 77, 79, 81, 83, 84];

export type Area = 'comum' | 'gaita' | 'violao';

export const GROUPS: { title: string; area: Area; chapters: Chapter[] }[] = [
  {
    title: '1. O som',
    area: 'comum',
    chapters: [
      {
        id: '1.1', title: 'Grave e agudo',
        text: 'Altura é o quanto um som é grave (grosso) ou agudo (fino). Altura não é volume: um som agudo pode ser bem fraquinho.',
        gaita: 'Em geral, quanto maior o número do furo, mais agudo o som.',
        violao: 'A corda mais grossa é a mais grave. Na mesma corda, quanto maior o número da casa, mais agudo o som.',
        examples: [
          { label: 'Grave', notes: run([60], 2) },
          { label: 'Agudo', notes: run([84], 2) },
        ],
        exercise: { kind: 'seq', task: 'Toque 4, 6 e 7 e ouça o som ficar mais agudo.', seq: ['4', '6', '7'], done: 'Isso! Cada nota foi mais aguda que a anterior.' },
      },
      {
        id: '1.2', title: 'Volume',
        text: 'Volume é a força do som: fraco ou forte. A nota continua a mesma.',
        gaita: 'Só muda a quantidade de ar, e pouco ar já basta: forte não quer dizer soprar com toda a força.',
        violao: 'Só muda a força com que você puxa a corda. Puxar forte demais faz a corda bater no braço e zumbir.',
        examples: [
          { label: 'Fraco', notes: [{ midi: 72, beats: 2, vol: 0.07 }] },
          { label: 'Forte', notes: [{ midi: 72, beats: 2, vol: 0.45 }] },
        ],
        exercise: { kind: 'volume', task: 'Toque o 4 bem fraco, pare, e toque o 4 mais forte.', hole: '4' },
      },
      {
        id: '1.3', title: 'Timbre',
        text: 'Timbre é a "cor" do som. É ele que deixa você reconhecer a gaita, o violão ou uma voz, mesmo quando fazem a mesma nota.',
        gaita: 'As mãos e a boca mudam o timbre.',
        violao: 'Puxar a corda perto da boca dá um som doce; perto do cavalete, mais brilhante.',
        examples: [
          { label: 'Som liso', notes: [{ midi: 72, beats: 2, wave: 'sine' }] },
          { label: 'Som áspero', notes: [{ midi: 72, beats: 2, wave: 'sawtooth', vol: 0.15 }] },
        ],
        exercise: { kind: 'ear', task: 'Segure o 4 e abra e feche a mão em concha atrás da gaita. A nota é a mesma; ouça a cor mudar.' },
      },
      {
        id: '1.4', title: 'Duração',
        text: 'Duração é quanto tempo a nota soa. Ela se conta em batidas: no compasso mais comum, a semínima vale 1, a mínima vale 2 e a semibreve vale 4.',
        gaita: 'A nota dura enquanto houver ar.',
        violao: 'A corda vai sumindo sozinha. Para a nota durar, mantenha o dedo apertado.',
        examples: [
          { label: '1 batida', notes: run([72], 1) },
          { label: '2 batidas', notes: run([72], 2) },
          { label: '4 batidas', notes: run([72], 4) },
        ],
        exercise: { kind: 'duration', task: 'Toque o 4 bem curto, pare, e segure o 4 por uns 3 segundos.', hole: '4' },
      },
    ],
  },
  {
    title: '2. As notas',
    area: 'comum',
    chapters: [
      {
        id: '2.1', title: 'Por que há mais de um Dó?',
        text: 'Os nomes são só sete: Dó, Ré, Mi, Fá, Sol, Lá e Si. Depois do Si, eles recomeçam, mais agudos. De um Dó ao próximo há uma oitava.',
        gaita: 'O Dó está no 1, 4, 7 e 10 soprados. Já o -2 e o 3 são o mesmo Sol, na mesma altura.',
        violao: 'A 6ª e a 1ª cordas soltas são Mi, com duas oitavas de distância.',
        examples: [
          { label: 'Os 4 Dós', notes: run([60, 72, 84, 96]) },
          { label: 'Do Dó ao Dó', notes: run(SCALE, 0.5) },
        ],
        exercise: { kind: 'seq', task: 'Toque o 4 e o 7: dois Dós, a uma oitava de distância.', seq: ['4', '7'], done: 'Isso! O mesmo nome, um mais grave e outro mais agudo.' },
      },
      {
        id: '2.2', title: 'Semitom',
        text: 'Semitom é a menor distância entre duas notas na nossa música. Entre Mi e Fá e entre Si e Dó há só um semitom: são notas "vizinhas de porta".',
        gaita: 'Do 5 soprado ao 5 aspirado há um semitom.',
        violao: 'Uma casa é um semitom.',
        examples: [
          { label: 'Mi → Fá', notes: run([76, 77]) },
          { label: 'Si → Dó', notes: run([83, 84]) },
        ],
        exercise: { kind: 'seq', task: 'Toque 5 e -5; depois, -7 e 7. Ouça como são próximas.', seq: ['5', '-5', '-7', '7'], done: 'Isso! Você tocou dois semitons: Mi-Fá e Si-Dó.' },
      },
      {
        id: '2.3', title: 'Tom',
        text: 'Tom é a distância de dois semitons. De Dó a Ré há um tom, porque existe uma nota no meio: o Dó# (Dó sustenido).',
        gaita: 'Do 4 soprado ao 4 aspirado há um tom.',
        violao: 'Um tom são duas casas na mesma corda.',
        examples: [
          { label: 'Tom: Dó → Ré', notes: run([72, 74]) },
          { label: 'Semitom: Mi → Fá', notes: run([76, 77]) },
        ],
        exercise: { kind: 'seq', task: 'Toque 4, -4 e 5: de uma nota à outra, sempre um tom.', seq: ['4', '-4', '5'], done: 'Isso! Dó-Ré e Ré-Mi: dois tons.' },
      },
      {
        id: '2.4', title: 'Tonalidade: o outro "tom"',
        text: 'A palavra "tom" tem outro sentido: tonalidade, a nota que é a "casa" da música. Uma música em Dó costuma descansar no Dó. Parar em outra nota pode dar a sensação de que falta algo.',
        gaita: 'Sua gaita é em Dó, então muitas melodias descansam no 4 ou no 7.',
        violao: 'O último acorde da música quase sempre dá nome ao tom.',
        examples: [
          { label: 'Fica no ar', notes: run([72, 76, 79, 76, 74]) },
          { label: 'Chega em casa', notes: run([72, 76, 79, 76, 74, 72]) },
        ],
        exercise: { kind: 'seq', task: 'Toque 5 e -4 e sinta que falta algo. Termine no 4.', seq: ['5', '-4', '4'], done: 'Isso! No 4, a música chega em casa.' },
      },
      {
        id: '2.5', title: 'Escala de Dó',
        text: 'Escala é uma fila de notas em ordem. A escala maior segue sempre estes passos: tom, tom, semitom, tom, tom, tom, semitom.',
        gaita: 'Do 4 ao 7, a gaita traz essa escala pronta.',
        violao: 'Ela está na última parte do módulo Notas soltas: da 5ª corda, casa 3, à 2ª corda, casa 1.',
        examples: [{ label: 'Ouvir a escala', notes: run(SCALE), bpm: 80 }],
        exercise: { kind: 'seq', task: 'Toque a escala. Atenção ao -6 → -7: são duas aspiradas seguidas.', seq: ['4', '-4', '5', '-5', '6', '-6', '-7', '7'], done: 'Isso! Você tocou a escala de Dó maior completa.' },
      },
      {
        id: '2.6', title: 'Intervalos',
        text: 'Intervalo é a distância entre duas notas. Para dar o nome, conte as duas pontas: de Dó a Mi são três nomes (Dó, Ré, Mi), uma terça. Os que você mais vai encontrar são segunda, terça, quarta, quinta e oitava.',
        gaita: 'A partir do 4: -4 é a segunda, 5 a terça, -5 a quarta, 6 a quinta e 7 a oitava.',
        violao: 'Na mesma casa, de uma corda para a vizinha mais fina há uma quarta. A exceção é da 3ª para a 2ª corda: uma terça.',
        examples: [
          { label: 'Segunda', notes: run([72, 74]) },
          { label: 'Terça', notes: run([72, 76]) },
          { label: 'Quarta', notes: run([72, 77]) },
          { label: 'Quinta', notes: run([72, 79]) },
          { label: 'Oitava', notes: run([72, 84]) },
        ],
        exercise: { kind: 'seq', task: 'Toque uma terça, uma quinta e uma oitava, sempre saindo do 4.', seq: ['4', '5', '4', '6', '4', '7'], done: 'Isso! Quanto maior o intervalo, maior o salto no ouvido.' },
      },
    ],
  },
  {
    title: '3. O ritmo',
    area: 'comum',
    chapters: [
      {
        id: '3.1', title: 'Pulso e andamento',
        text: 'Pulso é a batida regular que faz você bater o pé. Andamento é a velocidade do pulso, medida em batidas por minuto (bpm): 60 bpm é uma batida por segundo.',
        examples: [
          { label: 'Lento (60)', notes: run([72, 72, 72, 72]), bpm: 60, click: true },
          { label: 'Rápido (110)', notes: run([72, 72, 72, 72]), bpm: 110, click: true },
        ],
        exercise: { kind: 'pulse', task: 'Espere a contagem e toque o 4 uma vez por batida.', bars: [bar('4 4 4 4'), bar('4 4 4 4')] },
      },
      {
        id: '3.2', title: 'Compasso',
        text: 'Compasso é um grupo de batidas. O mais comum tem quatro: 1, 2, 3, 4. A primeira costuma ser um pouco mais forte.',
        gaita: 'Nas canções do app, as barras separam os compassos.',
        violao: 'No tempo 1 costuma entrar o baixo, com o polegar.',
        examples: [
          { label: 'Dois compassos', click: true, notes: [72, 72, 72, 72, 79, 79, 79, 79].map((midi, i) => ({ midi, beats: 1, vol: i % 4 ? 0.2 : 0.45 })) },
        ],
        exercise: { kind: 'pulse', task: 'Um compasso no 4 e outro no 6. Toque o 1 com um pouco mais de ar.', bars: [bar('4 4 4 4'), bar('6 6 6 6')] },
      },
      {
        id: '3.3', title: 'Colcheia',
        text: 'Colcheia é a nota de meia batida, no compasso mais comum. Cabem duas em cada batida; para contar, diga "1 e 2 e 3 e 4 e".',
        gaita: 'Separe as notas com a língua, como em "tá-tá".',
        violao: 'Na batida, a mão desce no número e sobe no "e". Nas notas soltas, alterne o indicador e o médio.',
        examples: [{ label: 'Tá, tá, tá-tá, tá', click: true, notes: [1, 1, 0.5, 0.5, 1].map((beats) => ({ midi: 72, beats })) }],
        exercise: { kind: 'pulse', task: 'Toque: tá, tá, tá-tá, tá. As duas do meio são colcheias.', bars: [bar('4 4 4:0.5 4:0.5 4'), bar('4 4 4:0.5 4:0.5 4')] },
      },
      {
        id: '3.4', title: 'Pausa',
        text: 'Pausa é o silêncio que faz parte da música. Ela também tem duração e deve ser contada.',
        gaita: 'É uma boa hora para acertar a respiração.',
        violao: 'Encoste a mão nas cordas para o som parar na hora certa.',
        examples: [
          { label: 'Três notas e uma pausa', click: true, notes: [72, 72, 72, null, 72, 72, 72, null].map((midi) => ({ midi, beats: 1 })) },
        ],
        exercise: { kind: 'pulse', task: 'Toque o 4 três vezes e fique em silêncio na quarta batida.', bars: [1, 2].map(() => [...bar('4 4 4'), { hole: '', beats: 1 }]) },
      },
      {
        id: '3.5', title: 'Nota pontuada',
        text: 'O ponto ao lado da nota aumenta a duração pela metade: 1 batida vira 1 e meia, e 2 viram 3. Depois da nota de 1 e meia costuma vir uma colcheia, que completa as duas batidas.',
        examples: [{ label: 'Tááá-a, tá, tá, tá', click: true, notes: [1.5, 0.5, 1, 1].map((beats) => ({ midi: 72, beats })) }],
        exercise: { kind: 'pulse', task: 'Segure a primeira até passar do 2; a curta entra no "e".', bars: [bar('4:1.5 4:0.5 4 4'), bar('4:1.5 4:0.5 4 4')] },
      },
      {
        id: '3.6', title: 'Antes do tempo 1',
        text: 'Algumas músicas começam antes do primeiro 1, com uma ou mais notas de entrada. O nome disso é anacruse. O primeiro compasso fica incompleto, e o último costuma devolver o que faltou.',
        examples: [{ label: 'Uma nota de entrada', click: false, notes: [{ midi: 72, beats: 1 }, ...run([76, 76, 76, 76]), { midi: 72, beats: 3 }] }],
        exercise: { kind: 'pulse', task: 'A primeira nota entra no 4 da contagem.', bars: [bar('4'), bar('5 5 5 5'), bar('4:3')] },
      },
      {
        id: '3.7', title: 'Fora da batida',
        text: 'Síncope é a nota que entra entre duas batidas e continua soando por cima da seguinte. Ela dá o balanço do samba e de muitas cantigas brasileiras. O pé marca a batida; a nota passa por cima.',
        examples: [{ label: 'Tá, tááá, tá', click: true, notes: [0.5, 1, 0.5, 2].map((beats) => ({ midi: 72, beats })) }],
        exercise: { kind: 'pulse', task: 'Bata o pé na batida e toque: curta, longa, curta, longa.', bars: [bar('4:0.5 4 4:0.5 4:2'), bar('4:0.5 4 4:0.5 4:2')] },
      },
    ],
  },
  {
    title: '4. Acordes e músicas',
    area: 'comum',
    chapters: [
      {
        id: '4.1', title: 'O que é um acorde',
        text: 'Acorde são três ou mais notas diferentes soando juntas. O acorde de Dó, por exemplo, junta Dó, Mi e Sol.',
        gaita: 'Sopre o 4, o 5 e o 6 ao mesmo tempo: sai o acorde de Dó.',
        violao: 'Uma mão prende as notas e a outra toca as cordas. Algumas notas se repetem, mais graves ou mais agudas.',
        examples: [{ label: 'Uma por uma', notes: run([60, 64, 67]) }, { label: 'Juntas', bpm: 75, notes: [{ midi: null, beats: 2, chord: [60, 64, 67] }] }],
        exercise: { kind: 'ear', task: 'Sopre só o 4; depois, abra um pouco a boca e sopre 4, 5 e 6 juntos. Ouça a diferença.' },
      },
      {
        id: '4.2', title: 'Maior e menor',
        text: 'A nota do meio do acorde é a terça. A quatro semitons da primeira nota, o acorde é maior e costuma soar mais claro. A três, é menor e costuma soar mais triste.',
        gaita: 'Soprando 4, 5 e 6 sai Dó maior. Aspirando os mesmos furos, Ré menor.',
        violao: 'De E (Mi maior) para Em (Mi menor) muda uma nota só: basta soltar o dedo da 3ª corda.',
        examples: [{ label: 'Dó maior', bpm: 75, notes: [{ midi: null, beats: 2, chord: [60, 64, 67] }] }, { label: 'Dó menor', bpm: 75, notes: [{ midi: null, beats: 2, chord: [60, 63, 67] }] }],
        exercise: { kind: 'ear', task: 'Sopre 4, 5 e 6 juntos; depois, aspire os mesmos furos. Qual soa mais triste?' },
      },
      {
        id: '4.3', title: 'Arpejo',
        text: 'Arpejo é o acorde com uma nota de cada vez. Serve para acompanhar com delicadeza e aparece dentro de muitas melodias.',
        gaita: 'Toque 4, 5, 6 e 7 soprados: é o arpejo de Dó.',
        violao: 'É a base do dedilhado: a mão esquerda segura o acorde e a direita toca corda por corda.',
        examples: [{ label: 'Acorde de Dó, nota a nota', notes: run([60, 64, 67, 72, 67, 64, 60], 0.5) }],
        exercise: { kind: 'seq', task: 'Toque 4, 5, 6 e 7, sempre soprando.', seq: ['4', '5', '6', '7'], done: 'Isso! Você tocou o arpejo de Dó.' },
      },
      {
        id: '4.4', title: 'Acordes que combinam',
        text: 'Em cada tom, três acordes aparecem mais: os que nascem da 1ª, da 4ª e da 5ª notas da escala. No tom de Dó, são Dó, Fá e Sol. Muita música usa só esses três.',
        gaita: 'Soprar dá o acorde de Dó. Aspirar do 1 ao 4 dá o de Sol.',
        violao: 'No tom de Sol: G, C e D. No tom de Lá: A, D e E.',
        examples: [{ label: 'Dó, Fá, Sol, Dó', bpm: 75, notes: [{ midi: null, beats: 2, chord: [60, 64, 67] }, { midi: null, beats: 2, chord: [60, 65, 69] }, { midi: null, beats: 2, chord: [59, 62, 67] }, { midi: null, beats: 2, chord: [60, 64, 67] }] }],
        exercise: { kind: 'ear', task: 'Ouça o exemplo e sinta a volta para casa no último acorde.' },
      },
      {
        id: '4.5', title: 'Partes de uma música',
        text: 'Introdução é o começo, quase sempre sem voz. Estrofe é a parte que conta a história, com letra que muda. Refrão é a parte que volta igual e que todo mundo canta.',
        gaita: 'Estude por partes: cada frase sozinha e só depois as emendas.',
        violao: 'Marque na cifra onde começa cada parte e treine primeiro a troca mais difícil.',
        examples: [],
        exercise: { kind: 'ear', task: 'Escolha uma música de que você gosta e conte quantas vezes o refrão aparece.' },
      },
      {
        id: '4.6', title: 'Campo harmônico',
        text: 'É a família de acordes feita só com as notas da escala: em cada nota nasce um. No tom de Dó: Dó, Ré menor, Mi menor, Fá, Sol, Lá menor e Si diminuto. A ordem nunca muda: maior, menor, menor, maior, maior, menor, diminuto.',
        gaita: 'Soprar dá Dó. Aspirar do 1 ao 4 dá Sol. Aspirar 4, 5 e 6 dá Ré menor. Fá, Mi menor e Lá menor não saem inteiros.',
        violao: 'No tom de Dó: C, Dm, Em, F, G e Am. No de Sol: G, Am, Bm, C, D e Em. Se a cifra usa vários da mesma família, o tom deve ser aquele. O diminuto quase não aparece.',
        examples: [{ label: 'A família de Dó', bpm: 90, notes: [{ midi: null, beats: 2, chord: [60, 64, 67] }, { midi: null, beats: 2, chord: [62, 65, 69] }, { midi: null, beats: 2, chord: [64, 67, 71] }, { midi: null, beats: 2, chord: [65, 69, 72] }, { midi: null, beats: 2, chord: [67, 71, 74] }, { midi: null, beats: 2, chord: [69, 72, 76] }, { midi: null, beats: 2, chord: [71, 74, 77] }, { midi: null, beats: 2, chord: [72, 76, 79] }] }],
        exercise: { kind: 'ear', task: 'Ouça o exemplo e diga em voz alta, em cada acorde: maior, menor, menor, maior, maior, menor, diminuto.' },
      },
      {
        id: '4.7', title: 'Gaita e violão juntos',
        text: 'Os dois combinam quando estão no mesmo tom. Com a sua gaita em Dó, o violão acompanha em Dó, e a base é C, F e G. Combine antes a velocidade e quem faz a contagem.',
        gaita: 'Quem toca a melodia manda no tempo. No acompanhamento, sopre de leve quando o violão estiver em C.',
        violao: 'Para fugir do F, use o capotraste: cifra em A com ele na casa 3, ou cifra em G com ele na casa 5. As duas soam em Dó.',
        examples: [{ label: 'C, F, G, C no violão', guitar: true, bpm: 75, notes: [{ midi: null, beats: 2, chord: [48, 52, 55, 60, 64] }, { midi: null, beats: 2, chord: [53, 57, 60, 65] }, { midi: null, beats: 2, chord: [43, 47, 50, 55, 59, 67] }, { midi: null, beats: 2, chord: [48, 52, 55, 60, 64] }] }],
        exercise: { kind: 'ear', task: 'Grave o violão tocando só C por um minuto. Depois, toque por cima 4, 5, 6 e 7 soprados: todos fazem parte do acorde.' },
      },
    ],
  },
  {
    title: 'Só violão',
    area: 'violao',
    chapters: [
      {
        id: 'V.1', title: 'Partes do violão',
        text: 'Toque numa parte do desenho, ou no nome dela, para ver para que serve.',
        art: 'violao',
        examples: [],
      },
      {
        id: 'V.2', title: 'Cifra e desenho do acorde',
        text: 'Cifra é o nome do acorde em letras: A é Lá, B é Si, C é Dó, D é Ré, E é Mi, F é Fá e G é Sol. Um "m" depois quer dizer menor, e o 7 pede mais uma nota.',
        violao: 'No desenho, o braço está em pé: a 6ª corda fica à esquerda. A bolinha traz o número do dedo, o X é corda que não se toca e o O é corda solta.',
        art: 'acorde',
        examples: [{ label: 'Em', guitar: true, bpm: 75, notes: [{ midi: null, beats: 2, chord: [40, 47, 52, 55, 59, 64] }] }, { label: 'E', guitar: true, bpm: 75, notes: [{ midi: null, beats: 2, chord: [40, 47, 52, 56, 59, 64] }] }],
      },
      {
        id: 'V.3', title: 'Os dedos p, i, m, a',
        text: 'Na mão que toca as cordas, p é o polegar, i o indicador, m o médio e a o anelar. O mínimo quase não se usa.',
        violao: 'O polegar cuida das cordas 6, 5 e 4. Os outros, em geral: i na 3ª, m na 2ª e a na 1ª. Deixe a mão parada e mexa só os dedos.',
        examples: [{ label: 'p, i, m, a', guitar: true, notes: run([40, 55, 59, 64], 0.5) }],
      },
      {
        id: 'V.4', title: 'A batida',
        text: 'Bater é passar a mão por várias cordas de uma vez. A mão sobe e desce sem parar, como um pêndulo, mesmo quando não encosta nas cordas.',
        violao: 'A seta ↓ é para baixo, rumo ao chão; a ↑ é para cima. Solte o punho: o movimento não vem do braço todo.',
        examples: [{ label: 'Quatro para baixo', guitar: true, bpm: 75, notes: [{ midi: null, beats: 2, chord: [40, 47, 52, 55, 59, 64] }, { midi: null, beats: 2, chord: [40, 47, 52, 55, 59, 64] }] }],
      },
      {
        id: 'V.5', title: 'A pestana',
        text: 'Pestana é apertar várias cordas com o indicador deitado. É difícil para todo mundo no começo, e não é só questão de força.',
        violao: 'Use a lateral do dedo, bem perto do traste, com o polegar atrás do braço. Comece pela casa 5, onde as cordas cedem mais. Doeu a mão ou o punho, pare.',
        examples: [],
      },
    ],
  },
  {
    title: 'Só gaita',
    area: 'gaita',
    chapters: [
      {
        id: 'G.1', title: 'Partes da gaita',
        art: 'gaita',
        text: 'No meio fica o pente, com os dez furos. Em cima e embaixo dele estão as placas com as palhetas, lâminas de metal que vibram com o ar. As tampas protegem as palhetas e projetam o som.',
        gaita: 'Guarde a gaita seca: bata de leve com os furos para baixo depois de tocar.',
        examples: [],
        exercise: { kind: 'ear', task: 'Olhe a sua gaita e ache o pente, as tampas e o número de cada furo.' },
      },
      {
        id: 'G.2', title: 'Soprar e aspirar',
        text: 'Cada furo tem duas palhetas: uma vibra quando você sopra e a outra quando aspira. Por isso, cada furo dá duas notas.',
        gaita: 'Sopre e aspire com a garganta aberta, sem sugar. Em caso de tontura, pare e respire normalmente.',
        examples: [{ label: '4 e -4', notes: run([72, 74]) }],
        exercise: { kind: 'seq', task: 'Toque 4 e -4 duas vezes, sem tirar a boca.', seq: ['4', '-4', '4', '-4'], done: 'Isso! Um furo, duas notas.' },
      },
      {
        id: 'G.3', title: 'As três regiões',
        text: 'Do 1 ao 3 é a região grave; do 4 ao 7, a média; do 8 ao 10, a aguda. Só a média tem a escala completa.',
        gaita: 'No grave, relaxe o queixo. No agudo, use um fio de ar. Do 7 em diante, aspirar dá uma nota mais grave que soprar no mesmo furo.',
        examples: [{ label: 'Grave, média, aguda', notes: run([60, 72, 84, 96]) }],
        exercise: { kind: 'seq', task: 'Toque 4, 6 e 7, sempre com pouco ar.', seq: ['4', '6', '7'], done: 'Isso! Essa é a região média.' },
      },
      {
        id: 'G.4', title: 'Como o bend funciona',
        text: 'Bend é fazer a nota descer sem trocar de furo. A língua muda o espaço dentro da boca, e as duas palhetas do furo passam a vibrar de outro jeito.',
        gaita: 'Comece no -4: passe a língua de "i" para "ô", sem puxar mais forte. Leva dias ou semanas.',
        examples: [],
        exercise: { kind: 'ear', task: 'Sem a gaita, sussurre "iiii-ôôô" e sinta a língua recuar. É esse o movimento.' },
      },
      {
        id: 'G.5', title: 'Segunda posição',
        text: 'Posição é o tom em que você toca numa mesma gaita. Na primeira, a casa é o Dó, no 4 soprado. Na segunda, a casa é o Sol, no 2 aspirado: a gaita em Dó passa a tocar em Sol. É a posição preferida no blues.',
        gaita: 'As notas principais são aspiradas, e muitas aceitam bend. No lugar do Fá#, a gaita tem o Fá, que dá o sabor de blues. Deixe para depois do módulo Graves.',
        examples: [
          { label: 'Casa em Dó', notes: run([72, 76, 79, 76, 72]) },
          { label: 'Casa em Sol', notes: run([67, 71, 74, 77, 74, 71, 67]) },
        ],
        exercise: { kind: 'ear', task: 'Ouça os dois exemplos e cante a última nota de cada um: é a casa. Quando o -2 já sair limpo, toque -2, -3, -4, -3 e -2.' },
      },
    ],
  },
];

/** Todos os capítulos, na ordem da lista. */
export const CHAPTERS: Chapter[] = GROUPS.flatMap((g) => g.chapters);

/** Habilidade de cada lição e o capítulo que a explica. */
export const LESSON_NOTES: Record<string, { skill: string; chapter: string }> = {
  l1: { skill: 'trocar sopro e aspiração no mesmo furo. De 4 a -4 há um tom.', chapter: '2.3' },
  l2: { skill: 'andar um furo alternando o ar. De 5 a -5 há só um semitom.', chapter: '2.2' },
  l3: { skill: 'subir e descer sem parar, do grave ao agudo e de volta.', chapter: '1.1' },
  r1: { skill: 'dar a mesma duração a todas as notas.', chapter: '3.2' },
  r4: { skill: 'contar o silêncio sem perder a batida.', chapter: '3.4' },
  r5: { skill: 'encaixar duas notas numa batida.', chapter: '3.3' },
  r6: { skill: 'segurar a nota além da batida e soltar a curta na hora.', chapter: '3.5' },
  l4: { skill: 'tocar a escala inteira, com duas aspiradas seguidas (-6 e -7).', chapter: '2.5' },
};
