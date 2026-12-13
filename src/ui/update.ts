// Atualização do app instalado: procura versão nova sozinho e pelo botão de Ajustes.
declare const __BUILT__: string;

export type UpdateResult = 'current' | 'updating' | 'offline';

export interface Updater {
  /** Procura agora; com versão nova, recarrega assim que ela estiver pronta. */
  check(): Promise<UpdateResult>;
}

/** "Versão de 13/12/2026, 14:05". */
export const versionText = (): string =>
  'Versão de ' + new Date(__BUILT__).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Pode recarregar sem atrapalhar? Escondido, desde que nada esteja em uso; à vista, só antes do primeiro toque. */
export const canReload = (s: { asked: boolean; busy: boolean; hidden: boolean; touched: boolean }): boolean =>
  s.asked || (!s.busy && (s.hidden || !s.touched));

/** `busy`: tocando, ouvindo ou escrevendo uma canção. */
export function startUpdater(busy: () => boolean): Updater {
  let reg: ServiceWorkerRegistration | undefined;
  let ready = false;
  let asked = false;
  let touched = false;
  const sw = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  const apply = (): void => {
    if (!ready || !canReload({ asked, busy: busy(), hidden: document.hidden, touched })) return;
    ready = false;
    location.reload();
  };
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => (touched = true), true);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      touched = false;
      void reg?.update().catch(() => {});
    }
    apply();
  });
  if (sw && import.meta.env.PROD) {
    // na primeira visita o app ainda não tem versão antiga para trocar
    let had = !!sw.controller;
    sw.addEventListener('controllerchange', () => {
      ready = had || asked;
      had = true;
      apply();
    });
    sw.register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL }).then((r) => (reg = r), () => {});
  }
  return {
    async check() {
      if (ready) {
        asked = true;
        setTimeout(apply, 600);
        return 'updating';
      }
      if (!navigator.onLine) return 'offline';
      if (!reg) return 'current';
      try {
        await reg.update();
      } catch {
        return 'offline';
      }
      if (!reg.installing && !reg.waiting) return 'current';
      asked = true;
      return 'updating';
    },
  };
}
