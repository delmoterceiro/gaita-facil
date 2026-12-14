// Janela para colar ou abrir uma música em ABC; o resultado vai para o editor de canções.
import { abcTitle, readAbc, splitAbc, type AbcSong } from '../lessons/abc';
import { MAX_NOTES } from '../lessons/mySongs';
import { $, escapeHtml, pickFile } from './dom';

export function createAbcView(use: (song: AbcSong) => void): { open(): void } {
  const box = $<HTMLDialogElement>('abc');
  const text = $<HTMLTextAreaElement>('b-text');
  const pick = $<HTMLSelectElement>('b-pick');
  let tunes: string[] = [];
  let song: AbcSong | null = null;

  function show(): void {
    const tune = tunes[Number(pick.value)];
    song = tune ? readAbc(tune) : null;
    const tooLong = song && song.notes > MAX_NOTES ? `São ${song.notes} notas; o máximo é ${MAX_NOTES}.` : '';
    const error = song ? song.error || tooLong : text.value.trim() ? 'Isto não parece ABC. Copie tudo, desde a linha que começa com "X:", com a linha "K:".' : '';
    $('b-msg').textContent = error || (song ? `${song.title}: ${song.notes} notas.` : '');
    $('b-msg').classList.toggle('err', !!error);
    $('b-changes').innerHTML = song && !error ? song.changes.map((c) => `<li>${escapeHtml(c)}</li>`).join('') : '';
    $<HTMLButtonElement>('b-use').disabled = !song || !!error;
  }
  function load(): void {
    tunes = splitAbc(text.value);
    pick.innerHTML = tunes.map((t, i) => `<option value="${i}">${escapeHtml(abcTitle(t))}</option>`).join('');
    $('b-pickbox').classList.toggle('hide', tunes.length < 2);
    show();
  }
  text.oninput = load;
  pick.onchange = show;
  $('b-file').onclick = async () => {
    const file = await pickFile();
    if (!file) return;
    text.value = await file.text().catch(() => '');
    load();
    if (!tunes.length) {
      $('b-msg').textContent = `"${file.name}" não tem música em ABC.`;
      $('b-msg').classList.add('err');
    }
  };
  $('b-cancel').onclick = () => box.close();
  $('b-use').onclick = () => {
    if (!song) return;
    box.close();
    use(song);
  };

  return {
    open() {
      text.value = '';
      load();
      box.showModal();
    },
  };
}
