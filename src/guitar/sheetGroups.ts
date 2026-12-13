// Cifras do usuário agrupadas pelo módulo em que os acordes e a batida já foram vistos. Sem DOM.
import { CHORD } from './chords';
import { GUITAR_MODULES } from './lessons';
import { readChord, type SongInfo } from './songChords';

const BEAT: Record<string, { label: string; module: string }> = {
  r: { label: 'rápida', module: 'v5' },
  l: { label: 'lenta', module: 'v7' },
};
const tagOf = (text: string): (typeof BEAT)[string] | undefined => BEAT[text.match(/^\s*ritmo:\s*(r[áa]pido|lento)/im)?.[1][0].toLowerCase() ?? ''];
/** Batida escrita na própria cifra ("Ritmo: Lento"). */
export const beatTag = (text: string): string => tagOf(text)?.label ?? '';

const index = (id: string): number => GUITAR_MODULES.findIndex((m) => m.id === id);
/** Acorde → primeiro módulo numerado que ensina a montá-lo. */
const TAUGHT = new Map<string, number>();
GUITAR_MODULES.forEach((m, i) => {
  if (!/^\d/.test(m.title)) return;
  for (const l of m.items) if (l.kind === 'notes') for (const c of l.chords ?? []) {
    const r = CHORD[c] && readChord(c);
    if (r && r.level !== 'hard' && !TAUGHT.has(r.name)) TAUGHT.set(r.name, i);
  }
});
const LAST = GUITAR_MODULES.length;
/** Um grupo por módulo; depois, o que o curso ainda não ensina. */
export const GROUPS: string[] = [...GUITAR_MODULES.map((m) => 'Módulo ' + m.title), 'Acordes abertos que o curso não ensina', 'Outros acordes, com pestana ou mais difíceis', 'Sem acordes'];

export function groupOf(info: SongInfo, text: string): number {
  if (!info.chords.length) return LAST + 2;
  const at = info.chords.map((c) => TAUGHT.get(c.name) ?? (c.level === 'open' ? LAST : LAST + 1));
  return Math.max(...at, index(tagOf(text)?.module ?? ''));
}
