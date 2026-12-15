// Desenhos da gaita: as partes (com toque), os furos e o bico num furo só. Feitos para este app.
import type { Part } from './guitarArt';

export const HARP_PARTS: Part[] = [
  { id: 'furos', name: 'Furos', text: 'São dez, numerados de 1 a 10 na tampa de cima. Os graves ficam à esquerda, e os agudos, à direita. Os lábios cobrem um furo de cada vez.' },
  { id: 'pente', name: 'Pente', text: 'O miolo de plástico ou madeira, no meio da gaita. Ele divide o ar em dez canais, um para cada furo.' },
  { id: 'placas', name: 'Placas e palhetas', text: 'Duas chapas finas, uma em cima e outra embaixo do pente. Cada uma tem dez palhetas, lâminas que vibram com o ar: as de cima tocam quando você sopra; as de baixo, quando aspira.' },
  { id: 'tampas', name: 'Tampas', text: 'As chapas de metal por fora, em cima e embaixo. Protegem as palhetas e jogam o som para a frente. Segure a gaita por elas.' },
];

const X0 = 40;
const HOLE = 28;
const holeX = (n: number): number => X0 + (n - 1) * HOLE;

/** Gaita de frente, com os furos à vista. `hi`: furos em destaque; `on`: parte acesa (desenho das partes). */
export function harpFront(o: { on?: string; hi?: number[]; sides?: boolean } = {}): string {
  const g = (id: string, art: string): string => (o.on === undefined ? art : `<g data-part="${id}" class="${id === o.on ? 'on' : ''}">${art}</g>`);
  const holes = Array.from({ length: 10 }, (_, i) => {
    const n = i + 1;
    return `<rect class="hhole${o.hi?.includes(n) ? ' hi' : ''}" x="${holeX(n) + 6}" y="70" width="16" height="20" rx="3"/>`;
  }).join('');
  const nums = Array.from({ length: 10 }, (_, i) => `<text class="hnum" x="${holeX(i + 1) + 14}" y="44">${i + 1}</text>`).join('');
  return (
    '<svg viewBox="0 0 360 150" role="img" aria-label="Gaita de frente, com os dez furos numerados">' +
    g('tampas', `<path class="hcover" d="M${X0 - 14} 56L${X0 - 4} 28H${X0 + 284}L${X0 + 294} 56Z"/><path class="hcover" d="M${X0 - 14} 104L${X0 - 4} 128H${X0 + 284}L${X0 + 294} 104Z"/>`) +
    g('placas', `<rect class="hplate" x="${X0 - 16}" y="56" width="312" height="6"/><rect class="hplate" x="${X0 - 16}" y="98" width="312" height="6"/>`) +
    g('pente', `<rect class="hcomb" x="${X0 - 12}" y="62" width="304" height="36"/>`) +
    g('furos', holes + nums) +
    (o.sides ? `<text class="hside" x="${X0}" y="146">← graves</text><text class="hside end" x="${X0 + 280}" y="146">agudos →</text>` : '') +
    '</svg>'
  );
}

/** Nota limpa: o bico cobre um furo só; dois furos soam juntos. */
export function mouthArt(): string {
  const panel = (dx: number, ok: boolean): string => {
    const holes = [3, 4, 5].map((n, i) => `<rect class="hhole" x="${dx + 18 + i * 44}" y="44" width="22" height="26" rx="4"/><text class="hnum" x="${dx + 29 + i * 44}" y="30">${n}</text>`).join('');
    const lips = ok ? `<ellipse class="hlips" cx="${dx + 73}" cy="57" rx="26" ry="22"/>` : `<ellipse class="hlips" cx="${dx + 95}" cy="57" rx="50" ry="24"/>`;
    return `<rect class="hcomb" x="${dx + 6}" y="38" width="144" height="38" rx="4"/>${holes}${lips}<text class="hcap${ok ? ' ok' : ''}" x="${dx + 78}" y="104">${ok ? '✓ Um furo: som limpo' : '✗ Dois furos: som sujo'}</text>`;
  };
  return `<svg viewBox="0 0 330 116" role="img" aria-label="Certo: o bico cobre só o furo 4. Errado: os lábios pegam o 4 e o 5.">${panel(0, true)}${panel(170, false)}</svg>`;
}
