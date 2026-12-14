export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} não encontrado`);
  return el as T;
};

export const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Troca o texto de um botão sem apagar o ícone. */
export function setLabel(id: string, text: string, icon?: string): void {
  $(id).querySelector('span')!.textContent = text;
  if (icon) $(id).querySelector('use')!.setAttribute('href', '#i-' + icon);
}

/** Abre a escolha de arquivo; só vale chamar direto num toque. null: a pessoa desistiu. Aceita qualquer tipo, porque o Android às vezes esconde os .txt. */
export const pickFile = (): Promise<File | null> =>
  new Promise((done) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.style.display = 'none';
    document.body.append(input); // fora da página, alguns navegadores descartam a escolha
    const end = (): void => {
      done(input.files?.[0] ?? null);
      input.remove();
    };
    input.onchange = input.oncancel = end;
    input.click();
  });

/** Para os sons quando a janela fecha. O aviso do navegador chega depois: se ela já reabriu, ele é ignorado, para não calar o que acabou de começar. */
export function onClosed(box: HTMLDialogElement, stop: () => void): void {
  const close = box.close.bind(box);
  box.close = (v) => {
    close(v);
    stop();
  };
  // botão voltar e Esc fecham sem passar por aqui
  box.addEventListener('close', () => {
    if (!box.open) stop();
  });
}
