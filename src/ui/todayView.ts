// Tela "Hoje": meta do dia, dias seguidos e a última semana.
import { GOAL, GOALS, MIN_DAY, addSeconds, lastDays, plan, spell, streak } from '../practice';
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

export interface TodayView {
  open(): void;
  /** "8 de 15 min · 3 dias seguidos", para a tela de escolha. */
  readonly summary: string;
}

/** `studying`: tocando, ouvindo ou acompanhando agora; consultado a cada segundo. */
export function setupToday(progress: Progress, studying: () => boolean, go: () => void): TodayView {
  const box = $<HTMLDialogElement>('today');
  const device = deviceId();
  let unsaved = 0;
  const goal = (): number => progress.goal ?? GOAL;

  function save(): void {
    if (!unsaved) return;
    unsaved = 0;
    saveProgress(progress);
  }
  setInterval(() => {
    if (document.hidden || !studying()) return;
    addSeconds((progress.days ??= {}), new Date(), device, 1);
    if (++unsaved >= SAVE_EVERY) save();
    if (box.open) render();
  }, 1000);
  document.addEventListener('visibilitychange', () => document.hidden && save());
  addEventListener('pagehide', save);

  const summary = (): string => {
    const now = new Date();
    const n = streak(progress.days, now);
    const s = lastDays(progress.days, now, 1)[0].seconds;
    return `${Math.floor(s / 60)} de ${goal()} min` + (n > 1 ? ` · ${n} dias seguidos` : '');
  };
  function render(): void {
    const now = new Date();
    const week = lastDays(progress.days, now, 7);
    const s = week[6].seconds;
    const done = s >= goal() * 60;
    $('d-now').textContent = `${Math.floor(s / 60)} de ${goal()} min`;
    $('d-bar').style.width = Math.min(100, (s / 60 / goal()) * 100) + '%';
    const n = streak(progress.days, now);
    $('d-msg').textContent = (done ? 'Meta do dia cumprida! ' : '') + (n ? `${n} ${n === 1 ? 'dia' : 'dias seguidos'} de estudo.` : `Estude ${MIN_DAY} minutos hoje para começar uma sequência.`);
    const top = Math.max(goal() * 60, ...week.map((d) => d.seconds));
    $('d-week').innerHTML = week.map((d) => {
      const m = Math.floor(d.seconds / 60);
      const name = d.date.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3);
      return `<li class="${d.seconds >= goal() * 60 ? 'ok' : ''}"><b>${m || ''}</b><i style="height:${Math.round((d.seconds / top) * 72)}px"></i><span>${name}</span></li>`;
    }).join('');
    $('d-week').setAttribute('aria-label', 'Minutos nos últimos 7 dias: ' + week.map((d) => `${d.date.toLocaleDateString('pt-BR', { weekday: 'long' })}, ${Math.floor(d.seconds / 60)}`).join('; '));
    const month = lastDays(progress.days, now, 30);
    const active = month.filter((d) => d.seconds >= MIN_DAY * 60).length;
    $('d-month').textContent = `Últimos 30 dias: ${active} ${active === 1 ? 'dia' : 'dias'} de estudo, ${spell(month.reduce((a, d) => a + d.seconds, 0))} no total.`;
    const [a, b, c] = plan(goal());
    $('d-plan').innerHTML = `<li><b>${a} min</b> aquecer, com notas longas ou uma lição fácil</li><li><b>${b} min</b> na lição em que você parou</li><li><b>${c} min</b> numa música que você já toca</li>`;
  }

  const sel = $<HTMLSelectElement>('d-goal');
  sel.innerHTML = GOALS.map((m) => `<option value="${m}">${m} minutos</option>`).join('');
  sel.onchange = () => {
    progress.goal = Number(sel.value);
    saveProgress(progress);
    render();
  };
  $('d-go').onclick = () => {
    box.close();
    go();
  };
  $('d-close').onclick = () => box.close();
  box.onclick = (e) => e.target === box && box.close();

  return {
    open() {
      sel.value = String(goal());
      render();
      $('d-go').classList.toggle('hide', !progress.inst);
      if (!box.open) box.showModal();
      box.scrollTop = 0;
    },
    get summary() {
      return summary();
    },
  };
}
