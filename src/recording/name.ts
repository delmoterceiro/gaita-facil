// Nome automático das gravações, a partir das notas ouvidas. Sem DOM nem áudio.
import { SteadyNote } from '../detection/pitch';
import { holeOf, noteName } from '../harmonica/harmonica';

export type Inst = 'gaita' | 'violao';
export const INST_NAME: Record<Inst, string> = { gaita: 'Gaita', violao: 'Violão' };
/** Acordes que podem ser marcados com um toque. */
export const CHORDS = ['Em', 'Am', 'E', 'A', 'D'];

/** Mais curto que isto é estalo, ou o fim da corda que some. */
const MIN_NOTE_MS = 200;
const MAX_NOTES = 6;

/** Anota as notas firmes ouvidas durante a gravação. */
export class NoteLog {
  private steady = new SteadyNote();
  private notes: { midi: number; ms: number }[] = [];
  private open = false;

  push(midi: number | null, dt: number): number | null {
    const n = this.steady.push(midi, dt);
    const last = this.notes[this.notes.length - 1];
    if (n === null) this.open = false;
    else if (this.open && last.midi === n) last.ms += dt;
    else {
      this.notes.push({ midi: n, ms: dt });
      this.open = true;
    }
    return n;
  }

  /** Notas em ordem; a mesma nota seguida aparece uma vez só. */
  heard(): number[] {
    const out: number[] = [];
    for (const { midi, ms } of this.notes) {
      if (ms < MIN_NOTE_MS) continue;
      if (!out.length || noteName(out[out.length - 1]) !== noteName(midi)) out.push(midi);
    }
    return out;
  }
}

/** "Violão · Mi", "Gaita · Dó · furo 4", "Gaita · Dó Ré Mi…" ou a data. */
export function autoName(inst: Inst, notes: number[], when: Date): string {
  const p = INST_NAME[inst] + ' · ';
  if (!notes.length) {
    const two = (n: number): string => String(n).padStart(2, '0');
    return `${p}${two(when.getDate())}/${two(when.getMonth() + 1)} às ${when.getHours()}h${two(when.getMinutes())}`;
  }
  if (notes.length === 1) {
    const hole = holeOf(notes[0]);
    return p + noteName(notes[0]) + (inst === 'gaita' && hole !== '—' ? ` · furo ${hole}` : '');
  }
  return p + notes.slice(0, MAX_NOTES).map(noteName).join(' ') + (notes.length > MAX_NOTES ? '…' : '');
}

/** Nome repetido ganha número: "Violão · Em (2)". */
export function uniqueName(name: string, taken: string[]): string {
  let out = name;
  for (let n = 2; taken.includes(out); n++) out = `${name} (${n})`;
  return out;
}

export const clock = (seconds: number): string => {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Nome de arquivo aceito em qualquer aparelho. */
export function fileName(name: string, type: string): string {
  const ext = /mp4|aac/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm';
  return (name.replace(/ · /g, ' - ').replace(/[\\/:*?"<>|]/g, '-').trim() || 'Gravação') + '.' + ext;
}
