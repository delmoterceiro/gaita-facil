// Janela para escrever uma canção: texto com os furos e um teclado de gaita.
import { SongPlayer } from '../audio/songPlayer';
import { parseSong, type MySong } from '../lessons/mySongs';
import { $ } from './dom';

const LISTEN_BPM = 75;
const LENGTHS: [string, string, string][] = [
  ['½', ':0,5', 'meia batida'], ['1', '', 'uma batida'], ['1½', ':1,5', 'uma batida e meia'],
  ['2', ':2', 'duas batidas'], ['3', ':3', 'três batidas'], ['4', ':4', 'quatro batidas'],
];

export interface SongEditor {
  readonly isOpen: boolean;
  /** Sem canção: escreve uma nova. */
  open(song?: MySong): void;
}

export function createSongEditor(h: {
  /** false: o aparelho não deixou gravar. */
  save(song: MySong): boolean;
  remove(id: string): void;
  muteUntil(t: number): void;
}): SongEditor {
  const box = $<HTMLDialogElement>('editor');
  const title = $<HTMLInputElement>('e-name');
  const meter = $<HTMLSelectElement>('e-meter');
  const text = $<HTMLTextAreaElement>('e-text');
  const player = new SongPlayer();
  let id = '';
  let length = '';
  let before = '';
  /** Botão que espera um segundo toque para apagar ou descartar. */
  let armed: HTMLElement | null = null;

  const state = (): string => JSON.stringify([title.value, meter.value, text.value]);
  const parsed = () => parseSong(text.value, Number(meter.value));
  const say = (t: string, err = false): void => {
    $('e-msg').textContent = t;
    $('e-msg').classList.toggle('err', err);
  };

  function disarm(): void {
    armed = null;
    $('e-del').textContent = 'Apagar canção';
    $('e-cancel').textContent = 'Cancelar';
  }

  /** Só a partir do segundo toque seguido a ação acontece. */
  function confirmed(btn: HTMLElement, ask: string): boolean {
    if (armed === btn) return true;
    disarm();
    armed = btn;
    btn.textContent = ask;
    return false;
  }

  function changed(): void {
    player.stop();
    disarm();
    const p = parsed();
    if (!text.value.trim()) say('Toque nos furos ou digite. Exemplo: 4 -4 5:2');
    else if (p.error) say(p.error, true);
    else say(`${p.notes} notas em ${p.bars.length} ${p.bars.length === 1 ? 'compasso' : 'compassos'}.`);
  }

  function insert(word: string): void {
    const a = text.value.slice(0, text.selectionStart);
    const b = text.value.slice(text.selectionEnd);
    const left = a && !/\s$/.test(a) ? a + ' ' : a;
    text.value = left + word + (b && !/^\s/.test(b) ? ' ' : '') + b;
    text.selectionStart = text.selectionEnd = left.length + word.length;
    text.scrollTop = b ? text.scrollTop : text.scrollHeight;
    changed();
  }

  /** Tira a seleção ou a nota antes do cursor. */
  function erase(): void {
    const a = text.value.slice(0, text.selectionStart);
    const b = text.value.slice(text.selectionEnd);
    const left = text.selectionStart === text.selectionEnd ? a.replace(/\S+\s*$|\s+$/, '').trimEnd() : a;
    text.value = left + b;
    text.selectionStart = text.selectionEnd = left.length;
    changed();
  }

  const key = (hole: number): string =>
    `<button type="button" class="${hole < 0 ? 'draw' : 'blow'}" data-h="${hole}" aria-label="${hole < 0 ? 'Aspire' : 'Sopre'} o ${Math.abs(hole)}">${hole}</button>`;
  const half = (from: number): string => {
    const five = [0, 1, 2, 3, 4].map((i) => from + i);
    return `<div class="keys">${five.map(key).join('')}${five.map((n) => key(-n)).join('')}</div>`;
  };
  $('e-keys').innerHTML = half(1) + half(6);
  $('e-keys').onclick = (e) => {
    const hole = (e.target as HTMLElement).closest('button')?.dataset.h;
    if (hole) insert(hole + length);
  };
  $('e-len').innerHTML = LENGTHS.map(([label, value, name]) => `<button type="button" data-v="${value}" aria-label="${name}">${label}</button>`).join('');
  function setLength(v: string): void {
    length = v;
    $('e-len').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  }
  $('e-len').onclick = (e) => {
    const v = (e.target as HTMLElement).closest('button')?.dataset.v;
    if (v !== undefined) setLength(v);
  };
  $('e-rest').onclick = () => insert('p' + length);
  $('e-erase').onclick = erase;
  text.oninput = title.oninput = meter.onchange = changed;

  $('e-listen').onclick = () => {
    if (player.playing) return player.stop();
    const p = parsed();
    if (p.error) return say(p.error, true);
    const notes = p.bars.flat();
    $('e-listen').textContent = 'Parar';
    h.muteUntil(Infinity);
    player.play({ bars: p.bars, meter: Number(meter.value) }, LISTEN_BPM, { melody: true, click: false, countIn: false },
      (pos) => say(`Tocando a nota ${notes.slice(0, pos.note + 1).filter((n) => n.hole).length} de ${p.notes}.`),
      () => {
        $('e-listen').textContent = 'Ouvir';
        h.muteUntil(performance.now() + 400);
        say(`${p.notes} notas em ${p.bars.length} ${p.bars.length === 1 ? 'compasso' : 'compassos'}.`);
      });
  };

  function close(): void {
    player.stop();
    box.close();
  }
  $('e-save').onclick = () => {
    const name = title.value.trim();
    if (!name) {
      say('Dê um nome para a canção.', true);
      return title.focus();
    }
    const p = parsed();
    if (p.error) return say(p.error, true);
    player.stop();
    const ok = h.save({ id: id || 'u' + Date.now().toString(36), title: name, meter: Number(meter.value), text: text.value.trim() });
    if (!ok) return say('O aparelho não deixou salvar. Libere espaço, ou copie o texto antes de sair.', true);
    close();
  };
  function cancel(): void {
    if (state() === before || confirmed($('e-cancel'), 'Descartar?')) close();
    else say('Há mudanças não salvas. Toque de novo para descartar.', true);
  }
  $('e-cancel').onclick = cancel;
  // Esc ou o "voltar" do celular
  box.oncancel = (e) => {
    e.preventDefault();
    cancel();
  };
  box.onclose = () => player.stop();
  $('e-del').onclick = () => {
    if (!confirmed($('e-del'), 'Apagar mesmo?')) return say('Toque de novo para apagar. Não dá para desfazer.', true);
    h.remove(id);
    close();
  };

  return {
    get isOpen() {
      return box.open;
    },
    open(song) {
      id = song?.id ?? '';
      title.value = song?.title ?? '';
      meter.value = String(song?.meter ?? 4);
      text.value = song?.text ?? '';
      text.selectionStart = text.selectionEnd = text.value.length;
      $('e-title').textContent = song ? 'Editar canção' : 'Nova canção';
      $('e-del').classList.toggle('hide', !song);
      setLength('');
      before = state();
      changed();
      box.showModal();
      $('e-scroll').scrollTop = 0;
    },
  };
}
