// De onde vem cada música livre do app. A tabela completa está em CREDITS.md. Sem DOM.
import type { Song } from './course';

/** Origem das que não a trazem no título. */
const ORIGIN: Record<string, string> = { s2: 'tradicional', s3: 'tradicional francesa', brilha: 'tradicional francesa' };
/** Melodias conferidas na Public Domain Song Anthology (CC0): https://doi.org/10.32881/book2 */
const ANTHOLOGY = ['michael', 'oldman', 'lobato', 'blow', 'smoky', 'river', 'clementine', 'simple', 'swing', 'auld', 'bonnie', 'stranger'];
/** A. de Magalhães Pinto, "Cantigas das crianças e do povo", 1916. */
const BOOK_1916 = ['limao', 'sapo'];

export const originOf = (s: Song): string => ORIGIN[s.id] ?? /\(([^()]*)\)$/.exec(s.title)?.[1].replace(', livro de 1916', '') ?? '';

export const sourceOf = (s: Song): string =>
  ANTHOLOGY.includes(s.id) ? 'Public Domain Song Anthology (CC0)'
    : BOOK_1916.includes(s.id) ? '"Cantigas das crianças e do povo", 1916'
      : '';

/** Frase mostrada junto da música; vazio nas do usuário. */
export function creditText(s: Song): string {
  const origin = originOf(s);
  if (!origin) return '';
  const source = sourceOf(s);
  return `Origem: ${origin}. Melodia em domínio público.${source ? ` Conferida em: ${source}.` : ''}`;
}
