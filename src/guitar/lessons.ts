// Lições de violão: cordas soltas e primeiras casas. Textos escritos para este app.
import { parsePos, type Pos } from './guitar';

export interface GuitarLesson {
  id: string;
  title: string;
  text: string;
  seq: Pos[];
  /** Vezes para concluir. */
  times: number;
}
const L = (id: string, title: string, text: string, seq: string, times = 3): GuitarLesson =>
  ({ id: 'v:' + id, title: `${id} · ${title}`, text, seq: seq.split(' ').map(parsePos), times });

export const GUITAR_LESSONS: GuitarLesson[] = [
  L('1', 'As cordas finas', 'As cordas são contadas de baixo para cima: a 1ª é a mais fina, perto do chão. Soltas, a 1ª é Mi, a 2ª é Si e a 3ª é Sol. Puxe uma de cada vez com o indicador ou o médio, e deixe soar.', '1:0 2:0 3:0 2:0 1:0'),
  L('2', 'As cordas grossas', 'A 4ª é Ré, a 5ª é Lá e a 6ª, a mais grossa, é Mi. Use o polegar, empurrando a corda para baixo. A 1ª e a 6ª são Mi: o mesmo nome, duas oitavas de distância.', '4:0 5:0 6:0 5:0 4:0'),
  L('3', 'As seis cordas', 'Da mais grossa à mais fina: Mi, Lá, Ré, Sol, Si, Mi. Vale decorar: todo acorde e toda escala partem daqui.', '6:0 5:0 4:0 3:0 2:0 1:0'),
  L('4', 'Casas e dedos na 1ª corda', 'Casa é o espaço entre dois trastes, e cada uma sobe um semitom. Aperte com a ponta do dedo, bem perto do traste do lado da boca. Casa 1, dedo 1 (indicador); casa 3, dedo 3 (anelar). Se zumbir, chegue mais perto do traste.', '1:0 1:1 1:3 1:1 1:0'),
  L('5', 'Si, Dó e Ré na 2ª corda', 'As mesmas casas da lição anterior, agora na 2ª corda. Deixe os dedos arqueados, para não encostarem na 1ª.', '2:0 2:1 2:3 2:1 2:0'),
  L('6', 'Sol e Lá na 3ª corda', 'Aqui a nota nova está na casa 2, com o dedo 2 (médio).', '3:0 3:2 3:0 3:2'),
  L('7', 'Ode à Alegria (Beethoven)', 'Sua primeira melodia, com notas das cordas 1 e 2. Comece devagar: o app espera você.', '1:0 1:0 1:1 1:3 1:3 1:1 1:0 2:3 2:1 2:1 2:3 1:0 1:0 2:3 2:3', 2),
  L('8', 'Ré, Mi e Fá na 4ª corda', 'Casas 2 e 3, com os dedos 2 e 3. Puxe com o polegar.', '4:0 4:2 4:3 4:2 4:0'),
  L('9', 'Lá, Si e Dó na 5ª corda', 'O mesmo desenho da 4ª corda. Este Dó, na casa 3, é o baixo do acorde de Dó maior.', '5:0 5:2 5:3 5:2 5:0'),
  L('10', 'Mi, Fá e Sol na 6ª corda', 'Casas 1 e 3. O Sol da casa 3 é o baixo do acorde de Sol maior. Corda grossa pede um pouco mais de força na ponta do dedo.', '6:0 6:1 6:3 6:1 6:0'),
  L('11', 'A escala de Dó', 'Oito notas, do Dó ao Dó, passando por quatro cordas. Use o dedo do número da casa.', '5:3 4:0 4:2 4:3 3:0 3:2 2:0 2:1'),
  L('12', 'Brilha, Brilha, Estrelinha', 'A melodia que você já toca na gaita, agora nas cordas graves do violão.', '5:3 5:3 3:0 3:0 3:2 3:2 3:0 4:3 4:3 4:2 4:2 4:0 4:0 5:3', 2),
];
