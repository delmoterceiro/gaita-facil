// Ajustes: salvar e abrir a cópia do progresso, e levar tudo do endereço antigo para o novo.
import { applyCopy, exportProgress, fromLink, readCopy, toLink, type Copy } from '../backup';
import { saveProgress, type Progress } from '../storage';
import { $, pickFile } from './dom';
import { sendFiles } from './share';

const NEW_HOME = 'https://estudo-musical.vercel.app/';
const LINK = '#copia=';
/** Marca, entre uma abertura e outra, que a cópia acabou de entrar. */
const DONE = 'copia-ok';

/** `hash` é o do endereço na abertura; `open` mostra a janela de Ajustes. */
export function setupBackup(progress: Progress, hash: string, open: () => void): void {
  let copy: Copy | null = null;
  const say = (t: string): void => {
    $('bakmsg').textContent = t;
  };
  function offer(c: Copy | null, failed: string): void {
    copy = c;
    $('bakok').classList.toggle('hide', !c);
    if (!c) return say(failed);
    const n = Object.values(c.progress.hits ?? {}).filter((x) => x > 0).length;
    $('bakok').textContent = 'Confirmar: usar esta cópia';
    say(`Cópia de ${c.date.toLocaleDateString('pt-BR')}, com ${n} ${n === 1 ? 'lição treinada' : 'lições treinadas'}. Falta confirmar no botão acima. Os acertos deste aparelho serão trocados; canções e cifras que só existem aqui continuam.`);
    $('bakok').scrollIntoView({ block: 'center' });
  }
  $('baksave').onclick = async () => {
    const now = new Date();
    const day = [now.getDate(), now.getMonth() + 1, now.getFullYear()].map((n) => String(n).padStart(2, '0')).join('-');
    const r = await sendFiles([new File([exportProgress(progress, now)], `Estudo Musical - cópia ${day}.txt`, { type: 'text/plain' })]);
    if (r === 'saved') say('Cópia salva em Downloads.');
    if (r === 'shared') say('Cópia enviada. No outro aparelho, use "Abrir uma cópia".');
  };
  $('bakopen').onclick = async () => {
    const file = await pickFile();
    if (!file) return;
    const text = await file.text().catch(() => '');
    offer(readCopy(text), /"cifras"\s*:/.test(text.slice(0, 200))
      ? 'Esta é a lista de cifras. Abra em Violão, aba Músicas, em "Minhas cifras", "Abrir lista".'
      : /"gaita"\s*:/.test(text.slice(0, 200))
        ? 'Estas são as músicas de gaita. Abra em Gaita, aba Músicas, "Abrir músicas da apostila".'
      : `"${file.name}" não é uma cópia do progresso. Procure o arquivo "Estudo Musical - cópia".`);
  };
  $('bakok').onclick = () => {
    if (!copy) return;
    if (!saveProgress(applyCopy(progress, copy))) return say('O aparelho não deixou salvar. Libere espaço e tente de novo.');
    sessionStorage.setItem(DONE, '1');
    location.reload();
  };

  // ----- mudança de endereço -----
  $('bakmove').classList.toggle('hide', !location.hostname.endsWith('.github.io'));
  $('bakmove').onclick = async () => {
    say('Abrindo o endereço novo…');
    location.href = NEW_HOME + LINK + (await toLink(progress, new Date()));
  };
  async function arrive(hash: string): Promise<void> {
    if (!hash.startsWith(LINK)) return;
    const code = hash.slice(LINK.length);
    if (location.hash.startsWith(LINK)) history.replaceState(null, '', location.pathname);
    open();
    offer(await fromLink(code), 'O progresso não chegou inteiro. Volte ao app antigo e tente de novo.');
  }
  addEventListener('hashchange', () => void arrive(location.hash));
  void arrive(hash);
  if (sessionStorage.getItem(DONE)) {
    sessionStorage.removeItem(DONE);
    open();
    say('Pronto! Seu progresso já está aqui.');
    $('bakmsg').scrollIntoView({ block: 'center' });
  }
}
