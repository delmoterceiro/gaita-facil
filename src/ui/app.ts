// Interface: liga os módulos de detecção, gaita, violão, teoria e canto à página.
import { fullName, holeOf, noteName } from '../harmonica/harmonica';
import { yin } from '../detection/yin';
import { MedianSmoother, SteadyNote, midiToFreq, toNote } from '../detection/pitch';
import { analyzeFrames, framesToNotes, FMAX } from '../detection/analyze';
import {
  VOICE, SING_HOLD_MS, matchSingingRecording, newSingState, singFrame, singTarget, type VoiceType,
} from '../singing/singing';
import { DipDetector, rms } from '../detection/dip';
import { loadProgress, needsGuide, onSaveFailed, saveProgress } from '../storage';
import { getAudioContext } from '../audio/context';
import { Mic, MIC_MESSAGES, type MicError } from '../audio/mic';
import { playTone } from '../audio/tone';
import { LagMeter } from '../audio/latency';
import { onInstallable } from './install';
import { startUpdater, versionText } from './update';
import { $, setLabel } from './dom';
import { createLessonView } from './lessonView';
import { createTheoryView } from './theoryView';
import { createGuide } from './guide';
import { createGuitarView } from './guitarView';
import { createSheetView } from './sheetView';
import { createSongStage } from './songStage';
import { setupBackup } from './backupView';
import { setupAccount } from './accountView';
import { createRecorderView } from './recorderView';
import { createMetronomeView } from './metronomeView';
import { createTestsView } from './testsView';
import { TEST_PLACE } from '../appTests';
import { setupStudyTime } from './studyTime';
import { setupToday } from './todayView';
import { setupTestHint } from './testHint';
import { READING_MS } from '../practice';
import { GUITAR_FLOOR } from '../guitar/guitar';
import { INST_NAME, type Inst } from '../recording/name';
import { setupAwake } from './awake';
import { buildHarp, highlightHarp } from './harp';
import { createStaff } from './staff';

type Mode = 'det' | 'lic' | 'mus' | 'teo' | 'can' | 'afi' | 'vio' | 'cif';
/** Instrumento aberto, ou só a teoria. */
type Place = Inst | 'teoria';
/** A aba Canto está guardada: mude para true para mostrá-la de novo. */
const SHOW_SINGING = false;
const MODES: Mode[] = ['det', 'lic', 'mus', 'teo', ...(SHOW_SINGING ? (['can'] as const) : [])];
const GUITAR_MODES: Mode[] = ['afi', 'vio', 'cif', 'teo'];
const PANEL: Record<Mode, string> = { afi: 'p-afi', vio: 'p-vio', cif: 'p-cif', det: 'p-det', lic: 'p-lic', mus: 'p-lic', teo: 'teo', can: 'p-can' };
const LIVE_FMIN = 70;
/** Silêncio, com o microfone ligado, que ainda conta como estudo (ms). */
const REST_MS = 15_000;

export function startApp(): void {
  const progress = loadProgress();
  const firstUse = needsGuide(progress);
  const mic = new Mic();
  onSaveFailed((failed) => $('nosave').classList.toggle('hide', !failed));
  const smoother = new MedianSmoother(5, 3);
  const steady = new SteadyNote();
  const dips = new DipDetector();

  let mode: Mode = 'det';
  let tol = progress.tol ?? 30;
  let raf = 0;
  let last = 0;
  let mute = 0;
  /** Última nota ouvida no microfone. */
  let heardAt = -Infinity;
  let C = newSingState('grave');

  buildHarp();
  // detector: a gaita inteira, do 1 ao 10, precisa caber na pauta
  const detStaff = createStaff($('dstaff'), { half: 7, top: 19, low: -2 });
  $('t-can').classList.toggle('hide', !SHOW_SINGING);
  /** Lições e Músicas usam a mesma tela de sequência. */
  const onSequence = (): boolean => mode === 'lic' || mode === 'mus';
  const lesson = createLessonView(progress, () => tol, (t) => (mute = t), (id) => {
    setMode('teo');
    theory.openFrom(id, () => setMode('lic'));
  }, () => mic.live, (t) => setMode(t), startMic);
  const theory = createTheoryView(progress, () => tol, (t) => (mute = t), () => mic.live, startMic);

  const stage = createSongStage(progress, () => {
    guitar.refresh();
    sheets.refresh();
  });
  const sheets = createSheetView(progress, stage.open);
  const guitar = createGuitarView(progress, {
    getTol: () => tol,
    muteUntil: (t) => (mute = t),
    micLive: () => mic.live,
    openTheory(id) {
      setMode('teo');
      theory.openFrom(id, () => setMode('vio'));
      window.scrollTo(0, 0);
    },
    openSheets: () => setMode('cif'),
    openSong: stage.open,
  });

  // ----- gravador -----
  const recorder = createRecorderView({
    inst: () => progress.inst ?? 'gaita',
    micLive: () => mic.live,
    startMic,
    stopMic,
    stream: () => mic.media,
  });

  // ----- tela acesa com o app aberto -----
  const metro = createMetronomeView();
  const sounding = (): boolean => lesson.busy || theory.busy || guitar.busy || stage.playing || sheets.rolling || recorder.playing || metro.playing;
  const awake = setupAwake(sounding);

  // ----- tempo de estudo, metrônomo e testes -----
  let touchedAt = 0;
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => (touchedAt = performance.now()), { capture: true, passive: true });
  const studyTime = setupStudyTime(progress, () => {
    const now = performance.now();
    if (metro.playing) return 'practice';
    const reading = mode === 'teo' || lesson.reading || guitar.reading;
    if (sounding() || (mic.live && now - heardAt < REST_MS)) return mode === 'teo' ? 'theory' : 'practice';
    return reading && now - touchedAt < READING_MS && !document.querySelector('dialog[open]') ? 'theory' : null;
  });
  const today = setupToday(() => progress.inst, (to) => {
    home.close();
    const guitarist = progress.inst === 'violao';
    setInst(guitarist ? 'violao' : 'gaita', to === 'song' ? (guitarist ? 'cif' : 'mus') : guitarist ? 'vio' : 'lic');
    window.scrollTo(0, 0);
    if (guitarist) return;
    if (to === 'song') lesson.findSong();
    else if (to === 'warm') lesson.warmUp();
    else lesson.goOn();
  });
  /** Teste aberto pelo botão "Abrir o exercício": volta a ele depois. */
  let testAt = '';
  const tests = createTestsView(progress, (id) => {
    testAt = id;
    $('backtests').classList.remove('hide');
    $('backtests').textContent = `Voltar aos testes (${id})`;
    openPlace(TEST_PLACE[id]);
  });
  $('backtests').onclick = () => {
    $('backtests').classList.add('hide');
    for (const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) d.close();
    tests.open(testAt);
  };
  // aviso de teste na tela do exercício
  setupTestHint(progress, () =>
    mode === 'lic' || mode === 'mus' ? [mode, lesson.place] : mode === 'teo' ? [theory.place] : mode === 'vio' ? [guitar.place] : [mode]);
  /** Leva a um lugar do app; ver `TEST_PLACE`. */
  function openPlace(to: string): void {
    const [kind, ...rest] = to.split(':');
    const id = rest.join(':');
    const gaita = (m: Mode): void => setInst('gaita', m);
    window.scrollTo(0, 0);
    if (kind === 'det' || kind === 'lic' || kind === 'mus') return gaita(kind);
    if (kind === 'afi' || kind === 'cif') return setInst('violao', kind);
    if (kind === 'g') {
      gaita('lic');
      return lesson.openItem(id);
    }
    if (kind === 't') {
      setInst(progress.inst ?? 'gaita', 'teo');
      return theory.openFrom(id);
    }
    if (kind === 'v') {
      guitar.openLesson(id);
      return setInst('violao', 'vio');
    }
    if (kind === 's') {
      setInst('violao', 'vio');
      return stage.open(id);
    }
    if (id === 'find' || id === 'abc') {
      gaita('mus');
      return id === 'find' ? lesson.findSong() : lesson.importAbc();
    }
    if (id === 'cfg') return $('gear').click();
    (id === 'metro' ? metro : today).open();
  }
  document.querySelectorAll<HTMLElement>('[data-open]').forEach((b) => (b.onclick = () => (b.dataset.open === 'metro' ? metro : today).open()));
  $('testsbtn').onclick = () => {
    cfg.close();
    $('backtests').classList.add('hide');
    tests.open();
  };

  // ----- primeiros passos -----
  const guide = createGuide({
    getTol: () => tol,
    muteUntil: (t) => (mute = t),
    startMic: () => void startMic(),
    onClose(start) {
      progress.guide = true;
      saveProgress(progress);
      setMode(start ? 'lic' : mode);
    },
  });
  function openGuide(first: boolean): void {
    // nada toca nem é conferido atrás do tutorial
    lesson.show(null);
    theory.show(false);
    guide.open(first);
  }

  // ----- abas -----
  function setMode(m: Mode): void {
    mode = m;
    document.querySelectorAll<HTMLButtonElement>('nav button').forEach((b) =>
      b.setAttribute('aria-selected', String(b.dataset.m === m)),
    );
    for (const p of new Set(Object.values(PANEL))) $(p).classList.toggle('hide', p !== PANEL[m]);
    try {
      if (location.hash !== '#' + m) history.replaceState(null, '', '#' + m);
    } catch {
      /* ignora */
    }
    document.body.dataset.mode = m;
    theory.show(m === 'teo');
    guitar.show(m === 'afi' || m === 'vio' ? m : null);
    sheets.show(m === 'cif');
    lesson.show(m === 'lic' || m === 'mus' ? m : null);
    renderSing();
  }
  document.querySelectorAll<HTMLButtonElement>('nav button').forEach((b) => (b.onclick = () => setMode(b.dataset.m as Mode)));
  // ----- instrumento -----
  const home = $<HTMLDialogElement>('home');
  let first = firstUse;
  let place: Place | null = null;
  function setInst(i: Place, m: Mode): void {
    place = i;
    if (i === 'teoria') {
      if (mic.live) stopMic();
    } else if (progress.inst !== i) {
      progress.inst = i;
      saveProgress(progress);
    }
    document.body.dataset.inst = i;
    const name = i === 'teoria' ? 'Teoria' : INST_NAME[i];
    $('inst-sw').querySelector('span')!.textContent = name;
    $('inst-sw').setAttribute('aria-label', `${name}. Voltar à escolha`);
    theory.setArea(i === 'teoria' ? 'comum' : i);
    setMode(m);
  }
  $('inst-sw').onclick = () => home.showModal();
  home.oncancel = (e) => {
    if (!place) e.preventDefault(); // na primeira vez é preciso escolher
  };
  home.querySelectorAll<HTMLElement>('[data-inst]').forEach((b) => {
    b.onclick = () => {
      const i = b.dataset.inst as Place;
      home.close();
      if (i !== place) setInst(i, i === 'teoria' ? 'teo' : i === 'violao' ? (progress.at.vio ? 'vio' : 'afi') : first ? 'det' : 'lic');
      if (i === 'gaita' && first) {
        first = false;
        openGuide(true);
      }
    };
  });

  const cfg = $<HTMLDialogElement>('cfg');
  $('gear').onclick = () => {
    studyTime.hide();
    $('updmsg').textContent = versionText() + '.';
    if (!cfg.open) cfg.showModal();
  };
  $('cfgguide').onclick = () => {
    cfg.close();
    openGuide(false);
  };
  $('cfgclose').onclick = () => cfg.close();
  cfg.onclick = (e) => e.target === cfg && cfg.close(); // toque fora fecha
  $<HTMLSelectElement>('tol').value = String(tol);
  $<HTMLSelectElement>('tol').onchange = (e) => {
    tol = progress.tol = Number((e.target as HTMLSelectElement).value);
    saveProgress(progress);
  };

  // ----- atraso do microfone -----
  let lagMeter: LagMeter | null = null;
  $('lagbtn').onclick = async () => {
    if (lagMeter) return;
    await startMic();
    if (!mic.live) return void ($('lagmsg').textContent = 'Sem o microfone não dá para medir. Libere o acesso e tente de novo.');
    $('lagmsg').textContent = 'Medindo… são 6 bipes.';
    lagMeter = new LagMeter((lag) => {
      if (lag !== null) {
        progress.lag = lag;
        saveProgress(progress);
      }
      $('lagmsg').textContent = lag === null
        ? 'Não ouvi os bipes com clareza. Aumente o volume, tire o fone e tente num lugar silencioso.'
        : `Pronto: ${Math.round(lag * 1000)} milésimos de segundo. O "No tempo" já desconta isso.`;
    });
  };
  // ----- atualização -----
  const inUse = (): boolean => mic.live || cfg.open || lesson.busy || theory.busy || guitar.busy || sheets.isOpen || stage.isOpen || $<HTMLDialogElement>('editor').open || recorder.isOpen || metro.isOpen || tests.isOpen || !!document.querySelector('#find[open],#abc[open]');
  const updater = startUpdater(inUse);
  $('updbtn').onclick = async () => {
    $('updmsg').textContent = 'Procurando…';
    const r = await updater.check();
    $('updmsg').textContent = r === 'updating' ? 'Atualizando… o app vai reabrir sozinho.'
      : r === 'offline' ? 'Sem internet. Tente mais tarde.'
      : `Você já está na mais nova. ${versionText()}.`;
  };
  onInstallable((ask) => {
    $('install').classList.toggle('hide', !ask);
    $('install').onclick = () => ask?.();
  });

  // ----- canto -----
  $<HTMLSelectElement>('vsel').onchange = (e) => {
    C = newSingState((e.target as HTMLSelectElement).value as VoiceType);
    renderSing();
  };
  $('creset').onclick = () => {
    C = newSingState(C.v);
    $('r-can').textContent = '';
    renderSing();
  };

  function renderSing(res?: boolean[]): void {
    $('cseq').innerHTML = VOICE[C.v]
      .map((m, k) => {
        const c = res ? (res[k] ? 'ok' : 'miss') : k < C.i ? 'ok' : k === C.i && !C.done ? 'cur' : '';
        return `<span class="chip ${c}">${noteName(m)}</span>`;
      })
      .join('');
    if (mode === 'can') highlightHarp(null, null);
  }

  function onSingFrame(midi: number, cents: number, dt: number): void {
    const target = VOICE[C.v][C.i];
    const r = singFrame(C, midi, cents, dt, tol);
    if (!r) return;
    $('cbar').style.width = Math.min(100, (C.hold / SING_HOLD_MS) * 100) + '%';
    $('cstat').textContent = r.match
      ? r.sameOctave ? 'Afinado, segure…' : 'Afinado (outra oitava, vale!), segure…'
      : 'Alvo: ' + fullName(target) + (r.direction === 'up' ? ' · suba um pouco' : r.direction === 'down' ? ' · desça um pouco' : '');
    if (r.advanced) {
      if (r.done) $('cstat').textContent = 'Sequência completa! Grave-se cantando e compare com a nota de referência.';
      renderSing();
    }
  }

  // ----- nota de referência -----
  $('cref').onclick = () => {
    const t = singTarget(C);
    if (t !== null) mute = playTone(t);
  };

  // ----- exibição -----
  /** Acende o furo ouvido (null = nenhum), sem apagar o furo-alvo. */
  function showHole(midi: number | null): void {
    if (mode === 'can') return;
    // com música ou exemplo tocando, quem acende a gaita é o player
    if ((onSequence() && lesson.busy) || (mode === 'teo' && theory.busy)) return;
    highlightHarp(onSequence() && !lesson.showHeard ? null : midi, onSequence() ? lesson.target() : mode === 'teo' ? theory.target() : null);
  }

  function show(f: number, dt: number): void {
    if (!f) {
      $('note').textContent = mic.live ? 'Toque uma nota' : 'Ligue o microfone';
      $('note').classList.add('idle');
      $('sub').textContent = mic.live ? 'Ouvindo…' : 'O botão fica aqui embaixo';
      $('hole').textContent = '';
      detStaff.heard(null, false);
      $('needle').style.left = '50%';
      showHole(steady.push(null, dt));
      return;
    }
    const { midi: r, cents } = toNote(f);
    $('note').textContent = noteName(r);
    $('note').classList.remove('idle');
    if (mode === 'det') detStaff.heard(r, false);
    $('sub').textContent = fullName(r) + ' · ' + f.toFixed(0) + ' Hz · ' + (cents > 0 ? '+' : '') + cents + ' cents';
    $('hole').textContent = holeOf(r);
    $('needle').style.left = 50 + Math.max(-50, Math.min(50, cents)) + '%';
    // dt 0: nota de uma gravação, já confirmada
    const held = steady.push(r, dt);
    if (mode !== 'can') showHole(dt ? held : r);
    if (mode === 'can') onSingFrame(r, cents, dt);
  }

  // ----- microfone ao vivo -----
  function loop(ts: number): void {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(ts - last, 100) : 16; // limita saltos ao voltar de segundo plano
    last = ts;
    const muted = performance.now() < mute || (onSequence() && lesson.hearing) || (mode === 'teo' && theory.hearing);
    const b = mic.read();
    const f = smoother.push(muted ? 0 : yin(b, mic.sampleRate, LIVE_FMIN, FMAX, progress.inst === 'violao' ? GUITAR_FLOOR : undefined));
    if (f) {
      awake.touch();
      heardAt = ts;
    }
    if (lagMeter) {
      // medindo o atraso: nada mais escuta os bipes
      if (lagMeter.push(f)) lagMeter = null;
      return;
    }
    if (recorder.isOpen) return recorder.tick(f ? toNote(f).midi : null, dt);
    const level = rms(b);
    if (progress.inst === 'violao') {
      if (!muted) guitar.tick(f, level, dt);
      return;
    }
    show(f, dt);
    const dip = dips.push(level);
    const n = f ? toNote(f) : { midi: 0, cents: 0 };
    if (guide.isOpen) {
      if (!muted) guide.tick(b, mic.sampleRate, f, n.midi, n.cents, dt, dip);
      return;
    }
    if (mode === 'teo' && !muted) theory.tick(b, mic.sampleRate, f, n.midi, n.cents, dt, dip, level);
    if (!onSequence()) return;
    if (muted) return lesson.muted();
    lesson.tick(b, mic.sampleRate, f, n.midi, n.cents, dt, dip, level);
  }

  function stopMic(): void {
    cancelAnimationFrame(raf);
    mic.stop();
    lagMeter = null;
    smoother.reset();
    $('mic').classList.remove('live');
    $('mic').setAttribute('aria-label', 'Ligar microfone');
    setLabel('mic', 'Ligar');
    show(0, 0);
    guide.mic(false);
    guitar.mic();
    recorder.micOff();
    lesson.micOff();
  }
  mic.onEnded = () => {
    stopMic();
    const t = 'O microfone foi interrompido pelo sistema. Ligue de novo para continuar.';
    msg(t, true);
    guide.mic(false, t);
  };

  $('mic').onclick = () => (mic.live ? stopMic() : void startMic());

  /** Ligando: um segundo toque espera o primeiro, em vez de abrir outro microfone. */
  let opening: Promise<string> | null = null;
  /** Devolve o que deu errado; vazio = ligado. */
  function startMic(): Promise<string> {
    return (opening ??= openMic().finally(() => (opening = null)));
  }
  async function openMic(): Promise<string> {
    if (mic.live) return '';
    try {
      await mic.start();
      last = 0;
      awake.touch();
      smoother.reset();
      $('mic').classList.add('live');
      $('mic').setAttribute('aria-label', 'Desligar microfone');
      setLabel('mic', 'Desligar');
      msg('');
      raf = requestAnimationFrame(loop);
      guide.mic(true);
      guitar.mic();
      return '';
    } catch (e) {
      const t = MIC_MESSAGES[((e as { kind?: MicError }).kind) ?? 'other'];
      msg(t, true);
      guide.mic(false, t);
      return t;
    }
  }

  function msg(t: string, err = false): void {
    $('msg').textContent = t;
    $('msg').classList.toggle('err', err);
    if (err) $('msg').scrollIntoView({ block: 'center' }); // senão a barra de baixo pode cobrir
  }

  // ----- análise de gravação -----
  $<HTMLInputElement>('file').onchange = async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    cfg.close();
    try {
      msg('Analisando o áudio…');
      const ac = getAudioContext();
      const data = await file.arrayBuffer();
      // Safari antigo só aceita a forma com callbacks
      const ab = await new Promise<AudioBuffer>((res, rej) => {
        const p = ac.decodeAudioData(data, res, rej);
        p?.then?.(res, rej);
      });
      const frames = await analyzeFrames(ab.getChannelData(0), ab.sampleRate, mode === 'can' ? 70 : 180, async (pct) => {
        msg('Analisando… ' + pct + '%');
        await new Promise((r) => setTimeout(r));
      });
      const col = framesToNotes(frames);
      msg(col.length ? '' : 'Não encontrei notas claras. Grave mais perto, num lugar silencioso.', !col.length);
      if (!col.length) return;
      const lastN = col[col.length - 1];
      show(midiToFreq(lastN.m + lastN.c / 100), 0);

      if (mode === 'det')
        $('r-det').innerHTML = '<b>Notas encontradas:</b><br>' + col.map((s) => holeOf(s.m) + ' (' + noteName(s.m) + ')').join(' → ');
      if (onSequence()) lesson.checkRecording(col);
      if (mode === 'can') {
        const seq = VOICE[C.v];
        const res = matchSingingRecording(seq, col, tol);
        renderSing(res);
        const ok = res.filter(Boolean).length;
        $('r-can').innerHTML =
          `<b>${ok} de ${seq.length} notas afinadas e sustentadas.</b><br>Você cantou: ` +
          col.filter((s) => s.d >= 0.3).map((s) => noteName(s.m) + ' ' + (s.c > 0 ? '+' : '') + s.c).join(' → ') + ' (cents)';
      }
    } catch {
      msg('Não consegui ler esse áudio. Tente gravar em outro formato (MP3, WAV ou M4A do gravador do celular).', true);
    }
  };

  show(0, 0);
  const arrived = location.hash; // openLast troca o endereço
  openLast();
  setupBackup(progress, arrived, () => $('gear').click());
  setupAccount(progress, inUse, () => $('gear').click());

  function openLast(): void {
    const h = location.hash.slice(1) as Mode;
    const inst = progress.inst;
    if (inst === 'violao') return setInst(inst, GUITAR_MODES.includes(h) ? h : 'vio');
    const m = MODES.includes(h) ? h : 'det';
    if (inst) return setInst(inst, m);
    // primeira abertura com dois instrumentos: escolhe antes
    document.body.dataset.inst = 'gaita';
    theory.setArea('gaita');
    setMode(m);
    home.showModal();
  }
}
