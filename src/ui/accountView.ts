// Ajustes: entrar com Google e manter o progresso igual em todos os aparelhos.
import { replaceProgress, onSaved, type Progress } from '../storage';
import { shared, stable, withLocal, type Shared } from '../sync/merge';
import type { Account } from '../sync/cloud';
import { $ } from './dom';
import { isOldHome } from './moved';

/** Conta em uso e o que ela e este aparelho tinham em comum na última vez. */
const KEY = 'gaitavoz-conta';
/** Marca, entre uma abertura e outra, que o progresso da conta acabou de entrar. */
const DONE = 'conta-ok';
const WAIT = 4000;

interface Memo { uid: string; base: Shared }
const INTRO = 'Guarda acertos, canções e acordes na sua conta e junta os de todos os aparelhos. Gravações, a lista de cifras e as músicas da apostila ficam só neste aparelho.';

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
  if (isOldHome()) return void $('acc').classList.add('hide');

  let who: Account | null = null;
  let running = false;
  let again = false;
  let touched = false;
  let timer = 0;
  const cloud = (): Promise<typeof import('../sync/cloud')> => import('../sync/cloud');
  const say = (t: string): void => {
    $('accmsg').textContent = t;
  };
  /** Aviso no alto: '' = tudo certo, só o sinal pequeno. */
  function mark(reason: string, action = ''): void {
    $('syncok').classList.toggle('hide', !!reason);
    $('syncbar').classList.toggle('hide', !reason);
    $('syncbar').querySelector('span')!.textContent = reason;
    $('syncbar').querySelector('b')!.textContent = action;
  }
  const unlinked = (): void => {
    mark('Não sincronizado: só neste aparelho', 'Entrar');
    // a janela do Google precisa abrir logo depois do toque
    setTimeout(() => void cloud().catch(() => {}), 2000);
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
    if (!navigator.onLine) {
      mark('Sem internet: salvo neste aparelho.');
      return status('Sem internet: tudo fica salvo aqui e sobe quando ela voltar.');
    }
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
        mark('');
        status(`Sincronizado às ${new Date().toLocaleTimeString('pt-BR', { timeStyle: 'short' })}.`);
      } else if (stable(shared(progress)) !== stable(mine)) {
        again = true; // treinou enquanto a conta respondia: junta de novo
      } else if (asked || (!busy() && (document.hidden || !touched))) {
        if (!replaceProgress(withLocal(all, progress))) {
          mark('Não sincronizado: falta espaço no aparelho.', 'Tentar');
          return status('O aparelho não deixou salvar. Libere espaço e tente de novo.');
        }
        remember(uid, all);
        if (asked) sessionStorage.setItem(DONE, '1');
        location.reload();
      } else {
        mark('Há novidades de outro aparelho.', 'Trazer');
        status('Há novidades de outro aparelho. Elas entram quando você sair do app ou tocar em "Sincronizar agora".');
      }
    } catch {
      mark('Não consegui sincronizar agora.', 'Tentar');
      status('Não consegui sincronizar agora. Seu progresso está salvo neste aparelho, e eu tento de novo depois.');
    } finally {
      running = false;
      if (again) {
        again = false;
        timer = window.setTimeout(() => void sync(asked), 500);
      }
    }
  }

  const homeMsg = (t: string): void => {
    $('h-msg').textContent = t;
  };
  /** Devolve o motivo, se não entrou. */
  async function enter(): Promise<string> {
    say('Abrindo a janela do Google…');
    try {
      who = await (await cloud()).signIn();
    } catch (e) {
      const why = signInError(e);
      say(why);
      return why;
    }
    show();
    $('h-acc').classList.add('hide');
    if (readMemo()?.uid !== who.uid) remember(who.uid, {});
    await sync(true);
    return '';
  }
  $('accin').onclick = () => void enter();
  $('h-in').onclick = async () => {
    homeMsg('Abrindo a janela do Google…');
    const why = await enter();
    homeMsg(why === INTRO ? '' : why || (progress.inst ? '' : 'Conta ligada. Escolha por onde começar.'));
  };
  $('syncbar').querySelector('button')!.onclick = async () => {
    if (who) return sync(true);
    const why = await enter();
    if (why && why !== INTRO) open();
  };
  $('syncok').onclick = open;
  $('accnow').onclick = () => void sync(true);
  $('accout').onclick = async () => {
    await (await cloud()).leave().catch(() => {});
    who = null;
    localStorage.removeItem(KEY);
    show();
    unlinked();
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
  addEventListener('offline', () => void sync());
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
  if (!readMemo()) {
    unlinked();
    $('h-acc').classList.toggle('hide', !!progress.inst);
  } else
    void cloud().then((c) => c.account()).then((a) => {
      who = a;
      show();
      if (!a) {
        mark('Sua conta saiu deste aparelho.', 'Entrar');
        return say('Sua conta saiu. Entre de novo para continuar sincronizando.');
      }
      return sync();
    }).catch(() => {
      mark('Não consegui abrir sua conta agora.', 'Entrar');
      say('Não consegui abrir sua conta agora. Seu progresso está salvo neste aparelho.');
    });
}
