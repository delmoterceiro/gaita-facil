// Telas do violão: afinador e lições de notas soltas.
import { pluck } from '../audio/pluck';
import { noteName } from '../harmonica/harmonica';
import { OPEN, PluckChecker, STRINGS, Tuner, midiOf, posName, type Pos } from '../guitar/guitar';
import { GUITAR_LESSONS, type GuitarLesson } from '../guitar/lessons';
import { saveProgress, type Progress } from '../storage';
import { $, escapeHtml } from './dom';

const REPLAY_SECONDS = 3;
const NEXT_SECONDS = 6;
const FRETS = 5;

export interface GuitarView {
  show(tab: 'afi' | 'vio' | null): void;
  tick(f: number, level: number, dt: number): void;
  mic(): void;
}

/** Braço deitado, como numa tablatura: 1ª corda em cima, pestana à esquerda. */
function fretboard(p: Pos): string {
  const x0 = 78;
  const w = 54;
  const y = (s: number): number => 22 + (s - 1) * 26;
  let h = `<svg viewBox="0 0 ${x0 + FRETS * w + 8} 182" role="img" aria-label="${posName(p)}"><rect class="wood" x="${x0}" y="10" width="${FRETS * w}" height="154" rx="3"/>`;
  for (let f = 0; f <= FRETS; f++) h += `<path class="${f ? 'fret' : 'nut'}" d="M${x0 + f * w} 10V164"/>`;
  for (let f = 1; f <= FRETS; f++) h += `<text class="fn" x="${x0 + (f - 0.5) * w}" y="179">${f}</text>`;
  for (let s = 1; s <= 6; s++) {
    const on = s === p.s ? ' on' : '';
    h += `<path class="string${on}" stroke-width="${(1 + s * 0.45).toFixed(2)}" d="M${x0 - 22} ${y(s)}H${x0 + FRETS * w}"/>`;
    h += `<text class="sn${on}" x="4" y="${y(s) + 5}">${s}ª ${noteName(OPEN[s])}</text>`;
  }
  const cx = x0 + (p.f - 0.5) * w;
  h += p.f
    ? `<circle class="dot" cx="${cx}" cy="${y(p.s)}" r="14"/><text class="dt" x="${cx}" y="${y(p.s) + 6}">${p.f}</text>`
    : `<circle class="open" cx="${x0 - 13}" cy="${y(p.s)}" r="8"/>`;
  return h + '</svg>';
}

export function createGuitarView(progress: Progress, getTol: () => number, muteUntil: (t: number) => void, micLive: () => boolean): GuitarView {
  let tab: 'afi' | 'vio' | null = null;

  // ----- afinador -----
  const tuner = new Tuner();
  const idle = (): string => (micLive() ? 'Toque uma corda e deixe soar.' : 'Ligue o microfone e toque uma corda.');
  $('a-strings').innerHTML = STRINGS.map((s) => `<button data-s="${s}" aria-pressed="false"><b>${noteName(OPEN[s])}</b><small>${s}ª</small></button>`).join('');
  $('a-strings').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-s]');
    if (!b) return;
    const s = Number(b.dataset.s);
    tuner.chosen = s;
    muteUntil(pluck([OPEN[s]]));
    showTuner(s, null, `Ouça e toque a ${s}ª corda.`);
  };
  $('a-auto').onclick = () => {
    tuner.chosen = null;
    showTuner(null, null, idle());
  };

  function showTuner(s: number | null, cents: number | null, text: string, state = ''): void {
    $('a-note').textContent = s ? noteName(OPEN[s]) : 'Afinador';
    $('a-note').classList.toggle('idle', !s);
    $('a-str').textContent = s ? `${s}ª corda` : '';
    $('a-msg').textContent = tuner.done.size === 6 ? 'Violão afinado! Confira mais uma vez: corda de nylon cede um pouco.' : text;
    $('a-msg').dataset.state = state;
    $('a-needle').style.left = 50 + Math.max(-50, Math.min(50, cents ?? 0)) + '%';
    $('a-cents').textContent = cents === null ? '' : `${cents > 0 ? '+' : ''}${cents} cents`;
    for (const b of document.querySelectorAll<HTMLElement>('#a-strings button')) {
      const n = Number(b.dataset.s);
      b.classList.toggle('ok', tuner.done.has(n));
      b.classList.toggle('cur', n === s);
      b.setAttribute('aria-pressed', String(n === tuner.chosen));
    }
    $('a-auto').classList.toggle('hide', tuner.chosen === null);
  }

  // ----- lições -----
  let idx = Math.max(0, GUITAR_LESSONS.findIndex((l) => l.id === progress.at.vio));
  let check = new PluckChecker(GUITAR_LESSONS[idx].seq);
  let timer = 0;
  /** Segundos até recomeçar (0 = valendo). */
  let count = 0;
  let goCue = false;
  let finished = false;
  const lesson = (): GuitarLesson => GUITAR_LESSONS[idx];
  const hits = (): number => progress.hits[lesson().id] || 0;
  const say = (t: string): void => {
    $('v-msg').textContent = t;
  };
  const intro = (): string => (micLive() ? 'Toque a nota mostrada e deixe soar.' : 'Ligue o microfone para o app conferir.');

  $('v-sel').innerHTML = GUITAR_LESSONS.map((l, i) => `<option value="${i}">${escapeHtml(l.title)}</option>`).join('');
  $('v-sel').onchange = (e) => open(Number((e.target as HTMLSelectElement).value));

  function stop(): void {
    clearInterval(timer);
    count = 0;
    goCue = false;
  }

  function open(i: number): void {
    stop();
    idx = i;
    finished = false;
    progress.at.vio = lesson().id;
    if (hits() >= lesson().times) progress.hits[lesson().id] = 0; // refazer pede novos acertos
    saveProgress(progress);
    again();
  }

  function again(): void {
    check = new PluckChecker(lesson().seq);
    say(intro());
    render();
  }

  function render(): void {
    const l = lesson();
    const p = l.seq[Math.min(check.step, l.seq.length - 1)];
    const wait = count > 0;
    // na espera, o braço já mostra a primeira nota da próxima tentativa
    const shown = wait ? l.seq[0] : p;
    $<HTMLSelectElement>('v-sel').value = String(idx);
    $('v-text').textContent = l.text;
    $('v-hits').textContent = `Acertos: ${hits()} de ${l.times}`;
    $('v-board').innerHTML = fretboard(shown);
    $('v-inst').textContent = finished ? 'Muito bem!' : wait ? 'Espere…' : `${goCue ? 'Agora! ' : ''}${posName(p)}`;
    $('v-inst').dataset.air = finished ? 'ok' : '';
    $('v-pulse').classList.toggle('hide', !wait);
    $('v-pulse').textContent = String(count);
    $('v-stage').classList.toggle('vwait', wait);
    $('v-seq').innerHTML = l.seq
      .map((q, i) => `<span class="chip${i < check.step ? ' ok' : i === check.step ? ' cur' : ''}">${noteName(midiOf(q))}<small>${q.s}ª ${q.f ? 'casa ' + q.f : 'solta'}</small></span>`)
      .join('');
    $('v-again').classList.toggle('hide', !finished);
    $('v-next').toggleAttribute('disabled', idx === GUITAR_LESSONS.length - 1);
  }

  function done(): void {
    const l = lesson();
    progress.hits[l.id] = hits() + 1;
    saveProgress(progress);
    if (hits() < l.times) {
      count = REPLAY_SECONDS;
      say(`Boa! Acerto ${hits()} de ${l.times}.`);
      render();
      timer = window.setInterval(() => {
        if (--count > 0) return render();
        stop();
        goCue = true;
        again();
      }, 1000);
      return;
    }
    finished = true;
    render();
    if (idx + 1 === GUITAR_LESSONS.length) return say('Você concluiu as notas soltas. Parabéns!');
    let n = NEXT_SECONDS;
    say(`Lição concluída! Próxima em ${n}…`);
    timer = window.setInterval(() => {
      if (--n > 0) return say(`Lição concluída! Próxima em ${n}…`);
      open(idx + 1);
    }, 1000);
  }

  $('v-again').onclick = () => open(idx);
  $('v-listen').onclick = () => {
    if (finished || count) return;
    muteUntil(pluck((check.step ? [lesson().seq[check.step]] : lesson().seq).map(midiOf)));
    say(check.step ? 'Ouça a nota da vez e toque.' : 'Ouça a sequência inteira; depois toque.');
  };
  $('v-next').onclick = () => {
    if (idx + 1 < GUITAR_LESSONS.length) open(idx + 1);
  };

  return {
    show(t) {
      tab = t;
      $('p-afi').classList.toggle('hide', t !== 'afi');
      $('p-vio').classList.toggle('hide', t !== 'vio');
      stop();
      if (t === 'afi') showTuner(tuner.chosen, null, idle());
      if (t === 'vio') open(idx);
    },
    tick(f, level, dt) {
      if (tab === 'afi') {
        // sem som, a última leitura continua na tela: a corda some rápido
        const r = tuner.push(f, dt);
        if (r) showTuner(r.s, r.cents, r.text, r.state);
        return;
      }
      if (tab !== 'vio' || count || finished) return;
      const ev = check.push(f, level, dt, getTol());
      if (!ev) return;
      if (ev.type === 'hint') return say(ev.text);
      goCue = false;
      if (ev.type === 'done') return done();
      say('Boa!');
      render();
    },
    mic() {
      if (tab === 'afi') showTuner(tuner.chosen, null, idle());
      if (tab === 'vio' && !count && !finished) say(intro());
    },
  };
}
