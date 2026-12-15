import { describe, expect, it } from 'vitest';
import { HARP_PARTS, harpFront, mouthArt } from '../src/ui/harpArt';
import { CHAPTERS } from '../src/theory/chapters';

describe('Desenhos da gaita', () => {
  it('partes da gaita: quatro, cada uma tocável no desenho', () => {
    expect(HARP_PARTS.map((p) => p.id)).toEqual(['furos', 'pente', 'placas', 'tampas']);
    const svg = harpFront({ on: 'pente' });
    for (const p of HARP_PARTS) expect(svg).toContain(`data-part="${p.id}"`);
    expect(svg).toContain('class="on"');
  });
  it('dez furos numerados, e o destaque só nos pedidos', () => {
    const svg = harpFront({ hi: [4, 5, 6, 7], sides: true });
    expect(svg.match(/class="hhole/g)).toHaveLength(10);
    expect(svg.match(/hhole hi/g)).toHaveLength(4);
    expect(svg).toContain('>10<');
    expect(svg).toContain('graves');
  });
  it('nota limpa: certo e errado lado a lado', () => {
    const svg = mouthArt();
    expect(svg).toContain('Um furo');
    expect(svg).toContain('Dois furos');
  });
  it('o capítulo Partes da gaita usa o desenho', () => {
    expect(CHAPTERS.find((c) => c.id === 'G.1')?.art).toBe('gaita');
  });
});
