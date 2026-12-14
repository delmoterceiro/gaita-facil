import { describe, expect, it } from 'vitest';
import { createAwake, IDLE_MS } from '../src/ui/awake';

function setup(deny = false) {
  const locks: { released: boolean; release(): Promise<void> }[] = [];
  const s = { deny, locks, asks: 0, on: () => locks.some((l) => !l.released) };
  const awake = createAwake(async () => {
    s.asks++;
    if (s.deny) throw new Error('recusado');
    const l = { released: false, async release() { l.released = true; } };
    locks.push(l);
    return l;
  });
  return { awake, s };
}
const wait = (): Promise<void> => new Promise((r) => setTimeout(r));

describe('tela acesa', () => {
  it('só pede com microfone ligado ou som tocando, e solta ao parar', async () => {
    const { awake, s } = setup();
    awake.touch(0);
    awake.update(0, false, false);
    expect(s.asks).toBe(0);
    awake.update(1, true, false);
    await wait();
    awake.update(2, true, false);
    expect([s.on(), s.asks]).toEqual([true, 1]);
    awake.update(3, false, false);
    expect(s.on()).toBe(false);
    awake.update(4, false, true);
    await wait();
    expect(s.on()).toBe(true);
  });

  it('solta depois de 5 minutos sem nota e volta ao ouvir outra', async () => {
    const { awake, s } = setup();
    awake.touch(0);
    awake.update(0, true, false);
    await wait();
    awake.update(IDLE_MS - 1, true, false);
    expect(s.on()).toBe(true);
    awake.update(IDLE_MS, true, false);
    expect(s.on()).toBe(false);
    awake.touch(IDLE_MS + 5);
    awake.update(IDLE_MS + 6, true, false);
    await wait();
    expect(s.on()).toBe(true);
  });

  it('música longa não conta como parada', async () => {
    const { awake, s } = setup();
    awake.update(0, true, true);
    await wait();
    awake.update(IDLE_MS * 2, true, true);
    awake.update(IDLE_MS * 2 + 1000, true, false);
    expect(s.on()).toBe(true);
  });

  it('pede de novo quando o sistema solta ou recusa', async () => {
    const { awake, s } = setup(true);
    awake.update(0, true, false);
    await wait();
    s.deny = false;
    awake.update(1, true, false);
    await wait();
    expect([s.on(), s.asks]).toEqual([true, 2]);
    s.locks[0].released = true;
    awake.update(2, true, false);
    await wait();
    expect([s.on(), s.asks]).toEqual([true, 3]);
  });

  it('desligou antes de a resposta chegar: não fica presa', async () => {
    const { awake, s } = setup();
    awake.update(0, true, false);
    awake.update(1, false, false);
    await wait();
    expect(s.on()).toBe(false);
  });
});
