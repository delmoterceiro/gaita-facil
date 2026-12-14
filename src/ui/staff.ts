// Pauta deslizante: a nota da vez fica parada no lugar e a música passa por ela.
import { HOLE_TO_MIDI, holeOf, noteName } from '../harmonica/harmonica';
import type { SongNote } from '../lessons/course';
import { placeNotes, staffStep, xAt, type PlacedNote } from '../lessons/staffLayout';
import { escapeHtml } from './dom';

const TOP = 24;
const CLEF_W = 46;
/** Telas largas: tudo maior. */
const WIDE = 700;
const WIDE_SCALE = 1.4;
/** Tela larga e baixa (tablet deitado): cresce menos, para a gaita caber. */
const LOW_HEIGHT = 820;
const LOW_SCALE = 1.15;
/** Em tela baixa, a pauta ocupa no máximo esta parte da altura. */
const LOW_SHARE = { wide: 0.27, narrow: 0.23 };
/** Degrau da linha do meio: onde fica a nota escondida. */
const MIDDLE = 4;
/** Com mais degraus que isto, eles encolhem para a pauta caber na tela. */
const TIGHT = { steps: 14, half: 8 };

/** Número do furo que soou, ou o nome da nota que a gaita não tem. */
export function holeLabel(midi: number): string {
  const hole = holeOf(midi).split(' ')[0];
  return hole === '—' ? noteName(midi) : hole;
}

export interface Staff {
  /** Troca a sequência (não faz nada se for a mesma). */
  set(bars: SongNote[][]): void;
  /** Nota da vez. `playing`: as notas passadas não contam como acerto; `judging`: esperam o resultado. */
  at(step: number, playing: boolean, judging?: boolean): void;
  /** Acompanha a música: batidas desde o início (negativo = contagem). */
  scroll(beats: number): void;
  /** Resultado da nota que passou ("No tempo"): no erro, o furo que soou no lugar ou uma palavra curta. Sem argumentos, limpa tudo. */
  mark(i?: number, ok?: boolean, heard?: number | null, word?: string): void;
  /** Enche a faixa da nota nos trechos (0 a 1) em que ela soou certa. */
  fill(i: number, parts: readonly (readonly [number, number])[]): void;
  /** Som ouvido pelo microfone; null = silêncio. */
  heard(midi: number | null, right: boolean): void;
}

/** `half`: distância entre uma linha e o espaço seguinte; `top`/`low`: degraus que precisam caber. */
export function createStaff(el: HTMLElement, normal = { half: 11, top: 12, low: 0 }): Staff {
  let { half, top, low } = normal;
  let base = 0;
  let height = 0;
  const y = (step: number): number => base - step * half;
  const ledgers = (step: number, x: number): string => {
    let h = '';
    for (let s = 10; s <= step; s += 2) h += `<path d="M${x - 21} ${y(s)}h42"/>`;
    for (let s = -2; s >= step; s -= 2) h += `<path d="M${x - 21} ${y(s)}h42"/>`;
    return h && `<g class="ln">${h}</g>`;
  };

  /** Desenha a pauta vazia; refeita só quando muda a região. */
  function build(range: typeof normal, lowest = Infinity): void {
    ({ half, top, low } = range);
    base = TOP + top * half;
    // abaixo da nota mais grave ainda vem o nome dela
    height = Math.max(base + 14 - normal.low * half, base - lowest * half + 42);
    const lines = [0, 2, 4, 6, 8].map((s) => y(s));
    el.innerHTML =
    `<svg height="${height}" aria-hidden="true"><g class="zoom">` +
    `<g class="ln">${lines.map((v) => `<path d="M0 ${v}H3000"/>`).join('')}</g>` +
    '<path class="now"/><g class="track"></g>' +
    `<rect class="cover" width="${CLEF_W}" height="${height}"/>` +
    `<g class="ln">${lines.map((v) => `<path d="M0 ${v}H${CLEF_W}"/>`).join('')}</g>` +
    `<text class="clef" x="4" y="${y(0.2)}" font-size="${half * 8}">𝄞</text>` +
    `<g class="ear"><g class="earled ln"></g><circle r="15"/><text y="5"></text></g></g></svg>`;
    svg = q<SVGSVGElement>('svg');
    zoom = q<SVGGElement>('.zoom');
    track = q<SVGGElement>('.track');
    ear = q<SVGGElement>('.ear');
    now = q<SVGPathElement>('.now');
  }
  const q = <T extends Element>(s: string): T => el.querySelector<T>(s)!;
  let svg: SVGSVGElement;
  let zoom: SVGGElement;
  let track: SVGGElement;
  let ear: SVGGElement;
  let now: SVGPathElement;
  let shape = '';
  build(normal);

  let notes: PlacedNote[] = [];
  let key = '';
  /** Nada para tocar (só ouvir a batida): a palavra "pausa" só atrapalharia. */
  let silent = false;
  let anchor = 120;
  let pos = 0;

  function move(x: number, smooth: boolean): void {
    pos = x;
    track.classList.toggle('smooth', smooth);
    track.style.transform = `translateX(${anchor - x}px)`;
  }

  function fit(): void {
    const w = el.clientWidth;
    if (!w) return;
    const isLow = window.innerHeight < LOW_HEIGHT;
    let k = w < WIDE ? 1 : isLow ? LOW_SCALE : WIDE_SCALE;
    if (isLow) k = Math.min(k, (window.innerHeight * (w < WIDE ? LOW_SHARE.narrow : LOW_SHARE.wide)) / height);
    svg.setAttribute('height', String(height * k));
    zoom.setAttribute('transform', `scale(${k})`);
    anchor = CLEF_W + (w / k - CLEF_W) * 0.24;
    now.setAttribute('d', `M${anchor} 4V${height - 4}`);
    move(pos, false);
  }
  new ResizeObserver(fit).observe(el);

  function draw(n: PlacedNote, i: number): string {
    const barline = n.barStart ? `<g class="ln"><path d="M${n.x - 20} ${y(8)}V${y(0)}"/></g>` : '';
    if (n.written) return barline + drawWritten(n, i);
    if (!n.hole) return barline + `<g class="n rest" data-i="${i}"><text x="${n.x}" y="${y(4) + 5}">${silent ? '' : 'pausa'}</text><text class="mk" x="${n.x}" y="${y(4) - 12}"></text></g>`;
    if (n.chord) return barline + drawChord(n, n.chord, i);
    const midi = HOLE_TO_MIDI[n.hole];
    const step = n.secret ? MIDDLE : staffStep(midi);
    const v = y(step);
    const word = n.secret ? '' : escapeHtml(n.syllable ?? noteName(midi));
    const lw = Math.min(n.w, 40) - 2;
    return (
      barline + ledgers(step, n.x) +
      `<g class="n ${n.secret ? 'secret' : n.hole.startsWith('-') ? 'draw' : 'blow'}" data-i="${i}">` +
      `<rect class="len" x="${n.x}" y="${v - 4}" width="${n.w - 10}" height="8" rx="4"/><g class="fills"></g>` +
      `<circle class="ring" cx="${n.x}" cy="${v}" r="20"/><g class="own"><circle cx="${n.x}" cy="${v}" r="15"/>` +
      `<text x="${n.x}" y="${v + 5}">${n.secret ? '?' : n.hole}</text></g>` +
      (word && `<rect class="lab" x="${n.x - lw / 2}" y="${v + 21}" width="${lw}" height="19" rx="4"/>` +
      `<text class="syl" x="${n.x}" y="${v + 35}">${word}</text>`) +
      `<text class="mk" x="${n.x + 15}" y="${v - 8}"></text></g>`
    );
  }

  /** Figura da partitura: cabeça, haste, bandeirinha e ponto; o número do furo só aparece depois de tocada. */
  function drawWritten(n: PlacedNote, i: number): string {
    const dot = (cy: number): string => (n.beats === 1.5 || n.beats === 3 ? `<circle class="dt" cx="${n.x + 20}" cy="${cy}" r="3"/>` : '');
    if (!n.hole) {
      const m = y(MIDDLE);
      const art = n.beats >= 2
        ? `<rect class="ink" x="${n.x - 9}" y="${n.beats >= 4 ? m - 2 * half : m - 7}" width="18" height="7"/>`
        : n.beats >= 1
          ? `<path class="pen" stroke-width="4" d="M${n.x - 4} ${m - 21}l9 11-8 8 9 11q-13-5-7 8"/>`
          : `<circle class="ink" cx="${n.x - 4}" cy="${m - 7}" r="4"/><path class="pen" stroke-width="2.5" d="M${n.x - 4} ${m - 5}q8 1 11-6l-7 25"/>`;
      return `<g class="n written" data-i="${i}">${art}</g>`;
    }
    const step = staffStep(HOLE_TO_MIDI[n.hole]);
    const v = y(step);
    const up = step < MIDDLE;
    const sx = up ? n.x + 11 : n.x - 11;
    const tip = up ? v - 6.5 * half : v + 6.5 * half;
    const stem = n.beats < 4 ? `<path class="pen" stroke-width="2.5" d="M${sx} ${v}V${tip}"/>` : '';
    const flag = n.beats < 1 ? `<path class="pen" stroke-width="3.5" d="M${sx} ${tip}q14 ${up ? 12 : -12} 9 ${up ? 28 : -28}"/>` : '';
    const label = up ? v + 27 : v - 17;
    return (
      ledgers(step, n.x) +
      `<g class="n written${n.told ? ' told' : ''}" data-i="${i}">` +
      `<ellipse class="ring" cx="${n.x}" cy="${v}" rx="20" ry="17"/>${stem}${flag}` +
      `<ellipse class="${n.beats >= 2 ? 'hollow' : 'ink'}" cx="${n.x}" cy="${v}" rx="11" ry="${half * 0.8}" transform="rotate(-18 ${n.x} ${v})"/>` +
      // o ponto nunca fica em cima da linha
      dot(step % 2 ? v : v - half) +
      `<text class="ans" x="${n.x}" y="${label}">${n.hole}</text><text class="mk" x="${n.x + 15}" y="${v - 8}"></text></g>`
    );
  }

  /** Notas empilhadas: círculos menores, para não se cobrirem. */
  function drawChord(n: PlacedNote, holes: string[], i: number): string {
    const one = (h: string): string => {
      const v = y(staffStep(HOLE_TO_MIDI[h]));
      return `<circle cx="${n.x}" cy="${v}" r="${half}"/><text class="small" x="${n.x}" y="${v + 4}">${h}</text>`;
    };
    return `<g class="n ${n.hole.startsWith('-') ? 'draw' : 'blow'}" data-i="${i}">${holes.map(one).join('')}</g>`;
  }

  /** Furo que soou no lugar do certo: na altura dele, ao lado do esperado. */
  function drawHeard(n: PlacedNote, midi: number): string {
    const v = y(Math.max(low, Math.min(top, staffStep(midi))));
    const x = n.x + (n.hole ? 10 : 0);
    return `<g class="was"><circle cx="${x}" cy="${v}" r="13"/><text x="${x}" y="${v + 5}">${holeLabel(midi)}</text></g>`;
  }

  /** Motivo do erro, em cima da nota; nas curtas e no alto da pauta não cabe. */
  function drawWord(n: PlacedNote, word: string): string {
    const v = y(n.hole ? staffStep(HOLE_TO_MIDI[n.hole]) : MIDDLE);
    if (n.beats < 1 || v < 56) return '';
    const lines = word.split(' ');
    return lines.map((w, k) => `<text class="why" x="${n.x}" y="${v - 22 - 13 * (lines.length - 1 - k)}">${w}</text>`).join('');
  }

  return {
    set(bars) {
      const k = JSON.stringify(bars);
      if (k === key) return;
      key = k;
      notes = placeNotes(bars);
      silent = notes.every((n) => !n.hole);
      const steps = notes.filter((n) => n.hole).map((n) => staffStep(HOLE_TO_MIDI[n.hole]));
      const hi = Math.max(normal.top, ...steps);
      const lo = Math.min(normal.low, ...steps);
      // a haste para baixo também precisa caber
      const lowest = Math.min(...steps, ...notes.filter((n) => n.written && n.hole).map((n) => staffStep(HOLE_TO_MIDI[n.hole]) - 3));
      const range = { half: hi - lo > TIGHT.steps ? TIGHT.half : normal.half, top: hi, low: lo };
      const next = [range.half, hi, Math.min(lowest, 4)].join();
      if (next !== shape) {
        shape = next;
        build(range, lowest);
        fit();
      }
      track.innerHTML = notes.map(draw).join('');
    },
    at(step, playing, judging = false) {
      el.classList.toggle('playing', playing);
      el.classList.toggle('judging', playing && judging);
      track.querySelectorAll<SVGGElement>('.n').forEach((g) => {
        const i = Number(g.dataset.i);
        g.classList.toggle('past', i < step);
        g.classList.toggle('cur', i === step);
      });
      // ao tocar, quem move é o relógio do áudio
      if (!playing && notes.length) move(notes[Math.max(0, Math.min(step, notes.length - 1))].x, true);
    },
    scroll(beats) {
      move(xAt(notes, beats), false);
    },
    mark(i, ok, heard = null, word = '') {
      track.querySelectorAll<SVGGElement>(i === undefined ? '.n' : `.n[data-i="${i}"]`).forEach((g) => {
        g.classList.toggle('hit', ok === true);
        g.classList.toggle('bad', ok === false);
        const mk = g.querySelector('.mk');
        if (mk) mk.textContent = ok === undefined ? '' : ok ? '✓' : '✗';
        g.querySelectorAll('.was,.why').forEach((x) => x.remove());
        if (i === undefined) g.querySelector('.fills')?.replaceChildren();
        g.classList.toggle('swap', ok === false && heard !== null);
        const n = notes[Number(g.dataset.i)];
        if (ok === false) g.insertAdjacentHTML('beforeend', heard !== null ? drawHeard(n, heard) : drawWord(n, word));
      });
    },
    fill(i, parts) {
      const g = track.querySelector(`.n[data-i="${i}"] .fills`);
      const n = notes[i];
      if (!g || !n) return;
      const v = y(staffStep(HOLE_TO_MIDI[n.hole])) - 4;
      const end = n.w - 10;
      g.innerHTML = parts.map(([a, b]) => `<rect x="${n.x + Math.min(end, a * n.w)}" y="${v}" width="${Math.max(0, Math.min(end, b * n.w) - Math.min(end, a * n.w))}" height="8" rx="2"/>`).join('');
    },
    heard(midi, right) {
      ear.classList.toggle('on', midi !== null && !right);
      if (midi === null) return;
      const step = Math.max(low, Math.min(top, staffStep(midi)));
      // ao lado da nota da vez, para não cobrir o número dela
      ear.style.transform = `translate(${anchor - 34}px,${y(step)}px)`;
      ear.querySelector('text')!.textContent = holeLabel(midi);
      ear.querySelector('.earled')!.innerHTML = ledgers(step, 0);
      for (const p of ear.querySelectorAll<SVGPathElement>('.earled path')) p.style.transform = `translateY(${-y(step)}px)`;
    },
  };
}
