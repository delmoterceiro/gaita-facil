// Telas do violão: afinador e lições (notas, acordes, trocas, batidas e dedilhado).
import { getAudioContext } from '../audio/context';
import { pluck } from '../audio/pluck';
import { strum } from '../audio/strum';
import { beep, silence } from '../audio/voice';
import { noteName } from '../harmonica/harmonica';
import { CHORD, chordPositions } from '../guitar/chords';
import { COURSE_SONGS } from '../guitar/courseSongs';
import { OPEN, PluckChecker, STRINGS, Tuner, midiOf, posName } from '../guitar/guitar';
import { GUITAR_LESSONS, GUITAR_MODULES, numbered, playPosition, rightHand, type GuitarLesson, type PlayLesson, type PlayPosition } from '../guitar/lessons';
import { CHAPTERS } from '../theory/chapters';
import { isDone, missingIn, missingText, practiced, resumeAt, skippedAt, type Stop } from '../lessons/place';
import { saveProgress, type Progress } from '../storage';
import { exerciseDone } from './testHint';
import { $, escapeHtml, setLabel } from './dom';
import { chordDiagram, fretboard } from './guitarArt';
import { beatChips, songButton } from './songStage';
import { createBehind } from './behind';

const REPLAY_SECONDS = 3;
const NEXT_SECONDS = 6;
/** Compassos tocados em "Ouvir". */
const LISTEN_BARS = 4;
const STOPS: Stop[] = GUITAR_LESSONS.map((l) => ({ key: l.id, id: l.id, need: l.times, optional: l.kind === 'read' }));
const RIGHT: Record<string, string> = { p: 'polegar (P)', i: 'indicador (I)', m: 'médio (M)', a: 'anelar (A)' };
const LEFT = ['', 'indicador', 'médio', 'anelar', 'mínimo'];
/** Um dedo por casa; a casa 5 fica com o mínimo. */
const finger = (f: number): number => Math.min(f, 4);
/** Que dedo usar e para que lado, nas duas mãos. */
function howTo(l: GuitarLesson, at: number): string {
  if (l.kind === 'notes') {
    const { f } = l.seq[at];
    const r = rightHand(l)[at];
    const left = l.chords ? `segure o ${CHORD[l.chords[at]].say}` : f ? `dedo ${finger(f)} (${LEFT[finger(f)]}) na casa ${f}, perto do traste` : 'não aperta nada';
    return `<b>Esquerda:</b> ${left}. <b>Direita:</b> ${RIGHT[r]}, ${r === 'p' ? 'empurrando para baixo ↓' : 'puxando para cima ↑'}`;
  }
  if (l.kind === 'read') return '';
  const left = l.bars[0] === 'Abafado' ? '<b>Esquerda:</b> deitada de leve sobre as cordas, sem apertar. ' : '';
  if (l.pattern.includes('↓p')) return '<b>Direita:</b> p, o polegar desce nas grossas; ma, a mão aberta desce nas finas; i, o indicador sobe. Seta clara: a mão passa sem tocar.';
  return left + (l.pattern.includes('p') ? '<b>Direita:</b> P no baixo, para baixo. I na 3ª, M na 2ª e A na 1ª corda, para cima.'
    : `<b>Direita:</b> ↓ desça da corda grossa para a fina${l.pattern.includes('↑') ? ', ↑ suba da fina para a grossa' : ''}${l.pattern.includes('·') ? '. Seta clara: a mão passa sem tocar' : ''}.`);
}

export interface GuitarView {
  /** Abre uma lição do violão pelo id. */
  openLesson(id: string): void;
  show(tab: 'afi' | 'vio' | null): void;
  tick(f: number, level: number, dt: number): void;
  mic(): void;
  /** Redesenha a lição aberta. */
  refresh(): void;
  /** Exercício no tempo ou exemplo tocando. */
  readonly busy: boolean;
  /** Teoria na tela, para o resumo de estudo. */
  readonly reading: boolean;
  /** Lição aberta, como em `TEST_PLACE`. */
  readonly place: string;
}
interface Deps {
  getTol: () => number;
  muteUntil: (t: number) => void;
  micLive: () => boolean;
  openTheory: (id: string) => void;
  openSheets: () => void;
  openSong: (id: string) => void;
}

export function createGuitarView(progress: Progress, d: Deps): GuitarView {
  let tab: 'afi' | 'vio' | null = null;

  // ----- afinador -----
  const tuner = new Tuner();
  const idle = (): string => (d.micLive() ? 'Toque uma corda e deixe soar.' : 'Ligue o microfone e toque uma corda.');
  $('a-strings').innerHTML = STRINGS.map((s) => `<button data-s="${s}" aria-pressed="false"><b>${noteName(OPEN[s])}</b><small>${s}ª</small></button>`).join('');
  $('a-strings').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-s]');
    if (!b) return;
    const s = Number(b.dataset.s);
    tuner.chosen = s;
    d.muteUntil(pluck([OPEN[s]]));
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
  const resume = (): number | null => resumeAt(progress, 'vio', STOPS);
  const behind = createBehind('vio', $('v-behind'), STOPS, (i) => {
    open(i);
    window.scrollTo(0, 0);
  });
  let idx = resume() ?? 0;
  /** Refazendo uma lição concluída: acertos só desta vez, sem mexer no que está salvo. */
  let redo: number | null = null;
  let check = new PluckChecker([]);
  let timer = 0;
  /** Segundos até recomeçar (0 = valendo). */
  let count = 0;
  let goCue = false;
  let finished = false;
  /** A lição já foi aberta alguma vez (e não só escolhida ao iniciar). */
  let opened = false;
  const lesson = (): GuitarLesson => GUITAR_LESSONS[idx];
  const moduleOf = (l: GuitarLesson): (typeof GUITAR_MODULES)[number] => GUITAR_MODULES.find((m) => m.items.includes(l))!;
  const hits = (): number => redo ?? (progress.hits[lesson().id] || 0);
  /** ✓ nas concluídas e a marca de onde parou. */
  function markLists(): void {
    const at = resume();
    const done = (l: GuitarLesson): boolean => isDone(progress, l.id, l.times);
    $('v-mod').innerHTML = GUITAR_MODULES.map((m) => `<option value="${m.id}">${m.items.every((l) => l.kind === 'read' || done(l)) ? '✓ ' : ''}${escapeHtml(m.title)}</option>`).join('');
    const m = moduleOf(lesson());
    const names = numbered(m);
    $('v-sel').innerHTML = m.items.map((x, k) =>
      `<option value="${x.id}">${done(x) ? '✓ ' : ''}${escapeHtml(names[k])}${at !== null && GUITAR_LESSONS[at] === x ? ' (parou aqui)' : ''}</option>`).join('');
  }
  const say = (t: string): void => {
    $('v-msg').textContent = t;
  };
  const intro = (): string => {
    const l = lesson();
    if (l.kind === 'read') return '';
    if (l.kind === 'play') return 'Ouça uma vez e toque em "No tempo". O app marca a batida, mas não confere.';
    return d.micLive() ? 'Toque a nota mostrada e deixe soar.' : 'Ligue o microfone para o app conferir.';
  };

  $('v-mod').onchange = (e) => open(GUITAR_LESSONS.indexOf(GUITAR_MODULES.find((m) => m.id === (e.target as HTMLSelectElement).value)!.items[0]));
  $('v-sel').onchange = (e) => open(GUITAR_LESSONS.findIndex((l) => l.id === (e.target as HTMLSelectElement).value));

  function stop(): void {
    clearInterval(timer);
    count = 0;
    goCue = false;
    halt();
  }

  function open(i: number): void {
    stop();
    idx = i;
    opened = true;
    finished = false;
    const l = lesson();
    progress.at.vio = l.id;
    // refazer pede novos acertos, mas a conclusão fica
    redo = l.times && isDone(progress, l.id, l.times) ? 0 : null;
    if (redo === 0) (progress.done ??= {})[l.id] = true;
    saveProgress(progress);
    markLists();
    if (l.kind === 'play') $<HTMLSelectElement>('v-bpm').value = String(l.bpm);
    again();
  }

  /** Voltou de outra aba: continua a sequência e os acertos de onde estavam. */
  function resumeLesson(): void {
    if (!opened || finished) return open(idx);
    if (!check.step || check.done) return again();
    say(intro());
    render();
  }

  function again(): void {
    const l = lesson();
    check = new PluckChecker(l.kind === 'notes' ? l.seq : []);
    say(intro());
    render();
  }

  function render(): void {
    const l = lesson();
    const wait = count > 0;
    $<HTMLSelectElement>('v-mod').value = moduleOf(l).id;
    $<HTMLSelectElement>('v-sel').value = l.id;
    $('v-text').textContent = l.text;
    const stop = finished ? null : resume();
    const away = stop !== null && stop !== idx;
    $('v-place').classList.toggle('hide', !away);
    behind.show(finished ? [] : skippedAt(progress, 'vio', STOPS), idx, (i) => {
      const m = moduleOf(GUITAR_LESSONS[i]);
      return numbered(m)[m.items.indexOf(GUITAR_LESSONS[i])];
    });
    if (away) {
      const s = GUITAR_LESSONS[stop];
      const m = moduleOf(s);
      $('v-place').querySelector('span')!.textContent = `Você parou em: ${m.title}, ${numbered(m)[m.items.indexOf(s)].replace(' · ', '. ')}`;
    }
    $('v-how').innerHTML = howTo(l, l.kind === 'notes' && !wait ? Math.min(check.step, l.seq.length - 1) : 0);
    $('v-hits').textContent = l.times ? `${l.kind === 'play' ? 'Vezes sem parar' : 'Acertos'}: ${hits()} de ${l.times}` : '';
    $('v-pulse').classList.toggle('hide', !wait && !pos);
    $('v-pulse').classList.toggle('wait', wait || !!pos?.counting);
    $('v-pulse').textContent = String(wait ? count : pos?.beat ?? '');
    $('v-stage').classList.toggle('vwait', wait);
    $('v-stage').classList.toggle('hide', l.kind === 'read');
    $('v-links').classList.toggle('hide', l.kind !== 'read');
    $('v-bpmbox').classList.toggle('hide', l.kind !== 'play');
    $('v-rate').classList.toggle('hide', !asking);
    $('v-again').classList.toggle('hide', !finished);
    $('v-tempo').classList.toggle('hide', l.kind !== 'play');
    $('v-listen').classList.toggle('hide', l.kind === 'read');
    setLabel('v-listen', example ? 'Parar' : 'Ouvir', example ? 'stop' : 'ear');
    setLabel('v-tempo', pos && !example ? 'Parar' : 'No tempo', pos && !example ? 'stop' : 'time');
    $('v-next').toggleAttribute('disabled', idx === GUITAR_LESSONS.length - 1);
    setLabel('v-next', l.kind === 'read' ? 'Próxima' : 'Pular');
    $('v-inst').dataset.air = finished ? 'ok' : '';
    if (l.kind === 'notes') {
      // na espera, o braço já mostra a primeira nota da próxima tentativa
      const at = wait ? 0 : Math.min(check.step, l.seq.length - 1);
      const p = l.seq[at];
      $('v-board').innerHTML = l.chords ? chordDiagram(CHORD[l.chords[at]], p.s) : fretboard(p, rightHand(l)[at]);
      $('v-inst').textContent = finished ? 'Muito bem!' : wait ? 'Espere…' : `${goCue ? 'Agora! T' : 'T'}oque a ${posName(p)}`;
      $('v-seq').innerHTML = l.seq
        .map((q, i) => `<span class="chip${i < check.step ? ' ok' : i === check.step ? ' cur' : ''}">${l.fingers?.[i] ?? noteName(midiOf(q))}<small>${q.s}ª ${q.f ? 'casa ' + q.f : 'solta'}</small></span>`)
        .join('');
    } else if (l.kind === 'play') renderPlay(l);
    else {
      $('v-links').innerHTML =
        (l.compare ?? []).map((c) => `<div class="cmp board">${chordDiagram(CHORD[c])}<button data-hear="${c}">Ouvir</button></div>`).join('') +
        COURSE_SONGS.filter((s) => s.module === l.course).map((s) => songButton(s, progress)).join('') +
        l.chapters.map((id) => `<button data-ch="${id}">Ver teoria: ${escapeHtml(CHAPTERS.find((c) => c.id === id)!.title)}</button>`).join('') +
        (l.songs ? '<button class="main" data-songs>Abrir Músicas</button>' : '');
    }
  }

  /** Fim do módulo (ou do curso): só comemora se não ficou lição para trás. */
  function endText(l: GuitarLesson): string {
    const m = moduleOf(l);
    const here = missingIn(progress, STOPS.filter((_, i) => m.items.includes(GUITAR_LESSONS[i]))).length;
    if (here) return `Fim do módulo. ${missingText(here)} sem ✓ na lista.`;
    if (m !== GUITAR_MODULES.at(-1)) return 'Módulo concluído!';
    const all = missingIn(progress, STOPS).length;
    return all ? `Módulo concluído! ${missingText(all)} em outros módulos para completar o curso.` : 'Você concluiu o curso de violão. Parabéns!';
  }

  function success(): void {
    const l = lesson();
    if (redo !== null) redo++;
    else progress.hits[l.id] = hits() + 1;
    practiced(progress, 'vio', STOPS[idx], hits() >= l.times);
    saveProgress(progress);
    markLists();
    if (hits() >= l.times) exerciseDone();
    if (hits() < l.times) {
      if (l.kind === 'play') {
        render();
        return say(`Boa! ${hits()} de ${l.times}. Toque em "No tempo" para mais uma.`);
      }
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
    const next = GUITAR_LESSONS[idx + 1];
    if (!next) return say(endText(l));
    const text = moduleOf(next) === moduleOf(l) ? 'Lição concluída!' : endText(l);
    let n = NEXT_SECONDS;
    say(`${text} Próxima em ${n}…`);
    timer = window.setInterval(() => {
      if (--n > 0) return say(`${text} Próxima em ${n}…`);
      open(idx + 1);
    }, 1000);
  }

  // ----- acordes no tempo -----
  const nodes: AudioScheduledSourceNode[] = [];
  let raf = 0;
  let pos: PlayPosition | null = null;
  let example = false;
  /** Terminou: pergunta se deu certo. */
  let asking = false;

  function renderPlay(l: PlayLesson): void {
    const bar = pos?.bar ?? 0;
    const next = l.bars.slice(bar + 1).find((c) => c !== l.bars[bar]);
    $('v-board').innerHTML =
      `<div class="two"><div>${chordDiagram(CHORD[l.bars[bar]])}</div>` +
      (next ? `<div class="after"><p>Depois</p>${chordDiagram(CHORD[next])}</div>` : '<div class="after"></div>') + '</div>';
    $('v-inst').textContent = finished ? 'Muito bem!' : asking ? 'Conseguiu sem parar?' : !pos ? l.bars[0] : example ? `Ouça: ${l.bars[bar]}` : pos.counting ? 'Espere…' : l.bars[bar];
    $('v-seq').innerHTML =
      beatChips(l.pattern, l.meter, pos ? pos.slot : -1) +
      `<p class="vbars">${l.bars.map((c, i) => `<span class="${pos && !pos.counting ? (i === bar ? 'cur' : i < bar ? 'past' : '') : ''}">${c}</span>`).join('')}</p>`;
  }

  /** Para o que estiver soando; não conta como tocado. */
  function halt(): void {
    cancelAnimationFrame(raf);
    silence(nodes);
    if (pos) d.muteUntil(performance.now() + 400);
    pos = null;
    example = false;
    asking = false;
  }

  function run(listen: boolean): void {
    const full = lesson();
    if (full.kind !== 'play') return;
    stop();
    finished = false;
    if (hits() >= full.times) redo = 0;
    const l: PlayLesson = listen ? { ...full, bars: full.bars.slice(0, LISTEN_BARS) } : full;
    example = listen;
    d.muteUntil(Infinity);
    const ac = getAudioContext();
    const spb = 60 / Number($<HTMLSelectElement>('v-bpm').value);
    const t0 = ac.currentTime + 0.15;
    const skip = listen ? l.meter : 0; // o exemplo começa sem contagem
    const slot = (l.meter / l.pattern.length) * spb;
    if (listen) {
      l.bars.forEach((name, b) => l.pattern.forEach((s, i) => {
        const at = t0 + b * l.meter * spb + i * slot;
        nodes.push(...strum(ac, CHORD[name], s, at, slot, spb));
      }));
    } else for (let b = 0; b < (l.bars.length + 1) * l.meter; b++) nodes.push(beep(ac, 'square', b % l.meter ? 900 : 1300, t0 + b * spb, 0.05, 0.08));
    let key = '';
    const tick = (): void => {
      pos = playPosition(l, Math.max(0, (ac.currentTime - t0) / spb) + skip);
      if (!pos) {
        halt();
        asking = !listen;
        say(listen ? 'Agora é a sua vez: toque em "No tempo".' : 'Seja sincero: vale se a mão direita não parou, mesmo com alguma corda abafada.');
        d.muteUntil(performance.now() + 400);
        return render();
      }
      const k = [pos.counting, pos.beat, pos.bar, pos.slot].join();
      if (k !== key) {
        key = k;
        render();
      }
      raf = requestAnimationFrame(tick);
    };
    say(listen ? 'Ouça e siga o desenho.' : 'Toque junto com a batida. Se errar, continue.');
    tick();
  }

  $('v-tempo').onclick = () => {
    if (!pos || example) return run(false);
    stop();
    again();
  };
  // velocidade nova no meio: recomeça já nela
  $('v-bpm').onchange = () => {
    if (pos) run(example);
  };
  $('v-yes').onclick = () => {
    asking = false;
    success();
  };
  $('v-no').onclick = () => {
    asking = false;
    say('Sem problema. Diminua a velocidade e tente de novo.');
    render();
  };
  $('v-again').onclick = () => open(idx);
  $('v-place').querySelector('button')!.onclick = () => {
    open(resume() ?? 0);
    window.scrollTo(0, 0);
  };
  $('v-listen').onclick = () => {
    const l = lesson();
    if (l.kind === 'play') {
      if (!example) return run(true);
      stop();
      return again();
    }
    if (l.kind !== 'notes' || finished || count) return;
    d.muteUntil(pluck((check.step ? [l.seq[check.step]] : l.seq).map(midiOf)));
    say(check.step ? 'Ouça a nota da vez e toque.' : 'Ouça a sequência inteira; depois toque.');
  };
  $('v-next').onclick = () => {
    if (idx + 1 === GUITAR_LESSONS.length) return;
    const from = lesson();
    if (from.kind === 'read') practiced(progress, 'vio', STOPS[idx], true); // leitura conta ao seguir adiante
    open(idx + 1);
    if (from.kind === 'read' && moduleOf(from) !== moduleOf(lesson())) say(`${endText(from)} ${intro()}`);
    window.scrollTo(0, 0);
  };
  $('v-links').onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (b?.dataset.ch) d.openTheory(b.dataset.ch);
    else if (b?.dataset.song) d.openSong(b.dataset.song);
    else if (b?.dataset.hear) d.muteUntil(pluck(chordPositions(CHORD[b.dataset.hear]).map(midiOf), 0.05));
    else if (b) d.openSheets();
  };

  return {
    get place() {
      return 'v:' + GUITAR_LESSONS[idx].id;
    },
    openLesson(id) {
      const i = GUITAR_LESSONS.findIndex((l) => l.id === id);
      if (i >= 0 && tab === 'vio') open(i);
      else if (i >= 0) {
        idx = i;
        opened = false;
      }
    },
    get busy() {
      return !!pos;
    },
    /** Lição só de ler na tela. */
    get reading() {
      return tab === 'vio' && lesson().kind === 'read';
    },
    refresh() {
      if (tab === 'vio') render();
    },
    show(t) {
      tab = t;
      stop();
      if (t === 'afi') showTuner(tuner.chosen, null, idle());
      if (t === 'vio') resumeLesson();
    },
    tick(f, level, dt) {
      if (tab === 'afi') {
        // sem som, a última leitura continua na tela: a corda some rápido
        const r = tuner.push(f, dt);
        if (r) showTuner(r.s, r.cents, r.text, r.state);
        return;
      }
      if (tab !== 'vio' || lesson().kind !== 'notes' || count || finished) return;
      const ev = check.push(f, level, dt, d.getTol());
      if (!ev) return;
      if (ev.type === 'hint') return say(ev.text);
      goCue = false;
      if (ev.type === 'done') return success();
      say('Boa!');
      render();
    },
    mic() {
      if (tab === 'afi') showTuner(tuner.chosen, null, idle());
      if (tab === 'vio' && lesson().kind === 'notes' && !count && !finished) say(intro());
    },
  };
}
