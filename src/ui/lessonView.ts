// Abas "Lições" (módulos) e "Músicas": sequências na tela, com conferência e avanço automático.
import { HOLE_TO_MIDI, holeOf } from '../harmonica/harmonica';
import type { DetectedNote } from '../detection/analyze';
import { Coach, type HelpLog } from '../lessons/coach';
import { collapseRepeats, type CourseItem, type PracticeStep, type Song, type SongNote } from '../lessons/course';
import { MODULES } from '../lessons/modules';
import { isDone, missingIn, missingText, practiced, resumeAt, skippedAt, type Stop } from '../lessons/place';
import { addRun, advise, type Advice } from '../lessons/advice';
import type { SkillSession } from '../lessons/skills';
import { mySongs, putSong, removeSong } from '../lessons/mySongs';
import { addTabs, readTabs, tabSongs } from '../lessons/tabs';
import { TRAINING_SONGS, buildTraining, hitsToPass as need, songDone, stageOf } from '../lessons/training';
import { diagnose, hintText, HintFilter } from '../lessons/feedback';
import { LESSON_HOLD_MS, lessonTarget, matchLessonRecording } from '../lessons/lessons';
import { recordLesson, saveProgress, trySave, type Progress } from '../storage';
import { playTone } from '../audio/tone';
import { SongPlayer } from '../audio/songPlayer';
import { LEVELS, REASON_TIP, REASON_WORD, TimingJudge, mainReason, summarize, type Reason } from '../lessons/timing';
import { STEP_HITS, STEP_PASS, StepFlow } from '../lessons/stepFlow';
import { midiToFreq } from '../detection/pitch';
import { amplitudeNear } from '../detection/spectrum';
import { ExamplePlayer } from '../audio/examplePlayer';
import { LESSON_NOTES } from '../theory/chapters';
import { noteChip } from './chips';
import { $, escapeHtml, pickFile, setLabel } from './dom';
import { highlightHarp, type Target } from './harp';
import { createStaff, holeLabel } from './staff';
import { createSongEditor } from './songEditor';
import { createBehind } from './behind';
import { createSongFinder } from './songFinder';
import { harpFront, mouthArt } from './harpArt';
import { exerciseDone } from './testHint';
import { createAbcView } from './abcView';
import { creditText } from '../lessons/credits';
import { difficulty } from '../lessons/finder';

const NEXT_SECONDS = 6;
const THEORY_SECONDS = 3;
/** Figuras das lições que precisam de uma. */
const LESSON_ART: Record<string, () => string> = {
  tg: () => harpFront({ hi: [4, 5, 6, 7], sides: true }) + '<figcaption>Os furos em destaque, do 4 ao 7, são o meio da gaita, onde você começa.</figcaption>',
  n1: () => mouthArt() + '<figcaption>Bico de assobio: os lábios cobrem um furo só.</figcaption>',
  st3: () => `<img src="${import.meta.env.BASE_URL}img/vibrato.jpg" alt="Homem tocando gaita com as duas mãos em concha em volta dela" width="560" height="420" loading="lazy"><figcaption>Mãos em concha: abrir e fechar os dedos de trás faz o "uá-uá". Foto: Domenico Adornato, Unsplash.</figcaption>`,
};
/** Lição "Nota longa", usada para aquecer. */
const WARM_UP = 'n2';
/** Entre um passo e outro das aulas guiadas. */
const STEP_SECONDS = 5;
/** Entre uma tentativa e outra. */
const REPLAY_SECONDS = 3;
const INTRO: Record<CourseItem['kind'], string> = {
  lesson: 'Toque o furo destacado e segure até ele ficar verde.',
  theory: 'Toque o exemplo para continuar.',
  drill: 'Toque a sequência destacada.',
  song: 'Aprenda sem pressa: toque o furo destacado. A canção espera por você.',
  rhythm: 'Ouça uma vez. Depois toque em "No tempo" e siga a pauta.',
  skill: 'Ligue o microfone para começar.',
};
/** Acertos para concluir um exercício de ritmo. */
const RHYTHM_PASS = 0.8;
/** Velocidade mínima para a aprovação no tempo. */
const EXAM_BPM = 60;
/** Canções do curso que são trecho de uma música do treino. */
const TRAIN_AS: Record<string, string> = { s3: 'brilha' };
const STOPS: Stop[] = MODULES.flatMap((m) => m.items.map((c) => ({ key: `${m.id}|${c.id}`, id: c.id, need: need(c), optional: c.kind === 'theory' })));
const isModule = (t: string): boolean => MODULES.some((m) => m.id === t);
/** Opção da lista que abre a janela de escrever. */
const NEW_SONG = '+';
const SONG_LEVELS = ['Fáceis (furos 4 a 7)', 'Médias (furos 4 a 7)', 'Gaita inteira'];
const CUE_PLAY = 'Toque quando a nota chegar à linha.';
const CUE_MIC = 'Ligue o microfone para conferir as notas.';
const secs = (s: number): string => s.toFixed(1).replace('.', ',') + ' s';

export interface LessonView {
  /** Quadro ao vivo do microfone. */
  tick(b: Float32Array, sr: number, f: number, midi: number, cents: number, dt: number, dip: boolean, level: number): void;
  /** Detecção pausada (nota de referência ou canção tocando). */
  muted(): void;
  micOff(): void;
  /** Mostra as lições, o treino de músicas ou nada. */
  show(tab: 'lic' | 'mus' | null): void;
  /** Abre a lição em que o aluno parou. */
  goOn(): void;
  /** Abre a "Nota longa" sem mudar o lugar em que o aluno parou. */
  warmUp(): void;
  /** Abre a busca de músicas. */
  findSong(): void;
  /** Abre uma lição de qualquer módulo. */
  openItem(id: string): void;
  /** Abre a janela de importar ABC. */
  importAbc(): void;
  target(): Target;
  /** O exercício mostra na gaita o que foi ouvido (um acorde, por exemplo, não mostra). */
  readonly showHeard: boolean;
  checkRecording(notes: DetectedNote[]): void;
  /** Canção ou exemplo em andamento. */
  readonly busy: boolean;
  /** Teoria na tela, para o resumo de estudo. */
  readonly reading: boolean;
  /** Lugar do item aberto, como em `TEST_PLACE`. */
  readonly place: string;
  /** A melodia está saindo pelo alto-falante. */
  readonly hearing: boolean;
}

export function createLessonView(
  progress: Progress, getTol: () => number, muteUntil: (t: number) => void, openTheory: (id: string) => void, micLive: () => boolean,
  goTab: (tab: 'lic' | 'mus') => void, startMic: () => Promise<string>,
): LessonView {
  const hints = new HintFilter();
  const player = new SongPlayer();
  const staff = createStaff($('staff'));
  /** Sons dos exercícios de ouvido e acordes de acompanhamento. */
  const ear = new ExamplePlayer();
  /** Músicas do app e as escritas pelo usuário. */
  let songs: Song[] = [];
  const trainable = (id: string): Song | undefined => songs.find((s) => s.id === (TRAIN_AS[id] ?? id));
  const isMine = (id: string): boolean => !!progress.songs?.some((s) => s.id === id);
  const helpByItem = new Map<string, HelpLog>();
  let active = false;
  /** Id do módulo aberto ou da música em treino. */
  let track = '';
  let course: CourseItem[] = MODULES[0].items;
  let session: SkillSession | null = null;
  /** Rodada cuja frase já foi tocada. */
  let heardRound = -1;
  /** Para onde voltar depois de um treino recomendado. */
  let returnTo: { track: string; id: string } | null = null;
  /** Lição aberta só para aquecer: não muda onde o aluno parou nem segue para a próxima. */
  let warm = false;
  let warming = false;
  let idx = 0;
  let item: CourseItem = course[0];
  /** Refazendo uma lição concluída: acertos só desta vez, sem mexer no que está salvo. */
  let redo: number | null = null;
  /** Última lição aberta em cada módulo, enquanto o app está aberto. */
  const seen: Record<string, string> = {};
  /** Lição pedida por `jump`. */
  let wanted: string | null = null;
  let coach = new Coach(item.seq);
  let countdown = 0;
  /** Vai recomeçar: a pauta já voltou ao início e espera a contagem. */
  let rewind = false;
  /** Acabou a contagem: "Agora!" até a primeira nota. */
  let goCue = false;
  let playingNote = -1;
  let melodyOn = false;
  /** Confere as notas no "No tempo"; `beatsNow` é a posição da música. */
  let judge: TimingJudge | null = null;
  /** Parou pelo botão: mostra o que já foi conferido. */
  let stopTapped = false;
  let beatsNow = 0;
  /** Passo atual da prática guiada e se ele já foi tocado. */
  let stepIdx = 0;
  let stepDone = false;
  /** Passo tocado para valer: "" = passou; senão, o que dizer no lugar do elogio. */
  let stepFail = '';
  /** Acertos e erros do passo atual. */
  let flow = new StepFlow();
  /** A contagem em andamento é a do passo seguinte ou da repetição. */
  let autoStep = false;
  /** Mensagem que fica até o aluno parar e voltar a tocar. */
  let sticky = false;
  let quiet = false;

  function say(text: string, hold = false): void {
    $('lstat').textContent = text;
    sticky = hold;
    quiet = false;
    hints.reset();
  }

  function toStep(i: number): void {
    stepIdx = i;
    stepDone = false;
    stepFail = '';
    flow = new StepFlow();
  }
  /** Passo de tocar: o microfone confere. Passo de ouvir: só toca. */
  const toPlay = (s: PracticeStep): boolean => !s.melody && s.bars.flat().some((n) => n.hole);
  const practice = (): PracticeStep[] | undefined => (item.kind === 'theory' ? item.theory.practice : undefined);
  const intro = (): string => {
    const steps = practice();
    if (session?.sound) return 'Toque em "Ouvir" e procure na gaita.';
    if (session && micLive()) return 'Pode começar.';
    if (!steps) return item.kind === 'drill' ? item.tip : INTRO[item.kind];
    if (stepDone && stepFail) return 'Toque em "Repetir" para tentar de novo.';
    return stepDone ? 'Muito bem! Repita o passo ou siga adiante.' : steps[stepIdx].text;
  };

  // ----- navegação -----
  const next = (): CourseItem | undefined => course[idx + 1];
  /** Lições e trechos de música contam 3 acertos e têm ajuda automática. */
  const counted = (): boolean => item.kind === 'lesson' || item.kind === 'drill';

  function remember(id: string): void {
    seen[track] = id;
    if (track === 'lic') progress.last = id;
    else progress.at[track] = id;
    if (isModule(track)) progress.module = track;
    else progress.song = track;
    saveProgress(progress);
  }

  /** Em que lição do curso continuar; null = nada treinado ainda. */
  function resume(): { track: string; id: string } | null {
    const i = resumeAt(progress, 'gai', STOPS);
    if (i === null) return null;
    const [t, id] = STOPS[i].key.split('|');
    return { track: t, id };
  }
  function moduleResume(t: string): string | undefined {
    const list = STOPS.filter((s) => s.key.startsWith(t + '|'));
    const at = resume();
    const i = at?.track === t ? null : resumeAt({ ...progress, stop: {} }, 'gai', list);
    return at?.track === t ? at.id : i === null ? undefined : list[i].id;
  }
  /** Lição do curso, pelo lugar na ordem geral. */
  const stopItem = (i: number): { track: string; item: CourseItem } => {
    const [t, id] = STOPS[i].key.split('|');
    return { track: t, item: MODULES.find((m) => m.id === t)!.items.find((c) => c.id === id)! };
  };
  const behind = createBehind('gai', $('lbehind'), STOPS, (i) => {
    wanted = STOPS[i].id;
    openTrack(stopItem(i).track);
    window.scrollTo(0, 0);
  });
  const songName = (s: Song): string => (songDone(progress, s) ? '✓ ' : '') + s.title;
  /** ✓ nas concluídas e a marca de onde parou. */
  function markLists(): void {
    const at = resume();
    for (const o of $<HTMLSelectElement>('lmod').options) {
      const m = MODULES.find((x) => x.id === o.value)!;
      o.textContent = (m.items.every((c) => c.kind === 'theory' || isDone(progress, c.id, need(c))) ? '✓ ' : '') + m.title;
    }
    if (!isModule(track)) {
      const s = songs.find((x) => x.id === track);
      const o = $<HTMLSelectElement>('msong').selectedOptions[0];
      if (s && o?.value === track) o.textContent = songName(s);
    }
    for (const o of $<HTMLSelectElement>('lsel').options) {
      const c = course[Number(o.value)];
      o.textContent = (isDone(progress, c.id, need(c)) ? '✓ ' : '') + c.label + (at?.track === track && at.id === c.id ? ' (parou aqui)' : '');
    }
  }
  function hit(finished: boolean): void {
    if (redo !== null) redo++;
    else progress.hits[item.id] = counted() ? hits() + 1 : 1;
    const stop = progress.stop?.gai;
    if (isModule(track)) practiced(progress, 'gai', { key: `${track}|${item.id}`, id: item.id, need: need(item) }, finished || hits() >= need(item));
    if (warm && stop) progress.stop!.gai = stop;
    saveProgress(progress);
    markLists();
  }

  function openTrack(t: string): void {
    track = t;
    const song = songs.find((s) => s.id === t);
    course = song ? buildTraining(song) : MODULES.find((m) => m.id === t)!.items;
    $('lsel').innerHTML = course
      .map((c, i) => `<option value="${i}">${escapeHtml(c.label)}</option>`)
      .join('');
    $<HTMLSelectElement>(song ? 'msong' : 'lmod').value = t;
    const at = wanted ?? seen[t] ?? (song ? progress.at[t] : moduleResume(t));
    wanted = null;
    open(Math.max(0, course.findIndex((c) => c.id === at)));
  }

  /** Abre um item de outra trilha, trocando de aba se preciso. */
  function jump(to: { track: string; id: string }): void {
    player.stop();
    wanted = to.id;
    const mod = isModule(to.track);
    if (mod) progress.module = to.track;
    else progress.song = to.track;
    track = '';
    goTab(mod ? 'lic' : 'mus');
    window.scrollTo(0, 0);
  }

  function newSession(): void {
    ear.stop();
    $('tp-bar').style.width = '0';
    session = item.kind === 'skill' ? item.make() : null;
    heardRound = -1;
  }

  function open(i: number): void {
    stopCountdown();
    player.stop();
    warm = warming;
    idx = i;
    item = course[i];
    toStep(0);
    goCue = false;
    // lição já concluída: refazer pede novos acertos, mas a conclusão fica
    redo = counted() && isDone(progress, item.id, need(item)) ? 0 : null;
    if (redo === 0 && isModule(track)) (progress.done ??= {})[item.id] = true;
    if (!warm) remember(item.id);
    markLists();
    let help = helpByItem.get(item.id);
    if (!help) helpByItem.set(item.id, (help = new Map()));
    // canção e teoria: só conferem as notas, sem recomeço automático
    // trecho de música: a primeira dificuldade já leva ao treino da passagem
    coach = new Coach(item.seq, help, counted(), item.kind === 'drill' ? 0 : undefined);
    $('r-lic').textContent = '';
    newSession();
    say(intro());
    render();
  }

  function restart(): void {
    goCue = false;
    stopCountdown();
    player.stop();
    coach.restart();
    $('r-lic').textContent = '';
    newSession();
    say(intro());
    render();
  }

  const hits = (): number => redo ?? (progress.hits[item.id] || 0);

  function stopCountdown(): void {
    clearInterval(countdown);
    countdown = 0;
    autoStep = false;
    if (rewind) showCount(0);
    rewind = false;
    $('lrepeat').classList.add('hide');
    $('lnextmod').classList.add('hide');
    $('lresume').classList.add('hide');
  }

  function countTo(text: (n: number) => string, seconds: number, then: () => void): void {
    let n = seconds;
    say(text(n), true);
    countdown = window.setInterval(() => {
      n--;
      if (n > 0) return say(text(n), true);
      stopCountdown();
      then();
    }, 1000);
  }

  /** Volta a pauta ao início já durante a contagem, para o aluno se preparar. */
  function replay(text: string): void {
    rewind = true;
    render();
    showCount(REPLAY_SECONDS);
    countTo((n) => {
      showCount(n);
      return text;
    }, REPLAY_SECONDS, () => {
      restart();
      goCue = true;
      render();
    });
  }

  /** Número grande da contagem; 0 = tira. */
  function showCount(n: number): void {
    document.body.classList.toggle('waiting', n > 0);
    $('pulse').classList.toggle('hide', !n);
    $('pulse').classList.toggle('wait', n > 0);
    if (n) $('pulse').textContent = String(n);
  }

  const nextModule = (): (typeof MODULES)[number] | undefined => MODULES[MODULES.findIndex((m) => m.id === track) + 1];
  function finishItem(text: string, seconds = NEXT_SECONDS): void {
    exerciseDone();
    const n = next();
    if (item.kind === 'theory') hit(true);
    if (item.kind !== 'theory') $('lrepeat').classList.remove('hide');
    if (warm) {
      $('lresume').classList.remove('hide');
      return say(text, true);
    }
    if (!n) {
      if (!isModule(track)) return say(text + ' Agora experimente "No tempo".', true);
      const more = nextModule();
      $('lnextmod').classList.toggle('hide', !more);
      const here = missingIn(progress, STOPS.filter((s) => s.key.startsWith(track + '|'))).length;
      const all = missingIn(progress, STOPS).length;
      const end = here ? ` Fim do módulo. ${missingText(here)} sem ✓ na lista Lição.`
        : more ? ` Módulo concluído! O próximo é "${more.title}".`
        : all ? ` Módulo concluído! ${missingText(all)} em outros módulos para completar o curso.` : ' Você completou todo o curso. Parabéns!';
      return say(text + end, true);
    }
    remember(n.id); // se fechar agora, o app abre no próximo
    countTo((s) => `${text} Próxima em ${s}…`, seconds, () => open(idx + 1));
  }

  function onDone(seconds: number): void {
    if (item.kind === 'theory') return finishItem('Isso mesmo!', THEORY_SECONDS);
    if (item.kind === 'song' && item.exam === 'time') {
      render();
      $('lrepeat').classList.remove('hide');
      return say(`Muito bem! Agora toque em "No tempo", a ${EXAM_BPM}, para valer a aprovação.`, true);
    }
    if (item.kind === 'song') {
      hit(true); // libera o destaque de "No tempo"
      render();
      return finishItem(item.exam ? 'Aprovado! Você tocou do começo ao fim.' : 'Muito bem! Você tocou a canção inteira.');
    }
    if (item.kind === 'drill') {
      hit(false);
      render();
      if (hits() >= need(item)) return finishItem(item.stage === 5 ? 'Muito bem! Você tocou a música inteira.' : 'Trecho dominado!');
      return replay(`Boa! Acerto ${hits()} de ${need(item)}.`);
    }
    const old = recordLesson(progress, item.id, seconds);
    hit(false);
    const record = old && seconds < old ? ' Novo recorde!' : '';
    const result = `${secs(seconds)}.${record}`;
    render();
    if (hits() >= need(item)) return finishItem(`Lição concluída! ${result}`);
    replay(`Pronto! ${result} Acerto ${hits()} de ${need(item)}.`);
  }

  // ----- tela -----
  /** O que aparece na pauta: canção, trecho, prática ou sequência simples. */
  function currentBars(): SongNote[][] {
    if (session) return [session.view().notes];
    if (item.kind === 'song') return item.song.bars;
    if (item.kind === 'rhythm') return item.bars;
    // no treino de passagem, a tela mostra só a passagem
    if (item.kind === 'drill' && coach.phase === 'lesson') return item.bars;
    return practice()?.[stepIdx].bars ?? [coach.state.seq.map((hole) => ({ hole, beats: 1 }))];
  }

  /** Passo da sequência → posição na pauta (as pausas não são passos). */
  function stepToNote(notes: SongNote[], step: number): number {
    const at = notes.flatMap((n, i) => (n.hole ? [i] : []));
    return at[step] ?? notes.length;
  }

  /** Instrução grande: o que fazer agora. */
  function instruct(hole: string | undefined, done: boolean): void {
    const draw = !!hole?.startsWith('-');
    const el = $('inst');
    el.dataset.air = rewind || (melodyOn && player.playing && item.kind === 'theory') ? '' : hole && !done ? (draw ? 'draw' : 'blow') : done && !(practice() && stepFail) ? 'ok' : '';
    el.textContent = rewind ? 'Espere…'
      : done ? (practice() && stepFail) || 'Muito bem!'
      : player.playing && playingNote < 0 ? 'Espere…'
      : player.playing && melodyOn && item.kind === 'theory' ? 'Só ouça'
      : hole ? `${goCue ? 'Agora! ' : ''}${draw ? 'Aspire' : 'Sopre'} o ${hole.replace('-', '')}`
      : judge ? 'Pausa' : player.playing ? 'Só ouça' : 'Siga o pulso';
  }

  function render(): void {
    const s = coach.state;
    const isLesson = item.kind === 'lesson';
    const isSong = item.kind === 'song';
    /** Tem "No tempo". */
    const timed = isSong || item.kind === 'rhythm';
    const music = !isModule(track);
    const view = session?.view();
    const playing = player.playing;
    const steps = practice();
    $('msongbox').classList.toggle('hide', !music);
    $('lmodbox').classList.toggle('hide', music);
    $('lselname').textContent = music ? 'Etapa' : 'Lição';
    $('lreturn').classList.toggle('hide', !returnTo || returnTo.id === item.id);
    $<HTMLSelectElement>('lsel').value = String(idx);
    const at = music || countdown ? null : resume();
    const away = !!at && !returnTo && (at.track !== track || at.id !== item.id);
    $('lplace').classList.toggle('hide', !away);
    if (away) {
      const m = MODULES.find((x) => x.id === at!.track)!;
      $('lplace').querySelector('span')!.textContent = `Você parou em: ${m.title}, ${m.items.find((c) => c.id === at!.id)!.label.replace(' · ', '. ')}`;
    }
    behind.show(music || countdown || returnTo ? [] : skippedAt(progress, 'gai', STOPS), STOPS.findIndex((x) => x.key === `${track}|${item.id}`), (i) => stopItem(i).item.label);
    $('lhits').textContent = counted() ? `Acertos: ${hits()} de ${need(item)}` : steps && toPlay(steps[stepIdx]) ? `Acertos neste passo: ${Math.min(flow.hits, STEP_HITS)} de ${STEP_HITS}` : '';
    $('tp-goal').classList.toggle('hide', !steps);
    $('tp-goal').innerHTML = steps ? `<b>Objetivo:</b> ${escapeHtml(steps[stepIdx].goal)}` : '';
    $('ltop').classList.toggle('hide', !active);
    $('lstage').classList.toggle('hide', !active);
    $('songctl').classList.toggle('hide', !timed);
    $('mysongs').classList.toggle('hide', !music);
    $('findtop').classList.toggle('hide', !music);
    // sem nenhuma apostila aberta, o botão fica logo abaixo da lista de músicas
    $('m-open2').classList.toggle('hide', !!progress.tabs?.length);
    $('m-edit').classList.toggle('hide', !isMine(track));
    $('levelbox').classList.toggle('hide', !isSong);
    if (isSong) $<HTMLSelectElement>('level').value = String(songLevel());
    const text = item.kind === 'theory' ? item.theory.text : 'text' in item ? item.text ?? '' : '';
    $('tp-text').classList.toggle('hide', !text);
    $('tp-text').textContent = text;
    const art = active ? LESSON_ART[item.id] : undefined;
    $('lart').classList.toggle('hide', !art);
    const artKey = art ? item.id : '';
    if ($('lart').dataset.id !== artKey) {
      $('lart').dataset.id = artKey;
      $('lart').innerHTML = art?.() ?? '';
    }
    $('strains').textContent = item.kind !== 'song' ? ''
      : [item.song.trains && `Esta música treina: ${item.song.trains}.`, `Dificuldade ${difficulty(item.song)} de 5.`, creditText(item.song) || item.song.about].filter(Boolean).join(' ');
    const info = LESSON_NOTES[item.id];
    $('lnote').classList.toggle('hide', !info);
    if (info) {
      $('lskill').textContent = 'Habilidade: ' + info.skill;
      setLabel('ltheory', 'Ver teoria ' + info.chapter);
    }

    const bars = currentBars();
    const notes = bars.flat();
    const step = playing ? playingNote : view ? view.step : rewind ? 0 : s.seq.length ? stepToNote(notes, s.step) : 0;
    const done = !playing && !rewind && (session ? session.done : steps ? stepDone : s.done);
    staff.set(bars);
    staff.at(step, playing, !!judge);
    if (view) {
      $('inst').textContent = ear.playing ? (item.kind === 'skill' && item.backing ? 'Invente por cima!' : 'Ouça…') : view.inst;
      $('inst').dataset.air = done ? 'ok' : view.air ?? '';
      $('tp-bar').style.width = Math.min(100, view.progress * 100) + '%';
    } else if (item.kind === 'rhythm' && !playing) {
      $('inst').textContent = 'No tempo';
      $('inst').dataset.air = '';
    } else instruct(playing && step < 0 ? undefined : notes[Math.max(0, step)]?.hole, done);

    // barra de botões
    $('lref').classList.toggle('hide', !isLesson);
    $('lreset').classList.toggle('hide', !isLesson && !(session && !session.sound && !(item.kind === 'skill' && item.backing)));
    $('tp-listen').classList.toggle('hide', isLesson || (item.kind === 'skill' && !session?.sound && !item.backing));
    $('tp-learn').classList.toggle('hide', !isSong);
    $('tempo').classList.toggle('hide', !timed);
    $('tp-skip').classList.toggle('hide', isLesson || !next());
    const listening = ear.playing || (playing && (melodyOn || !timed));
    setLabel('tp-listen', listening || autoStep ? 'Parar' : !steps ? 'Ouvir' : stepDone ? 'Repetir' : 'Começar', listening || autoStep ? 'stop' : steps ? 'play' : 'ear');
    const timing = playing && !melodyOn;
    setLabel('tempo', timing ? 'Parar' : 'No tempo', timing ? 'stop' : 'time');
    $('tp-learn').setAttribute('aria-pressed', String(isSong && !playing));
    $('tp-step').classList.toggle('hide', !stepDone || playing);
    $('tp-step').textContent = stepFail ? 'Seguir mesmo assim' : steps && stepIdx === steps.length - 1 ? 'Concluir' : 'Próximo passo';
    $('tp-bar').parentElement!.classList.toggle('off', playing || (!s.seq.length && !session));
    $('lback').classList.toggle('hide', coach.phase === 'lesson');
    const best = progress.best[item.id];
    $('lbest').textContent = isLesson && best ? `Seu melhor tempo nesta lição: ${secs(best)}.` : '';
    if (active) highlightHarp(null, target());
  }

  function target(): Target {
    if (session) return ear.playing || session.done ? null : session.view().targets.map((h) => HOLE_TO_MIDI[h]);
    if (rewind) return HOLE_TO_MIDI[coach.state.seq[0]];
    return coach.state.seq.length ? lessonTarget(coach.state) : null;
  }

  // ----- controles -----
  function fillSongs(): void {
    const mine = mySongs(progress);
    const tabs = tabSongs(progress);
    songs = [...TRAINING_SONGS, ...mine, ...tabs];
    const group = (name: string, list: Song[], extra = ''): string =>
      `<optgroup label="${name}">${list.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(songName(s))}</option>`).join('')}${extra}</optgroup>`;
    $('msong').innerHTML =
      group('Minhas canções', mine, `<option value="${NEW_SONG}">+ Escrever nova canção…</option>`) +
      (tabs.length ? group('Minhas apostilas', tabs) : '') +
      SONG_LEVELS.map((name, k) => group(name, TRAINING_SONGS.filter((s) => (s.level ?? 1) === k + 1))).join('');
  }
  fillSongs();
  const editor = createSongEditor({
    muteUntil,
    startMic,
    save(s) {
      const old = JSON.stringify(progress);
      putSong(progress, s);
      if (!trySave(progress)) {
        Object.assign(progress, JSON.parse(old));
        if (!JSON.parse(old).songs) delete progress.songs;
        return false;
      }
      reopen(s.id);
      return true;
    },
    remove(id) {
      removeSong(progress, id);
      saveProgress(progress);
      reopen(TRAINING_SONGS[0].id);
    },
  });
  /** A lista mudou: refaz tudo e abre a música. */
  function reopen(id: string): void {
    for (const k of helpByItem.keys()) if (k.startsWith('m:')) helpByItem.delete(k);
    returnTo = null;
    fillSongs();
    openTrack(id);
  }
  const pause = (): void => {
    player.stop();
    stopCountdown();
  };
  function write(id?: string): void {
    pause();
    editor.open(progress.songs?.find((s) => s.id === id));
  }
  $('m-new').onclick = () => write();
  const finder = createSongFinder(progress, () => songs, (id) => {
    openTrack(id);
    window.scrollTo(0, 0);
  });
  const findSong = ($('m-find').onclick = (): void => {
    pause();
    finder.open();
  });
  /** Continua na lição em que parou; sem nenhuma, fica a que está aberta. */
  function goOn(): void {
    const at = resume();
    returnTo = null;
    if (at) jump(at);
  }
  $('lresume').onclick = goOn;
  function warmUp(): void {
    const at = resume();
    const m = MODULES.find((x) => x.items.some((c) => c.id === WARM_UP))!;
    const was = progress.module;
    returnTo = null;
    // quem ainda está nela (ou nem começou) faz a lição normal
    warming = !!at && at.id !== WARM_UP;
    jump({ track: m.id, id: WARM_UP });
    if (warming) progress.module = was;
    warming = false;
  }
  const abc = createAbcView((s) => editor.open({ id: '', title: s.title, meter: s.meter, text: s.text, about: s.about }));
  const importAbc = ($('m-abc').onclick = (): void => {
    pause();
    abc.open();
  });
  $('m-open').onclick = $('m-open2').onclick = async () => {
    const file = await pickFile();
    if (!file) return;
    const list = readTabs(await file.text().catch(() => ''));
    if (!list?.length) return say(`"${file.name}" não é o arquivo certo. Procure "Estudo Musical - minhas músicas de gaita".`, true);
    const old = progress.tabs;
    const n = addTabs(progress, list);
    if (!trySave(progress)) {
      progress.tabs = old;
      return say('O aparelho não deixou salvar. Libere espaço e tente de novo.', true);
    }
    reopen(tabSongs(progress)[0].id);
    say(n ? `${n} ${n === 1 ? 'música nova' : 'músicas novas'} em "Minhas apostilas", da mais fácil à mais difícil.` : 'Músicas atualizadas: nenhuma nova.', true);
  };
  $('m-edit').onclick = () => write(track);
  $('lmod').innerHTML = MODULES.map((m) => `<option value="${m.id}">${escapeHtml(m.title)}</option>`).join('');
  $('lmod').onchange = (e) => openTrack((e.target as HTMLSelectElement).value);
  $('level').innerHTML = LEVELS.map((l, k) => `<option value="${k}">${l.name}</option>`).join('');
  $('level').onchange = (e) => {
    if (item.kind !== 'song') return;
    progress.level[item.song.id] = Number((e.target as HTMLSelectElement).value);
    saveProgress(progress);
  };
  $('lreturn').onclick = () => {
    const to = returnTo;
    returnTo = null;
    if (to) jump(to);
  };
  $('msong').onchange = (e) => {
    const el = e.target as HTMLSelectElement;
    if (el.value !== NEW_SONG) return openTrack(el.value);
    el.value = track;
    write();
  };
  $('lsel').onchange = (e) => open(Number((e.target as HTMLSelectElement).value));
  $('ltheory').onclick = () => openTheory(LESSON_NOTES[item.id].chapter);
  $('lreset').onclick = restart;
  $('lback').onclick = restart;
  $('lnextmod').onclick = () => {
    const m = nextModule();
    if (!m) return;
    openTrack(m.id);
    window.scrollTo(0, 0);
  };
  $('lrepeat').onclick = () => {
    if (counted()) redo = 0;
    remember(item.id);
    restart();
  };
  $('tp-skip').onclick = () => {
    // nas músicas, pula a etapa inteira (ex.: todas as passagens)
    const to = isModule(track) ? idx + 1 : course.findIndex((c, i) => i > idx && stageOf(c) > stageOf(item));
    if (course[to]) open(to);
  };
  $('lref').onclick = () => {
    const t = target();
    if (typeof t !== 'number') return;
    muteUntil(playTone(t));
    coach.resetSilence();
  };
  $('tp-listen').onclick = async () => {
    if (ear.playing) return ear.stop();
    if (session) return playEar();
    if (autoStep) {
      stopCountdown();
      say(intro());
      return render();
    }
    if (player.playing && (melodyOn || item.kind === 'theory' || item.kind === 'drill')) return stopByTap();
    if (item.kind === 'song' || item.kind === 'rhythm') return playSong(true);
    if (practice()) return playStep();
    if (item.kind === 'drill') return run(item, 60, { melody: true, click: false, countIn: false }, 'Ouça…');
    // exemplo da teoria: uma nota por batida
    const holes = item.seq.map((hole) => ({ hole, beats: 1 }));
    run({ bars: [holes] }, 60, { melody: true, click: false, countIn: false }, 'Ouça o exemplo…');
  };
  $('tp-learn').onclick = restart;
  async function playStep(): Promise<void> {
    const s = practice()![stepIdx];
    const at = stepIdx;
    const plays = toPlay(s);
    if (plays && !(await micFirst())) return;
    stepDone = false;
    stepFail = '';
    judge = plays ? new TimingJudge(s.bars.flat(), 60, { strict: true, lag: progress.lag }) : null;
    run(s, 60, { melody: !!s.melody, click: true, countIn: s.countIn }, s.cue, (ended) => {
      if (!plays) {
        if (!ended || at !== stepIdx) return;
        stepDone = true;
        soon((n) => `Próximo passo em ${n}…`, nextStep);
        return null;
      }
      const j = judge!;
      const result = reportTiming(ended);
      if (!ended || at !== stepIdx) return result;
      stepDone = true;
      return afterStep(j, result);
    });
  }

  /** Contagem que leva à repetição ou ao passo seguinte; "Parar" cancela. */
  function soon(text: (n: number) => string, then: () => void): void {
    setTimeout(() => $('tp-step').scrollIntoView({ block: 'nearest' }));
    countTo(text, STEP_SECONDS, then);
    autoStep = true;
  }

  /** Passo tocado até o fim: repete, segue ou para. Devolve a mensagem, ou null se a contagem já avisa. */
  function afterStep(j: TimingJudge, result: string | null | void): string | null | void {
    const { right, total } = j.score();
    const reason = mainReason(j.reasons);
    const tip = reason ? ' ' + REASON_TIP[reason] : '';
    const heard = j.marks.some((_, i) => j.sounded(i).length > 0 || j.heard[i] !== null);
    const out = flow.finish(right, total, heard);
    if (out === 'deaf') {
      stepFail ||= 'Sem som';
      return total ? 'Não ouvi a gaita. Veja se o microfone está ligado e toque mais perto.' : result;
    }
    if (out === 'tired') {
      showReport();
      return `Você acertou ${right} de ${total}. Descanse um minuto: repetir com cansaço fixa o erro. Depois, "Repetir" ou "Seguir mesmo assim".`;
    }
    if (out === 'next') {
      if (stepIdx === practice()!.length - 1) finishStep();
      else soon((n) => `Muito bem! ${right} de ${total}. Próximo passo em ${n}…`, nextStep);
    } else if (out === 'again') soon((n) => `Boa! ${right} de ${total}. Acerto ${flow.hits} de ${STEP_HITS}. De novo em ${n}…`, replayStep);
    else soon((n) => `${right} de ${total}.${tip} De novo em ${n}…`, replayStep);
    return null;
  }

  /** Repete sozinho, menos se a pessoa saiu da lição, abriu uma janela ou desligou o microfone. */
  function replayStep(): void {
    if (!active) return;
    if (!micLive() || document.hidden || document.querySelector('dialog[open]')) {
      say('Toque em "Repetir" quando quiser continuar.', true);
      return render();
    }
    window.scrollTo(0, 0);
    void playStep();
  }
  function finishStep(): void {
    finishItem(item.kind === 'theory' && item.theory.done ? item.theory.done : 'Muito bem!');
  }
  function nextStep(): void {
    stopCountdown();
    player.stop();
    toStep(stepIdx + 1);
    $('r-lic').textContent = '';
    say(intro());
    render();
    if (active) window.scrollTo(0, 0);
  }
  $('tp-step').onclick = () => {
    const steps = practice();
    if (!steps) return;
    // não acertou o último passo: segue sem marcar a aula como concluída
    if (stepIdx === steps.length - 1 && stepFail && next()) return open(idx + 1);
    stopCountdown();
    if (stepIdx === steps.length - 1) return finishStep();
    nextStep();
  };
  let starting = false;
  /** Sem microfone não há o que conferir: liga antes da contagem. false = saiu da lição enquanto o celular pedia a permissão. */
  async function micFirst(): Promise<boolean> {
    if (starting) return false;
    const from = item;
    const step = stepIdx;
    player.stop();
    starting = true;
    if (!micLive()) await startMic();
    starting = false;
    return active && item === from && step === stepIdx;
  }
  /** Parou pelo botão: mostra o que já foi conferido. */
  function stopByTap(): void {
    stopTapped = true;
    player.stop();
    stopTapped = false;
  }
  $('tempo').onclick = async () => {
    if (player.playing && !melodyOn) return stopByTap();
    if (await micFirst()) playSong(false);
  };

  /** Toca a frase escondida ou os acordes para improvisar. */
  function playEar(): void {
    if (item.kind !== 'skill' || !session) return;
    const sound = session.sound;
    if (sound) heardRound = sound.round;
    const bars = item.backing;
    const ex = bars
      ? { label: '', bpm: 75, notes: [...bars, ...bars].flatMap((chord) => [0, 1].map(() => ({ midi: null, beats: 2, chord }))) }
      : { label: '', bpm: 75, notes: sound!.midis.map((midi) => ({ midi, beats: 1 })) };
    const s = session;
    ear.play(ex, () => {}, () => {
      muteUntil(performance.now() + 300);
      if (s !== session || !active) return;
      say(bars ? 'Agora crie sem a base: o app acompanha.' : 'Agora é a sua vez.');
      render();
    });
    say(bars ? 'Invente com as notas marcadas. Aqui o app não confere nada.' : 'Ouça…', true);
    render();
  }

  const songLevel = (): number => (item.kind === 'song' ? progress.level[item.song.id] ?? 0 : 0);

  /** O que aparece junto da nota errada: o furo que soou ou o motivo. */
  function slip(j: TimingJudge, i: number): [number | null, string] {
    const want = notesNow()[i]?.hole;
    const midi = j.heard[i];
    // mesmo furo, mas desafinado: o número não ajudaria
    return [midi !== null && midi !== HOLE_TO_MIDI[want ?? ''] ? midi : null, j.reasons[i] ? REASON_WORD[j.reasons[i]!] : ''];
  }
  const notesNow = (): SongNote[] => currentBars().flat();

  function playSong(melody: boolean): void {
    if (item.kind !== 'song' && item.kind !== 'rhythm') return;
    const song = item.kind === 'song' ? item.song : { bars: item.bars, meter: item.meter };
    const strict = item.kind === 'rhythm';
    const bpm = Number($<HTMLSelectElement>('bpm').value);
    const click = !melody && $<HTMLInputElement>('click').checked;
    player.stop(); // encerra a conferência anterior antes de criar a nova
    window.scrollTo(0, 0); // volta da leitura do resultado para a pauta
    judge = melody ? null : new TimingJudge(song.bars.flat(), bpm, { level: LEVELS[songLevel()], strict, lag: progress.lag });
    run(song, bpm, { melody, click, countIn: !melody }, melody ? 'Só ouça: ainda não estou conferindo.' : CUE_PLAY, melody ? undefined : reportTiming);
  }

  /** Fim do "No tempo", ou parada pelo botão: as notas com o que foi acertado. */
  function reportTiming(ended: boolean): string | null | void {
    const j = judge;
    judge = null;
    if ((!ended && !stopTapped) || !j || (item.kind !== 'song' && item.kind !== 'rhythm' && item.kind !== 'theory')) return;
    if (ended) j.settle(Infinity);
    const { right, total } = j.score();
    // nada conferido: só se explica no fim, quando era para haver resultado
    if (!total && ended) stepFail = 'Sem resultado';
    if (!total) return ended ? (micLive() ? 'Não ouvi a gaita. Veja se o microfone está ligado e toque mais perto.' : 'Sem resultado: ligue o microfone para o app conferir as notas.') : undefined;
    const all = right === total;
    const chip = (n: SongNote, k: number): string => {
      if (j.marks[k] !== false) return noteChip(n, j.marks[k] ? 'ok' : 'skip');
      const [midi, word] = slip(j, k);
      return noteChip(n, 'miss', midi === null ? word : holeLabel(midi));
    };
    $('r-lic').innerHTML =
      `<b>${ended ? 'No tempo' : 'Até onde você tocou'}: acertou ${right} de ${total}.</b>` +
      `<div class="seq timed">${notesNow().map(chip).slice(0, ended ? undefined : j.marks.findLastIndex((m) => m !== null) + 1).join('')}</div>` +
      (j.heard.some((m) => m !== null) ? '<p>Em rosa, embaixo do furo certo: o que você tocou.</p>' : '') +
      (all ? '' : `<p>O que aconteceu: ${summarize(j.reasons)}.</p>`) +
      (all || item.kind !== 'theory' ? '' : `<p>Para acertar: ${REASON_TIP[mainReason(j.reasons)!]}</p>`);
    if (!ended) {
      showReport();
      return `Você parou antes do fim: acertou ${right} de ${total}.`;
    }
    if (item.kind === 'theory') {
      stepFail = right / total < STEP_PASS ? 'Tente de novo' : '';
      return; // a mensagem depende do que vem depois: `afterStep`
    }
    if (item.kind === 'rhythm') {
      if (right / total < RHYTHM_PASS) {
        showReport();
        return `${right} de ${total}. ${all ? '' : 'O mais comum: ' + summarize(j.reasons).split(' · ')[0].split(':')[0] + '. '}Tente de novo.`;
      }
      hit(true);
      finishItem(`Muito bem! ${right} de ${total} no tempo.`);
      return null;
    }
    // só uma execução conferida quase inteira entra no histórico
    const judged = total >= item.seq.length * 0.8;
    const passed = item.exam === 'time' && judged && right / total >= RHYTHM_PASS && j.bpm >= EXAM_BPM;
    if (judged) {
      const misses = j.reasons.flatMap((r, i): [number, Reason][] => (r ? [[i, r]] : []));
      progress.runs[item.song.id] = addRun(progress.runs[item.song.id], { bpm: j.bpm, level: songLevel(), right, total, misses });
      saveProgress(progress);
      const t = trainable(item.song.id);
      const a = advise(t ?? item.song, progress.runs[item.song.id]);
      if (!passed && a && (a.kind !== 'train' || t)) showAdvice(a, t);
    }
    if (passed) {
      hit(true);
      finishItem(`Aprovado! ${right} de ${total} no tempo.`);
      return null;
    }
    showReport();
    if (item.exam === 'time') return `Você acertou ${right} de ${total}. ${examAdvice(judged, right, total)}`;
    return `Você acertou ${right} de ${total}. ${all ? 'Parabéns!' : 'Veja abaixo onde treinar mais.'}`;
  }

  /** O que faltou para a aprovação. */
  function examAdvice(judged: boolean, right: number, total: number): string {
    if (!judged) return 'Para valer a aprovação, o microfone precisa ouvir a música inteira.';
    const short = Math.ceil(total * RHYTHM_PASS) - right;
    if (short > 0) return `Para a aprovação, ${short === 1 ? 'faltou 1 nota' : `faltaram ${short} notas`}. Veja abaixo onde treinar mais.`;
    return `Bom treino! Para valer a aprovação, toque a ${EXAM_BPM} ou mais rápido.`;
  }

  /** No celular o resultado fica abaixo da gaita, fora da tela. */
  function showReport(): void {
    setTimeout(() => $('r-lic').scrollIntoView({ block: 'center' }));
  }

  /** Uma recomendação, com um botão para segui-la. */
  function showAdvice(a: Advice, train: Song | undefined): void {
    if (item.kind !== 'song') return;
    const id = item.song.id;
    const from = { track, id: item.id };
    const box = document.createElement('div');
    box.className = 'advice';
    box.innerHTML = `<p>${escapeHtml(a.text)}</p><button class="main">${escapeHtml(a.label)}</button>`;
    box.querySelector('button')!.onclick = () => {
      // conselho seguido: as próximas execuções contam do zero
      progress.runs[id] = [];
      if (a.kind === 'level') progress.level[id] = a.level;
      saveProgress(progress);
      if (a.kind === 'train') {
        jump({ track: train!.id, id: a.itemId });
        // dentro da mesma música, volta-se pela lista de etapas
        returnTo = from;
        return render();
      }
      if (a.kind === 'slower') $<HTMLSelectElement>('bpm').value = String(a.bpm);
      restart();
      window.scrollTo(0, 0);
      say(a.kind === 'slower' ? `Velocidade em ${a.bpm}. Toque em "No tempo".` : `Nível ${LEVELS[a.level].name}. Toque em "No tempo".`, true);
    };
    $('r-lic').prepend(box);
  }

  function run(
    song: Pick<Song, 'bars' | 'meter'>, bpm: number, opt: { melody: boolean; click: boolean; countIn: boolean }, cue: string,
    /** Pode devolver a mensagem final; null = já avisou. */
    onEnd?: (ended: boolean) => string | null | void,
  ): void {
    player.stop();
    stopCountdown();
    coach.restart();
    melodyOn = opt.melody;
    playingNote = -1;
    $('r-lic').textContent = '';
    const { bars } = song;
    const notes = bars.flat();
    let waiting: number | null = null;
    /** Faltou o microfone: avisa, e tira o aviso quando ele for ligado. */
    const noMic = (): boolean => !!judge && !micLive();
    let warned = false;
    if (!opt.countIn) say(cue, true);
    $('pulse').classList.remove('hide');
    staff.set(bars);
    staff.mark();
    player.play(song, bpm, opt, (p, beats) => {
      staff.scroll(beats);
      beatsNow = beats;
      for (const i of judge?.settle(beats) ?? []) {
        const ok = judge!.marks[i];
        if (ok !== null) staff.mark(i, ok, ...slip(judge!, i));
      }
      $('pulse').classList.toggle('wait', p.counting);
      if (p.counting && waiting !== p.beat) say(`Espere… ${(waiting = p.beat)}${noMic() ? '. ' + CUE_MIC : ''}`, true);
      if (!p.counting && waiting) {
        waiting = null;
        say((warned = noMic()) ? CUE_MIC : cue, true);
      }
      if (!p.counting && warned !== noMic()) say((warned = noMic()) ? CUE_MIC : cue, true);
      $('pulse').textContent = String(p.beat);
      $('pulse').dataset.beat = String(p.beat);
      const n = p.counting ? -1 : p.note;
      if (n === playingNote) return;
      playingNote = n;
      render();
      const hole = notes[Math.max(0, n)].hole;
      if (active) highlightHarp(null, hole ? HOLE_TO_MIDI[hole] : null);
    }, (ended) => {
      const result = onEnd?.(ended);
      $('pulse').classList.add('hide');
      playingNote = -1;
      muteUntil(performance.now() + 400);
      if (result !== null) say(result || intro(), !!result);
      render();
    });
    render();
  }

  // ----- quadro ao vivo -----
  function tickSkill(b: Float32Array, sr: number, f: number, midi: number, cents: number, dt: number, dip: boolean, level: number): void {
    if (!session || session.done || countdown) return staff.heard(null, false);
    const sound = session.sound;
    // a frase precisa ser ouvida antes
    if (sound && sound.round !== heardRound) return staff.heard(null, false);
    if ($('lstat').textContent === INTRO.skill) say('Pode começar.');
    const before = JSON.stringify(session.view());
    const right = midi === target() || (Array.isArray(target()) && (target() as number[]).includes(midi));
    staff.heard(f && session.view().showHeard ? midi : null, right);
    const m = session.push({ dt, midi: f ? midi : null, cents, level, dip, tol: getTol(), amp: (h) => amplitudeNear(b, sr, midiToFreq(HOLE_TO_MIDI[h])) });
    if (m) say(m, true);
    if (session.done) {
      hit(true);
      render();
      return finishItem(m ?? 'Muito bem!');
    }
    if (JSON.stringify(session.view()) !== before) render();
    // nova rodada: toca sozinha, depois de um instante para ler
    if (session.sound && session.sound.round !== heardRound) {
      const s = session;
      setTimeout(() => {
        if (active && s === session && !ear.playing && s.sound!.round !== heardRound) playEar();
      }, 1300);
    }
  }

  $('lplace').querySelector('button')!.onclick = () => {
    const to = resume();
    if (!to) return;
    wanted = to.id;
    openTrack(to.track);
    window.scrollTo(0, 0);
  };
  openTrack(resume()?.track ?? 'lic');

  return {
    get place() {
      return 'g:' + item.id;
    },
    get busy() {
      return player.playing || ear.playing;
    },
    /** Lição de teoria na tela. */
    get reading() {
      return active && item.kind === 'theory';
    },
    get hearing() {
      return (player.playing && melodyOn) || ear.playing;
    },
    get showHeard() {
      return !session || session.view().showHeard;
    },
    target,
    muted() {
      staff.heard(null, false);
      hints.reset();
      coach.resetSilence();
    },
    micOff() {
      staff.heard(null, false);
      editor.micOff();
      if (countdown || player.playing || ear.playing || coach.state.done) return;
      if (coach.state.step || coach.phase !== 'lesson') restart();
    },
    goOn,
    warmUp,
    findSong,
    importAbc,
    openItem(id) {
      const m = MODULES.find((x) => x.items.some((c) => c.id === id));
      returnTo = null;
      if (m) jump({ track: m.id, id });
    },
    show(tab) {
      const on = tab !== null;
      active = on;
      if (!on) {
        if (autoStep) {
          stopCountdown();
          say(intro());
        }
        player.stop();
        ear.stop();
      }
      const song = songs.some((s) => s.id === progress.song) ? progress.song! : TRAINING_SONGS[0].id;
      const t = tab === 'mus' ? (track && !isModule(track) ? track : song) : isModule(track) ? track : isModule(progress.module ?? '') ? progress.module! : 'lic';
      if (on && t !== track) openTrack(t);
      render();
    },
    tick(b, sr, f, midi, cents, dt, dip, level) {
      if (editor.isOpen) {
        editor.hear(f, level);
        return staff.heard(null, false);
      }
      if (player.playing) {
        const i = judge?.hear(beatsNow, f ? midi : null, cents, getTol(), dip) ?? null;
        if (i !== null) staff.fill(i, judge!.sounded(i));
        staff.heard(null, false);
        return coach.resetSilence();
      }
      if (session && item.kind === 'skill') return tickSkill(b, sr, f, midi, cents, dt, dip, level);
      if (coach.state.done || countdown || !coach.state.seq.length) return staff.heard(null, false);
      staff.heard(f ? midi : null, midi === target());
      const hole = coach.state.seq[coach.state.step];
      const d = diagnose(b, sr, hole, f, getTol());
      const sounding = f > 0 || !!d;
      if (!sounding) quiet = true;
      else if (quiet) sticky = false; // parou para ler e voltou a tocar
      const ev = sounding
        ? coach.sound({ midi, cents, diagnosis: d, dt, tol: getTol(), now: performance.now(), dip })
        : coach.silence(dt, sticky);
      $('tp-bar').style.width = Math.min(100, (coach.state.hold / LESSON_HOLD_MS) * 100) + '%';
      if (ev) goCue = false;
      if (ev?.type === 'done') {
        render();
        return onDone(ev.seconds);
      }
      if (ev?.type === 'step') {
        say(coach.state.needRelease ? `Boa! De novo o ${hole}: solte o ar e toque outra vez.` : ev.message);
        return render();
      }
      if (ev?.type === 'notice') {
        say(ev.message, true);
        return render();
      }
      const hint = hints.push(sticky ? null : hintText(hole, d), dt);
      if (hint) $('lstat').textContent = hint;
    },
    checkRecording(notes) {
      const full = item.seq;
      if (!full.length) return;
      const c = collapseRepeats(full);
      const found = matchLessonRecording(c.seq, notes);
      const marks = c.index.map((i) => found[i]);
      const ok = marks.filter(Boolean).length;
      stopCountdown();
      coach.restart();
      say(intro());
      render();
      const notesOf = item.kind === 'song' ? item.song.bars.flat().filter((n) => n.hole) : item.kind === 'drill' ? item.bars.flat().filter((n) => n.hole) : full.map((hole) => ({ hole, beats: 1 }));
      $('r-lic').innerHTML =
        `<b>Acertou ${ok} de ${full.length}.</b> ` +
        (ok === full.length ? 'Sequência completa, parabéns!' : 'Faltou: ' + full.filter((_, k) => !marks[k]).join(', ') + '.') +
        `<div class="seq">${notesOf.map((n, k) => noteChip(n, marks[k] ? 'ok' : 'miss')).join('')}</div>` +
        'Você tocou: ' + notes.map((s) => holeOf(s.m)).join(' → ');
    },
  };
}
