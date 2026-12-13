// Ajustes: salvar e abrir a cópia do progresso.
import { applyCopy, exportProgress, readCopy, type Copy } from '../backup';
import { saveProgress, type Progress } from '../storage';
import { $ } from './dom';
import { sendFiles } from './share';

export function setupBackup(progress: Progress): void {
  let copy: Copy | null = null;
  const say = (t: string): void => {
    $('bakmsg').textContent = t;
  };
  $('baksave').onclick = async () => {
    const now = new Date();
    const day = [now.getDate(), now.getMonth() + 1, now.getFullYear()].map((n) => String(n).padStart(2, '0')).join('-');
    const r = await sendFiles([new File([exportProgress(progress, now)], `Estudo Musical - cópia ${day}.txt`, { type: 'text/plain' })]);
    if (r === 'saved') say('Cópia salva em Downloads.');
    if (r === 'shared') say('Cópia enviada. No outro aparelho, use "Abrir uma cópia".');
  };
  $<HTMLInputElement>('bakfile').onchange = async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    copy = readCopy(await file.text().catch(() => ''));
    $('bakok').classList.toggle('hide', !copy);
    if (!copy) return say('Este arquivo não é uma cópia do Estudo Musical.');
    $('bakok').textContent = `Usar a cópia de ${copy.date.toLocaleDateString('pt-BR')}`;
    say('Os acertos deste aparelho serão trocados pelos da cópia. Canções e cifras que só existem aqui continuam.');
  };
  $('bakok').onclick = () => {
    if (!copy) return;
    if (saveProgress(applyCopy(progress, copy))) return location.reload();
    say('O aparelho não deixou salvar. Libere espaço e tente de novo.');
  };
}
