// Desenhos do violão: braço, acorde e partes do instrumento.
import { noteName } from '../harmonica/harmonica';
import { OPEN, STRINGS, posName, type Pos } from '../guitar/guitar';
import type { ChordShape } from '../guitar/chords';


/**
 * Braço deitado como quem toca o vê: 6ª corda em cima, 1ª embaixo, perto do chão, e a boca à direita.
 * `finger` = dedo da mão direita; o polegar empurra para baixo, os outros puxam para cima.
 */
export function fretboard(p: Pos, finger: string): string {
  const FRETS = Math.max(4, p.f);
  const x0 = 70;
  const w = 184 / FRETS;
  const end = x0 + FRETS * w;
  const hole = end + 52;
  const y = (s: number): number => 40 + (6 - s) * 26;
  let h = `<svg viewBox="0 0 ${end + 100} 216" role="img" aria-label="${posName(p)}"><text class="side" x="${x0}" y="14">Em cima: seu rosto</text><text class="side" x="${x0}" y="212">Embaixo: o chão</text>`;
  h += `<rect class="wood" x="${x0}" y="27" width="${FRETS * w}" height="156" rx="3"/><circle class="mouth" cx="${hole}" cy="105" r="44"/>`;
  for (let f = 0; f <= FRETS; f++) h += `<path class="${f ? 'fret' : 'nut'}" d="M${x0 + f * w} 27V183"/>`;
  for (let f = 1; f <= FRETS; f++) h += `<text class="fn" x="${x0 + (f - 0.5) * w}" y="197">${f === 1 ? 'casa 1' : f}</text>`;
  for (let s = 1; s <= 6; s++) {
    const on = s === p.s ? ' on' : '';
    h += `<path class="string${on}" stroke-width="${(1 + s * 0.45).toFixed(2)}" d="M${x0 - 20} ${y(s)}H${end + 98}"/>`;
    h += `<text class="sn${on}" x="0" y="${y(s) + 5}">${s}ª ${noteName(OPEN[s])}</text>`;
  }
  const cx = x0 + (p.f - 0.5) * w;
  h += p.f
    ? `<circle class="dot" cx="${cx}" cy="${y(p.s)}" r="13"/><text class="dt" x="${cx}" y="${y(p.s) + 6}">${Math.min(p.f, 4)}</text>`
    : `<circle class="open" cx="${x0 - 11}" cy="${y(p.s)}" r="7"/>`;
  const dir = finger === 'p' ? 1 : -1;
  const tip = y(p.s) + dir * 34;
  h += `<path class="pull" d="M${hole + 26} ${y(p.s)}V${tip}M${hole + 18} ${tip - dir * 8}L${hole + 26} ${tip}L${hole + 34} ${tip - dir * 8}"/>`;
  h += `<circle class="hand" cx="${hole}" cy="${y(p.s)}" r="13"/><text class="dt" x="${hole}" y="${y(p.s) + 6}">${finger.toUpperCase()}</text>`;
  return h + '</svg>';
}

/** Desenho do acorde, como nas cifras: braço em pé, 6ª corda à esquerda. `on` = corda da vez. */
export function chordDiagram(c: ChordShape, on?: number): string {
  const rows = 4;
  const gap = 30;
  const top = 52;
  const used = c.frets.filter((f): f is number => !!f);
  // acima da 4ª casa, o desenho começa onde a mão está
  const first = Math.max(...used) > rows ? Math.min(...used) : 1;
  const x = (i: number): number => 34 + i * gap;
  const yOf = (f: number): number => top + (f - first + 0.5) * gap;
  const bottom = top + rows * gap;
  const words = c.frets.map((f, i) => `${STRINGS[i]}ª corda ${f === null ? 'não se toca' : f ? `casa ${f}, dedo ${c.fingers[i]}` : 'solta'}`).join('; ');
  let h = `<svg viewBox="0 0 220 ${bottom + 30}" role="img" aria-label="${c.say}: ${words}"><text class="cn" x="${x(2.5)}" y="22">${c.name}</text>`;
  h += `<rect class="wood" x="${x(0)}" y="${top}" width="${gap * 5}" height="${rows * gap}"/>`;
  for (let f = 0; f <= rows; f++) h += `<path class="${f || first > 1 ? 'fret' : 'nut'}" d="M${x(0)} ${top + f * gap}H${x(5)}"/>`;
  for (let f = 0; f < rows; f++) h += `<text class="fn" x="14" y="${top + (f + 0.5) * gap + 5}">${first + f}</text>`;
  c.frets.forEach((f, i) => {
    const cls = STRINGS[i] === on ? ' on' : '';
    h += `<path class="string${cls}" stroke-width="${(1 + (6 - i) * 0.45).toFixed(2)}" d="M${x(i)} ${top}V${bottom}"/>`;
    if (!f) h += `<text class="xo${cls}" x="${x(i)}" y="${top - 9}">${f === null ? 'X' : 'O'}</text>`;
    h += `<text class="sn${cls}" x="${x(i)}" y="${bottom + 20}">${STRINGS[i]}ª</text>`;
  });
  if (c.barre) h += `<rect class="barre" x="${x(6 - c.barre.to) - 11}" y="${yOf(c.barre.fret) - 11}" width="${(c.barre.to - 1) * gap + 22}" height="22" rx="11"/>`;
  c.frets.forEach((f, i) => {
    if (!f) return;
    if (c.barre?.fret !== f || c.fingers[i] !== 1) h += `<circle class="dot" cx="${x(i)}" cy="${yOf(f)}" r="12"/>`;
    h += `<text class="dt" x="${x(i)}" y="${yOf(f) + 5}">${c.fingers[i]}</text>`;
  });
  return h + '</svg>';
}

export interface Part { id: string; name: string; text: string }
export const GUITAR_PARTS: Part[] = [
  { id: 'mao', name: 'Mão', text: 'Também chamada de cabeça. É a ponta do violão, onde ficam as tarraxas.' },
  { id: 'tarraxas', name: 'Tarraxas', text: 'Esticam ou soltam as cordas. É nelas que se afina: girar para esticar deixa o som mais agudo.' },
  { id: 'pestana', name: 'Pestana', text: 'A peça clara entre a mão e o braço, que separa e apoia as cordas. O mesmo nome vale para a técnica de apertar várias cordas com um dedo.' },
  { id: 'braco', name: 'Braço', text: 'A parte comprida que a mão esquerda segura. O polegar fica atrás, e os outros dedos, na frente.' },
  { id: 'trastes', name: 'Trastes', text: 'Os filetes de metal que dividem o braço. A corda encosta neles, e isso define a nota. Aperte bem perto do traste, não em cima.' },
  { id: 'casas', name: 'Casas', text: 'Os espaços entre os trastes, contados a partir da mão. Cada casa sobe um semitom.' },
  { id: 'escala', name: 'Escala', text: 'A madeira da frente do braço, onde os dedos apertam. Escala também é o nome de uma fila de notas em ordem.' },
  { id: 'cordas', name: 'Cordas', text: 'São seis, contadas de baixo para cima: a 1ª é a mais fina. No violão de nylon, as três finas são lisas e as três grossas têm um fio de metal enrolado.' },
  { id: 'tampo', name: 'Tampo', text: 'A madeira da frente do corpo. Vibra com as cordas e faz a maior parte do som.' },
  { id: 'boca', name: 'Boca', text: 'A abertura redonda, por onde sai boa parte do som. Tocar perto dela dá um som mais doce.' },
  { id: 'corpo', name: 'Corpo', text: 'A caixa inteira: tampo na frente, fundo atrás e as laterais em volta. É ela que aumenta o som das cordas.' },
  { id: 'rastilho', name: 'Rastilho', text: 'O filete claro em cima do cavalete. Apoia as cordas e passa a vibração delas para o tampo.' },
  { id: 'cavalete', name: 'Cavalete', text: 'A peça de madeira colada no tampo, onde as cordas ficam presas.' },
];

/** Violão deitado, com a mão à esquerda. Cada parte responde ao toque. */
export function guitarParts(on: string): string {
  const g = (id: string, art: string): string => `<g data-part="${id}" class="${id === on ? 'on' : ''}">${art}</g>`;
  const frets = Array.from({ length: 11 }, (_, i) => 78 + i * 12 - i * i * 0.18);
  const strings = Array.from({ length: 6 }, (_, i) => `M62 ${75 + i * 4}H303`).join('');
  return (
    '<svg viewBox="0 0 360 170" aria-hidden="true">' +
    g('corpo', '<path class="pside" d="M190 85C190 48 214 34 236 38C254 41 258 50 270 46C296 22 352 30 352 85C352 140 296 148 270 124C258 120 254 129 236 132C214 136 190 122 190 85Z"/>') +
    g('tampo', '<path class="ptop" d="M196 85C196 54 216 41 236 45C252 48 258 57 272 52C296 32 345 38 345 85C345 132 296 138 272 118C258 113 252 122 236 125C216 129 196 116 196 85Z"/>') +
    g('boca', '<circle class="pmouth" cx="232" cy="85" r="18"/>') +
    g('mao', '<path class="phead" d="M8 62L58 70V100L8 108C3 100 3 70 8 62Z"/>') +
    g('tarraxas', [16, 30, 44].map((x) => `<rect class="ppeg" x="${x}" y="50" width="8" height="12" rx="3"/><rect class="ppeg" x="${x}" y="108" width="8" height="12" rx="3"/>`).join('')) +
    g('braco', '<rect class="pneck" x="62" y="67" width="150" height="36" rx="2"/>') +
    g('escala', '<rect class="pboard" x="62" y="71" width="154" height="28"/>') +
    g('casas', `<rect class="pfret" x="${frets[1] + 2}" y="71" width="${frets[2] - frets[1] - 3}" height="28"/><rect class="pfret" x="${frets[3] + 2}" y="71" width="${frets[4] - frets[3] - 3}" height="28"/>`) +
    g('trastes', frets.map((x) => `<path class="pwire" d="M${x} 71V99"/>`).join('')) +
    g('pestana', '<rect class="pnut" x="57" y="69" width="6" height="32" rx="1"/>') +
    g('cavalete', '<rect class="pbridge" x="296" y="62" width="15" height="46" rx="3"/>') +
    g('cordas', `<path class="pstr" d="${strings}"/><path class="phit" d="M110 85H290"/>`) +
    g('rastilho', '<rect class="pnut" x="297" y="69" width="4" height="32" rx="1"/>') +
    '</svg>'
  );
}
