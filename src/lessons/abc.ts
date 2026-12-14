// Notação ABC (música escrita em letras) → furos da gaita em Dó, no texto do editor de canções. Sem DOM.
// Referência: abcnotation.com/wiki/abc:standard:v2.1
import { BENDS, HOLE_TO_MIDI, NOTE_NAMES, noteName, pitchClass } from '../harmonica/harmonica';
import { tabDifficulty } from './tabs';

export interface AbcSong {
  title: string;
  /** Batidas por compasso. */
  meter: number;
  /** Texto para o editor: "4 -4 5:2 p". */
  text: string;
  notes: number;
  /** Tom escrito e tom em que ficou na gaita ("Sol", "Lá menor"). */
  from: string;
  to: string;
  /** Autor e transcrição, como vieram no arquivo. */
  about: string;
  /** O que mudou em relação ao original. */
  changes: string[];
  /** Por que não dá para importar; vazio = deu certo. */
  error: string;
}

interface Note { midi: number | null; len: number; bar: number; tie: boolean; /** Como foi escrita: "F,". */ name?: string }
interface Bar { end: boolean; start: boolean; ending: string; close: boolean }
type Token = Note | Bar;
const isBar = (t: Token): t is Bar => 'end' in t;

class AbcError extends Error {}
const fail = (msg: string): never => {
  throw new AbcError(msg);
};

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Sustenidos (+) ou bemóis (-) do tom maior de cada letra. */
const FIFTHS: Record<string, number> = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 };
const MODE: Record<string, number> = { maj: 0, ion: 0, mix: -1, dor: -2, m: -3, min: -3, aeo: -3, phr: -4, loc: -5, lyd: 1 };
const SHARPS = 'FCGDAEB';

interface Key { signature: Record<string, number>; tonic: number; minor: boolean }
function readKey(text: string): Key {
  const m = /^\s*([A-G])([#b]?)\s*([A-Za-z]*)/.exec(text);
  // "none", "clef=…" ou gaita de foles: a de foles tem Fá e Dó sustenidos
  if (!m) return /^\s*H[Pp]/.test(text) ? { signature: { F: 1, C: 1 }, tonic: 9, minor: false } : { signature: {}, tonic: 0, minor: false };
  const word = m[3] === 'm' ? 'm' : m[3].slice(0, 3).toLowerCase();
  const n = FIFTHS[m[1]] + (m[2] === '#' ? 7 : m[2] === 'b' ? -7 : 0) + (MODE[word] ?? 0);
  const signature: Record<string, number> = {};
  for (let i = 0; i < Math.min(7, Math.abs(n)); i++) signature[n > 0 ? SHARPS[i] : SHARPS[6 - i]] = n > 0 ? 1 : -1;
  // alterações escritas no próprio campo: "K:D =c ^g"
  for (const x of text.slice(m[0].length).matchAll(/(?:^|\s)(\^|_|=)([A-Ga-g])(?=\s|$)/g)) signature[x[2].toUpperCase()] = x[1] === '^' ? 1 : x[1] === '_' ? -1 : 0;
  return { signature, tonic: STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), minor: (MODE[word] ?? 0) <= -2 };
}

/** Compasso do ABC → batidas do app. Nos compostos (6/8, 9/8, 12/8), cada colcheia é uma batida, contada de 3 em 3. */
function readMeter(text: string): { beats: number; perWhole: number; size: number } {
  const t = text.trim();
  if (t === 'C' || t === '') return { beats: 4, perWhole: 4, size: 1 };
  if (t === 'C|') return { beats: 4, perWhole: 4, size: 1 };
  const m = /^(\d+)\s*\/\s*(\d+)/.exec(t);
  const [a, b] = m ? [Number(m[1]), Number(m[2])] : [0, 0];
  const size = a / b;
  if (b === 8 && a % 3 === 0 && a > 0) return { beats: 3, perWhole: 8, size };
  if (a === 2 && b === 2) return { beats: 4, perWhole: 4, size };
  if (a === 3 && b === 2) return { beats: 3, perWhole: 2, size };
  if (b === 4 && (a === 2 || a === 3 || a === 4)) return { beats: a, perWhole: 4, size };
  if (b === 4 && a === 6) return { beats: 3, perWhole: 4, size };
  return fail(`O app ainda não conta o compasso "${t}". Valem 2/4, 3/4, 4/4, 2/2, 3/2, 6/4, 3/8, 6/8, 9/8 e 12/8.`);
}

const fraction = (s: string): number => {
  const m = /^\s*(\d+)\s*\/\s*(\d+)/.exec(s);
  return m && Number(m[2]) ? Number(m[1]) / Number(m[2]) : 0;
};
/** "2", "/", "//", "3/2" → número de vezes a duração padrão. */
const times = (num: string, slashes: string, den: string): number =>
  (num ? Number(num) : 1) / (!slashes ? 1 : den ? Number(den) * 2 ** (slashes.length - 1) : 2 ** slashes.length);

const ACCENTS: Record<string, string> = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '~': '\u0303', '"': '\u0308', ',': '\u0327' };
const plain = (s: string): string =>
  s.replace(/\\([´'`^~",])([A-Za-z])/g, (_, a: string, c: string) => (c + (ACCENTS[a] ?? '')).normalize('NFC')).replace(/\s+/g, ' ').trim();

/** Cada música do texto (começam em "X:"). Vazio = não é ABC. */
export function splitAbc(text: string): string[] {
  const t = text.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  return t.split(/^(?=[ \t]*X:)/m).filter((x) => /^[ \t]*K:/m.test(x));
}
export const abcTitle = (tune: string): string => plain(/^[ \t]*T:(.*)$/m.exec(tune)?.[1].replace(/(^|[^\\])%.*/, '$1') ?? '') || 'Sem nome';

const LEN = '(\\d*)(\\/*)(\\d*)';
const NOTE = new RegExp(`^(\\^\\^|\\^|__|_|=)?([A-Ga-g])([,']*)${LEN}`);
const REST = new RegExp(`^[zx]${LEN}`);
const CHORD = new RegExp(`^\\[((?:\\s|!.*?!|(?:\\^\\^|\\^|__|_|=)?[A-Ga-g][,']*\\d*\\/*\\d*-?)+)\\]${LEN}`);

interface Read { tokens: Token[]; key: Key; meter: { beats: number; perWhole: number }; pickup: number; chords: boolean; voices: boolean }

function read(tune: string): Read {
  const lines = tune.split('\n');
  let meter: ReturnType<typeof readMeter> | null = null;
  let unit = 0;
  let key: Key = readKey('C');
  let first: Key | null = null;
  const tokens: Token[] = [];
  let bar = 1;
  let inBar = 0;
  let pickup = 0;
  let measured = false;
  /** Sustenidos e bemóis escritos valem até o fim do compasso. */
  let marks: Record<string, number> = {};
  let tuplet = { left: 0, by: 1 };
  /** Ritmo quebrado (">" e "<"): o que falta aplicar na próxima nota. */
  let broken = 1;
  let chords = false;
  let voice = '';
  let voices = false;
  let silent = false;

  const size = (): number => meter?.size ?? 1;
  const base = (): number => unit || (size() < 0.75 ? 1 / 16 : 1 / 8);
  function field(name: string, value: string): void {
    if (name === 'K') {
      key = readKey(value);
      first ??= key;
    } else if (name === 'L') unit = fraction(value) || unit;
    else if (name === 'M') {
      const m = readMeter(value);
      if (meter && first && (m.beats !== meter.beats || m.perWhole !== meter.perWhole)) fail('Esta música muda de compasso no meio, e o app ainda não acompanha isso.');
      meter = m;
    } else if (name === 'V') {
      const v = value.trim().split(/\s+/)[0];
      if (!first) return; // só declara as vozes
      voice ||= v;
      if (v !== voice) voices = true;
      silent = v !== voice;
    }
  }
  function push(midi: number | null, n: number, name?: string): void {
    let len = n * base() * broken;
    broken = 1;
    if (tuplet.left) {
      len *= tuplet.by;
      tuplet.left--;
    }
    if (!(len > 0)) fail('Não entendi a duração de uma nota.');
    tokens.push({ midi, len, bar, tie: false, name });
    inBar += len;
  }
  const pitch = (acc: string | undefined, letter: string, oct: string): number => {
    const L = letter.toUpperCase();
    if (acc) marks[L] = acc === '=' ? 0 : (acc[0] === '^' ? 1 : -1) * acc.length;
    let m = 60 + STEP[L] + (letter === L ? 0 : 12) + (marks[L] ?? key.signature[L] ?? 0);
    for (const c of oct) m += c === ',' ? -12 : 12;
    return m;
  };

  function music(line: string): void {
    let s = line;
    const eat = (re: RegExp): RegExpExecArray | null => {
      const m = re.exec(s);
      if (m) s = s.slice(m[0].length);
      return m;
    };
    while (s) {
      let m: RegExpExecArray | null;
      if (eat(/^(?:\s+|"[^"]*"|![^!\s][^!]*!|\+[a-z][\w.()<>]*\+|\{[^}]*\})/)) continue;
      if ((m = eat(/^\[([A-Za-z]):([^\]]*)\]/))) {
        field(m[1], m[2]);
        continue;
      }
      // trechos de outra voz: só interessa achar a volta da primeira
      if (silent) {
        s = s.slice(1);
        continue;
      }
      if ((m = eat(/^(?::+\|*[|\]:]*|\|[|\]:]*|\[\|[|\]:]*)/))) {
        const t = m[0];
        const ending = eat(/^[ \t]*\[?([1-9](?:[,-][1-9])*)/)?.[1] ?? '';
        if (inBar > 0) {
          if (!measured) pickup = inBar < size() - 1e-6 ? inBar : 0;
          measured = true;
          bar++;
        }
        inBar = 0;
        marks = {};
        tokens.push({ end: t[0] === ':', start: t.length > 1 && t.endsWith(':'), ending, close: t.length > 1 });
        continue;
      }
      if ((m = eat(/^\[([1-9](?:[,-][1-9])*)/))) {
        tokens.push({ end: false, start: false, ending: m[1], close: false });
        continue;
      }
      if ((m = eat(/^\((\d)(?::(\d*)(?::(\d*))?)?/))) {
        const p = Number(m[1]);
        const compound = meter?.perWhole === 8;
        const q = Number(m[2]) || ({ 2: 3, 3: 2, 4: 3, 6: 2, 8: 3 } as Record<number, number>)[p] || (compound ? 3 : 2);
        tuplet = { left: Number(m[3]) || p, by: q / p };
        continue;
      }
      if ((m = eat(/^(>+|<+)/))) {
        const last = tokens.at(-1);
        if (last && !isBar(last)) {
          const short = 1 / 2 ** m[0].length;
          const here = m[0][0] === '>' ? 2 - short : short;
          inBar += last.len * (here - 1);
          last.len *= here;
          broken = 2 - here;
        }
        continue;
      }
      if (eat(/^-/)) {
        const last = tokens.at(-1);
        if (last && !isBar(last)) last.tie = true;
        continue;
      }
      if ((m = eat(NOTE))) {
        const name = m[2] + m[3];
        // nota ligada à do compasso anterior: continua com o mesmo sustenido ou bemol
        const last = tokens.findLast((t) => !isBar(t)) as Note | undefined;
        const same = !m[1] && last?.tie && last.name === name;
        push(same ? last.midi : pitch(m[1], m[2], m[3]), times(m[4], m[5], m[6]), name);
        continue;
      }
      if ((m = eat(REST))) {
        push(null, times(m[1], m[2], m[3]));
        continue;
      }
      if ((m = eat(/^[ZX](\d*)/))) {
        tokens.push({ midi: null, len: size() * (Number(m[1]) || 1), bar, tie: false });
        inBar += size();
        continue;
      }
      if ((m = eat(CHORD))) {
        const inside = [...m[1].replace(/!.*?!/g, '').matchAll(new RegExp(NOTE.source.slice(1), 'g'))];
        const tops = inside.map((x) => pitch(x[1], x[2], x[3]));
        if (inside.length > 1) chords = true;
        // a melodia costuma ser a nota mais aguda
        push(Math.max(...tops), times(inside[0][4], inside[0][5], inside[0][6]) * times(m[2], m[3], m[4]));
        if (/-\s*$/.test(m[1])) (tokens.at(-1) as Note).tie = true;
        continue;
      }
      // enfeites de uma letra, ligaduras de frase, separadores
      if (eat(/^[~.!HIJ-Wh-wy()`*\\$]/)) continue;
      fail(`Não entendi "${s.slice(0, 12)}" no compasso ${bar}.`);
    }
  }

  let body = false;
  for (const raw of lines) {
    const line = raw.replace(/(^|[^\\])%.*/, '$1').trim();
    if (!line) {
      if (body && tokens.length) break; // linha vazia encerra a música
      continue;
    }
    const f = /^([A-Za-z+]):(?![|:])(.*)$/.exec(line);
    if (f) {
      field(f[1], f[2]);
      if (f[1] === 'K') body = true;
    } else if (body) music(line);
  }
  return { tokens, key: first ?? key, meter: meter ?? readMeter('C'), pickup, chords, voices };
}

const inEnding = (ending: string, pass: number): boolean => {
  const [a, b] = ending.split('-').map(Number);
  return b ? pass >= a && pass <= b : ending.split(',').map(Number).includes(pass);
};

/** Escreve as repetições por extenso, com primeira e segunda vez. */
function unroll(tokens: Token[]): Note[] {
  const out: Note[] = [];
  let start = 0;
  let pass = 1;
  /** Está dentro de um final numerado. */
  let ending = false;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (!isBar(t)) {
      out.push(t);
      continue;
    }
    if (t.end && pass === 1) {
      pass = 2;
      i = start - 1;
      ending = false;
      continue;
    }
    if (t.end || t.start || (t.close && ending && !t.ending)) {
      pass = 1;
      start = i + 1;
      ending = false;
    }
    if (!t.ending) continue;
    ending = true;
    if (inEnding(t.ending, pass)) continue;
    // pula para o final desta vez, ou para depois da repetição
    const rest = tokens.findIndex((x, j) => j > i && isBar(x) && (x.ending ? inEnding(x.ending, pass) : x.start));
    if (rest < 0) break;
    const to = tokens[rest] as Bar;
    if (to.start) {
      pass = 1;
      start = rest + 1;
      ending = false;
    }
    i = rest;
  }
  return out;
}

/** Nota → furo. O Sol grave existe em dois furos: o 3 soprado é mais fácil que o -2. */
const HOLE: Record<number, string> = (() => {
  const map: Record<number, string> = {};
  for (const [h, m] of Object.entries(HOLE_TO_MIDI)) if (h !== '-2') map[m] = h;
  return map;
})();

/** Quanto a música precisa ficar mais fácil para valer a pena sair do tom escrito. */
const KEEP_KEY = 0.2;

/** Mudança de tom que deixa a música mais fácil; com notas faltando, a que perde menos. */
function bestShift(midis: number[]): { shift: number; missing: number[] } {
  let best = { shift: 0, missing: midis, cost: Infinity };
  for (let shift = -36; shift <= 36; shift++) {
    const missing = midis.filter((m) => !HOLE[m + shift]);
    const cost = missing.length ? 1000 + missing.length * 10 + Math.abs(shift) / 100
      : tabDifficulty(midis.map((m) => HOLE[m + shift])) + (pitchClass(shift) ? KEEP_KEY : 0) + Math.abs(shift) / 1000;
    if (cost < best.cost) best = { shift, missing, cost };
  }
  return best;
}

const GRID = 4; // a menor nota do app: um quarto de batida
const keyName = (k: Key, shift: number): string => NOTE_NAMES[pitchClass(k.tonic + shift)] + (k.minor ? ' menor' : '');
const beatsText = (n: number): string => (n === 1 ? '' : ':' + String(n).replace('.', ','));
const header = (tune: string, name: string): string => plain(new RegExp(`^[ \\t]*${name}:(.*)$`, 'm').exec(tune)?.[1].replace(/(^|[^\\])%.*/, '$1') ?? '');

/** Lê uma música de `splitAbc`. */
export function readAbc(tune: string): AbcSong {
  const author = header(tune, 'C');
  const by = header(tune, 'Z');
  const out: AbcSong = {
    title: abcTitle(tune).slice(0, 60), meter: 4, text: '', notes: 0, from: '', to: '', changes: [], error: '',
    about: ['Veio de um arquivo ABC.', author && `Autor: ${author}.`, by && `Transcrição: ${by}.`].filter(Boolean).join(' ').replace(/\.\.(?=\s|$)/g, '.').slice(0, 300),
  };
  try {
    const r = read(tune);
    out.meter = r.meter.beats;
    // notas ligadas viram uma só
    const notes: Note[] = [];
    for (const n of unroll(r.tokens)) {
      const last = notes.at(-1);
      if (last?.tie && last.midi !== null && last.midi === n.midi) {
        last.len += n.len;
        last.tie = n.tie;
      } else notes.push({ ...n });
    }
    while (notes.length && notes.at(-1)!.midi === null) notes.pop();
    const midis = notes.flatMap((n) => (n.midi === null ? [] : [n.midi]));
    if (midis.length < 2) fail('Não achei notas nesta música.');

    const { shift, missing } = bestShift(midis);
    out.from = keyName(r.key, 0);
    out.to = keyName(r.key, shift);
    if (missing.length) {
      const bends = missing.filter((m) => BENDS[m + shift]).length;
      const where = notes.filter((n) => n.midi !== null && missing.includes(n.midi)).slice(0, 4)
        .map((n) => `${noteName(n.midi!)} no compasso ${n.bar}`).join(', ');
      fail(`Esta música não cabe na gaita em Dó, nem mudando o tom: ${missing.length === 1 ? 'falta 1 nota' : `faltam ${missing.length} notas`} (no original: ${where}${missing.length > 4 ? '…' : ''}).`
        + (bends === missing.length ? ' Elas só saem com bend, que o app ainda não confere em músicas.' : ''));
    }
    if (pitchClass(shift)) out.changes.push(`Passei do tom de ${out.from} para o de ${out.to}, para ficar mais fácil na sua gaita.`);
    else if (shift) out.changes.push(`Mudei a altura em ${Math.abs(shift / 12)} ${Math.abs(shift) === 12 ? 'oitava' : 'oitavas'}, para ficar mais fácil.`);

    // durações na grade do app, arredondando o começo de cada nota, para o erro não se acumular
    const meter = out.meter;
    const snap = (x: number): number => Math.round(x * r.meter.perWhole * GRID) / GRID;
    const pickup = snap(r.pickup) % meter;
    const words: string[] = [];
    let at = 0;
    let rounded = 0;
    let cut = 0;
    /** Posição dentro do compasso. */
    let pos = 0;
    let first = pickup > 0;
    const put = (hole: string, beats: number): void => {
      words.push(hole + beatsText(beats));
      pos += beats;
      if (first && pos >= pickup) {
        words.push('|');
        pos = 0;
        first = false;
      } else if (pos >= meter) {
        words.push('/');
        pos = 0;
      }
    };
    for (const n of notes) {
      let beats = snap(at + n.len) - snap(at);
      if (Math.abs(n.len * r.meter.perWhole - beats) > 0.01) rounded++;
      at += n.len;
      if (n.midi !== null && beats <= 0) fail(`Há notas rápidas demais para o app (compasso ${n.bar}).`);
      const hole = n.midi === null ? 'p' : HOLE[n.midi + shift];
      let room = (first ? pickup : meter) - pos;
      // nota que ocupa compassos inteiros fica inteira
      if (hole !== 'p' && beats > room && !(pos === 0 && !first && beats % meter === 0 && beats <= 16)) {
        put(hole, room);
        beats -= room;
        cut++;
        room = meter;
        while (beats > 0) {
          const b = Math.min(beats, meter - pos);
          put('p', b);
          beats -= b;
        }
        continue;
      }
      while (beats > 0) {
        const b = hole === 'p' ? Math.min(beats, (first ? pickup : meter) - pos) : beats;
        put(hole, b);
        beats -= b;
      }
    }
    if (words.at(-1) === '/' || words.at(-1) === '|') words.pop();
    // quatro compassos por linha
    let bars = 0;
    out.text = words.map((w) => (w === '/' ? (++bars % 4 ? ' ' : '\n') : w + ' ')).join('').replace(/ +/g, ' ').replace(/ ?\n ?/g, '\n').trim();
    out.notes = midis.length;
    if (r.meter.perWhole === 8) out.changes.push('Compasso composto: conte de 3 em 3, com uma batida por colcheia.');
    if (rounded) out.changes.push(`Arredondei a duração de ${rounded} ${rounded === 1 ? 'nota' : 'notas'}, que não cabe em quartos de batida.`);
    if (cut) out.changes.push(`${cut === 1 ? 'Uma nota ligada' : `${cut} notas ligadas`} de um compasso ao outro ${cut === 1 ? 'virou' : 'viraram'} nota e pausa.`);
    if (r.chords) out.changes.push('Dos acordes, ficou só a nota mais aguda.');
    if (r.voices) out.changes.push('Há mais de uma voz: ficou só a primeira.');
  } catch (e) {
    if (!(e instanceof AbcError)) throw e;
    out.error = e.message;
  }
  return out;
}
