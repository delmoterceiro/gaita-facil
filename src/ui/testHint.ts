// Aviso de teste na tela do exercício: etiqueta discreta, painel para responder e pergunta de um toque ao concluir.
import { TEST_GROUPS, TEST_PLACE, type AppTest } from '../appTests';
import { saveProgress, type Progress } from '../storage';
import { $, escapeHtml } from './dom';

/** Disparado em `window` quando um exercício é concluído. */
export const EXERCISE_DONE = 'exercisedone';
export const exerciseDone = (): void => void dispatchEvent(new Event(EXERCISE_DONE));

/** Preferência deste aparelho: o aviso começa ligado. */
const OFF_KEY = 'estudo-avisoteste';

/** Os já confirmados antes da lista no app ficam de fora. */
const OPEN = TEST_GROUPS.filter((g) => g.title !== 'Já confirmados').flatMap((g) => g.tests);

/** Testes ainda sem resposta nos lugares dados, na ordem da lista. */
export function pendingAt(places: string[], answered: Record<string, unknown>): AppTest[] {
  return OPEN.filter((t) => !answered[t.id] && places.includes(TEST_PLACE[t.id] ?? ''));
}

export function setupTestHint(progress: Progress, here: () => string[]): void {
  const chip = $('testchip');
  const ask = $('testask');
  const panel = $<HTMLDialogElement>('testpanel');
  const toggle = $<HTMLInputElement>('testhint');
  let on = localStorage.getItem(OFF_KEY) !== '0';
  toggle.checked = on;
  let shown: AppTest[] = [];
  /** Testes do exercício que acabou: valem mesmo se a lição já passou para a próxima. */
  let asked: AppTest[] = [];
  /** Tela em que a pergunta apareceu: fora dela, a pergunta vira etiqueta para não cobrir o exercício. */
  let askedAt = '';

  const pending = (): AppTest[] => (on && !document.querySelector('dialog[open]') ? pendingAt(here(), progress.checks ?? {}) : []);

  function update(): void {
    const p = pending();
    // com uma janela aberta, guarda o que estava; a etiqueta some atrás dela
    if (document.querySelector('dialog[open]')) return;
    asked = asked.filter((t) => !progress.checks?.[t.id]);
    if (!on) asked = [];
    if (asked.length && here().join() !== askedAt) ask.classList.add('hide');
    if (!asked.length) ask.classList.add('hide');
    const later = ask.classList.contains('hide') ? asked : [];
    shown = [...later, ...p.filter((t) => !later.includes(t))];
    // com a pergunta na tela, a etiqueta espera
    chip.classList.toggle('hide', !shown.length || !ask.classList.contains('hide'));
    document.body.classList.toggle('has-chip', !chip.classList.contains('hide'));
    chip.classList.toggle('due', later.length > 0);
    chip.textContent = later.length
      ? (shown.length === 1 ? `Responder teste ${shown[0].id}` : `Responder ${shown.length} testes`)
      : shown.length === 1 ? `Teste ${shown[0].id} nesta tela` : `${shown.length} testes nesta tela`;
  }

  function answer(id: string, ok: boolean, note = ''): void {
    (progress.checks ??= {})[id] = { ok, at: Date.now(), ...(note && { note }) };
    saveProgress(progress);
  }

  function openPanel(list: AppTest[], only = false): void {
    ask.classList.add('hide');
    asked = [];
    $('tpl-list').innerHTML = list.map((t) =>
      `<li data-id="${t.id}"><p><b>${t.id}.</b> ${escapeHtml(t.do)}</p><p class="tip">Deve acontecer: ${escapeHtml(t.see)}</p>` +
      `<div class="ctl two-tabs"><button type="button" data-ok="1">Passou</button><button type="button" data-ok="0"${only ? ' aria-pressed="true"' : ''}>Falhou</button></div>` +
      `<label class="field${only ? '' : ' hide'}">O que você viu (opcional)<input type="text" maxlength="300" autocomplete="off"></label></li>`).join('');
    panel.showModal();
  }

  chip.onclick = () => openPanel(shown);
  $('tpl-list').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ok]');
    if (!b) return;
    const li = b.closest<HTMLElement>('li')!;
    const ok = b.dataset.ok === '1';
    li.querySelectorAll('[data-ok]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    li.querySelector('label')!.classList.toggle('hide', ok);
    answer(li.dataset.id!, ok, li.querySelector('input')!.value.trim());
  };
  $('tpl-list').addEventListener('change', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('li');
    const c = li && progress.checks?.[li.dataset.id!];
    if (!c) return;
    c.note = (e.target as HTMLInputElement).value.trim();
    c.at = Date.now();
    saveProgress(progress);
  });
  $('tpl-close').onclick = () => panel.close();
  panel.addEventListener('close', update);

  addEventListener(EXERCISE_DONE, () => {
    // só os testes do próprio exercício; os da aba inteira ficam na etiqueta
    const p = pending().filter((t) => TEST_PLACE[t.id].includes(':'));
    if (!p.length) return;
    asked = p;
    askedAt = here().join();
    const one = p.length === 1;
    $('ta-text').textContent = one ? `Teste ${p[0].id}: tudo funcionou como esperado?` : `Este exercício tem ${p.length} testes. Avaliar agora?`;
    $('ta-yes').textContent = one ? 'Sim' : 'Avaliar';
    $('ta-no').classList.toggle('hide', !one);
    ask.classList.remove('hide');
    update();
  });
  $('ta-yes').onclick = () => {
    if (asked.length !== 1) return openPanel(asked);
    answer(asked[0].id, true);
    asked = [];
    ask.classList.add('hide');
    update();
  };
  $('ta-no').onclick = () => {
    if (asked.length !== 1) return;
    answer(asked[0].id, false);
    openPanel(asked, true);
  };
  $('ta-later').onclick = () => {
    asked = [];
    ask.classList.add('hide');
    update();
  };

  toggle.onchange = () => {
    on = toggle.checked;
    localStorage.setItem(OFF_KEY, on ? '1' : '0');
    update();
  };
  setInterval(update, 1000);
  update();
}
