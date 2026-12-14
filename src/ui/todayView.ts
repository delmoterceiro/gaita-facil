// Tela "Hoje": continuar de onde parou, com um convite. Sem meta, sequência nem tempo.
import { $ } from './dom';

export function setupToday(canGo: () => boolean, go: () => void): { open(): void } {
  const box = $<HTMLDialogElement>('today');
  $('d-go').onclick = () => {
    box.close();
    go();
  };
  $('d-close').onclick = () => box.close();
  box.onclick = (e) => e.target === box && box.close();
  return {
    open() {
      $('d-go').classList.toggle('hide', !canGo());
      if (!box.open) box.showModal();
    },
  };
}
