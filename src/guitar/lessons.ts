// Módulos de violão: teoria, notas, acordes, trocas, batidas e dedilhado. Textos escritos para este app.
import { CHORD, chordPositions } from './chords';
import { parsePos, type Pos } from './guitar';

interface Base {
  id: string;
  title: string;
  text: string;
  /** Vezes para concluir. */
  times: number;
}
/** Uma corda de cada vez, conferida pelo microfone. */
export interface NotesLesson extends Base {
  kind: 'notes';
  seq: Pos[];
  /** Acorde montado em cada nota da sequência (mostra o desenho do acorde). */
  chords?: string[];
  /** Dedo da mão direita em cada nota. */
  fingers?: string[];
}
/** Acordes no tempo: o app marca a batida, mas não confere. */
export interface PlayLesson extends Base {
  kind: 'play';
  /** Um acorde por compasso. */
  bars: string[];
  /** O que fazer em cada parte do compasso: "↓", "↑", "p", "i"… ou "·" (nada). */
  pattern: string[];
  /** Batidas por compasso. */
  meter: number;
  bpm: number;
}
/** Leitura, com os capítulos da aba Teoria que explicam o assunto. */
export interface ReadLesson extends Base {
  kind: 'read';
  chapters: string[];
  /** Atalho para as cifras do usuário. */
  songs?: boolean;
}
export type GuitarLesson = NotesLesson | PlayLesson | ReadLesson;

export interface GuitarModule { id: string; title: string; items: GuitarLesson[] }

const L = (id: string, title: string, text: string, seq: string, times = 3, fingers?: string): GuitarLesson =>
  ({ kind: 'notes', id: 'v:' + id, title, text, seq: seq.split(' ').map(parsePos), times, ...(fingers && { fingers: fingers.split(' ') }) });

/** Montar acordes e tocar corda por corda. */
const mount = (id: string, title: string, text: string, chords: string, times = 3): GuitarLesson => {
  const all = chords.split(',').flatMap((name) => chordPositions(CHORD[name]).map((p) => ({ p, name })));
  return { kind: 'notes', id: 'v:' + id, title, text, seq: all.map((x) => x.p), chords: all.map((x) => x.name), times };
};

/** Dedilhado conferido: "6p 3i 2m 1a" em cada acorde. */
const pick = (id: string, title: string, text: string, plan: [chord: string, strokes: string][], times = 3): GuitarLesson => {
  const all = plan.flatMap(([name, strokes]) =>
    strokes.split(' ').map((x) => ({ name, finger: x[1], p: chordPositions(CHORD[name]).find((q) => q.s === Number(x[0]))! })));
  return { kind: 'notes', id: 'v:' + id, title, text, seq: all.map((x) => x.p), chords: all.map((x) => x.name), fingers: all.map((x) => x.finger), times };
};

const play = (id: string, title: string, text: string, bars: string, pattern: string, bpm: number, meter = 4): GuitarLesson =>
  ({ kind: 'play', id: 'v:' + id, title, text, bars: bars.split(' '), pattern: pattern.split(' '), bpm, meter, times: 2 });

const read = (id: string, title: string, text: string, chapters: string, songs?: boolean): GuitarLesson =>
  ({ kind: 'read', id: 'v:' + id, title, text, chapters: chapters.split(' ').filter(Boolean), songs, times: 0 });

const DOWN4 = '↓ ↓ ↓ ↓';
const ONCE = '↓ · · ·';
const DOWN_UP = '↓ · ↓ ↑ ↓ · ↓ ↑';
const PIMAMI = 'p i m a m i';

export const GUITAR_MODULES: GuitarModule[] = [
  { id: 'v1', title: '1 · Conhecer o violão', items: [
    read('t1', 'Teoria · O violão e o som', 'Antes de tocar, veja o nome das partes do violão e o que é um som grave ou agudo. Depois, passe no Afinador: violão desafinado engana o ouvido e o app.', 'V.1 1.1 2.1'),
    L('1', 'As cordas finas', 'As cordas são contadas de baixo para cima: a 1ª é a mais fina, perto do chão. Soltas, a 1ª é Mi, a 2ª é Si e a 3ª é Sol. Toque uma de cada vez: 1ª, 2ª, 3ª e depois volte. Alterne indicador e médio, como quem anda com dois dedos. Puxe para cima, em direção à palma, e deixe soar.', '1:0 2:0 3:0 2:0 1:0'),
    L('2', 'As cordas grossas', 'A 4ª é Ré, a 5ª é Lá e a 6ª, a mais grossa, é Mi. Use só o polegar, empurrando a corda para baixo, em direção ao chão. Toque 4ª, 5ª, 6ª e depois volte. Por que o polegar? Ele é o dedo mais forte e já fica do lado das cordas grossas. A 1ª e a 6ª são Mi: o mesmo nome, duas oitavas de distância.', '4:0 5:0 6:0 5:0 4:0'),
    L('3', 'As seis cordas', 'Da mais grossa à mais fina: Mi, Lá, Ré, Sol, Si, Mi. O polegar desce pelas três grossas; nas três finas, alterne indicador e médio. Vale decorar os nomes: todo acorde e toda escala partem daqui.', '6:0 5:0 4:0 3:0 2:0 1:0'),
  ] },
  { id: 'v2', title: '2 · Notas soltas', items: [
    read('t2', 'Teoria · Casas e semitons', 'Cada casa do braço sobe um semitom. Com isso, e com os sete nomes das notas, você acha qualquer nota do violão.', '2.2 2.3'),
    L('4', 'Casas e dedos na 1ª corda', 'Casa é o espaço entre dois trastes, e cada uma sobe um semitom. Aperte com a ponta do dedo, bem perto do traste do lado da boca. Casa 1, dedo 1 (indicador); casa 3, dedo 3 (anelar). Se zumbir, chegue mais perto do traste.', '1:0 1:1 1:3 1:1 1:0'),
    L('5', 'Si, Dó e Ré na 2ª corda', 'As mesmas casas da lição anterior, agora na 2ª corda. Deixe os dedos arqueados, para não encostarem na 1ª.', '2:0 2:1 2:3 2:1 2:0'),
    L('6', 'Sol e Lá na 3ª corda', 'Aqui a nota nova está na casa 2, com o dedo 2 (médio).', '3:0 3:2 3:0 3:2'),
    L('7', 'Ode à Alegria (Beethoven)', 'Sua primeira melodia, com notas das cordas 1 e 2. Comece devagar: o app espera você.', '1:0 1:0 1:1 1:3 1:3 1:1 1:0 2:3 2:1 2:1 2:3 1:0 1:0 2:3 2:3', 2),
    L('8', 'Ré, Mi e Fá na 4ª corda', 'Casas 2 e 3, com os dedos 2 e 3 da mão esquerda. Na direita, só o polegar, empurrando a corda para baixo.', '4:0 4:2 4:3 4:2 4:0'),
    L('9', 'Lá, Si e Dó na 5ª corda', 'O mesmo desenho da 4ª corda. Este Dó, na casa 3, é o baixo do acorde de Dó maior.', '5:0 5:2 5:3 5:2 5:0'),
    L('10', 'Mi, Fá e Sol na 6ª corda', 'Casas 1 e 3. O Sol da casa 3 é o baixo do acorde de Sol maior. Corda grossa pede um pouco mais de força na ponta do dedo.', '6:0 6:1 6:3 6:1 6:0'),
    L('11', 'A escala de Dó', 'Oito notas, do Dó ao Dó, passando por quatro cordas. Use o dedo do número da casa.', '5:3 4:0 4:2 4:3 3:0 3:2 2:0 2:1'),
    L('12', 'Brilha, Brilha, Estrelinha', 'A melodia que você já toca na gaita, agora nas cordas graves do violão.', '5:3 5:3 3:0 3:0 3:2 3:2 3:0 4:3 4:3 4:2 4:2 4:0 4:0 5:3', 2),
  ] },
  { id: 'v3', title: '3 · Primeiros acordes', items: [
    read('t3', 'Teoria · O que é um acorde', 'Veja o que é um acorde, como ler o desenho dele e por que uns soam mais claros e outros mais tristes.', '4.1 V.2 4.2'),
    mount('em', 'Montar o Em', 'Dedos 2 e 3 na casa 2. Toque uma corda de cada vez, da 6ª à 1ª: polegar nas grossas, indicador, médio e anelar nas finas. O app mostra qual falhou. Depois tire a mão toda, monte de novo e repita.', 'Em', 5),
    mount('e', 'Montar o E', 'É o Em com mais um dedo: o 1, na casa 1 da 3ª corda. Ouça como o som fica mais claro.', 'E', 5),
    mount('eme', 'Em e E, um depois do outro', 'Os dedos 2 e 3 não saem do lugar. Só o dedo 1 entra.', 'Em,E', 2),
    mount('a', 'Montar o A', 'Três dedos na casa 2. A 6ª corda não se toca. O dedo 1 fica na 3ª corda, porque é ele que vai guiar as trocas. Se você já usa 1, 2 e 3 em ordem, tudo bem.', 'A', 5),
    mount('d', 'Montar o D', 'Só as quatro cordas finas. Os dedos formam um triângulo: 1 e 2 na casa 2, e o 3 na casa 3.', 'D', 5),
    mount('ade', 'A, D e E em sequência', 'Os três acordes do tom de Lá. Pense no próximo desenho antes de tirar a mão.', 'A,D,E', 2),
    read('m3', 'Meta · Uma música com dois acordes', 'Em "Pra Não Dizer que Não Falei das Flores", muitas versões usam só Em e D. A música tem direito autoral e não vem no app: copie a cifra da sua apostila em Cifras. A meta é tocar duas vezes sem parar, mesmo devagar.', '', true),
  ] },
  { id: 'v4', title: '4 · Trocar no tempo', items: [
    read('t4', 'Teoria · Pulso e acordes que combinam', 'O que faz a música andar não é a velocidade, é a regularidade. Veja também por que A, D e E aparecem tanto juntos.', '3.1 3.2 4.4'),
    play('c1', 'Em e D, uma batida por compasso', 'Toque só no 1 e use as outras três batidas para trocar. Se o acorde não ficar pronto, toque assim mesmo: o que não pode é a mão direita parar.', 'Em D Em D Em D Em D', ONCE, 60),
    play('c2', 'A e D, com o dedo guia', 'O dedo 1 fica na casa 2 da 3ª corda nos dois acordes. Deixe esse dedo parado e mova só os outros.', 'A D A D A D A D', ONCE, 60),
    play('c3', 'D e E, escorregando o dedo 1', 'O dedo 1 não sai da 3ª corda: escorrega da casa 2 para a casa 1. Afrouxe a pressão para mover, sem levantar.', 'D E D E D E D E', ONCE, 60),
    play('c4', 'A, D e E sem parar a mão', 'Agora quatro batidas para baixo em cada compasso. Comece a trocar na batida 4: ela pode sair com as cordas soltas.', 'A A D D E E A A', DOWN4, 55),
    read('m4', 'Meta · Flores, dos Titãs, devagar', 'Usa A, D e E, os acordes deste módulo. Cole a cifra da sua apostila em Cifras e comece bem mais lento que a gravação. Duas vezes sem parar valem mais que uma vez rápida.', '', true),
  ] },
  { id: 'v5', title: '5 · Batidas com G e C', items: [
    read('t5', 'Teoria · Contar "1 e 2 e"', 'A mão desce no número e sobe no "e". Veja a colcheia, o movimento da batida e os acordes do tom de Sol.', '3.3 V.4 4.4'),
    mount('g', 'Montar o G', 'Dedo 3 na 6ª corda, 2 na 5ª e o mínimo na 1ª. Com esses dedos, a troca para o C fica curta.', 'G', 5),
    mount('c', 'Montar o C', 'Um dedo em cada casa: 1, 2 e 3. Arqueie o dedo 1 para a 1ª corda soar.', 'C', 5),
    mount('am', 'Montar o Am', 'Tem o mesmo desenho do E, uma corda para o lado. Do C para cá, só o dedo 3 muda de lugar.', 'Am', 3),
    play('b1', 'Batida para baixo', 'Com o polegar ou a unha do indicador, solte o punho e desça por todas as cordas do acorde, da grossa para a fina. O movimento vem do punho, não do braço. O som das quatro batidas deve sair igual.', 'Em Em Em Em', DOWN4, 70),
    play('b2', 'Para baixo e para cima', 'Conte "1, 2 e, 3, 4 e". Para cima, volte da corda fina para a grossa; bastam as três finas. A mão não para, mesmo quando não toca.', 'Em Em Em Em Em Em', DOWN_UP, 60),
    play('b3', 'G e C com a batida', 'Os dedos 2 e 3 andam juntos, uma corda para o lado. Leve-os primeiro.', 'G G C C G G C C', DOWN_UP, 50),
    play('b4', 'G, D e C', 'Os três acordes mais comuns do tom de Sol. Se embolar, volte para uma batida por compasso e só depois complete.', 'G D C G G D C G', DOWN4, 60),
    read('m5', 'Meta · Love Me Do ou Tocando em Frente', 'A primeira usa G, C e D. A segunda pede também o Am. Escolha uma só e cole a cifra em Cifras. Grave uma vez no começo e outra depois de uma semana.', '', true),
  ] },
  { id: 'v6', title: '6 · Dedilhado', items: [
    read('t6', 'Teoria · Arpejo e os dedos p, i, m, a', 'Dedilhar é tocar o acorde nota por nota. Cada dedo da mão direita cuida de uma corda, e o polegar faz o baixo.', '4.3 V.3'),
    L('p1', 'p, i, m, a nas cordas soltas', 'Polegar na 6ª, indicador na 3ª, médio na 2ª e anelar na 1ª. O polegar empurra para baixo; os outros três puxam para cima, em direção à palma. Cada dedo cuida sempre da mesma corda: assim a mão não precisa procurar.', '6:0 3:0 2:0 1:0 2:0 3:0', 3, 'p i m a m i'),
    pick('p2', 'Dedilhar o Em', 'A mão esquerda fica parada no Em. O baixo é a 6ª corda.', [['Em', '6p 3i 2m 1a 2m 3i']]),
    pick('p3', 'Dedilhar o Am', 'O mesmo movimento. Só o baixo muda: agora é a 5ª corda.', [['Am', '5p 3i 2m 1a 2m 3i']]),
    pick('p4', 'Do Em ao Am', 'Cada acorde tem o seu baixo. Olhe para a mão esquerda e deixe a direita no automático.', [['Em', '6p 3i 2m 1a 2m 3i'], ['Am', '5p 3i 2m 1a 2m 3i']], 2),
    mount('b7', 'Montar o B7', 'Quatro dedos, e sem pestana. A 6ª corda não se toca. Os dedos 2 e 3 ficam na casa 2, com o 1 entre eles, na casa 1.', 'B7', 5),
    play('p5', 'Dedilhar sem parar', 'São três batidas por compasso e duas notas em cada uma. Troque de acorde quando o polegar tocar.', 'Em Em Am Am Em B7 Em Em', PIMAMI, 45, 3),
    read('m6', 'Meta · Maluco Beleza, dedilhada', 'Usa G, D, Em, C, Am e B7: todos os acordes até aqui, sem pestana. Comece pela parte mais calma e cole a cifra em Cifras.', '', true),
  ] },
  { id: 'v7', title: '7 · Uma música inteira', items: [
    read('t7', 'Teoria · As partes de uma música', 'Introdução, estrofe e refrão. Nesta música conta-se em três: 1, 2, 3. O acorde novo é o Fmaj7, um Fá sem pestana.', '4.5 3.2'),
    mount('f7', 'Montar o Fmaj7', 'Uma escadinha: dedo 3 na casa 3, 2 na casa 2 e 1 na casa 1. A 1ª corda fica solta.', 'Fmaj7', 5),
    play('h1', 'Am e C', 'O dedo 1 e o dedo 2 ficam parados. Só o 3 vai da 3ª para a 5ª corda.', 'Am C Am C Am C Am C', PIMAMI, 45, 3),
    play('h2', 'D e Fmaj7', 'É a troca mais difícil da música. Tire a mão inteira e monte o próximo acorde no ar, antes de encostar.', 'D Fmaj7 D Fmaj7 D Fmaj7 D Fmaj7', PIMAMI, 40, 3),
    play('h3', 'Primeira metade', 'Am, C, D e Fmaj7; depois Am, C e E. O E dura dois compassos: aproveite para respirar.', 'Am C D Fmaj7 Am C E E', PIMAMI, 45, 3),
    play('h4', 'The House of the Rising Sun (tradicional)', 'A volta completa, em arranjo feito para este app. Toque duas vezes sem parar. Depois, use Gravar, na aba Afinador, e ouça como ficou.', 'Am C D Fmaj7 Am C E E Am C D Fmaj7 Am E Am E', PIMAMI, 45, 3),
  ] },
  { id: 'v8', title: '8 · Pestana, aos poucos', items: [
    read('t8', 'Teoria · Pestana sem sofrer', 'Treine no máximo 5 minutos por dia. Quem ajuda é o peso do braço, não só o polegar. Doeu a mão ou o punho, pare e volte amanhã.', 'V.5'),
    mount('f1', 'Duas cordas, na casa 5', 'Deite a lateral do dedo 1 sobre a 1ª e a 2ª cordas, perto do traste. Na casa 5, as cordas cedem mais.', '2 cordas na casa 5'),
    mount('f2', 'Três cordas, na casa 5', 'Estenda o mesmo dedo até a 3ª corda. Se uma falhar, role o dedo um pouco para o lado.', '3 cordas na casa 5'),
    mount('f3', 'Seis cordas, na casa 5', 'Com o dedo inteiro. Não precisa sair perfeito: anote qual corda falha e tente de novo amanhã.', '6 cordas na casa 5', 2),
    mount('f4', 'Descendo para a casa 3', 'Quanto mais perto da mão do violão, mais duras ficam as cordas. Só desça quando a casa 5 soar limpa.', '6 cordas na casa 3', 2),
    mount('f5', 'Duas cordas, na casa 1', 'A mais dura. É a pestana que o Fá pequeno usa.', '2 cordas na casa 1'),
    mount('f6', 'Fá pequeno', 'Só as quatro cordas finas. Ele já serve em quase toda música que pede F.', 'Fá pequeno'),
    mount('f7b', 'Sol com pestana, na casa 3', 'É o desenho do E com a pestana fazendo o papel da mão do violão. Na casa 3 vira G.', 'G com pestana', 2),
    mount('f8', 'Fá completo', 'O mesmo desenho, na casa 1. Se demorar semanas, é o normal: continue usando o Fá pequeno nas músicas.', 'F', 2),
  ] },
];

/** Todas as lições, em ordem. */
export const GUITAR_LESSONS: GuitarLesson[] = GUITAR_MODULES.flatMap((m) => m.items);

/** Corda de cada dedo da mão direita no dedilhado. */
export const FINGER_STRING: Record<string, number> = { i: 3, m: 2, a: 1 };

/**
 * Dedo da mão direita em cada nota: polegar nas grossas; nas finas, um dedo por corda no acorde
 * e indicador e médio alternados na melodia.
 */
export function rightHand(l: NotesLesson): string[] {
  if (l.fingers) return l.fingers;
  let last = 'm';
  return l.seq.map(({ s }) => {
    if (s > 3) return 'p';
    if (l.chords) return Object.keys(FINGER_STRING).find((f) => FINGER_STRING[f] === s)!;
    return (last = last === 'i' ? 'm' : 'i');
  });
}

/** Título com número dentro do módulo; teoria e metas não contam. */
export function numbered(m: GuitarModule): string[] {
  let n = 0;
  return m.items.map((l) => (l.kind === 'read' ? l.title : `${++n} · ${l.title}`));
}

export interface PlayPosition {
  counting: boolean;
  /** Batida do compasso, a partir de 1. */
  beat: number;
  bar: number;
  /** Parte do compasso (índice em `pattern`). */
  slot: number;
}
/** Onde o exercício está `beats` batidas após o início; a contagem de um compasso vem antes. null = acabou. */
export function playPosition(l: PlayLesson, beats: number): PlayPosition | null {
  const beat = (Math.floor(beats) % l.meter) + 1;
  const at = beats - l.meter;
  if (at < 0) return { counting: true, beat, bar: 0, slot: -1 };
  const bar = Math.floor(at / l.meter);
  if (bar >= l.bars.length) return null;
  return { counting: false, beat, bar, slot: Math.floor(((at % l.meter) / l.meter) * l.pattern.length) };
}
