// Conta em silêncio o tempo de prática e de teoria; só aparece no resumo, em Ajustes.
import { addSeconds, studySummary, type Study } from '../practice';
import { saveProgress, type Progress } from '../storage';
import { $ } from './dom';

const KEY = 'gaitavoz-ap';
/** Grava a cada minuto de estudo, e ao sair do app. */
const SAVE_EVERY = 60;

/** Nome curto deste aparelho, só para somar o tempo de cada um. */
function deviceId(): string {
  try {
    const old = localStorage.getItem(KEY);
    if (old) return old;
    const id = Math.random().toString(36).slice(2, 8);
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return 'x';
  }
}

/** `studying`: o que está acontecendo agora; consultado a cada segundo. Devolve como esconder o resumo. */
export function setupStudyTime(progress: Progress, studying: () => Study | null): { hide(): void } {
  const device = deviceId();
  let unsaved = 0;

  function save(): void {
    if (!unsaved) return;
    unsaved = 0;
    saveProgress(progress);
  }
  setInterval(() => {
    const what = document.hidden ? null : studying();
    if (!what) return;
    addSeconds((progress.days ??= {}), new Date(), device, 1, what);
    if (++unsaved >= SAVE_EVERY) save();
  }, 1000);
  document.addEventListener('visibilitychange', () => document.hidden && save());
  addEventListener('pagehide', save);

  $('sumbtn').onclick = () => {
    $('sumout').innerHTML = studySummary(progress.days).map((l, i) => (i ? `<b>${l}</b>` : `<span>${l}</span>`)).join('');
  };
  return { hide: () => $('sumout').replaceChildren() };
}
