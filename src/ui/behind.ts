// Aviso "Ficaram para trás": lições puladas, com o caminho para a primeira. É só um lembrete.
import type { Stop } from '../lessons/place';

const KEY = 'gaitavoz-tras-';

export interface Behind {
  /** `skipped`: índices das puladas; `now`: a lição aberta. */
  show(skipped: number[], now: number, name: (i: number) => string): void;
}

export function createBehind(course: 'gai' | 'vio', box: HTMLElement, stops: Stop[], go: (i: number) => void): Behind {
  let list: number[] = [];
  const [first, hide] = box.querySelectorAll('button');
  /** Dispensadas neste aparelho; o aviso volta se aparecer outra. */
  const read = (): string[] => {
    try {
      const l = JSON.parse(localStorage.getItem(KEY + course) || '[]');
      return Array.isArray(l) ? l : [];
    } catch {
      return [];
    }
  };
  let off = new Set(read());
  first.onclick = () => go(list[0]);
  hide.onclick = () => {
    off = new Set(list.map((i) => stops[i].key));
    try {
      localStorage.setItem(KEY + course, JSON.stringify([...off]));
    } catch {
      /* sem espaço: vale só até fechar o app */
    }
    box.classList.add('hide');
  };
  return {
    show(skipped, now, name) {
      list = skipped;
      const on = skipped.some((i) => !off.has(stops[i].key)) && !skipped.includes(now);
      box.classList.toggle('hide', !on);
      if (!on) return;
      const n = skipped.length;
      box.querySelector('span')!.textContent =
        (n === 1 ? 'Ficou para trás 1 lição: ' : `Ficaram para trás ${n} lições. Primeira: `) + name(skipped[0]).replace(' · ', '. ');
    },
  };
}
