// Teoria do módulo Ritmo: cada tema vem logo antes do exercício que o usa. Ouve-se primeiro, depois se toca.
import { bar, type SongNote, type Theory } from './course';

const listen = (text: string, bars: SongNote[][], meter?: number) => ({ text, cue: 'Ouça e conte junto, em voz alta.', countIn: false, melody: true, bars, meter });
const play = (text: string, bars: SongNote[][], meter?: number) => ({ text, cue: 'Toque junto com a batida!', countIn: true, bars, meter });
const twice = (b: string): SongNote[][] => [bar(b), bar(b)];

export const RHYTHM_THEORY: Theory[] = [
  { id: 'rt1', title: 'Compasso e duração', seq: [], done: 'Agora você já sabe contar um compasso!',
    text: 'As batidas andam em grupos iguais, os compassos. Em quase todas as músicas daqui são 4 batidas: conte 1, 2, 3, 4 e volte ao 1. A barrinha atrás da nota mostra quantas batidas ela dura. Na partitura, a nota de 1 batida é a semínima, a de 2 é a mínima e a de 4 é a semibreve.',
    practice: [
      listen('Passo 1 de 3: ouça um compasso de notas de 1 batida, um de 2 e um de 4.', [bar('4 4 4 4'), bar('4:2 4:2'), bar('4:4')]),
      play('Passo 2 de 3: agora toque o mesmo, contando por dentro.', [bar('4 4 4 4'), bar('4:2 4:2'), bar('4:4')]),
      play('Passo 3 de 3: compasso de 3, como na valsa. Conte 1, 2, 3.', [bar('4 5 5'), bar('4 5 5'), bar('4:3')], 3),
    ] },
  { id: 'rt2', title: 'Pausa e meia batida', seq: [], done: 'Isso! Silêncio e notas curtas também têm hora certa.',
    text: 'Pausa é silêncio com duração: o ar para, a contagem não. Já a colcheia dura meia batida, e cabem duas em cada uma. Para contar, diga "1 e 2 e 3 e 4 e": o número cai na batida, e o "e" fica bem no meio.',
    practice: [
      listen('Passo 1 de 3: ouça três notas e uma pausa. Conte o 4 mesmo sem som.', twice('4 4 4 r')),
      listen('Passo 2 de 3: ouça as duas meias batidas no 3: "1, 2, 3 e, 4".', twice('4 4 4:0.5 4:0.5 4')),
      play('Passo 3 de 3: toque as duas coisas juntas.', twice('4 4:0.5 4:0.5 4 r')),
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
