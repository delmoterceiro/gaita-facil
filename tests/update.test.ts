import { describe, expect, it } from 'vitest';
import { canReload } from '../src/ui/update';

describe('Atualização', () => {
  const s = { asked: false, busy: false, hidden: false, touched: false };
  it('recarrega ao abrir ou escondido, nunca no meio do uso', () => {
    expect(canReload(s)).toBe(true);
    expect(canReload({ ...s, touched: true })).toBe(false);
    expect(canReload({ ...s, touched: true, hidden: true })).toBe(true);
    expect(canReload({ ...s, hidden: true, busy: true })).toBe(false);
    expect(canReload({ ...s, touched: true, busy: true, asked: true })).toBe(true);
  });
});
