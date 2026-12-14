// Janela de busca: todas as músicas da gaita, por nome, dificuldade e furos já treinados.
import type { Song } from '../lessons/course';
import { findSongs, knownHoles } from '../lessons/finder';
import { songDone } from '../lessons/training';
import type { Progress } from '../storage';
import { $, escapeHtml } from './dom';

export function createSongFinder(progress: Progress, songs: () => Song[], pick: (id: string) => void): { open(): void } {
  const box = $<HTMLDialogElement>('find');
  const text = $<HTMLInputElement>('f-text');
  const max = $<HTMLSelectElement>('f-max');
  const only = $<HTMLInputElement>('f-known');
  let known = new Set<string>();

  function render(): void {
    const list = findSongs(songs(), known, { text: text.value, max: Number(max.value), onlyKnown: only.checked });
    $('f-sum').textContent = only.checked && !known.size ? 'Este filtro começa a valer quando você concluir a primeira lição ou música.'
      : list.length ? `${list.length} ${list.length === 1 ? 'música' : 'músicas'}, da mais fácil à mais difícil.`
      : 'Nenhuma música assim. Mude o nome ou os filtros.';
    $('f-list').innerHTML = list
      .map(({ song, level, missing }) => {
        const holes = !known.size ? '' : missing.length ? ` · Furos novos: ${missing.join(', ')}` : ' · Você já sabe todos os furos';
        return `<li><button data-id="${escapeHtml(song.id)}"><b>${songDone(progress, song) ? '✓ ' : ''}${escapeHtml(song.title)}</b><small>Dificuldade ${level} de 5${holes}</small></button></li>`;
      })
      .join('');
    $('f-list').scrollTop = 0;
  }
  text.oninput = max.onchange = only.onchange = render;
  $('f-list').onclick = (e) => {
    const id = (e.target as HTMLElement).closest('button')?.dataset.id;
    if (!id) return;
    box.close();
    pick(id);
  };
  $('f-close').onclick = () => box.close();

  return {
    open() {
      known = knownHoles(progress, songs());
      box.showModal();
      render();
      // no celular, o teclado cobriria a lista logo de cara
      if (matchMedia('(pointer:coarse)').matches) $('f-title').focus();
    },
  };
}
