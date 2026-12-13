// Aba Cifras: colar, guardar no aparelho e tocar com a cifra andando na tela.
import { SIZES, SPEEDS, cleanSheet, fitSize, isChordLine, putSheet, removeSheet, type Sheet } from '../guitar/sheets';
import { saveProgress, type Progress } from '../storage';
import { $, escapeHtml, setLabel } from './dom';

/** Pontos da tela por segundo, por nível de velocidade. */
const PX_PER_SECOND = 5;

export interface SheetView {
  show(on: boolean): void;
  readonly isOpen: boolean;
}

export function createSheetView(progress: Progress): SheetView {
  const box = $<HTMLDialogElement>('sheet');
  const title = $<HTMLInputElement>('s-name');
  const text = $<HTMLTextAreaElement>('s-text');
  const page = $('s-page');
  let cur: Sheet | null = null;
  let before = '';
  /** Botão que espera um segundo toque. */
  let armed = '';
  let raf = 0;
  let lock: WakeLockSentinel | null = null;

  const say = (t: string, err = false): void => {
    $('s-msg').textContent = t;
    $('s-msg').classList.toggle('err', err);
  };
  const go = (screen: 'edit' | 'read'): void => {
    stop();
    box.dataset.screen = screen;
    $('s-title').textContent = screen === 'read' ? cur!.title : cur ? 'Editar cifra' : 'Nova cifra';
    if (!box.open) box.showModal();
  };

  function renderList(): void {
    const list = [...(progress.sheets ?? [])].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    $('s-empty').classList.toggle('hide', list.length > 0);
    $('s-list').innerHTML = list.map((s) => `<li><button data-id="${s.id}"><b>${escapeHtml(s.title)}</b></button></li>`).join('');
  }

  // ----- escrever -----
  const state = (): string => JSON.stringify([title.value, text.value]);
  function disarm(): void {
    armed = '';
    $('s-del').textContent = 'Apagar cifra';
    $('s-cancel').textContent = 'Cancelar';
  }
  /** Só o segundo toque seguido confirma. */
  function confirmed(id: string, ask: string): boolean {
    if (armed === id) return true;
    disarm();
    armed = id;
    $(id).textContent = ask;
    return false;
  }
  function edit(s: Sheet | null): void {
    cur = s;
    title.value = s?.title ?? '';
    text.value = s?.text ?? '';
    before = state();
    $('s-del').classList.toggle('hide', !s);
    disarm();
    say('');
    go('edit');
  }
  title.oninput = text.oninput = disarm;
  function cancel(): void {
    if (state() !== before && !confirmed('s-cancel', 'Descartar?')) return say('Há mudanças não salvas. Toque de novo para descartar.', true);
    if (cur) read(cur);
    else box.close();
  }
  $('s-cancel').onclick = cancel;
  $('s-save').onclick = () => {
    const name = title.value.trim();
    const body = cleanSheet(text.value);
    if (!name) {
      say('Dê um nome para a cifra.', true);
      return title.focus();
    }
    if (!body) return say('Cole ou escreva a cifra.', true);
    const s: Sheet = { speed: SPEEDS.start, ...cur, id: cur?.id ?? 'c' + Date.now().toString(36), title: name, text: body };
    const old = progress.sheets?.slice();
    putSheet(progress, s);
    if (!saveProgress(progress)) {
      progress.sheets = old;
      return say('O aparelho não deixou salvar. Libere espaço e tente de novo.', true);
    }
    renderList();
    read(s);
  };
  $('s-del').onclick = () => {
    if (!confirmed('s-del', 'Apagar mesmo?')) return say('Toque de novo para apagar. Não dá para desfazer.', true);
    removeSheet(progress, cur!.id);
    saveProgress(progress);
    renderList();
    box.close();
  };

  // ----- tocar -----
  function keep(): void {
    putSheet(progress, cur!);
    saveProgress(progress);
  }
  function read(s: Sheet): void {
    cur = s;
    go('read');
    page.innerHTML = s.text.split('\n').map((l) => `<div${isChordLine(l) ? ' class="chords"' : ''}>${escapeHtml(l) || '&nbsp;'}</div>`).join('');
    page.scrollTop = page.scrollLeft = 0;
    resize();
    showSpeed();
  }
  const size = (): number => cur!.size ?? fitSize(cur!.text, page.clientWidth - 8);
  function resize(): void {
    page.style.fontSize = size() + 'px';
  }
  function showSpeed(): void {
    $('s-speed').textContent = `Velocidade ${cur!.speed}`;
    $('s-slow').toggleAttribute('disabled', cur!.speed <= SPEEDS.min);
    $('s-fast').toggleAttribute('disabled', cur!.speed >= SPEEDS.max);
  }
  const setSpeed = (by: number): void => {
    cur!.speed = Math.max(SPEEDS.min, Math.min(SPEEDS.max, cur!.speed + by));
    keep();
    showSpeed();
  };
  const setSize = (by: number): void => {
    cur!.size = Math.max(SIZES.min, Math.min(SIZES.max, size() + by));
    keep();
    resize();
  };
  $('s-slow').onclick = () => setSpeed(-1);
  $('s-fast').onclick = () => setSpeed(1);
  $('s-small').onclick = () => setSize(-1);
  $('s-big').onclick = () => setSize(1);

  function stop(): void {
    cancelAnimationFrame(raf);
    raf = 0;
    void lock?.release().catch(() => {});
    lock = null;
    setLabel('s-roll', 'Rolar', 'play');
  }
  function roll(): void {
    if (page.scrollTop >= page.scrollHeight - page.clientHeight - 2) page.scrollTop = 0; // já estava no fim: recomeça
    setLabel('s-roll', 'Parar', 'stop');
    // a tela não apaga enquanto a cifra anda
    navigator.wakeLock?.request('screen').then((l) => {
      if (raf) lock = l;
      else void l.release();
    }, () => {});
    let last = 0;
    let at = page.scrollTop;
    const step = (ts: number): void => {
      if (last) at += ((ts - last) / 1000) * cur!.speed * PX_PER_SECOND;
      last = ts;
      // arrastou com o dedo: continua de onde ficou
      if (Math.abs(page.scrollTop - at) > 12) at = page.scrollTop;
      page.scrollTop = at;
      if (at >= page.scrollHeight - page.clientHeight) return stop();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  $('s-roll').onclick = () => (raf ? stop() : roll());
  $('s-edit').onclick = () => edit(cur);
  $('s-close').onclick = () => box.close();

  $('s-new').onclick = () => edit(null);
  $('s-list').onclick = (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset.id;
    const s = progress.sheets?.find((x) => x.id === id);
    if (s) read(s);
  };
  box.onclose = stop;
  box.oncancel = (e) => {
    if (box.dataset.screen !== 'edit') return;
    e.preventDefault(); // não perde o que foi escrito
    cancel();
  };

  return {
    get isOpen() {
      return box.open;
    },
    show(on) {
      if (on) renderList();
    },
  };
}
