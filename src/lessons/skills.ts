// Exercícios de som, expressão, ouvido e criação (sem DOM nem áudio).
// Cada sessão recebe os quadros do microfone e diz o que mostrar.
import { HOLE_TO_MIDI } from '../harmonica/harmonica';
import { NoteMeter, checkVolume, type PlayedNote } from '../theory/measure';
import type { SongNote } from './course';
import { neighborHoles } from './feedback';

export interface SkillFrame {
  /** Duração do quadro, em ms. */
  dt: number;
  /** Nota ouvida; null = silêncio. */
  midi: number | null;
  cents: number;
  /** Intensidade (RMS) do som. */
  level: number;
  dip: boolean;
  tol: number;
  /** Intensidade na frequência de um furo. */
  amp(hole: string): number;
}

export interface SkillView {
  notes: SongNote[];
  step: number;
  /** Instrução grande. */
  inst: string;
  air?: 'blow' | 'draw';
  /** 0 a 1. */
  progress: number;
  /** Furos marcados na gaita. */
  targets: string[];
  /** Mostra na pauta e na gaita o que foi ouvido. */
  showHeard: boolean;
}

export interface SkillSession {
  readonly done: boolean;
  /** Frase a ouvir antes de tocar (notas MIDI). `round` muda quando há frase nova. */
  readonly sound?: { midis: number[]; round: number };
  view(): SkillView;
  /** Devolve uma mensagem quando há algo a dizer. */
  push(f: SkillFrame): string | null;
}

const isDraw = (h: string): boolean => h.startsWith('-');
const num = (h: string): string => h.replace('-', '');
const act = (h: string): string => `${isDraw(h) ? 'Aspire' : 'Sopre'} o ${num(h)}`;
const air = (h: string): 'blow' | 'draw' => (isDraw(h) ? 'draw' : 'blow');
const note = (hole: string, beats = 1): SongNote => ({ hole, beats });
const isRight = (f: SkillFrame, hole: string, tol = f.tol): boolean => f.midi === HOLE_TO_MIDI[hole] && Math.abs(f.cents) <= tol;
const secs = (ms: number): string => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
/** Falha mais curta que isto não interrompe. */
const GAP = 150;

function spread(v: number[]): number {
  const m = v.reduce((a, x) => a + x, 0) / v.length;
  return Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length);
}
const mean = (v: number[]): number => v.reduce((a, x) => a + x, 0) / v.length;

/** Segurar a nota sem oscilar. */
export function holdSteady(hole: string, ms = 5000, maxCents = 12): SkillSession {
  let t = 0;
  let gap = 0;
  let cents: number[] = [];
  let levels: number[] = [];
  let done = false;
  const reset = (): void => {
    t = gap = 0;
    cents = [];
    levels = [];
  };
  return {
    get done() {
      return done;
    },
    view: () => ({ notes: [note(hole, 4)], step: 0, inst: act(hole), air: air(hole), progress: t / ms, targets: [hole], showHeard: true }),
    push(f) {
      if (!isRight(f, hole, 49)) {
        if (!t || (gap += f.dt) < GAP) return null;
        const had = t;
        reset();
        return had > 700 ? `Durou ${secs(had)}. Solte, respire e tente de novo com menos ar.` : null;
      }
      t += f.dt;
      gap = 0;
      // o começo da nota sempre varia
      if (t > 400) {
        cents.push(f.cents);
        levels.push(f.level);
      }
      if (t < ms) return null;
      const shaky = spread(cents) > maxCents ? 'A altura balançou' : spread(levels) / mean(levels) > 0.4 ? 'O volume balançou' : '';
      if (shaky) {
        reset();
        return `${shaky}. De novo, com o ar mais constante, como um fio.`;
      }
      done = true;
      return `Isso! ${secs(ms)} de som firme.`;
    },
  };
}

/** A mesma nota, fraca e depois forte. */
export function softLoud(hole: string): SkillSession {
  let meter = new NoteMeter();
  let first: PlayedNote | null = null;
  let done = false;
  return {
    get done() {
      return done;
    },
    view: () => ({
      notes: [note(hole, 2), note(hole, 2)], step: first ? 1 : 0, inst: done ? 'Muito bem!' : first ? 'Agora forte' : 'Bem fraco', air: air(hole),
      progress: done ? 1 : first ? 0.5 : 0, targets: [hole], showHeard: true,
    }),
    push(f) {
      const n = meter.push(isRight(f, hole, 49), f.level, f.dt);
      if (!n) return null;
      if (!first) {
        first = n;
        return 'Ouvi a fraca. Agora o mesmo furo, mais forte.';
      }
      const v = checkVolume(first, n);
      first = null;
      meter = new NoteMeter();
      done = v.ok;
      return v.ok ? v.text : v.text + ' Vamos de novo, desde a fraca.';
    },
  };
}

/** Notas ligadas: sem silêncio entre elas. */
export function legato(seq: string[]): SkillSession {
  let step = 0;
  let hold = 0;
  let quiet = 0;
  let done = false;
  return {
    get done() {
      return done;
    },
    view: () => ({
      notes: seq.map((h) => note(h)), step, inst: done ? 'Muito bem!' : act(seq[step]), air: done ? undefined : air(seq[step]),
      progress: step / seq.length, targets: done ? [] : [seq[step]], showHeard: true,
    }),
    push(f) {
      if (f.midi === null) {
        hold = 0;
        quiet += f.dt;
        if (!step || quiet < GAP) return null;
        const at = seq[step];
        step = 0;
        return `Houve um silêncio antes do ${at}. Deslize a gaita sem parar o ar, desde o ${seq[0]}.`;
      }
      quiet = 0;
      hold = isRight(f, seq[step]) ? hold + f.dt : Math.max(0, hold - f.dt);
      if (hold < 250) return null;
      hold = 0;
      step++;
      if (step < seq.length) return null;
      done = true;
      return 'Isso! As notas saíram ligadas, num ar só.';
    },
  };
}

/** Um furo conta no acorde a partir desta fração do mais forte. */
const CHORD_RATIO = 0.12;
const CHORD_MIN = 0.008;

/** Quais furos do acorde faltam e quais vizinhos sobram. */
export function chordCheck(holes: string[], amp: (h: string) => number): { missing: string[]; extra: string[] } {
  const a = new Map(holes.map((h) => [h, amp(h)]));
  const max = Math.max(...a.values());
  if (max < CHORD_MIN) return { missing: holes, extra: [] };
  const missing = holes.filter((h) => a.get(h)! < Math.max(CHORD_MIN, max * CHORD_RATIO));
  const around = [...neighborHoles(holes[0]), ...neighborHoles(holes.at(-1)!)].filter((h) => !holes.includes(h));
  // o harmônico de uma nota do acorde (uma oitava acima) não é furo a mais
  const extra = around.filter((h) => !holes.some((x) => HOLE_TO_MIDI[h] - HOLE_TO_MIDI[x] === 12) && amp(h) > max * 0.4);
  return { missing, extra };
}

/** Vários furos soando juntos, de propósito. */
export function chord(holes: string[], ms = 1500): SkillSession {
  let t = 0;
  let bad = 0;
  let done = false;
  const names = holes.map(num).join(', ').replace(/, (\d+)$/, ' e $1');
  return {
    get done() {
      return done;
    },
    view: () => ({
      notes: [{ hole: holes[0], beats: 4, chord: holes }], step: 0, inst: `${isDraw(holes[0]) ? 'Aspire' : 'Sopre'} ${names}`, air: air(holes[0]),
      progress: t / ms, targets: holes, showHeard: false,
    }),
    push(f) {
      if (f.level < 0.012) {
        t = Math.max(0, t - f.dt);
        bad = 0;
        return null;
      }
      const { missing, extra } = chordCheck(holes, f.amp);
      if (!missing.length && !extra.length) {
        bad = 0;
        t += f.dt;
        if (t < ms) return null;
        done = true;
        return `Isso! ${holes.length} furos soando juntos.`;
      }
      t = Math.max(0, t - f.dt);
      bad += f.dt;
      if (bad < 600) return null;
      bad = 0;
      if (missing.length === holes.length) return `Não ouvi o ${names}. Confira os furos e o sentido do ar.`;
      if (missing.length) return `Falta o ${missing.map(num).join(' e o ')}: abra um pouco mais a boca.`;
      return `Entrou também o ${extra.map(num).join(' e o ')}: feche um pouco a boca.`;
    },
  };
}

export interface Waves {
  /** Ondas por segundo. */
  rate: number;
  /** Tamanho da oscilação: cents ou fração do volume. */
  depth: number;
}

/** Conta as ondas de um sinal (idas e voltas em torno da média móvel). */
export function waves(v: number[], ms: number): Waves {
  if (v.length < 8) return { rate: 0, depth: 0 };
  // tira a subida ou descida lenta
  const n = v.length;
  const mx = (n - 1) / 2;
  const my = mean(v);
  const slope = v.reduce((a, y, i) => a + (i - mx) * (y - my), 0) / v.reduce((a, _, i) => a + (i - mx) ** 2, 0);
  const d = v.map((y, i) => y - my - slope * (i - mx));
  const sorted = [...d].sort((a, b) => a - b);
  const depth = sorted[Math.floor(n * 0.9)] - sorted[Math.floor(n * 0.1)];
  // só conta a troca de lado que passa de um quarto da oscilação
  const limit = depth / 4;
  let side = 0;
  let turns = 0;
  for (const y of d) {
    const s = y > limit ? 1 : y < -limit ? -1 : 0;
    if (s && s !== side) {
      if (side) turns++;
      side = s;
    }
  }
  return { rate: turns / 2 / (ms / 1000), depth };
}

/** Nota com ondas regulares, na altura ou no volume. */
export function vibrato(hole: string, ms = 2000): SkillSession {
  const WINDOW = 1200;
  let frames: { dt: number; cents: number; level: number }[] = [];
  let ok = 0;
  let flat = 0;
  let gap = 0;
  let rate = 0;
  let done = false;
  return {
    get done() {
      return done;
    },
    view: () => ({ notes: [note(hole, 4)], step: 0, inst: act(hole), air: air(hole), progress: ok / ms, targets: [hole], showHeard: false }),
    push(f) {
      const off = f.midi === null ? Infinity : (f.midi - HOLE_TO_MIDI[hole]) * 100 + f.cents;
      if (Math.abs(off) > 120) {
        if ((gap += f.dt) > GAP) {
          frames = [];
          ok = flat = 0;
        }
        return null;
      }
      gap = 0;
      frames.push({ dt: f.dt, cents: off, level: f.level });
      let total = frames.reduce((a, x) => a + x.dt, 0);
      while (total - frames[0].dt > WINDOW) total -= frames.shift()!.dt;
      if (total < WINDOW * 0.9) return null;
      const pitch = waves(frames.map((x) => x.cents), total);
      const levels = frames.map((x) => x.level);
      const vol = waves(levels, total);
      const good = (w: Waves, min: number): boolean => w.depth >= min && w.rate >= 2 && w.rate <= 9;
      const w = good(pitch, 14) ? pitch : good(vol, 0.22 * mean(levels)) ? vol : null;
      if (w) {
        ok += f.dt;
        flat = 0;
        rate = w.rate;
        if (ok < ms) return null;
        done = true;
        return `Isso! Cerca de ${Math.round(rate)} ondas por segundo.`;
      }
      ok = Math.max(0, ok - f.dt / 2);
      flat += f.dt;
      if (flat < 2500) return null;
      flat = 0;
      return 'O som ainda está reto. Faça o ar pulsar devagar, como em "hã-hã-hã", sem parar a nota.';
    },
  };
}

/** Bend de meio tom: a nota aspirada desce sem trocar de furo. */
export function bend(hole: string, ms = 350): SkillSession {
  let ready = 0;
  let low = 0;
  let quiet = 0;
  let best = 0;
  let tried = 0;
  let done = false;
  const started = (): boolean => ready >= 300;
  return {
    get done() {
      return done;
    },
    view: () => ({
      notes: [note(hole, 4)], step: 0, inst: started() ? 'Agora desça' : act(hole), air: air(hole),
      progress: started() ? 0.4 + Math.min(1, low / ms) * 0.6 : (ready / 300) * 0.4, targets: [hole], showHeard: false,
    }),
    push(f) {
      if (f.midi === null) {
        if ((quiet += f.dt) < GAP) return null;
        const was = best;
        const had = started() && tried > 600;
        ready = low = best = tried = 0;
        if (!had) return null;
        return was > 20 ? `Desceu ${Math.round(was)} cents; são precisos uns 100. Puxe o ar mais para o fundo da boca.` : 'A nota não desceu. Abaixe a parte de trás da língua, como quem passa de "i" para "ô".';
      }
      quiet = 0;
      const off = (f.midi - HOLE_TO_MIDI[hole]) * 100 + f.cents;
      if (!started()) {
        ready = Math.abs(off) <= 40 ? ready + f.dt : Math.max(0, ready - f.dt);
        return started() ? 'Boa. Sem parar o ar, faça a nota descer.' : null;
      }
      tried += f.dt;
      // abaixo de 160 cents já seria outro furo ou outro sentido do ar
      if (off < -160) {
        low = 0;
        return null;
      }
      best = Math.max(best, -off);
      low = off <= -65 ? low + f.dt : Math.max(0, low - f.dt);
      if (low < ms) return null;
      done = true;
      return `Isso, um bend! A nota desceu uns ${Math.round(best)} cents.`;
    },
  };
}

type Random = () => number;
const pick = (pool: string[], not: string | undefined, rand: Random): string => {
  const p = pool.filter((h) => h !== not);
  return p[Math.floor(rand() * p.length)];
};

/** Ouve uma nota e procura na gaita. */
export function findNote(pool: string[], rounds = 5, rand: Random = Math.random): SkillSession {
  let round = 0;
  let target = pick(pool, undefined, rand);
  let hold = 0;
  let wrong = 0;
  const found: string[] = [];
  return {
    get done() {
      return round >= rounds;
    },
    get sound() {
      return { midis: [HOLE_TO_MIDI[target]], round };
    },
    view: () => ({
      notes: [...found.map((h) => note(h)), ...(round < rounds ? [{ ...note(target), secret: true }] : [])], step: found.length,
      inst: round >= rounds ? 'Muito bem!' : `Que nota é? ${round + 1} de ${rounds}`, progress: round / rounds, targets: [], showHeard: true,
    }),
    push(f) {
      if (f.midi === null) {
        hold = wrong = 0;
        return null;
      }
      if (isRight(f, target, 49)) {
        wrong = 0;
        if ((hold += f.dt) < 400) return null;
        hold = 0;
        found.push(target);
        round++;
        const was = target;
        if (round >= rounds) return 'Você achou todas de ouvido!';
        target = pick(pool, was, rand);
        return `Isso, era o ${was}! Ouça a próxima.`;
      }
      hold = 0;
      if ((wrong += f.dt) < 700) return null;
      wrong = 0;
      return f.midi < HOLE_TO_MIDI[target] ? 'A nota escondida é mais aguda. Suba.' : 'A nota escondida é mais grave. Desça.';
    },
  };
}

/** Ouve uma frase curta e repete; a primeira nota aparece. */
export function echo(pool: string[], length: number, rounds = 3, rand: Random = Math.random, from?: string): SkillSession {
  let before = '';
  const make = (): string[] => {
    // salto a partir de uma nota fixa, sem repetir o anterior
    if (from) {
      const others = pool.filter((h) => h !== before);
      before = others[Math.floor(rand() * others.length)];
      return [from, before];
    }
    // anda para furos próximos na lista: frases cantáveis, sem saltos grandes
    let i = Math.floor(rand() * pool.length);
    const out = [pool[i]];
    while (out.length < length) {
      const near = [i - 2, i - 1, i + 1, i + 2].filter((k) => k >= 0 && k < pool.length);
      i = near[Math.floor(rand() * near.length)];
      out.push(pool[i]);
    }
    return out;
  };
  let round = 0;
  let phrase = make();
  let step = 0;
  let hold = 0;
  let wrong = 0;
  let misses = 0;
  let revealed = false;
  return {
    get done() {
      return round >= rounds;
    },
    get sound() {
      return { midis: phrase.map((h) => HOLE_TO_MIDI[h]), round };
    },
    view: () => ({
      notes: phrase.map((h, i) => ({ ...note(h), secret: !revealed && i > 0 && i >= step })), step,
      inst: round >= rounds ? 'Muito bem!' : `Repita a frase ${round + 1} de ${rounds}`, progress: step / phrase.length,
      targets: round < rounds && (revealed || !step) ? [phrase[step]] : [], showHeard: true,
    }),
    push(f) {
      if (f.midi === null) {
        hold = wrong = 0;
        return null;
      }
      if (isRight(f, phrase[step], 49)) {
        wrong = 0;
        if ((hold += f.dt) < 300) return null;
        hold = 0;
        if (++step < phrase.length) return 'Isso! E a próxima?';
        round++;
        if (round >= rounds) return 'Você tirou as frases de ouvido!';
        phrase = make();
        step = misses = 0;
        revealed = false;
        return 'Frase certa! Ouça a próxima.';
      }
      hold = 0;
      // a nota anterior ainda soando não é erro
      if (step && f.midi === HOLE_TO_MIDI[phrase[step - 1]]) return null;
      if ((wrong += f.dt) < 700) return null;
      wrong = 0;
      if (++misses >= 3 && !revealed) {
        revealed = true;
        return 'Sem problema: agora a frase está na tela. Toque olhando.';
      }
      return f.midi < HOLE_TO_MIDI[phrase[step]] ? 'Um pouco mais agudo.' : 'Um pouco mais grave.';
    },
  };
}

/** Criação livre com poucas notas, terminando em casa (Dó). */
export function improvise(pool: string[], home: string, min = 12): SkillSession {
  let count = 0;
  let last: number | null = null;
  let held = 0;
  let homeMs = 0;
  let said = false;
  let done = false;
  const used = new Set<number>();
  const enough = (): boolean => count >= min && used.size >= 4;
  return {
    get done() {
      return done;
    },
    view: () => ({
      notes: pool.map((h) => note(h)), step: -1, inst: done ? 'Muito bem!' : enough() ? `Termine no ${home}` : 'Invente!',
      progress: Math.min(1, count / min), targets: done ? [] : enough() ? [home] : pool, showHeard: false,
    }),
    push(f) {
      if (f.midi === null || f.dip) {
        last = null;
        held = homeMs = 0;
        return null;
      }
      held = f.midi === last ? held + f.dt : 0;
      last = f.midi;
      // conta a nota uma vez, quando firma
      if (held >= 120 && held - f.dt < 120) {
        count++;
        used.add(f.midi);
      }
      const inHome = f.midi % 12 === HOLE_TO_MIDI[home] % 12;
      homeMs = inHome ? homeMs + f.dt : 0;
      if (!enough()) return null;
      if (homeMs >= 900) {
        done = true;
        return `Você criou uma melodia com ${count} notas e voltou para casa, no Dó!`;
      }
      if (said) return null;
      said = true;
      return `Boa! Quando quiser, termine segurando o ${home}.`;
    },
  };
}

const READ_MISSES = 3;
/** Lê a partitura sem os números: o furo só aparece depois de três erros. */
export function readNotes(notes: SongNote[], end = 'Muito bem! Você leu todas as notas.'): SkillSession {
  let step = 0;
  let hold = 0;
  let wrong = 0;
  let misses = 0;
  /** A mesma nota outra vez: é preciso soltar antes. */
  let release = false;
  return {
    get done() {
      return step >= notes.length;
    },
    view: () => ({
      notes: notes.map((n, i) => ({ ...n, written: true, told: i === step && misses >= READ_MISSES })), step,
      inst: step >= notes.length ? 'Muito bem!' : 'Que nota é?', progress: step / notes.length, targets: [], showHeard: true,
    }),
    push(f) {
      if (f.midi === null || f.dip) {
        hold = wrong = 0;
        release = false;
        return null;
      }
      const hole = notes[step].hole;
      if (isRight(f, hole, 49)) {
        wrong = 0;
        if (release || (hold += f.dt) < 300) return null;
        hold = misses = 0;
        release = notes[++step]?.hole === hole;
        return step >= notes.length ? end : release ? 'Isso! A próxima é igual: solte o ar e toque de novo.' : 'Isso!';
      }
      hold = 0;
      // a nota anterior ainda soando não é erro
      if (step && f.midi === HOLE_TO_MIDI[notes[step - 1].hole]) return null;
      if ((wrong += f.dt) < 700) return null;
      wrong = 0;
      if (++misses >= READ_MISSES) return `É o ${hole}. ${act(hole)} e guarde o lugar dele na pauta.`;
      return f.midi < HOLE_TO_MIDI[hole] ? 'A nota marcada está mais acima na pauta: é mais aguda.' : 'A nota marcada está mais abaixo na pauta: é mais grave.';
    },
  };
}

/** Notas sorteadas, sem repetir a anterior. */
export function readRandom(pool: string[], count: number, rand: Random = Math.random): SkillSession {
  const seq: string[] = [];
  while (seq.length < count) seq.push(pick(pool, seq.at(-1), rand));
  return readNotes(seq.map((h) => note(h)));
}
