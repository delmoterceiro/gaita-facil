// Ajustes: lista de testes para responder no próprio aparelho.
import { TESTS, TEST_GROUPS, TEST_PLACE, resultText, type Check } from '../appTests';
import { saveProgress, type Progress } from '../storage';
import { $, escapeHtml } from './dom';
import { versionText } from './update';

export interface TestsView {
  /** `at`: abre no teste em que a pessoa estava. */
  open(at?: string): void;
  readonly isOpen: boolean;
}

/** `go`: leva ao lugar do teste. */
export function createTestsView(progress: Progress, go: (id: string) => void): TestsView {
  const box = $<HTMLDialogElement>('tests');
  const checks = (): Record<string, Check> => (progress.checks ??= {});

  const counts = (): void => {
    const c = progress.checks ?? {};
    const done = TESTS.filter((t) => c[t.id]);
    const bad = done.filter((t) => !c[t.id].ok).length;
    $('x-sum').textContent = `${done.length} de ${TESTS.length} respondidos${bad ? `, ${bad} com falha` : ''}.`;
    $<HTMLButtonElement>('x-send').disabled = !done.length;
    document.querySelectorAll<HTMLElement>('#x-list details').forEach((d, i) => {
      const { title, tests } = TEST_GROUPS[i];
      d.querySelector('summary')!.textContent = `${title} · ${tests.filter((t) => c[t.id]).length} de ${tests.length}`;
    });
  };
  function paint(li: HTMLElement): void {
    const c = progress.checks?.[li.dataset.id!];
    li.querySelector('[data-ok="1"]')!.setAttribute('aria-pressed', String(!!c?.ok));
    li.querySelector('[data-ok="0"]')!.setAttribute('aria-pressed', String(!!c && !c.ok));
    li.querySelector('label')!.classList.toggle('hide', !c);
    li.querySelector('input')!.value = c?.note ?? '';
  }
  function render(): void {
    $('x-list').innerHTML = TEST_GROUPS.map((g, i) =>
      `<details${i ? '' : ' open'}><summary></summary><ul>${g.tests.map((t) =>
        `<li data-id="${t.id}"><p><b>${t.id}.</b> ${escapeHtml(t.do)}</p><p class="tip">Deve acontecer: ${escapeHtml(t.see)}</p>` +
        (TEST_PLACE[t.id] ? `<button type="button" class="xgo" data-go="${t.id}">Abrir o exercício</button>` : '') +
        `<div class="ctl two-tabs"><button type="button" data-ok="1">Passou</button><button type="button" data-ok="0">Falhou</button></div>` +
        `<label class="field">O que você viu (opcional)<input type="text" maxlength="300" autocomplete="off"></label></li>`).join('')}</ul></details>`).join('');
    document.querySelectorAll<HTMLElement>('#x-list li').forEach(paint);
    counts();
  }
  $('x-list').onclick = (e) => {
    const to = (e.target as HTMLElement).closest<HTMLElement>('[data-go]')?.dataset.go;
    if (to) {
      box.close();
      return go(to);
    }
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ok]');
    if (!b) return;
    const li = b.closest<HTMLElement>('li')!;
    const id = li.dataset.id!;
    const ok = b.dataset.ok === '1';
    checks()[id] = { ...checks()[id], ok, at: Date.now() };
    saveProgress(progress);
    paint(li);
    counts();
  };
  $('x-list').addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const c = checks()[input.closest<HTMLElement>('li')?.dataset.id ?? ''];
    if (!c) return;
    c.note = input.value.trim();
    c.at = Date.now();
    saveProgress(progress);
  });
  $('x-send').onclick = async () => {
    const text = resultText(checks(), versionText());
    try {
      if (matchMedia('(pointer:coarse)').matches && navigator.share) {
        await navigator.share({ text });
        $('x-msg').textContent = 'Respostas enviadas.';
        return;
      }
      await navigator.clipboard.writeText(text);
      $('x-msg').textContent = 'Respostas copiadas. Cole onde quiser mandar.';
    } catch (e) {
      $('x-msg').textContent = (e as DOMException).name === 'AbortError' ? '' : 'Não consegui enviar. As respostas continuam salvas aqui.';
    }
  };
  $('x-close').onclick = () => box.close();

  return {
    open(at) {
      $('x-msg').textContent = '';
      render();
      box.showModal();
      $('x-list').scrollTop = 0;
      const li = at ? $('x-list').querySelector<HTMLElement>(`li[data-id="${at}"]`) : null;
      if (!li) return;
      document.querySelectorAll('#x-list details').forEach((d) => ((d as HTMLDetailsElement).open = d.contains(li)));
      li.classList.add('back');
      li.scrollIntoView({ block: 'center' });
    },
    get isOpen() {
      return box.open;
    },
  };
}
