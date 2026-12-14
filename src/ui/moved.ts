// Endereço antigo: só uma tela, que leva a pessoa e o progresso para o novo.
import { toLink } from '../backup';
import { loadProgress, type Progress } from '../storage';

const NEW_HOME = 'https://estudo-musical.vercel.app/';
export const COPY_LINK = '#copia=';

/** VITE_OLD=1 no build mostra esta tela fora do GitHub, para testar. */
export const isOldHome = (host = location.hostname): boolean => host.endsWith('.github.io') || !!import.meta.env.VITE_OLD;
/** O app antigo inteiro ainda abre assim, para buscar o que não vai no link. */
export const showMoved = (): boolean => isOldHome() && !new URLSearchParams(location.search).has('antigo');

/** Com treino, leva a cópia; sem treino, só abre, para não oferecer uma cópia vazia. */
export const newHome = async (p: Progress): Promise<string> =>
  Object.keys(p.hits).length || Object.keys(p.done ?? {}).length || p.songs?.length || p.sheets?.length
    ? NEW_HOME + COPY_LINK + (await toLink(p, new Date()))
    : NEW_HOME;

export function startMoved(): void {
  document.title = 'Estudo Musical mudou de endereço';
  document.body.innerHTML =
    '<main class="moved"><h1>O app mudou de endereço</h1>' +
    '<p>Este ícone abre o endereço antigo, que não sincroniza com a sua conta.</p>' +
    '<button class="main" id="mv-go">Ir para o app novo com meu progresso</button>' +
    '<button id="mv-open">Já levei meu progresso: só abrir</button>' +
    '<p>Lá, confirme a cópia, entre com Google e use "Adicionar à tela inicial". Depois, apague este ícone.</p>' +
    '<button id="mv-old">Buscar gravações e cifras que ficaram aqui</button></main>';
  const $ = (id: string): HTMLElement => document.getElementById(id)!;
  $('mv-go').onclick = async () => {
    location.href = await newHome(loadProgress());
  };
  $('mv-open').onclick = () => location.assign(NEW_HOME);
  $('mv-old').onclick = () => location.assign('?antigo');
  // continua recebendo atualizações
  void navigator.serviceWorker?.register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL }).catch(() => {});
}
