// Aba Teoria: capítulo, exemplos em som e exercício opcional.
import { CHORD } from '../guitar/chords';
import { HOLE_TO_MIDI } from '../harmonica/harmonica';
import { CHAPTERS, GROUPS, type Area, type Chapter } from '../theory/chapters';
import { NoteMeter, checkDuration, checkVolume, type PlayedNote } from '../theory/measure';
import { HintFilter, diagnose, hintText } from '../lessons/feedback';
import { lessonFrame, lessonSilence, lessonTarget, newSequence } from '../lessons/lessons';
import { ExamplePlayer } from '../audio/examplePlayer';
import { SongPlayer } from '../audio/songPlayer';
import { REASON_WORD, TimingJudge, summarize } from '../lessons/timing';
import type { SongNote } from '../lessons/course';
import { saveProgress, type Progress } from '../storage';
import { $, escapeHtml } from './dom';
import { noteChip } from './chips';
import { GUITAR_PARTS, chordDiagram, guitarParts } from './guitarArt';
import { HARP_PARTS, harpFront } from './harpArt';
import { exerciseDone } from './testHint';
import { highlightHarp } from './harp';
import { holeLabel } from './staff';

/** Parte das notas que precisa sair certa para o elogio, como nos exercícios de ritmo. */
const PULSE_PASS = 0.8;

export interface TheoryView {
  show(on: boolean): void;
  /** Capítulos do instrumento antes dos comuns; em 'comum', só os comuns. Os exercícios são só de gaita. */
  setArea(a: Area): void;
  /** Abre um capítulo; vindo de uma lição, `back` volta para ela. */
  openFrom(id: string, back?: () => void): void;
  tick(b: Float32Array, sr: number, f: number, midi: number, cents: number, dt: number, dip: boolean, level: number): void;
  target(): number | null;
  /** Exemplo ou pulso em andamento. */
  readonly busy: boolean;
  /** Há som saindo do app: não escutar. */
  readonly hearing: boolean;
  /** Capítulo aberto, como em `TEST_PLACE`. */
  readonly place: string;
}

export function createTheoryView(progress: Progress, getTol: () => number, muteUntil: (t: number) => void, micLive: () => boolean, startMic: () => Promise<string>): TheoryView {
  const examples = new ExamplePlayer();
  const pulse = new SongPlayer();
  const hints = new HintFilter();
  let active = false;
  let area: Area = 'gaita';
  let list: Chapter[] = CHAPTERS;
  let ch: Chapter = CHAPTERS[0];
  let state = newSequence([]);
  let meter = new NoteMeter();
  let first: PlayedNote | null = null;
  let finished = false;
  let playingNote = -1;
  /** Confere o pulso; fica depois do fim para mostrar as marcas. */
  let judge: TimingJudge | null = null;
  let beatsNow = 0;
  /** Alguma nota soou: só pausas certas não contam como tocar. */
  let heardAny = false;
  let starting = false;
  let part = GUITAR_PARTS[0].id;
  let back: (() => void) | null = null;

  const exercise = (): Chapter['exercise'] => (area === 'gaita' ? ch.exercise : undefined);
  const say = (t: string): void => {
    $('teo-msg').textContent = t;
  };

  function open(to: Chapter): void {
    stopSound();
    ch = to;
    progress.theory = ch.id;
    saveProgress(progress);
    reset();
  }

  function reset(): void {
    const e = exercise();
    state = newSequence(e?.kind === 'seq' ? e.seq : e?.kind === 'volume' || e?.kind === 'duration' ? [e.hole] : []);
    meter = new NoteMeter();
    first = null;
    finished = false;
    judge = null;
    hints.reset();
    say(e?.task ?? '');
    render();
  }

  function stopSound(): void {
    examples.stop();
    pulse.stop();
  }

  function finish(text: string): void {
    finished = true;
    exerciseDone();
    say(text);
    render();
  }

  const target = (): number | null => (!finished && state.seq.length ? lessonTarget(state) : null);

  function renderArt(): void {
    $('teo-art').classList.toggle('hide', !ch.art);
    const parts = ch.art === 'gaita' ? HARP_PARTS : ch.art === 'violao' ? GUITAR_PARTS : null;
    $('teo-parts').classList.toggle('hide', !parts);
    if (parts && !parts.some((x) => x.id === part)) part = parts[0].id;
    $('teo-art').innerHTML = ch.art === 'violao' ? guitarParts(part) : ch.art === 'gaita' ? harpFront({ on: part }) : ch.art === 'acorde' ? chordDiagram(CHORD.Em) : '';
    if (!parts) return;
    const p = parts.find((x) => x.id === part)!;
    $('teo-partname').textContent = p.name;
    $('teo-parttext').textContent = p.text;
    $('teo-partbtns').innerHTML = parts.map((x) => `<button data-part="${x.id}" aria-pressed="${x.id === part}">${x.name}</button>`).join('');
  }

  /** Nota do pulso: a da vez, ou o que o app ouviu nela. */
  function pulseChip(n: SongNote, i: number): string {
    if (i === playingNote) return noteChip(n, 'cur');
    const mark = judge?.marks[i] ?? null;
    if (mark !== false) return noteChip(n, mark ? 'ok' : '');
    const midi = judge!.heard[i];
    const why = judge!.reasons[i];
    return noteChip(n, 'miss', midi !== null && midi !== HOLE_TO_MIDI[n.hole] ? holeLabel(midi) : why ? REASON_WORD[why] : '');
  }

  /** O que dizer no fim: só elogia o que foi ouvido e saiu certo. */
  function pulseResult(j: TimingJudge): string {
    j.settle(Infinity);
    const { right, total } = j.score();
    if (!micLive() && !total) return 'Sem resultado: ligue o microfone para o app conferir.';
    if (!total || !heardAny) return 'Não ouvi a gaita. Toque mais perto e tente de novo.';
    const most = right < total ? ` O mais comum: ${summarize(j.reasons).split(' · ')[0].split(':')[0]}.` : '';
    return right / total < PULSE_PASS ? `Você acertou ${right} de ${total}.${most} Tente de novo.` : `Muito bem! Você acertou ${right} de ${total}.${most}`;
  }

  function render(): void {
    const e = exercise();
    const i = list.indexOf(ch);
    $<HTMLSelectElement>('teo-sel').value = ch.id;
    $('teo-text').textContent = ch.text;
    $('teo-inst').innerHTML = ([['gaita', 'Na gaita'], ['violao', 'No violão']] as const)
      .filter(([k]) => ch[k] && (area === 'comum' || area === k))
      .map(([k, name]) => `<p>${ch.id.startsWith(k === 'gaita' ? 'G' : 'V') ? '' : `<b>${name}:</b> `}${escapeHtml(ch[k]!)}</p>`)
      .join('');
    renderArt();
    $('teo-ex').innerHTML = ch.examples.map((x, k) => `<button data-ex="${k}">▶ ${escapeHtml(x.label)}</button>`).join('');
    $('teo-kind').textContent = e ? 'Experimente na gaita (opcional)' + (e.kind === 'ear' ? ': sem conferência' : e.kind === 'pulse' ? ': no tempo' : '') : '';
    let k = 0;
    $('teo-seq').innerHTML =
      e?.kind === 'pulse'
        ? e.bars.map((b) => `<span class="tabbar">${b.map((n) => pulseChip(n, k++)).join('')}</span>`).join('')
        : state.seq.map((hole, s) => noteChip({ hole, beats: 1 }, finished || s < state.step ? 'ok' : s === state.step ? 'cur' : '')).join('');
    $('teo-go').classList.toggle('hide', !e || e.kind === 'ear' || (e.kind !== 'pulse' && !finished));
    $('teo-go').textContent = e?.kind === 'pulse' ? (pulse.playing ? 'Parar' : 'Começar') : 'Repetir';
    $('teo-prev').toggleAttribute('disabled', i === 0);
    $('teo-next').toggleAttribute('disabled', i === list.length - 1);
    $('teo-back').classList.toggle('hide', !back);
    if (active) highlightHarp(null, target());
  }

  $('teo-sel').onchange = (e) => open(list.find((c) => c.id === (e.target as HTMLSelectElement).value)!);
  const move = (by: number): void => {
    const to = list[list.indexOf(ch) + by];
    if (!to) return;
    open(to);
    window.scrollTo(0, 0);
  };
  $('teo-prev').onclick = () => move(-1);
  $('teo-next').onclick = () => move(1);
  $('teo-back').onclick = () => back?.();
  $('teo-art').onclick = $('teo-partbtns').onclick = (e) => {
    const id = (e.target as Element).closest<HTMLElement>('[data-part]')?.dataset.part;
    if (!id) return;
    part = id;
    renderArt();
  };
  $('teo-ex').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ex]');
    if (!b) return;
    stopSound();
    examples.play(
      ch.examples[Number(b.dataset.ex)],
      (m) => active && highlightHarp(m, null),
      () => {
        muteUntil(performance.now() + 400);
        if (active) highlightHarp(null, target());
      },
    );
  };
  $('teo-go').onclick = async () => {
    const e = exercise();
    if (e?.kind !== 'pulse') return reset();
    if (pulse.playing) return pulse.stop();
    if (starting) return;
    examples.stop();
    // sem microfone não há o que conferir: liga antes da contagem
    if (!micLive()) {
      starting = true;
      await startMic();
      starting = false;
      if (!active || exercise() !== e) return; // saiu enquanto o aparelho pedia a permissão
      examples.stop();
    }
    const notes = e.bars.flat();
    heardAny = false;
    const j = (judge = new TimingJudge(notes, 60, { strict: true, lag: progress.lag }));
    pulse.play(
      { bars: e.bars },
      60,
      { melody: false, click: true, countIn: true },
      (p, beats) => {
        beatsNow = beats;
        const passed = j.settle(beats).length > 0;
        say(p.counting ? `Espere… ${p.beat}` : `Toque! ${p.beat}`);
        const at = p.counting ? -1 : p.note;
        if (at === playingNote && !passed) return;
        playingNote = at;
        render();
        const hole = notes[Math.max(0, at)].hole;
        if (active) highlightHarp(null, hole ? HOLE_TO_MIDI[hole] : null);
      },
      (ended) => {
        playingNote = -1;
        if (!ended) judge = null;
        muteUntil(performance.now() + 400);
        say(ended ? pulseResult(j) : e.task);
        render();
      },
    );
    render();
  };

  return {
    get place() {
      return 't:' + ch.id;
    },
    get busy() {
      return examples.playing || pulse.playing;
    },
    get hearing() {
      return examples.playing;
    },
    target,
    show(on) {
      active = on;
      $('teo').classList.toggle('hide', !on);
      if (on) return render();
      stopSound();
      back = null;
    },
    setArea(a) {
      stopSound();
      area = a;
      const groups = [...GROUPS.filter((g) => g.area === a && a !== 'comum'), ...GROUPS.filter((g) => g.area === 'comum')];
      list = groups.flatMap((g) => g.chapters);
      const title = (c: Chapter): string => (/^\d/.test(c.id) ? `${c.id} · ${c.title}` : c.title);
      $('teo-sel').innerHTML = groups
        .map((g) => `<optgroup label="${escapeHtml(g.title)}">${g.chapters.map((c) => `<option value="${c.id}">${escapeHtml(title(c))}</option>`).join('')}</optgroup>`)
        .join('');
      ch = list.find((c) => c.id === progress.theory) ?? list[0];
      reset();
    },
    openFrom(id, b) {
      back = b ?? null;
      open(list.find((c) => c.id === id) ?? list[0]);
    },
    tick(b, sr, f, midi, cents, dt, dip, level) {
      if (pulse.playing) {
        if (f && beatsNow > 0) heardAny = true;
        return judge?.hear(beatsNow, f ? midi : null, cents, getTol(), dip);
      }
      const e = exercise();
      if (!e || finished || !state.seq.length) return;
      const hole = state.seq[state.step];
      const d = diagnose(b, sr, hole, f, getTol());
      if (e.kind === 'seq') {
        if (!f && !d) return lessonSilence(state, dt);
        const ev = lessonFrame(state, midi, cents, dt, getTol(), performance.now(), dip);
        if (ev?.type === 'done') return finish(e.done);
        if (ev?.type === 'step') {
          hints.reset();
          say(`Boa! Agora o ${ev.next}.`);
          return render();
        }
      } else if (e.kind === 'volume' || e.kind === 'duration') {
        const note = meter.push(f > 0 && !d, level, dt);
        if (note && !first) {
          first = note;
          hints.reset();
          return say(e.kind === 'volume' ? 'Ouvi a primeira. Agora o mesmo furo, mais forte.' : 'Ouvi a curta. Agora segure o mesmo furo.');
        }
        if (note && first) {
          const v = e.kind === 'volume' ? checkVolume(first, note) : checkDuration(first, note);
          if (v.ok) return finish(v.text);
          first = null;
          hints.reset();
          return say(v.text + ' Vamos de novo, desde a primeira.');
        }
      }
      const hint = hints.push(hintText(hole, d), dt);
      if (hint) say(hint);
    },
  };
}
