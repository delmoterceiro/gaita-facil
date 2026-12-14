// Mantém a tela acesa com o app aberto na frente, seja qual for o limite do celular.

/** Sem toque, nota ou som por este tempo: a tela pode apagar (bateria e marca na tela). */
export const IDLE_MS = 15 * 60_000;

interface Lock { readonly released: boolean; release(): Promise<void> }

export interface Awake {
  /** Nota ouvida ou toque na tela. */
  touch(now: number): void;
  /** Chamar de tempos em tempos. */
  update(now: number, playing: boolean): void;
}

/** `request`: pede a tela acesa; recusa (economia de bateria, app escondido) vira nova tentativa na próxima chamada. */
export function createAwake(request: () => Promise<Lock>): Awake {
  let used = 0;
  let want = false;
  let lock: Lock | null = null;
  let asking = false;

  return {
    touch(now) {
      used = now;
    },
    update(now, playing) {
      if (playing) used = now;
      want = now - used < IDLE_MS;
      if (!want) {
        void lock?.release().catch(() => {});
        lock = null;
        return;
      }
      // o sistema solta a tela quando o app sai da frente
      if (asking || (lock && !lock.released)) return;
      asking = true;
      request().then((l) => {
        if (want) lock = l;
        else void l.release().catch(() => {});
      }, () => {}).finally(() => (asking = false));
    },
  };
}

/** Liga à página; `playing` é consultado a cada segundo. */
export function setupAwake(playing: () => boolean): { touch(): void } {
  if (!navigator.wakeLock) return { touch() {} };
  const awake = createAwake(() => navigator.wakeLock.request('screen'));
  const touch = (): void => awake.touch(performance.now());
  const check = (): void => {
    if (document.visibilityState === 'visible') awake.update(performance.now(), playing());
  };
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, touch, { capture: true, passive: true });
  // voltar ao app conta como uso
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') touch();
    check();
  });
  setInterval(check, 1000);
  return { touch };
}
