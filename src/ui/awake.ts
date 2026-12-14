// Mantém a tela acesa durante o treino: microfone ligado ou som tocando.

/** Microfone ligado sem nenhuma nota nem toque por este tempo: a tela pode apagar. */
export const IDLE_MS = 5 * 60_000;

interface Lock { readonly released: boolean; release(): Promise<void> }

export interface Awake {
  /** Nota ouvida ou toque na tela. */
  touch(now: number): void;
  /** Chamar de tempos em tempos. */
  update(now: number, micLive: boolean, playing: boolean): void;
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
    update(now, micLive, playing) {
      if (playing) used = now;
      want = playing || (micLive && now - used < IDLE_MS);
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

/** Liga à página; `micLive` e `playing` são consultados a cada segundo. */
export function setupAwake(micLive: () => boolean, playing: () => boolean): { touch(): void } {
  if (!navigator.wakeLock) return { touch() {} };
  const awake = createAwake(() => navigator.wakeLock.request('screen'));
  const touch = (): void => awake.touch(performance.now());
  const check = (): void => {
    if (document.visibilityState === 'visible') awake.update(performance.now(), micLive(), playing());
  };
  addEventListener('pointerdown', touch, true);
  document.addEventListener('visibilitychange', check);
  setInterval(check, 1000);
  return { touch };
}
