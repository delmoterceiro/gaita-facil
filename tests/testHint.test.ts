import { describe, expect, it } from 'vitest';
import { pendingAt } from '../src/ui/testHint';
import { TEST_PLACE } from '../src/appTests';

describe('Aviso de teste na tela', () => {
  it('mostra só os testes sem resposta do lugar aberto', () => {
    expect(pendingAt(['t:G.1'], {}).map((t) => t.id)).toEqual(['A30']);
    expect(pendingAt(['t:G.1'], { A30: { ok: true, at: 1 } })).toEqual([]);
    expect(pendingAt(['lic', 'g:n1'], {}).map((t) => t.id).sort()).toEqual(['A31', 'G29', 'G31', 'G32']);
  });
  it('lugar sem teste não mostra nada', () => {
    expect(pendingAt(['g:nada'], {})).toEqual([]);
  });
  it('todo teste com lugar existe na lista', () => {
    for (const id of Object.keys(TEST_PLACE)) expect(pendingAt([TEST_PLACE[id]], {}).some((t) => t.id === id) ).toBe(!['G1', 'G6'].includes(id));
  });
});
