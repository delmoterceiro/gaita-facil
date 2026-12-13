// Ajustes: entrar com Google e manter o progresso igual em todos os aparelhos.
import { saveProgress, onSaved, type Progress } from '../storage';
import { shared, stable, withLocal, type Shared } from '../sync/merge';
import type { Account } from '../sync/cloud';
import { $ } from './dom';

/** Conta em uso e o que ela e este aparelho tinham em comum na última vez. */
const KEY = 'gaitavoz-conta';
/** Marca, entre uma abertura e outra, que o progresso da conta acabou de entrar. */
const DONE = 'conta-ok';
const WAIT = 4000;

interface Memo { uid: string; base: Shared }
const INTRO = 'Guarda acertos, canções e acordes na sua conta e junta os de todos os aparelhos. Gravações e a lista de cifras ficam só neste aparelho.';

function signInError(e: unknown): string {
  const code = String((e as { code?: string })?.code ?? '');
  if (/popup-closed|cancelled-popup|user-cancelled/.test(code)) return INTRO;
  if (/popup-blocked/.test(code)) return 'O navegador bloqueou a janela do Google. Permita janelas deste site e tente de novo.';
  if (/network/.test(code)) return 'Sem internet. Tente mais tarde.';
  if (/operation-not-allowed|configuration-not-found|unauthorized-domain/.test(code)) return 'O login com Google ainda não foi ativado para este endereço.';
  return 'Não consegui entrar. Tente de novo.';
}

/** `busy`: em uso, não dá para recarregar; `open` mostra a janela de Ajustes. */
export function setupAccount(progress: Progress, busy: () => boolean, open: () => void): void {
  // a conta vale só no endereço definitivo
  if (location.hostname.endsWith('.github.io')) return void $('acc').classList.add('hide');

  let who: Account | null = null;
  let running = false;
  let again = false;
  let touched = false;
  let timer = 0;
  const cloud = (): Promise<typeof import('../sync/cloud')> => import('../sync/cloud');
  const say = (t: string): void => {
    $('accmsg').textContent = t;
  };
  const status = (t: string): void => say(who ? `${who.email}. ${t}` : t);
  function readMemo(): Memo | null {
    try {
      const m = JSON.parse(localStorage.getItem(KEY) || 'null');
      return m && typeof m.uid === 'string' && m.base ? m : null;
    } catch {
      return null;
    }
  }
  function remember(uid: string, base: Shared): void {
    try {
      localStorage.setItem(KEY, JSON.stringify({ uid, base }));
    } catch {
      /* sem espaço: a próxima vez compara com o que houver */
    }
  }
  function show(): void {
    $('accin').classList.toggle('hide', !!who);
    $('accnow').classList.toggle('hide', !who);
    $('accout').classList.toggle('hide', !who);
  }

  /** `asked`: a pessoa pediu, então pode recarregar para mostrar o que chegou. */
  async function sync(asked = false): Promise<void> {
    clearTimeout(timer);
    if (!who) return;
    if (running) return void (again = true);
    if (!navigator.onLine) return status('Sem internet: tudo fica salvo aqui e sobe quando ela voltar.');
    running = true;
    const { uid } = who;
    if (asked) status('Sincronizando…');
    try {
      const memo = readMemo();
      const base = memo?.uid === uid ? memo.base : {};
      const mine = shared(progress);
      const all = await (await cloud()).exchange(uid, base, mine);
      if (who?.uid !== uid) return;
      if (stable(all) === stable(mine)) {
        remember(uid, all);
        status(`Sincronizado às ${new Date().toLocaleTimeString('pt-BR', { timeStyle: 'short' })}.`);
      } else if (stable(shared(progress)) !== stable(mine)) {
        again = true; // treinou enquanto a conta respondia: junta de novo
      } else if (asked || (!busy() && (document.hidden || !touched))) {
        if (!saveProgress(withLocal(all, progress))) return status('O aparelho não deixou salvar. Libere espaço e tente de novo.');
        remember(uid, all);
        if (asked) sessionStorage.setItem(DONE, '1');
        location.reload();
      } else status('Há novidades de outro aparelho. Elas entram quando você sair do app ou tocar em "Sincronizar agora".');
    } catch {
      status('Não consegui sincronizar agora. Seu progresso está salvo neste aparelho, e eu tento de novo depois.');
    } finally {
      running = false;
      if (again) {
        again = false;
        timer = window.setTimeout(() => void sync(asked), 500);
      }
    }
  }

  $('accin').onclick = async () => {
    say('Abrindo a janela do Google…');
    try {
      who = await (await cloud()).signIn();
    } catch (e) {
      return say(signInError(e));
    }
    show();
    if (readMemo()?.uid !== who.uid) remember(who.uid, {});
    await sync(true);
  };
  $('accnow').onclick = () => void sync(true);
  $('accout').onclick = async () => {
    await (await cloud()).leave().catch(() => {});
    who = null;
    localStorage.removeItem(KEY);
    show();
    say('Você saiu. O progresso continua neste aparelho.');
  };
  // a janela do Google precisa abrir logo depois do toque
  $('gear').addEventListener('click', () => void cloud().catch(() => {}));

  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => (touched = true), true);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) touched = false;
    void sync();
  });
  addEventListener('online', () => void sync());
  onSaved(() => {
    if (!who) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => void sync(), WAIT);
  });

  say(INTRO);
  show();
  if (sessionStorage.getItem(DONE)) {
    sessionStorage.removeItem(DONE);
    open();
  }
  if (readMemo())
    void cloud().then((c) => c.account()).then((a) => {
      who = a;
      show();
      if (!a) return say('Sua conta saiu. Entre de novo para continuar sincronizando.');
      return sync();
    }).catch(() => say('Não consegui abrir sua conta agora. Seu progresso está salvo neste aparelho.'));
}
