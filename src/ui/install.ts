// Botão "Instalar no celular": o navegador avisa quando a instalação é possível (Android e computador).
interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

let pending: InstallEvent | null = null;
let listener: ((ask: (() => void) | null) => void) | null = null;

const ask = (): void => {
  void pending?.prompt();
  pending = null;
  listener?.(null);
};

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  pending = e as InstallEvent;
  listener?.(ask);
});
window.addEventListener('appinstalled', () => {
  pending = null;
  listener?.(null);
});

/** `fn` recebe a função que abre o pedido de instalação, ou null se não há o que instalar. */
export function onInstallable(fn: (ask: (() => void) | null) => void): void {
  listener = fn;
  fn(pending ? ask : null);
}
