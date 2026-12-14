// Teoria dos módulos: cada tema vem logo antes do exercício que o usa. Ouve-se primeiro, depois se toca.
import { bar, type SongNote, type Theory } from './course';

const listen = (text: string, bars: SongNote[][], meter?: number) => ({ text, cue: 'Ouça e conte junto, em voz alta.', countIn: false, melody: true, bars, meter });
const play = (text: string, bars: SongNote[][], meter?: number) => ({ text, cue: 'Toque junto com a batida!', countIn: true, bars, meter });
/** Notas desenhadas como na partitura, sem o número do furo. */
export const written = (bars: SongNote[][]): SongNote[][] => bars.map((b) => b.map((n) => ({ ...n, written: true })));
const twice = (b: string): SongNote[][] => [bar(b), bar(b)];

export const RHYTHM_THEORY: Theory[] = [
  { id: 'rt1', title: 'Compasso e duração', seq: [], done: 'Agora você já sabe contar um compasso!',
    text: 'As batidas andam em grupos iguais, os compassos. Em quase todas as músicas daqui são 4 batidas: conte 1, 2, 3, 4 e volte ao 1. A barrinha atrás da nota mostra quantas batidas ela dura. Na partitura, a nota de 1 batida é a semínima, a de 2 é a mínima e a de 4 é a semibreve.',
    practice: [
      listen('Passo 1 de 3: ouça um compasso de notas de 1 batida, um de 2 e um de 4.', [bar('4 4 4 4'), bar('4:2 4:2'), bar('4:4')]),
      play('Passo 2 de 3: agora toque o mesmo, contando por dentro.', [bar('4 4 4 4'), bar('4:2 4:2'), bar('4:4')]),
      play('Passo 3 de 3: compasso de 3, como na valsa. Conte 1, 2, 3.', [bar('4 5 5'), bar('4 5 5'), bar('4:3')], 3),
    ] },
  { id: 'rt2', title: 'Pausa', seq: [], done: 'Isso! O silêncio também tem hora certa.',
    text: 'Pausa é silêncio com duração: o ar para, a contagem não. Ela faz parte da música tanto quanto as notas. Aproveite para respirar.',
    practice: [
      listen('Passo 1 de 2: ouça três notas e uma pausa. Conte o 4 mesmo sem som.', twice('4 4 4 r')),
      play('Passo 2 de 2: agora toque. No 4, fique em silêncio.', twice('4 4 4 r')),
    ] },
  { id: 'rt5', title: 'Meia batida', seq: [], done: 'Isso! Agora as notas curtas têm lugar certo.',
    text: 'A colcheia dura meia batida, e cabem duas em cada uma. Para contar, diga "1 e 2 e 3 e 4 e": o número cai na batida, e o "e" fica bem no meio.',
    practice: [
      listen('Passo 1 de 2: ouça as duas meias batidas no 3: "1, 2, 3 e, 4".', twice('4 4 4:0.5 4:0.5 4')),
      play('Passo 2 de 2: toque as curtas junto com uma pausa.', twice('4 4:0.5 4:0.5 4 r')),
    ] },
  { id: 'rt3', title: 'Nota pontuada', seq: [], done: 'Muito bem! Esse é o balanço de muitas canções.',
    text: 'Um ponto ao lado da nota aumenta a duração pela metade. A nota de 1 batida com ponto dura 1 e meia. Quase sempre vem depois uma de meia batida, para completar 2. Conte "1 e 2 e": segure até o 2, e a curtinha entra no "e".',
    practice: [
      listen('Passo 1 de 2: ouça. A nota longa passa do 2, e a curta entra logo depois.', twice('4:1.5 4:0.5 4 4')),
      play('Passo 2 de 2: toque "tááá-a, tá, tá, tá".', twice('4:1.5 4:0.5 4 4')),
    ] },
  { id: 'rt4', title: 'Antes do 1 e fora da batida', seq: [], done: 'Ótimo! Agora você reconhece esses dois jeitos nas músicas.',
    text: 'Nem toda música começa no 1. Às vezes uma ou duas notas entram antes, como em "Cai, Cai, Balão": a contagem já considera isso. E uma nota pode entrar no "e", entre duas batidas, e durar por cima da próxima. Esse balanço se chama síncope e aparece muito na música brasileira.',
    practice: [
      { ...listen('Passo 1 de 4: depois da contagem, ouça uma nota no 4, antes de o compasso começar.', [bar('4'), bar('5 5 5 5'), bar('4:3')]), countIn: true },
      play('Passo 2 de 4: toque. A primeira nota entra no 4 da contagem.', [bar('4'), bar('5 5 5 5'), bar('4:3')]),
      listen('Passo 3 de 4: ouça a síncope: curta, longa, curta. "Tá, tááá, tá".', twice('4:0.5 4 4:0.5 4:2')),
      play('Passo 4 de 4: bata o pé na batida e toque a síncope por cima.', twice('4:0.5 4 4:0.5 4:2')),
    ] },
];

const example = (id: string, title: string, seq: string, text: string): Theory => ({ id, title, text, seq: seq.split(' ') });

export const WHOLE_THEORY: Theory[] = [
  example('gt1', 'As três regiões', '3 4 6 7', 'A gaita tem três regiões: grave (1 a 3), média (4 a 7) e aguda (8 a 10). Cada uma pede um ar diferente: solto no grave, leve no agudo. Toque estes quatro furos sem mudar a força e veja qual reclama.'),
  example('gt2', 'As notas que faltam', '4 5 6 7', 'Só a região média tem as sete notas. No grave faltam o Fá e o Lá; no agudo, o Si. Não é defeito: a gaita foi pensada para soprar acordes inteiros. Por isso, muitas músicas moram entre o 4 e o 7.'),
];

export const SOUND_THEORY: Theory[] = [
  example('st1', 'De onde vem o som bonito', '4 -4 5 -5', 'O ar vem da barriga, não das bochechas. Garganta aberta, ombros soltos e os lábios úmidos por dentro da gaita, não só encostados. Se a nota sai presa, é quase sempre força demais.'),
  example('st2', 'Separar e ligar', '5 5 4', 'Há dois jeitos de ir de uma nota a outra. Separando, a língua corta o ar, como em "tá, tá". Ligando, o ar não para e só a gaita anda. A mesma melodia muda de jeito conforme a escolha.'),
  example('st3', 'Vibrato e bend', '-4 4 -4', 'O vibrato balança o som em torno da nota. O bend faz a nota descer e ficar mais grave. Os dois nascem dentro da boca e da garganta, não na força do ar. Vá devagar: cinco minutos por dia bastam.'),
];

export const EAR_THEORY: Theory[] = [
  example('ot1', 'Como treinar o ouvido', '4 5 6', 'Primeiro escute inteiro, sem tocar. Depois cante, mesmo baixinho. Só então procure na gaita. Para achar a nota, pergunte uma coisa só: é mais grave ou mais aguda do que a que acabei de tocar?'),
  example('ot2', 'Cinco notas que combinam', '4 -4 5 6 -6 7', 'Dó, Ré, Mi, Sol e Lá formam a escala pentatônica: sem o Fá e o Si, quase nada soa errado. Com ela se cria de ouvido. Repita uma ideia curta, mude só o final e descanse no Dó.'),
];

export const READ_THEORY: Theory[] = [
  example('pt1', 'Linhas, espaços e clave', '3 4', 'A pauta tem cinco linhas e quatro espaços, contados de baixo para cima. Quanto mais alta a nota, mais aguda. A clave de Sol se enrola na 2ª linha: ali fica o Sol do furo 3. O Dó do furo 4 fica no 3º espaço.'),
  { id: 'pt2', title: 'As figuras das notas', seq: [], done: 'Agora você já reconhece as figuras!',
    text: 'O desenho da nota diz quanto ela dura. Cheia com haste: semínima, 1 batida. Vazada com haste: mínima, 2. Vazada sem haste: semibreve, 4. Cheia com bandeirinha: colcheia, meia batida. Cada pausa também tem o seu desenho.',
    practice: [
      listen('Passo 1 de 3: ouça quatro semínimas, duas mínimas e uma semibreve. Observe os desenhos.', written([bar('4 4 4 4'), bar('4:2 4:2'), bar('4:4')])),
      listen('Passo 2 de 3: ouça as colcheias no 3 e a pausa de 1 batida no 4.', written(twice('4 4 4:0.5 4:0.5 r'))),
      play('Passo 3 de 3: toque, lendo as figuras. Só o furo 4.', written([bar('4 4 4:2'), bar('4 4 4:0.5 4:0.5 r'), bar('4:4')])),
    ] },
  { id: 'pt3', title: 'Compasso e barras', seq: [], done: 'Isso! Agora os números do começo já dizem algo.',
    text: 'As barras verticais separam os compassos. No começo da partitura há dois números: o de cima diz quantas batidas cabem em cada compasso. Em 4/4 cabem 4; em 3/4, 3. O de baixo diz qual figura vale uma batida: o 4 é a semínima.',
    practice: [
      listen('Passo 1 de 2: ouça dois compassos de 3/4 e conte 1, 2, 3.', written([bar('4 5 5'), bar('4 5 5'), bar('4:3')]), 3),
      play('Passo 2 de 2: toque em 3/4. O 4 fica no 3º espaço, e o 5, no 4º.', written([bar('4 5 5'), bar('4 5 5'), bar('4:3')]), 3),
    ] },
  { id: 'pt4', title: 'Ponto, ligadura e repetição', seq: [], done: 'Muito bem! Com isso você lê quase toda partitura simples.',
    text: 'Um ponto ao lado da nota soma metade da duração dela. A ligadura, uma linha curva entre duas notas iguais, junta as duas numa só. Dois pontinhos junto de uma barra dupla mandam repetir o trecho.',
    practice: [
      listen('Passo 1 de 2: ouça a semínima pontuada, de 1 batida e meia, e a colcheia.', written(twice('4:1.5 4:0.5 4:2'))),
      play('Passo 2 de 2: toque, contando "1 e 2 e".', written(twice('4:1.5 4:0.5 4:2'))),
    ] },
  example('pt5', 'Sustenido e bemol', '5 -5 -7 7', 'O sustenido (#) sobe a nota um semitom, e o bemol (♭) desce. A gaita em Dó não tem essas notas prontas: algumas só saem com bend. Antes de tirar uma música, olhe o começo da pauta: sem # nem ♭ ao lado da clave, a chance é boa.'),
];

export const MODULE_THEORY: Theory[] = [...RHYTHM_THEORY, ...WHOLE_THEORY, ...SOUND_THEORY, ...EAR_THEORY, ...READ_THEORY];
