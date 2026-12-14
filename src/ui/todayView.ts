// Tela "Hoje": três caminhos para começar. Sem meta, sequência nem tempo.
import { $ } from './dom';

export type Start = 'go' | 'warm' | 'song';

/** `inst`: instrumento aberto por último. */
export function setupToday(inst: () => 'gaita' | 'violao' | undefined, go: (to: Start) => void): { open(): void } {
  const box = $<HTMLDialogElement>('today');
  for (const to of ['go', 'warm', 'song'] as const)
    $('d-' + to).onclick = () => {
      box.close();
      go(to);
    };
  $('d-close').onclick = () => box.close();
  box.onclick = (e) => e.target === box && box.close();
  return {
    open() {
      $('d-go').classList.toggle('hide', !inst());
      // a nota longa é da gaita
      $('d-warm').classList.toggle('hide', inst() === 'violao');
      if (!box.open) box.showModal();
    },
  };
}
