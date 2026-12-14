// Janela para escrever uma canção: texto com os furos e um teclado de gaita.
import { SongPlayer } from '../audio/songPlayer';
import { parseSong, type MySong } from '../lessons/mySongs';
import { humToHoles, type HumFrame, type HumKey } from '../singing/hum';
import { $, onClosed } from './dom';

const LISTEN_BPM = 75;
const MAX_HUM_MS = 30000;
const SING = 'Cantar e achar os furos';
const LENGTHS: [string, string, string][] = [
  ['½', ':0,5', 'meia batida'], ['1', '', 'uma batida'], ['1½', ':1,5', 'uma batida e meia'],
  ['2', ':2', 'duas batidas'], ['3', ':3', 'três batidas'], ['4', ':4', 'quatro batidas'],
];

export interface SongEditor {
  readonly isOpen: boolean;
  /** Sem canção: escreve uma nova. Sem `id`: nova, já preenchida. */
  open(song?: MySong): void;
  /** Quadro do microfone: vale só enquanto a pessoa canta. */
  hear(f: number, level: number): void;
  micOff(): void;
}

export function createSongEditor(h: {
  /** false: o aparelho não deixou gravar. */
  save(song: MySong): boolean;
  remove(id: string): void;
  muteUntil(t: number): void;
  /** Liga o microfone; devolve o que deu errado. */
  startMic(): Promise<string>;
}): SongEditor {
  const box = $<HTMLDialogElement>('editor');
  const title = $<HTMLInputElement>('e-name');
  const meter = $<HTMLSelectElement>('e-meter');
  const text = $<HTMLTextAreaElement>('e-text');
  const player = new SongPlayer();
  let id = '';
  let about: string | undefined;
  let length = '';
  let before = '';
  /** Botão que espera um segundo toque para apagar ou descartar. */
  let armed: HTMLElement | null = null;
  /** O que foi cantado até agora; null = não está ouvindo. */
  let hum: HumFrame[] | null = null;
  let starting = false;
  /** Tom e andamento da primeira frase cantada. */
  let humKey: HumKey | undefined;
  /** Como estava antes da última frase cantada, para refazê-la. */
  let undo: { text: string; at: number; key?: HumKey } | null = null;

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

  function stopHum(): void {
    hum = null;
    $('e-sing').textContent = SING;
    $('e-sing').setAttribute('aria-pressed', 'false');
  }
  function forgetUndo(): void {
    undo = null;
    $('e-redo').classList.add('hide');
  }

  async function startHum(): Promise<void> {
    if (starting || hum) return;
    starting = true;
    player.stop();
    disarm();
    const error = await h.startMic();
    starting = false;
    if (!box.open) return;
    if (error) return say(error, true);
    // o toque no botão não entra como nota
    h.muteUntil(performance.now() + 250);
    hum = [];
    $('e-sing').textContent = 'Pronto, parar';
    $('e-sing').setAttribute('aria-pressed', 'true');
    say('Cante uma frase curta com "tu, tu, tu".');
  }

  function finishHum(): void {
    const frames = hum ?? [];
    stopHum();
    // sem texto, a próxima frase pode começar em outro tom
    if (!text.value.trim()) humKey = undefined;
    const r = humToHoles(frames, humKey);
    if (!r) return say('Não ouvi notas claras. Chegue mais perto do microfone e cante mais devagar.', true);
    if (humKey && r.doubtful.length > r.notes / 2)
      return say('Esta frase saiu em outro tom. Toque em Ouvir para lembrar a anterior e cante de novo, na mesma altura.', true);
    const back = { text: text.value, at: text.selectionStart, key: humKey };
    insert(r.text);
    humKey = r.key;
    undo = back;
    $('e-redo').classList.remove('hide');
    const d = r.doubtful;
    const parts = [`Achei ${r.notes} notas.`];
    if (d.length > r.notes / 3) parts.push('Muitas ficaram em dúvida: melhor cantar de novo, mais devagar.');
    else if (d.length) parts.push(`Em dúvida nesta frase: ${d.map((n) => n + 'ª').join(', ')}.`);
    parts.push('Toque em Ouvir para comparar.');
    say(parts.join(' '));
  }
  $('e-sing').onclick = () => (hum ? finishHum() : void startHum());
  $('e-redo').onclick = () => {
    if (!undo) return;
    const u = undo;
    text.value = u.text;
    text.selectionStart = text.selectionEnd = u.at;
    humKey = u.key;
    changed();
    void startHum();
  };

  function changed(): void {
    player.stop();
    stopHum();
    forgetUndo();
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
    stopHum();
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
    stopHum();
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
    const ok = h.save({ id: id || 'u' + Date.now().toString(36), title: name, meter: Number(meter.value), text: text.value.trim(), ...(about && { about }), ...(humKey && { hum: humKey }) });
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
  onClosed(box, () => {
    stopHum();
    player.stop();
  });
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
      about = song?.about;
      title.value = song?.title ?? '';
      meter.value = String(song?.meter ?? 4);
      text.value = song?.text ?? '';
      text.selectionStart = text.selectionEnd = text.value.length;
      $('e-title').textContent = id ? 'Editar canção' : song ? 'Confira e salve' : 'Nova canção';
      $('e-del').classList.toggle('hide', !id);
      setLength('');
      humKey = song?.hum;
      before = song && !id ? '' : state(); // importada: sair sem salvar pede confirmação
      changed();
      box.showModal();
      $('e-scroll').scrollTop = 0;
    },
    hear(f, level) {
      if (!hum) return;
      const t = performance.now();
      hum.push({ t, f, level });
      if (f) say('Ouvindo a sua voz…');
      if (t - hum[0].t > MAX_HUM_MS) finishHum();
    },
    micOff() {
      if (!hum) return;
      stopHum();
      say('O microfone desligou. Toque em "Cantar" para tentar de novo.', true);
    },
  };
}
