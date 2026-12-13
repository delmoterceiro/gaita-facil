// Música do curso de violão: letra e acordes andam com o tempo, com contagem, bateria, violão guia e melodia.
import { getAudioContext } from '../audio/context';
import { strum } from '../audio/strum';
import { beep, drum, silence } from '../audio/voice';
import { midiToFreq } from '../detection/pitch';
import { BEATS, strokes } from '../guitar/beats';
import { CHORD } from '../guitar/chords';
import { COURSE_SONGS, chordAt, countIn, lyricParts, melody, nextChord, songChords, type CourseSong } from '../guitar/courseSongs';
import { saveProgress, type Progress } from '../storage';
import { $, escapeHtml, setLabel } from './dom';
import { chordDiagram } from './guitarArt';

/** Compassos por linha. */
const ROW = 2;
/** Segundos agendados à frente; o resto entra aos poucos, para parar rápido. */
const AHEAD = 0.5;

/** Setas da batida, com a contagem embaixo. `at` = parte que está soando. */
export const beatChips = (pattern: string[], meter: number, at = -1): string =>
  strokes(pattern, meter).map((s, i) =>
    `<span class="chip stroke${s.air ? ' air' : ''}${i === at ? ' cur' : ''}"><small>${s.finger || '&nbsp;'}</small>${s.arrow}<small>${s.count}</small></span>`).join('');

/** Nome, acordes e batida de uma música, com ✓ se já foi tocada inteira. */
export const songButton = (s: CourseSong, p: Progress): string =>
  `<button data-song="${s.id}"><b>${p.done?.['vs:' + s.id] ? '✓ ' : ''}${escapeHtml(s.title)}</b><small>${songChords(s).join(', ')} · ${BEATS[s.beat].name}</small></button>`;

export interface SongStage {
  open(id: string): void;
  readonly isOpen: boolean;
}

export function createSongStage(progress: Progress, changed: () => void): SongStage {
  const box = $<HTMLDialogElement>('gsong');
  const page = $('g-lines');
  let song = COURSE_SONGS[0];
  const on = { mel: true, gui: true, bat: true };
  let nodes: AudioScheduledSourceNode[] = [];
  let raf = 0;
  let feed = 0;
  let playing = false;
  let asking = false;
  let lock: WakeLockSentinel | null = null;

  function open(id: string): void {
    song = COURSE_SONGS.find((s) => s.id === id)!;
    const b = BEATS[song.beat];
    $('g-title').textContent = song.title;
    $('g-info').textContent = `${b.name} · conta em ${b.meter}. ${song.tip}`;
    const parts = lyricParts(song);
    const rows = new Map<number, string>();
    for (const p of parts) {
      const row = Math.max(0, Math.floor(p.bar / ROW));
      const words = p.syllables.map((x) => {
        const joined = x.text.endsWith('-');
        return `<span data-at="${x.at}">${escapeHtml(joined ? x.text.slice(0, -1) : x.text)}</span>${joined ? '' : ' '}`;
      }).join('');
      const cut = p.syllables.at(-1)?.text.endsWith('-') ? '-' : '';
      rows.set(row, (rows.get(row) ?? '') + `<span class="gpart" data-from="${p.bar}"><b>${p.chord || '&nbsp;'}</b><span>${words || '&nbsp;'}${cut}</span></span>`);
    }
    page.innerHTML = [...rows.values()].map((r) => `<p>${r}</p>`).join('');
    const bpm = $<HTMLSelectElement>('g-bpm');
    bpm.innerHTML = [40, 50, 60, 70, 80, 90, 100, 120].map((n) => `<option${n === Math.min(song.bpm, 60) ? ' selected' : ''}>${n}</option>`).join('');
    asking = false;
    page.scrollTop = 0;
    say('');
    still();
    if (!box.open) box.showModal();
  }
  const say = (t: string): void => void ($('g-msg').textContent = t);

  /** Tela parada: primeiro acorde, nada aceso. */
  function still(): void {
    draw(0, -1);
    page.querySelectorAll('.cue,.past').forEach((x) => x.classList.remove('cue', 'past'));
    $('g-count').classList.add('hide');
    controls();
  }
  function controls(): void {
    setLabel('g-play', playing ? 'Parar' : 'Tocar', playing ? 'stop' : 'play');
    $('g-rate').classList.toggle('hide', !asking);
    $('g-set').classList.toggle('hide', asking);
    for (const k of ['mel', 'gui', 'bat'] as const) $('g-' + k).setAttribute('aria-pressed', String(on[k]));
  }
  function draw(beat: number, slot: number): void {
    const b = BEATS[song.beat];
    const next = nextChord(song, beat);
    $('g-chords').innerHTML = `<div>${chordDiagram(CHORD[chordAt(song, beat)])}</div><div class="after">${next ? `<p>Depois</p>${chordDiagram(CHORD[next])}` : ''}</div>`;
    $('g-beat').innerHTML = beatChips(b.pattern, b.meter, slot);
  }

  function stop(): void {
    cancelAnimationFrame(raf);
    clearInterval(feed);
    silence(nodes);
    playing = false;
    void lock?.release().catch(() => {});
    lock = null;
  }

  function play(): void {
    stop();
    asking = false;
    playing = true;
    say('');
    still();
    page.scrollTop = 0;
    navigator.wakeLock?.request('screen').then((l) => {
      if (playing) lock = l;
      else void l.release();
    }, () => {});
    const ac = getAudioContext();
    const b = BEATS[song.beat];
    const spb = 60 / Number($<HTMLSelectElement>('g-bpm').value);
    const wait = countIn(song);
    const end = song.bars.length * b.meter;
    const slot = b.meter / b.pattern.length;
    /** Batida 0 = primeiro compasso da música. */
    const zero = ac.currentTime + 0.15 + wait * spb;

    // tudo o que soa, em ordem; os botões valem na hora em que o som é agendado
    const todo: { at: number; go: (t: number) => AudioScheduledSourceNode[] }[] = [];
    for (let i = -wait; i < 0; i++) todo.push({ at: i, go: (t) => [beep(ac, 'square', (i + wait) % b.meter ? 900 : 1300, t, 0.05, 0.08)] });
    for (let i = 0; i < end; i++) {
      const strong = i % 2 === 0;
      todo.push({ at: i, go: (t) => (on.bat ? [drum(ac, strong ? 'kick' : 'snare', t), drum(ac, 'hat', t)] : [beep(ac, 'square', i % b.meter ? 900 : 1300, t, 0.04, 0.05)]) });
      todo.push({ at: i + 0.5, go: (t) => (on.bat ? [drum(ac, 'hat', t)] : []) });
    }
    for (let i = 0; i < song.bars.length; i++) b.pattern.forEach((token, k) => {
      const at = i * b.meter + k * slot;
      if (token !== '·') todo.push({ at, go: (t) => (on.gui ? strum(ac, CHORD[chordAt(song, at)], token, t, Math.max(slot, b.pattern[k + 1] === '·' ? slot * 2 : slot) * spb, spb, 0.7) : []) });
    });
    for (const n of melody(song)) todo.push({ at: n.at, go: (t) => (on.mel ? [beep(ac, 'triangle', midiToFreq(n.midi), t, n.beats * spb * 0.9, 0.2)] : []) });
    todo.sort((x, y) => x.at - y.at);
    let k = 0;
    const schedule = (): void => {
      for (; k < todo.length && zero + todo[k].at * spb < ac.currentTime + AHEAD; k++) {
        const made = todo[k].go(Math.max(ac.currentTime + 0.005, zero + todo[k].at * spb));
        for (const n of made) n.onended = () => void (nodes = nodes.filter((x) => x !== n));
        nodes.push(...made);
      }
    };
    schedule();
    feed = window.setInterval(schedule, 100);

    const words = [...page.querySelectorAll<HTMLElement>('[data-at]')];
    const bars = [...page.querySelectorAll<HTMLElement>('.gpart')];
    let key = '';
    let row: Element | null = null;
    const tick = (): void => {
      const beat = (ac.currentTime - zero) / spb;
      if (beat >= end) return finish();
      const half = Math.floor(beat * 2);
      if (String(half) !== key) {
        key = String(half);
        const count = $('g-count');
        count.classList.toggle('hide', beat >= 0);
        count.textContent = String((Math.floor(beat + wait) % b.meter) + 1);
        draw(beat, beat < 0 ? -1 : Math.floor((beat % b.meter) / slot));
        let now: HTMLElement | null = null;
        for (const w of words) {
          const past = Number(w.dataset.at) <= beat + 0.01;
          w.classList.toggle('past', past);
          if (past) now = w;
        }
        words.forEach((w) => w.classList.toggle('cue', w === now));
        // com dois acordes no compasso, acende só o da vez
        const here = bars.filter((x) => Number(x.dataset.from) === Math.floor(beat / b.meter));
        const cur = here[Math.floor(((beat % b.meter) / b.meter) * here.length)];
        bars.forEach((x) => x.classList.toggle('cue', beat >= 0 && x === cur));
        const line = (beat < 0 ? bars[0] : cur)?.parentElement ?? null;
        if (line && line !== row) {
          row = line;
          page.scrollTo({ top: line.offsetTop - 34, behavior: 'smooth' });
        }
      }
      raf = requestAnimationFrame(tick);
    };
    controls();
    tick();
  }
  function finish(): void {
    stop();
    asking = true;
    still();
    say('Conseguiu do começo ao fim sem parar?');
  }

  $('g-play').onclick = () => {
    if (!playing) return play();
    stop();
    still();
  };
  for (const k of ['mel', 'gui', 'bat'] as const) $('g-' + k).onclick = () => {
    on[k] = !on[k];
    controls();
  };
  $('g-bpm').onchange = () => {
    if (playing) play();
  };
  $('g-yes').onclick = () => {
    asking = false;
    (progress.done ??= {})['vs:' + song.id] = true;
    saveProgress(progress);
    changed();
    controls();
    say('Muito bem! Agora tente sem o violão guia, ou um pouco mais rápido.');
  };
  $('g-no').onclick = () => {
    asking = false;
    controls();
    say('Sem problema. Diminua a velocidade e toque de novo.');
  };
  $('g-close').onclick = () => box.close();
  box.onclose = stop;

  return {
    open,
    get isOpen() {
      return box.open;
    },
  };
}
