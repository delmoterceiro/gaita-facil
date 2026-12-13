// Aba Músicas: as do curso, por módulo, e as cifras do usuário: colar, guardar no aparelho e tocar com a cifra andando na tela.
import { CHORD } from '../guitar/chords';
import { GUITAR_LESSONS, GUITAR_MODULES } from '../guitar/lessons';
import { SIZES, SPEEDS, addSheets, cleanSheet, fitSize, isChordLine, putSheet, readSheets, removeSheet, wrapSheet, type Sheet } from '../guitar/sheets';
import { COURSE_SONGS } from '../guitar/courseSongs';
import { GROUPS, beatTag, groupOf } from '../guitar/sheetGroups';
import { GRADES, missing, readChord, songInfo, type SongInfo } from '../guitar/songChords';
import { isDone } from '../lessons/place';
import { saveProgress, type Progress } from '../storage';
import { $, escapeHtml, pickFile, setLabel } from './dom';
import { chordDiagram } from './guitarArt';
import { songButton } from './songStage';

/** Pontos da tela por segundo, por nível de velocidade. */
const PX_PER_SECOND = 5;
/** Largura da letra, em relação à altura. */
const LETTER = 0.6;
/** Acordes que sempre aparecem em "Acordes que já sei"; os outros entram quando alguma cifra usa. */
const BASIC = ['Em', 'E', 'A', 'D', 'G', 'C', 'Am', 'Dm', 'B7', 'E7', 'A7', 'D7', 'G7', 'C7', 'Am7', 'Em7', 'F7M', 'F', 'Bm', 'F#m'];

const plain = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export interface SheetView {
  show(on: boolean): void;
  refresh(): void;
  readonly isOpen: boolean;
}

export function createSheetView(progress: Progress, openSong: (id: string) => void): SheetView {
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

  // ----- músicas do curso -----
  function renderCourse(): void {
    $('s-courselist').innerHTML = GUITAR_MODULES.map((m) => {
      const list = COURSE_SONGS.filter((s) => s.module === m.id);
      return list.length ? `<li><h3>Módulo ${escapeHtml(m.title)}</h3></li>` + list.map((s) => `<li>${songButton(s, progress)}</li>`).join('') : '';
    }).join('');
  }
  $('s-courselist').onclick = (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-song]')?.dataset.song;
    if (id) openSong(id);
  };
  function pickTab(mine: boolean): void {
    $('s-course').setAttribute('aria-pressed', String(!mine));
    $('s-mine').setAttribute('aria-pressed', String(mine));
    $('s-coursebox').classList.toggle('hide', mine);
    $('s-minebox').classList.toggle('hide', !mine);
  }
  $('s-course').onclick = () => pickTab(false);
  $('s-mine').onclick = () => pickTab(true);

  // ----- lista -----
  /** Grupos abertos; com busca ou filtro, todos abrem. */
  const opened = new Set<number>();
  const infos = new Map<string, { text: string; info: SongInfo }>();
  const infoOf = (s: Sheet): SongInfo => {
    let x = infos.get(s.id);
    if (x?.text !== s.text) infos.set(s.id, (x = { text: s.text, info: songInfo(s.text) }));
    return x.info;
  };
  const known = (progress.known ??= {});
  /** Lição de acorde concluída: o aluno já sabe montar. O que ele desmarcou à mão não volta. */
  function learn(): void {
    for (const l of GUITAR_LESSONS) {
      if (l.kind !== 'notes' || !l.chords || !isDone(progress, l.id, l.times)) continue;
      for (const c of l.chords) if (CHORD[c]) known[readChord(c)?.name ?? c] ??= true;
    }
  }
  function renderKnown(): void {
    const uses = new Map<string, number>();
    for (const s of progress.sheets ?? []) for (const c of infoOf(s).chords) if (c.level !== 'hard') uses.set(c.name, (uses.get(c.name) ?? 0) + 1);
    // os mais usados nas suas cifras vêm antes
    const names = [...BASIC, ...[...uses.keys()].filter((c) => !BASIC.includes(c)).sort((a, b) => uses.get(b)! - uses.get(a)!)];
    $('s-knownbtns').innerHTML = names.map((c) => `<button data-chord="${escapeHtml(c)}" aria-pressed="${!!known[c]}">${escapeHtml(c)}</button>`).join('');
    countKnown();
  }
  function countKnown(): void {
    $('s-known').querySelector('summary')!.textContent = `Acordes que já sei (${Object.values(known).filter(Boolean).length})`;
  }
  function renderList(): void {
    const all = progress.sheets ?? [];
    $('s-empty').classList.toggle('hide', all.length > 0);
    $('s-filter').classList.toggle('hide', !all.length);
    const find = plain($<HTMLInputElement>('s-find').value.trim());
    const grade = $<HTMLSelectElement>('s-grade').value;
    const can = $<HTMLInputElement>('s-can').checked;
    const list = all
      .map((s) => ({ s, info: infoOf(s), group: groupOf(infoOf(s), s.text) }))
      .filter(({ s, info }) => (!grade || info.grade === Number(grade)) && (!can || (info.chords.length > 0 && !missing(info, known).length))
        && (!find || plain(s.title + ' ' + (s.artist ?? '')).includes(find) || info.chords.some((c) => plain(c.name) === find)))
      .sort((a, b) => a.s.title.localeCompare(b.s.title, 'pt-BR'));
    const filtering = !!(find || grade || can);
    $('s-list').innerHTML = GROUPS.map((g, i) => {
      const part = list.filter((x) => x.group === i);
      return part.length && `<li><details data-group="${i}"${filtering || opened.has(i) ? ' open' : ''}><summary>${escapeHtml(g)} (${part.length})</summary><ul class="slist">` + part.map(({ s, info }) => {
        const miss = missing(info, known);
        const state = !info.chords.length ? '' : !miss.length ? '<i class="ok">Você já consegue</i>' : `<i>Falta: ${escapeHtml(miss.slice(0, 4).join(', '))}${miss.length > 4 ? ` e mais ${miss.length - 4}` : ''}</i>`;
        return `<li><button data-id="${s.id}"><b>${escapeHtml(s.title)}</b>${s.artist ? `<small>${escapeHtml(s.artist)}</small>` : ''}<small>${GRADES[info.grade]}${beatTag(s.text) ? ' · batida ' + beatTag(s.text) : ''}</small>${state}</button></li>`;
      }).join('') + '</ul></details></li>';
    }).filter(Boolean).join('') || (all.length ? '<li><p>Nenhuma música com esse filtro.</p></li>' : '');
  }
  $('s-list').addEventListener('toggle', (e) => {
    const t = e.target as HTMLDetailsElement;
    if ($<HTMLInputElement>('s-find').value || $<HTMLSelectElement>('s-grade').value || $<HTMLInputElement>('s-can').checked) return;
    if (t.open) opened.add(Number(t.dataset.group));
    else opened.delete(Number(t.dataset.group));
  }, true);
  $('s-find').oninput = $('s-grade').onchange = $('s-can').onchange = renderList;
  $('s-knownbtns').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-chord]');
    if (!b) return;
    const c = b.dataset.chord!;
    known[c] = !known[c];
    b.setAttribute('aria-pressed', String(known[c]));
    saveProgress(progress);
    countKnown();
    renderList();
  };
  $('s-open').onclick = async () => {
    const file = await pickFile();
    if (!file) return;
    const list = readSheets(await file.text().catch(() => ''));
    const tell = (t: string): void => void ($('s-info').textContent = t);
    if (!list) return tell(`"${file.name}" não é a lista. Procure o arquivo "Estudo Musical - minhas cifras".`);
    const old = progress.sheets?.slice();
    const n = addSheets(progress, list);
    if (!saveProgress(progress)) {
      progress.sheets = old;
      return tell('O aparelho não deixou salvar. Libere espaço e tente de novo.');
    }
    tell(n ? `${n} ${n === 1 ? 'cifra nova' : 'cifras novas'}. Marque os acordes que já sabe para ver o que dá para tocar.` : 'Você já tem todas as cifras desta lista.');
    renderKnown();
    renderList();
  };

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
    renderKnown();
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
    const { chords, grade } = infoOf(s);
    page.innerHTML = `<div class="shead"><p>${s.artist ? escapeHtml(s.artist) + ' · ' : ''}${GRADES[grade]}</p>${chords.length ? '<p>Toque num acorde para ver como montar.</p>' : ''}<div class="ctl">${chords.map((c) => `<button type="button" data-chord="${escapeHtml(c.name)}" aria-pressed="false">${escapeHtml(c.name)}</button>`).join('')}</div><div class="board" id="s-shape" aria-live="polite"></div></div><div id="s-lines"></div>`;
    resize();
    page.scrollTop = page.scrollLeft = 0;
    showSpeed();
  }
  page.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-chord]');
    if (!b) return;
    const open = b.getAttribute('aria-pressed') === 'true';
    page.querySelectorAll('[data-chord]').forEach((x) => x.setAttribute('aria-pressed', String(x === b && !open)));
    const c = infoOf(cur!).chords.find((x) => x.name === b.dataset.chord)!;
    const note = c.instead ? `<p>Mais simples: toque ${escapeHtml(c.instead)} no lugar de ${escapeHtml(c.name)}.</p>` : '';
    $('s-shape').innerHTML = open ? '' : c.shape ? note + chordDiagram(c.shape) : `<p>O app ainda não tem o desenho do ${escapeHtml(c.name)}.</p>`;
  };
  addEventListener('resize', () => {
    if (box.open && box.dataset.screen === 'read') resize();
  });
  const size = (): number => cur!.size ?? fitSize(cur!.text, page.clientWidth - 8);
  function resize(): void {
    const px = size();
    const lines = $('s-lines');
    lines.style.fontSize = px + 'px';
    const cols = Math.floor((page.clientWidth - 10) / (px * LETTER));
    lines.innerHTML = wrapSheet(cur!.text, cols).map((l) => `<div${isChordLine(l) ? ' class="chords"' : ''}>${escapeHtml(l) || '&nbsp;'}</div>`).join('');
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
    refresh: renderCourse,
    show(on) {
      if (!on) return;
      renderCourse();
      learn();
      renderKnown();
      renderList();
    },
  };
}
