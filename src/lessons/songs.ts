// Músicas livres (tradicionais ou em domínio público), todas em Dó. Sem letra: aparecem os nomes das notas.
// Conferidas em partitura: as cantigas brasileiras, "When the Saints" e as de "Michael" a "Wayfaring Stranger" (Public Domain Song
// Anthology, CC0). "O Limão" e "Sapo Jururu": A. de Magalhães Pinto, "Cantigas das crianças e do povo", 1916.
// Nota ligada de um compasso para o outro virou pausa para respirar.
// "River" e "Clementine": o par de 3/4 + 1/4 de batida virou duas metades, mais fácil de ler e de acertar.
import { bar, type Song } from './course';

export const FREE_SONGS: Song[] = [
  { id: 'buns', title: 'Hot Cross Buns (tradicional inglesa)', level: 1, trains: 'só três notas: boa para começar', bars: [
    bar('5 -4 4:2'), bar('5 -4 4:2'), bar('4:0.5 4:0.5 4:0.5 4:0.5 -4:0.5 -4:0.5 -4:0.5 -4:0.5'), bar('5 -4 4:2'),
  ] },
  { id: 'rhody', title: 'Aunt Rhody (tradicional)', level: 1, trains: 'frases curtas, do 4 ao 6', bars: [
    bar('5:2 5 -4'), bar('4:2 4:2'), bar('-4:2 -4 -5'), bar('5 -4 4:2'), bar('6:2 6 -5'), bar('5:2 5:2'), bar('-4 4 -4 5'), bar('4:4'),
  ] },
  { id: 'lightly', title: 'Lightly Row (tradicional alemã)', level: 1, trains: 'os saltos 6 → 5 e -5 → -4', bars: [
    bar('6 5 5:2'), bar('-5 -4 -4:2'), bar('4 -4 5 -5'), bar('6 6 6:2'), bar('6 5 5:2'), bar('-5 -4 -4:2'), bar('4 5 6 6'), bar('4:4'),
    bar('-4 -4 -4 -4'), bar('-4 5 -5:2'), bar('5 5 5 5'), bar('5 -5 6:2'), bar('6 5 5:2'), bar('-5 -4 -4:2'), bar('4 5 6 6'), bar('4:4'),
  ] },
  { id: 'largo', title: 'Largo da Sinfonia do Novo Mundo (Dvořák)', level: 1, trains: 'som bonito e notas longas', bars: [
    bar('5:1.5 6:0.5 6:2'), bar('5:1.5 -4:0.5 4:2'), bar('-4:1.5 5:0.5 6:1.5 5:0.5'), bar('-4:4'),
    bar('5:1.5 6:0.5 6:2'), bar('5:1.5 -4:0.5 4:2'), bar('-4:1.5 5:0.5 -4:1.5 4:0.5'), bar('4:4'),
  ] },
  { id: 'susanna', title: 'Oh! Susanna, inteira (Stephen Foster)', level: 2, trains: 'notas pontuadas e fôlego', bars: [
    bar('4:0.5 -4:0.5'), bar('5 6 6:1.5 -6:0.5'), bar('6 5 4:1.5 -4:0.5'), bar('5 5 -4 4'), bar('-4:3 4:0.5 -4:0.5'),
    bar('5 6 6:1.5 -6:0.5'), bar('6 5 4:1.5 -4:0.5'), bar('5 5 -4 -4'), bar('4:4'),
    bar('-5:2 -5:2'), bar('-6 -6:2 -6'), bar('6 6 5 4'), bar('-4:3 4:0.5 -4:0.5'),
    bar('5 6 6:1.5 -6:0.5'), bar('6 5 4:1.5 -4:0.5'), bar('5 5 -4 -4'), bar('4:3'),
  ] },
  { id: 'row', title: 'Row, Row, Row Your Boat (tradicional)', level: 2, meter: 3, trains: 'ritmo balançado e o salto até o 7', bars: [
    bar('4:1.5 4:1.5'), bar('4 -4:0.5 5:1.5'), bar('5 -4:0.5 5 -5:0.5'), bar('6:3'),
    bar('7:0.5 7:0.5 7:0.5 6:0.5 6:0.5 6:0.5'), bar('5:0.5 5:0.5 5:0.5 4:0.5 4:0.5 4:0.5'), bar('6 -5:0.5 5 -4:0.5'), bar('4:3'),
  ] },
  { id: 'lullaby', title: 'Canção de Ninar (Brahms)', level: 2, meter: 3, trains: 'tocar suave, com saltos', bars: [
    bar('5:0.5 5:0.5'), bar('6:1.5 5:0.5 5'), bar('6:2 5:0.5 6:0.5'), bar('7 -7 -6'), bar('-6 6 -4:0.5 5:0.5'),
    bar('-5 -4 -4:0.5 5:0.5'), bar('-5:2 -4:0.5 -5:0.5'), bar('-7:0.5 -6:0.5 6 -7'), bar('7:2 4:0.5 4:0.5'),
    bar('7:2 -6:0.5 -5:0.5'), bar('6:2 5:0.5 4:0.5'), bar('-5 6 -6'), bar('6:2 4:0.5 4:0.5'),
    bar('7:2 -6:0.5 -5:0.5'), bar('6:2 5:0.5 4:0.5'), bar('-5 5 -4'), bar('4:2'),
  ] },
  { id: 'joy', title: 'Joy to the World (L. Mason)', level: 2, trains: 'a escala inteira, descendo', bars: [
    bar('7:2 -7:1.5 -6:0.5'), bar('6:3 -5'), bar('5:2 -4:2'), bar('4:3 6'), bar('-6:3 -6'), bar('-7:3 -7'), bar('7:3 7'),
    bar('7 -7 -6 6'), bar('6:1.5 -5:0.5 5 7'), bar('7 -7 -6 6'), bar('6:1.5 -5:0.5 5 5'),
    bar('5 5 5 5:0.5 -5:0.5'), bar('6:3 -5:0.5 5:0.5'), bar('-4 -4 -4 -4:0.5 5:0.5'), bar('-5:3 5:0.5 -4:0.5'),
    bar('4 7:2 -6'), bar('6:1.5 -5:0.5 5 -5'), bar('5:2 -4:2'), bar('4:4'),
  ] },
  { id: 'claire', title: 'Au Clair de la Lune (tradicional francesa)', level: 3, trains: 'a região do 6 ao 8', bars: [
    bar('7 7 7 -8'), bar('8:2 -8:2'), bar('7 8 -8 -8'), bar('7:4'), bar('7 7 7 -8'), bar('8:2 -8:2'), bar('7 8 -8 -8'), bar('7:4'),
    bar('-8 -8 -8 -8'), bar('-6:2 -6:2'), bar('-8 7 -7 -6'), bar('6:4'), bar('7 7 7 -8'), bar('8:2 -8:2'), bar('7 8 -8 -8'), bar('7:4'),
  ] },
  { id: 'yankee', title: 'Yankee Doodle (tradicional)', level: 3, trains: 'rapidez na região do 6 ao -9', bars: [
    bar('7 7 -8 8'), bar('7 8 -8 6'), bar('7 7 -8 8'), bar('7:2 -7:2'), bar('7 7 -8 8'), bar('-9 8 -8 7'), bar('-7 6 -6 -7'), bar('7:2 7:2'),
  ] },
  { id: 'wish', title: 'We Wish You a Merry Christmas (tradicional)', level: 3, meter: 3, trains: 'notas curtas na região aguda', bars: [
    bar('6'), bar('7 7:0.5 -8:0.5 7:0.5 -7:0.5'), bar('-6 -6 -6'), bar('-8 -8:0.5 8:0.5 -8:0.5 7:0.5'), bar('-7 6 6'),
    bar('8 8:0.5 -9:0.5 8:0.5 -8:0.5'), bar('7 -6 6:0.5 6:0.5'), bar('-6 -8 -7'), bar('7:2'),
  ] },
  { id: 'minueto', title: 'Minueto (C. Petzold, do caderno de Bach)', level: 3, meter: 3, trains: 'escalas curtas e precisão', bars: [
    bar('6 4:0.5 -4:0.5 5:0.5 -5:0.5'), bar('6 4 4'), bar('-6 -5:0.5 6:0.5 -6:0.5 -7:0.5'), bar('7 4 4'),
    bar('-5 6:0.5 -5:0.5 5:0.5 -4:0.5'), bar('5 -5:0.5 5:0.5 -4:0.5 4:0.5'), bar('-3 4:0.5 -4:0.5 5:0.5 4:0.5'), bar('-4:3'),
    bar('6 4:0.5 -4:0.5 5:0.5 -5:0.5'), bar('6 4 4'), bar('-6 -5:0.5 6:0.5 -6:0.5 -7:0.5'), bar('7 4 4'),
    bar('-5 6:0.5 -5:0.5 5:0.5 -4:0.5'), bar('5 -5:0.5 5:0.5 -4:0.5 4:0.5'), bar('-4 5:0.5 -4:0.5 4:0.5 -3:0.5'), bar('4:3'),
  ] },
  { id: 'ode', title: 'Ode à Alegria, inteira (Beethoven)', level: 3, trains: 'frases longas e o salto até o 3', bars: [
    bar('5 5 -5 6'), bar('6 -5 5 -4'), bar('4 4 -4 5'), bar('5:1.5 -4:0.5 -4:2'), bar('5 5 -5 6'), bar('6 -5 5 -4'), bar('4 4 -4 5'), bar('-4:1.5 4:0.5 4:2'),
    bar('-4 -4 5 4'), bar('-4 5:0.5 -5:0.5 5 4'), bar('-4 5:0.5 -5:0.5 5 -4'), bar('4 -4 3:2'),
    bar('5 5 -5 6'), bar('6 -5 5 -4'), bar('4 4 -4 5'), bar('-4:1.5 4:0.5 4:2'),
  ] },
  { id: 'sambalele', title: 'Sambalelê (cantiga brasileira)', level: 3, trains: 'ritmo sincopado', bars: [
    bar('4:0.5 4 5:0.5 6:0.5 5 4:0.5'), bar('-4:1.5 -5:1.5 r'), bar('-3:0.5 -3 -4:0.5 -5:0.5 -4 -3:0.5'), bar('4:1.5 5:1.5 r'),
    bar('4:0.5 4 5:0.5 6:0.5 5 4:0.5'), bar('-4:1.5 -5:1.5 r'), bar('-3:0.5 -3 -4:0.5 -5:0.5 -4 -3:0.5'), bar('4:1.5 5:1.5 r'),
    bar('4 5 4 5'), bar('-4:0.5 -5 -5:0.5 -5 r'), bar('-3 -4 -3 -4'), bar('4:0.5 5 5:0.5 5 r'),
    bar('4 5 4 5'), bar('-4:0.5 -5 -5:0.5 -5 r'), bar('-3:0.5 -3 -4:0.5 -5:0.5 -4 -3:0.5'), bar('4:2 4:2'),
  ] },
  { id: 'piao', title: 'Roda, Pião (cantiga brasileira)', level: 3, trains: 'ritmo sincopado e o -8', bars: [
    bar('6:0.5 6:0.5'), bar('7:1.5 -7:0.5 7 -8'), bar('7:0.5 -7 -6:0.5 6 6:0.5 6:0.5'), bar('7:1.5 -7:0.5 7 -8'), bar('7:0.5 -7 -6:0.5 6:2'),
    bar('7:0.5 6 5:0.5 -4 6'), bar('-5:0.5 5 -4:0.5 4:2'), bar('7:0.5 6 5:0.5 -4 6'), bar('-5:0.5 5 -4:0.5 4:2'),
  ] },
  { id: 'london', title: 'London Bridge (tradicional inglesa)', level: 1, trains: 'nota pontuada e andar de furo em furo', bars: [
    bar('6:1.5 -6:0.5 6 -5'), bar('5 -5 6:2'), bar('-4 5 -5:2'), bar('5 -5 6:2'),
    bar('6:1.5 -6:0.5 6 -5'), bar('5 -5 6:2'), bar('-4:2 6:2'), bar('5 4:3'),
  ] },
  { id: 'jingle', title: 'Jingle Bells, refrão (J. Pierpont)', level: 1, trains: 'notas repetidas, bem separadas', bars: [
    bar('5 5 5:2'), bar('5 5 5:2'), bar('5 6 4:1.5 -4:0.5'), bar('5:4'),
    bar('-5 -5 -5:1.5 -5:0.5'), bar('-5 5 5 5:0.5 5:0.5'), bar('5 -4 -4 5'), bar('-4:2 6:2'),
    bar('5 5 5:2'), bar('5 5 5:2'), bar('5 6 4:1.5 -4:0.5'), bar('5:4'),
    bar('-5 -5 -5:1.5 -5:0.5'), bar('-5 5 5 5:0.5 5:0.5'), bar('6 6 -5 -4'), bar('4:4'),
  ] },
  { id: 'caibalao', title: 'Cai, Cai, Balão (cantiga brasileira)', level: 2, trains: 'começar antes do tempo 1 e notas curtas', bars: [
    bar('6'), bar('6:1.5 -5:0.5 5 6'), bar('6:1.5 -5:0.5 5 6'), bar('-6 6 -5 5'), bar('-4:2 r -4:0.5 5:0.5'),
    bar('-5 -4:0.5 5:0.5 -5 -4:0.5 5:0.5'), bar('-5:2 6 -6'), bar('6 -5 5 -4'), bar('4:2 r'),
  ] },
  { id: 'bahia', title: 'Na Bahia Tem (cantiga brasileira)', level: 2, trains: 'nota longa e nota fora da batida', bars: [
    bar('4 4 5 5'), bar('6:4'), bar('-5:2 5:2'), bar('-4:4'),
    bar('-6 -6 -7 -6'), bar('6:0.5 6 5:0.5 4 4'), bar('5 5 -4 -4'), bar('4:4'),
  ] },
  { id: 'saints', title: 'When the Saints Go Marching In (tradicional)', level: 2, trains: 'pausas e notas longas', bars: [
    bar('4 5 -5'), bar('6:4'), bar('r 4 5 -5'), bar('6:4'), bar('r 4 5 -5'), bar('6:2 5:2'), bar('4:2 5:2'), bar('-4:4'),
    bar('r 5 5 -4'), bar('4:2 4:2'), bar('5:2 6 6'), bar('6 -5:3'), bar('r:2 5 -5'), bar('6:2 5:2'), bar('4:2 -4:2'), bar('4:4'),
  ] },
  { id: 'canoa', title: 'A Canoa Virou (cantiga brasileira)', level: 3, trains: 'subir até o -8', bars: [
    bar('6 6'), bar('6:2 6 -5'), bar('5:2 6 6'), bar('7 7 7 -7'), bar('-6:2 -6 -6'), bar('-8:2 -8 7'), bar('-7 -7 -7 -6'),
    bar('6:2 6 -5'), bar('5:2 6 6'), bar('6:2 6 -5'), bar('5:2 6 6'), bar('7:2 7 -7'), bar('-6:2 -6 -6'), bar('-8:2 -8 7'),
    bar('-7:2 -7 -6'), bar('6:2 -6 -7'), bar('7:2'),
  ] },
  { id: 'cravo', title: 'O Cravo e a Rosa (cantiga brasileira)', level: 3, meter: 3, trains: 'compasso de 3 batidas', bars: [
    bar('6'), bar('6 5:0.5 7:0.5 -7:0.5 -6:0.5'), bar('6 -5 -6'), bar('-6 -5:0.5 7:0.5 -7:0.5 -6:0.5'), bar('6 6 6'),
    bar('7 7:0.5 7:0.5 -8:0.5 7:0.5'), bar('-7 -6 -6'), bar('6 -7:0.5 6:0.5 -5:0.5 -4:0.5'), bar('4 4'),
  ] },
  { id: 'ciranda', title: 'Ciranda, Cirandinha (cantiga brasileira)', level: 3, trains: 'descer aos furos 3 e -3', bars: [
    bar('3'), bar('4 4 5 5'), bar('6 6 -5 5'), bar('-4 -5 5 -4'), bar('4:2 5 6'),
    bar('-5 5 -4 4'), bar('-3 3 -5 -4'), bar('5 4 -4 -3'), bar('4:2 r'),
  ] },
  { id: 'jacques', title: 'Frère Jacques (tradicional francesa)', level: 3, trains: 'notas curtas e o salto 4 → 3', bars: [
    bar('4 -4 5 4'), bar('4 -4 5 4'), bar('5 -5 6:2'), bar('5 -5 6:2'),
    bar('6:0.5 -6:0.5 6:0.5 -5:0.5 5 4'), bar('6:0.5 -6:0.5 6:0.5 -5:0.5 5 4'), bar('4 3 4:2'), bar('4 3 4:2'),
  ] },
  { id: 'silencio', title: 'Toque de Silêncio (toque militar)', level: 3, trains: 'só notas sopradas, do 3 ao 6', bars: [
    bar('3:1.5 3:0.5 4:2'), bar('3:1.5 4:0.5 5:2'), bar('3:0.5 4:0.5 5 3:0.5 4:0.5 5'), bar('3:0.5 4:0.5 5:3'),
    bar('4:1.5 5:0.5 6:2'), bar('5 4 3:2'), bar('3:1.5 3:0.5 4:2'),
  ] },
  { id: 'parabens', title: 'Parabéns, melodia (M. e P. Hill)', level: 3, meter: 3, trains: 'o salto 6 → 9', bars: [
    bar('6:0.5 6:0.5'), bar('-6 6 7'), bar('-7:2 6:0.5 6:0.5'), bar('-6 6 -8'), bar('7:2 6:0.5 6:0.5'),
    bar('9 8 7'), bar('-7 -6 -9:0.5 -9:0.5'), bar('8 7 -8'), bar('7:2'),
  ] },
  { id: 'noite', title: 'Noite Feliz (F. Gruber)', level: 3, meter: 3, trains: 'notas longas na região aguda', bars: [
    bar('6:1.5 -6:0.5 6'), bar('5:3'), bar('6:1.5 -6:0.5 6'), bar('5:3'),
    bar('-8:2 -8'), bar('-7:3'), bar('7:2 7'), bar('6:3'),
    bar('-6:2 -6'), bar('7:1.5 -7:0.5 -6'), bar('6:1.5 -6:0.5 6'), bar('5:3'),
    bar('-6:2 -6'), bar('7:1.5 -7:0.5 -6'), bar('6:1.5 -6:0.5 6'), bar('5:3'),
    bar('-8:2 -8'), bar('-9:1.5 -8:0.5 -7'), bar('7:3'), bar('8:3'),
    bar('7 6 5'), bar('6:1.5 -5:0.5 -4'), bar('4:3'),
  ] },
  { id: 'grace', title: 'Amazing Grace (tradicional)', level: 3, meter: 3, trains: 'frases longas, do 6 ao 9', bars: [
    bar('6'), bar('7:2 8:0.5 7:0.5'), bar('8:2 -8'), bar('7:2 -6'), bar('6:2 6'),
    bar('7:2 8:0.5 7:0.5'), bar('8:2 -8'), bar('9:3'), bar('r:2 8'),
    bar('9:2 8:0.5 7:0.5'), bar('8:2 -8'), bar('7:2 -6'), bar('6:2 6'),
    bar('7:2 8:0.5 7:0.5'), bar('8:2 -8'), bar('7:3'),
  ] },
  { id: 'michael', title: 'Michael, Row the Boat Ashore (tradicional)', level: 1, trains: 'frases curtas e notas longas', bars: [
    bar('4 5'), bar('6:1.5 5:0.5 6 -6'), bar('6:2 5 6'), bar('-6:4'), bar('6:2 5 6'), bar('6:1.5 5:0.5 -5 5'),
    bar('-4:2 4 -4'), bar('5:2 -4:2'), bar('4:2'),
  ] },
  { id: 'oldman', title: 'This Old Man (tradicional)', level: 1, trains: 'o salto 6 → 5 e notas curtas', bars: [
    bar('6 5 6:2'), bar('6 5 6:2'), bar('-6 6 -5 5'), bar('-4 5 -5 5:0.5 -5:0.5'), bar('6 4 4:0.5 4:0.5 4'),
    bar('4:0.5 -4:0.5 5:0.5 -5:0.5 6:2'), bar('6 -4 -4 -5'), bar('5 -4 4:2'),
  ] },
  { id: 'lobato', title: 'Seu Lobato / Old MacDonald (tradicional)', level: 1, trains: 'notas repetidas no -5', bars: [
    bar('-5 -5 -5 4'), bar('-4 -4 4:2'), bar('-6 -6 6 6'), bar('-5:3 4'), bar('-5 -5 -5 4'), bar('-4 -4 4:2'),
    bar('-6 -6 6 6'), bar('-5:3 4:0.5 4:0.5'), bar('-5 -5 -5 4:0.5 4:0.5'), bar('-5 -5 -5 r'),
    bar('-5:0.5 -5:0.5 -5 -5:0.5 -5:0.5 -5'), bar('-5:0.5 -5:0.5 -5:0.5 -5:0.5 -5 -5'), bar('-5 -5 -5 4'), bar('-4 -4 4:2'),
    bar('-6 -6 6 6'), bar('-5:4'),
  ] },
  { id: 'blow', title: 'Blow the Man Down (tradicional)', level: 2, meter: 3, trains: 'compasso de 3 batidas', bars: [
    bar('4:0.5 5:0.5'), bar('6:1.5 -6:0.5 6'), bar('5 4 5'), bar('6:1.5 -6:0.5 6'), bar('5:2 4:0.5 5:0.5'), bar('6:3'),
    bar('-6:3'), bar('-5:1.5 5:0.5 -5'), bar('-4:2 5'), bar('-5 -5 -5'), bar('-4 -4 -4'), bar('-5 -5 -5'), bar('-4:3'),
    bar('6 6 6'), bar('6:2 -5'), bar('5:1.5 -4:0.5 5'), bar('4:2'),
  ] },
  { id: 'smoky', title: 'On Top of Old Smoky (tradicional)', level: 2, meter: 3, trains: 'saltos e fôlego entre as frases', bars: [
    bar('4'), bar('4 5 6'), bar('7:3'), bar('-6:3'), bar('r:2 -6'), bar('-5 6 -6'), bar('6:3'), bar('r:3'), bar('r:2 6'),
    bar('4 5 6'), bar('6:3'), bar('-4:3'), bar('r:2 5'), bar('-5 5 -4'), bar('4:3'),
  ] },
  { id: 'river', title: 'Shall We Gather at the River (R. Lowry)', level: 2, trains: 'notas curtas, duas por batida', bars: [
    bar('5 5 5:0.5 -4:0.5 5:0.5 -5:0.5'), bar('6:2 5:2'), bar('-5 -5 -5:0.5 6:0.5 -5:0.5 5:0.5'), bar('-4:2 6:2'),
    bar('5 5 5:0.5 -4:0.5 5:0.5 -5:0.5'), bar('6:2 5 5:0.5 -5:0.5'), bar('-4 -4:0.5 5:0.5 -5 5:0.5 -4:0.5'), bar('4:4'),
    bar('-6 -6 7:0.5 -7:0.5 7:0.5 -6:0.5'), bar('6:2 5 r:0.5 5:0.5'),
    bar('-5:0.5 5:0.5 -5:0.5 5:0.5 -5:0.5 5:0.5 -5:0.5 -4:0.5'), bar('5:2 6:2'),
    bar('-6:0.5 -6:0.5 -6:0.5 -6:0.5 7:0.5 -7:0.5 7:0.5 -6:0.5'), bar('6:2 5 5'),
    bar('-4 -4:0.5 5:0.5 -5 5:0.5 -4:0.5'), bar('4:4'),
  ] },
  { id: 'clementine', title: 'Oh My Darling, Clementine (P. Montrose)', level: 3, meter: 3, trains: 'nota pontuada e o salto 4 → 3', bars: [
    bar('4:0.5 4:0.5'), bar('4 3 5:0.5 5:0.5'), bar('5 4 4:0.5 5:0.5'), bar('6:1.5 6:0.5 -5:0.5 5:0.5'),
    bar('-4:2 -4:0.5 5:0.5'), bar('-5 -5 5:0.5 -4:0.5'), bar('5 4 4:0.5 5:0.5'), bar('-4:1.5 3:0.5 -3:0.5 -4:0.5'),
    bar('4:2'),
  ] },
  { id: 'simple', title: 'Simple Gifts (J. Brackett)', level: 3, trains: 'notas curtas, do 3 ao 6', bars: [
    bar('3:0.5 3:0.5'), bar('4 4:0.5 -4:0.5 5:0.5 4:0.5 5:0.5 -5:0.5'), bar('6 6:0.5 -5:0.5 5 -4:0.5 4:0.5'),
    bar('-4 -4 -4 4'), bar('-4:0.5 5:0.5 -4:0.5 -3:0.5 3 3'), bar('4:0.5 -3:0.5 4:0.5 -4:0.5 5 -4:0.5 -4:0.5'),
    bar('5 -5 6 6:0.5 6:0.5'), bar('-4 -4:0.5 -4:0.5 -4 5:0.5 -4:0.5'), bar('4 4:0.5 4:0.5 4:2'), bar('6:2 5:1.5 -4:0.5'),
    bar('5:0.5 -5:0.5 5:0.5 -4:0.5 4:1.5 -4:0.5'), bar('5 5:0.5 -5:0.5 6 -5:0.5 5:0.5'), bar('-4 -4:0.5 5:0.5 -4 3'),
    bar('4 4:0.5 -4:0.5 5:0.5 4:0.5 5:0.5 -5:0.5'), bar('6 6:0.5 -5:0.5 5 -4:0.5 4:0.5'), bar('-4 -4 5 5:0.5 -4:0.5'),
    bar('4 4 4'),
  ] },
  { id: 'swing', title: 'Swing Low, Sweet Chariot (tradicional)', level: 3, trains: 'balanço e frases longas', bars: [
    bar('-6 -5:2 -6'), bar('-5:1.5 -5:0.5 -4:0.5 4:1.5'), bar('-5:0.5 -5:0.5 -5:0.5 -5:0.5 -6:0.5 7:0.5 7'), bar('7:4'),
    bar('-8:0.5 7:0.5 -6:2 7'), bar('-5:1.5 -5:0.5 -4:0.5 4:1.5'), bar('-5:0.5 -5:0.5 -5:0.5 -5:0.5 -6:0.5 -6:0.5 6'),
    bar('-5:3 -6'), bar('7:0.5 -5 -4:0.5 -5 -5'), bar('-5:0.5 -5:0.5 -5 -4:0.5 4:1.5'),
    bar('-5:0.5 -5:0.5 -5:0.5 -5:0.5 -6:0.5 7:0.5 7'), bar('7:3 7'), bar('-8:0.5 7:0.5 -6 -6 -5'),
    bar('-5:0.5 -5:0.5 -5:0.5 -5:0.5 -4:0.5 4:1.5'), bar('-5:0.5 -5:0.5 -5:0.5 -5:0.5 -6:0.5 -6:0.5 6'), bar('-5:4'),
  ] },
  { id: 'auld', title: 'Valsa da Despedida / Auld Lang Syne (tradicional)', level: 3, trains: 'nota pontuada e subir até o -8', bars: [
    bar('4'), bar('-5:1.5 -5:0.5 -5 -6'), bar('6:1.5 -5:0.5 6 -6'), bar('-5:1.5 -5:0.5 -6 7'), bar('-8:3 -8'),
    bar('7:1.5 -6:0.5 -6 -5'), bar('6:1.5 -5:0.5 6 -6'), bar('-5:1.5 -4:0.5 -4 4'), bar('-5:3 -8'),
    bar('7:1.5 -6:0.5 -6 -5'), bar('6:1.5 -5:0.5 6 -8'), bar('7:1.5 -6:0.5 -6 7'), bar('-8:3 -8'), bar('7:1.5 -6:0.5 -6 -5'),
    bar('6:1.5 -5:0.5 6 -6:0.5 6:0.5'), bar('-5:1.5 -4:0.5 -4 4'), bar('-5:3'),
  ] },
  { id: 'bonnie', title: 'My Bonnie (tradicional)', level: 3, meter: 3, trains: 'o salto 6 → 8', bars: [
    bar('6'), bar('8 -8 7'), bar('-8 7 -6'), bar('6 5:2'), bar('r:2 6'), bar('8 -8 7'), bar('7 -7 7'), bar('-8:3'),
    bar('r:2 6'), bar('8 -8 7'), bar('-8 7 -6'), bar('6 5:2'), bar('r:2 6'), bar('-6 -8 7'), bar('-7 -6 -7'), bar('7:3'),
    bar('r:3'), bar('6:3'), bar('7:3'), bar('-6:3'), bar('-8:3'), bar('-7 -7 -7'), bar('-7 -6 -7'), bar('7:2 -8'),
    bar('8:3'), bar('6:3'), bar('7:3'), bar('-6:3'), bar('-8:2 7'), bar('-7 -7 -7'), bar('-7 -6 -7'), bar('7:3'),
  ] },
  { id: 'stranger', title: 'Wayfaring Stranger (tradicional)', level: 3, trains: 'melodia em tom menor, com notas longas', bars: [
    bar('5 5 -7'), bar('-7:4'), bar('r -6 -7 -6'), bar('6 5:3'), bar('r 5 5 -7'), bar('-6:4'), bar('r 5 6 -6'), bar('-7:4'),
    bar('r 5 5 -7'), bar('-7:4'), bar('r -6 -7 -6'), bar('6 5:3'), bar('r 5 5 -7'), bar('-6:4'), bar('r 6 5 5'), bar('5:4'),
    bar('r -7 -7 -8'), bar('8:4'), bar('r -8 8 -8'), bar('-7 6:3'), bar('r -7 -7 -8'), bar('8:4'), bar('r -8 8 -8'),
    bar('-7:4'), bar('r -7 7 -8'), bar('-7:4'), bar('r 6 -6 -7'), bar('6 5:3'), bar('r 5 5 -7'), bar('-6:4'),
    bar('r 6 5 -4'), bar('5:4'),
  ] },
  { id: 'marcha', title: 'Marcha Soldado (cantiga brasileira)', level: 1, trains: 'marcar bem as batidas', bars: [
    bar('6:2 6 5'), bar('4:2 4 5'), bar('6 6 6 5'), bar('-4:2 r 5'), bar('-5 -5 -5 -4'), bar('6:2 6 -6'), bar('6 -5 5 -4'),
    bar('4:4'),
  ] },
  { id: 'pastorzinho', title: 'O Pastorzinho, Dó-Ré-Mi-Fá (cantiga brasileira)', level: 1, trains: 'andar do 4 ao 6, de furo em furo', bars: [
    bar('4'), bar('-5 5 -4 4'), bar('-4 4 4 4'), bar('-4 4 -4 5'), bar('-5:3 4'), bar('-5 5 -4 4'), bar('-4:2 4 4'),
    bar('-4 4 -4 5'), bar('-5 4 -4 5'), bar('-5:2 -5:2'), bar('-5 4 -4 4'), bar('-4:2 -4:2'), bar('-4 4 6 -5'),
    bar('5:2 5:2'), bar('5 4 -4 5'), bar('-5:2 -5:2'), bar('-5:3'),
  ] },
  { id: 'gato', title: 'Atirei o Pau no Gato (cantiga brasileira)', level: 1, trains: 'notas repetidas e o "miau" no fim', bars: [
    bar('6:3 -5'), bar('5 -4 5 -5'), bar('6:2 6:2'), bar('6:2 -6 6'), bar('-5:2 -5:2'), bar('-5:2 6 -5'), bar('5:2 5:2'),
    bar('5:2 4:2'), bar('-6:2 -6:2'), bar('-6:2 -7 -6'), bar('6:2 6:2'), bar('6:2 -5 5'), bar('6:2 -5 5'), bar('6 -5 5 -4'),
    bar('4:2 -7:2'), bar('7:2 r:2'),
  ] },
  { id: 'peixe', title: 'Peixe Vivo (cantiga brasileira)', level: 2, trains: 'trocar entre soprar e aspirar', bars: [
    bar('5 6'), bar('6 -5 -5 -6'), bar('-6 6 5 6'), bar('6 -5 -4 -5'), bar('-5 5 5 6'), bar('6 -5 -5 -6'), bar('-6 6 5 6'),
    bar('6 -5 -4 -5'), bar('-5 5:3'), bar('r:2 4 4'), bar('-6:3 -7'), bar('7:3 -7'), bar('-6:2 6:2'), bar('r:2 4 4'),
    bar('-6:3 -7'), bar('7:3 -7'), bar('-6:2 6:2'), bar('r:2 5 6'), bar('6 -5 -5 -6'), bar('-6 6 5 6'), bar('6 -5 -4 -5'),
    bar('-5 5 5 6'), bar('6 -5 -5 -6'), bar('-6 6 5 6'), bar('6 -5 -4 -5'), bar('-5 5:3'),
  ] },
  { id: 'pirulito', title: 'Pirulito Que Bate, Bate (cantiga brasileira)', level: 2, trains: 'nota fora da batida', bars: [
    bar('5:0.5 -5:0.5'), bar('6:0.5 6 6:0.5 -5 5'), bar('-6 -6:2 -4:0.5 5:0.5'), bar('-5:0.5 -5 -5:0.5 5 -4'), bar('6:3 5'),
    bar('6:0.5 6 6:0.5 -5 5'), bar('-6 7 -7 -6'), bar('6 -5 5 -4'), bar('4:3'),
  ] },
  { id: 'limao', title: 'O Limão (cantiga brasileira, livro de 1916)', level: 2, trains: 'descer a escala em frases curtas', bars: [
    bar('5:0.5 -5:0.5'), bar('6 7 7 7'), bar('-7 -6:0.5 6:0.5 -5 -5:0.5 6:0.5'), bar('-6 7 -7 -6'),
    bar('-6 6:0.5 -5:0.5 5 6'), bar('6 -5:0.5 5:0.5 -4 -5'), bar('-5 5:0.5 -4:0.5 4 5:0.5 -6:0.5'), bar('6 -5 5 -4'),
    bar('-5 5 -4 4'),
  ] },
  { id: 'alecrim', title: 'Alecrim Dourado (cantiga brasileira)', level: 2, trains: 'notas curtas repetidas', bars: [
    bar('6:2 -5:2'), bar('5 5:0.5 -4:0.5 5 6'), bar('-5:0.5 -5:0.5 -5:0.5 5:0.5 -5 6'),
    bar('-5:0.5 -5:0.5 -5:0.5 5:0.5 -5 6'), bar('5:2 5:2'), bar('6:2 -5:2'), bar('5 5:0.5 -4:0.5 5 6'),
    bar('-5:0.5 -5:0.5 -5:0.5 5:0.5 -5 6'), bar('-5:0.5 -5:0.5 -5:0.5 5:0.5 -5 6'), bar('5:2 5:2'), bar('r 4 -4 4'),
    bar('-6:4'), bar('r -6:0.5 -6:0.5 -6 -7'), bar('6 6:0.5 6:0.5 6 -6'), bar('-5 -5:0.5 -5:0.5 -5 6'), bar('5:4'),
    bar('r 4 -4 4'), bar('-6:4'), bar('r -6:0.5 -6:0.5 -6 -7'), bar('6 6:0.5 6:0.5 6 -6'), bar('-5 -5:0.5 -5:0.5 -5 6'),
    bar('5:4'),
  ] },
  { id: 'escravos', title: 'Escravos de Jó (cantiga brasileira)', level: 3, trains: 'balanço entre o 6 e o -6', bars: [
    bar('6'), bar('7:2 -7 -6'), bar('6:3 -6'), bar('6 -6 6 -5'), bar('5:4'), bar('6:2 5:2'), bar('6:2 5:2'), bar('6 5 6 7'),
    bar('8:3 -8'), bar('7:2 r 6'), bar('-6 6 6 6'), bar('-6 6 6 6'), bar('-6 6 -6 -7'), bar('7:2 r 6'), bar('-6 6 6 6'),
    bar('-6 6 6 6'), bar('-6 6 -6 -7'), bar('7:2 r'),
  ] },
  { id: 'boi', title: 'O Meu Boi Morreu (cantiga brasileira)', level: 3, trains: 'nota repetida e o salto até o -8', bars: [
    bar('5 6 6 6'), bar('6:4'), bar('-5 6 6 6'), bar('6:4'), bar('6 6 7 7'), bar('-6:0.5 -6 6:0.5 -5 -5'),
    bar('-7 -7 -8 -8'), bar('6:4'), bar('5 6 6 6'), bar('6:4'), bar('-5 6 6 6'), bar('6:4'), bar('6 6 7 7'),
    bar('-6:0.5 -6 6:0.5 -5 -5'), bar('-7 -7 -8 -8'), bar('7:4'),
  ] },
  { id: 'sapo', title: 'Sapo Jururu (cantiga brasileira, livro de 1916)', level: 3, trains: 'nota pontuada, do 5 ao -9', bars: [
    bar('6:1.5 -6:0.5 6 5'), bar('7:2 r 6'), bar('-6:2 6 5'), bar('-5:1.5 -5:0.5 r:2'), bar('-8:1.5 -8:0.5 -8 8'),
    bar('-9:1.5 -8:0.5 -7:0.5 6:0.5 6:0.5 r:0.5'), bar('-7:1.5 -7:0.5 -7 -6'), bar('6 7:2 r'),
  ] },
  { id: 'luar', title: 'Luar do Sertão (C. da Paixão Cearense e J. Pernambuco)', level: 3, trains: 'notas longas e bonitas, do -5 ao -9', bars: [
    bar('6'), bar('7:3 -8'), bar('8:3 -8'), bar('-9:3 8'), bar('-8:3 7'), bar('-7:3 -6'), bar('6:2 -5:2'), bar('5:4'),
    bar('r:3 6'), bar('7:3 -8'), bar('8:3 -8'), bar('-9:3 8'), bar('-8:3 7'), bar('-7:3 -6'), bar('6:2 -8:2'), bar('7:4'),
    bar('r 6 -6 -7'), bar('7 7 7 -8'), bar('8 8 8 -8'), bar('-9 -9 -9 8'), bar('-8 -8 -8 7'), bar('-8 -8 7 7'),
    bar('-7 -6 6 -5'), bar('5:4'), bar('r 6 -6 -7'), bar('7 7 7 -8'), bar('8 8 8 -8'), bar('-9 -9 -9 8'), bar('-8 -8 -8 7'),
    bar('-8 -8 7 7'), bar('-7 -6 6 -8'), bar('7:3'),
  ] },
];
