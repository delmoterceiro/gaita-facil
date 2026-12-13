// Gravador: contagem, gravação, ouvir, salvar ou descartar, e a lista Minhas gravações.
import { CHORDS, INST_NAME, NoteLog, autoName, clock, fileName, uniqueName, type Inst } from '../recording/name';
import { deleteRecording, listRecordings, putRecording, type Recording } from '../recording/store';
import { noteName } from '../harmonica/harmonica';
import { $, escapeHtml, setLabel } from './dom';

const COUNT_SECONDS = 3;
const MAX_SECONDS = 5 * 60;
const MIN_SECONDS = 0.5;
/** O primeiro que o aparelho souber gravar; m4a abre em mais lugares. */
const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

export interface RecorderView {
  readonly isOpen: boolean;
  tick(midi: number | null, dt: number): void;
  /** O sistema cortou o microfone. */
  micOff(): void;
}

interface Deps {
  inst: () => Inst;
  micLive: () => boolean;
  /** Devolve o que deu errado; vazio = ligado. */
  startMic: () => Promise<string>;
  stopMic: () => void;
  stream: () => MediaStream | null;
}

type Screen = 'count' | 'rec' | 'review' | 'list';

export function createRecorderView(d: Deps): RecorderView {
  const box = $<HTMLDialogElement>('rec');
  const nameBox = $<HTMLInputElement>('rc-name');
  let screen: Screen = 'list';
  let timer = 0;
  let recorder: MediaRecorder | null = null;
  let log = new NoteLog();
  let began = 0;
  /** O app ligou o microfone só para gravar: desliga ao terminar. */
  let ownMic = false;
  let releasing = false;
  /** Muda a cada gravação iniciada ou cancelada. */
  let turn = 0;
  let take: Recording | null = null;
  let list: Recording[] = [];
  let openRow = 0;
  let renaming = 0;
  let deleting = 0;

  const say = (t: string, err = false): void => {
    $('rc-msg').textContent = t;
    $('rc-msg').classList.toggle('err', err);
  };
  function go(s: Screen): void {
    screen = s;
    box.dataset.screen = s;
    $('rc-title').textContent = s === 'list' ? `Minhas gravações · ${INST_NAME[d.inst()]}` : s === 'review' ? 'Gravação pronta' : `Gravar ${INST_NAME[d.inst()].toLowerCase()}`;
  }
  function releaseMic(): void {
    if (!ownMic) return;
    ownMic = false;
    releasing = true;
    d.stopMic();
    releasing = false;
  }

  // ----- tocar -----
  const player = new Audio();
  let url = '';
  let playing = 0;
  function stopPlay(): void {
    player.pause();
    if (url) URL.revokeObjectURL(url);
    url = '';
    playing = 0;
    setLabel('rc-play', 'Ouvir', 'play');
    document.querySelectorAll('#rc-list [data-do=play] use').forEach((u) => u.setAttribute('href', '#i-play'));
  }
  player.onended = stopPlay;
  function play(r: Recording, show: () => void): void {
    const again = playing === r.id;
    stopPlay();
    if (again) return;
    url = URL.createObjectURL(r.audio);
    player.src = url;
    playing = r.id;
    show();
    player.play().catch((e: DOMException) => {
      if (e.name === 'AbortError') return; // parou antes de começar
      stopPlay();
      say('Não consegui tocar esta gravação aqui.', true);
    });
  }

  // ----- gravar -----
  async function start(): Promise<void> {
    stopPlay();
    const mine = ++turn;
    say('');
    if (typeof MediaRecorder === 'undefined') {
      go('list');
      return say('Este navegador não consegue gravar. Atualize o navegador e tente de novo.', true);
    }
    go('count');
    $('rc-big').textContent = '…';
    $('rc-sub').textContent = 'Ligando o microfone';
    if (!d.micLive()) {
      const problem = await d.startMic();
      if (!problem) ownMic = true;
      if (mine !== turn) return releaseMic(); // cancelou enquanto o aparelho pedia permissão
      if (problem) {
        await showList();
        return say(problem, true);
      }
    }
    let n = COUNT_SECONDS;
    $('rc-big').textContent = String(n);
    $('rc-sub').textContent = 'Prepare-se…';
    clearInterval(timer);
    timer = window.setInterval(() => {
      if (--n > 0) return void ($('rc-big').textContent = String(n));
      clearInterval(timer);
      begin();
    }, 1000);
  }

  function begin(): void {
    const stream = d.stream();
    if (!stream) return void fail();
    const mine = turn;
    const inst = d.inst();
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const parts: Blob[] = [];
    let r: MediaRecorder;
    try {
      r = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 128000 });
      r.ondataavailable = (e) => e.data.size && parts.push(e.data);
      r.onstop = () => {
        clearInterval(timer);
        recorder = null;
        releaseMic();
        if (mine !== turn) return;
        const seconds = (performance.now() - began) / 1000;
        if (seconds < MIN_SECONDS || !parts.length) return void fail('Ficou curta demais. Grave de novo.');
        const at = Date.now();
        take = { id: at, inst, name: '', at, seconds, audio: new Blob(parts, { type: r.mimeType || type || 'audio/webm' }) };
        void review(take);
      };
      r.start(1000); // em pedaços: se o sistema cortar, o que já foi gravado fica
    } catch {
      return void fail();
    }
    recorder = r;
    log = new NoteLog();
    began = performance.now();
    go('rec');
    $('rc-big').textContent = '0:00';
    $('rc-sub').textContent = 'Gravando. Pode tocar!';
    timer = window.setInterval(() => {
      const s = (performance.now() - began) / 1000;
      $('rc-big').textContent = clock(s);
      if (s >= MAX_SECONDS) stopRec();
    }, 200);
  }
  function stopRec(): void {
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }
  async function fail(text = 'Não consegui gravar. Feche outros apps que usem o microfone e tente de novo.'): Promise<void> {
    clearInterval(timer);
    releaseMic();
    await showList();
    say(text, true);
  }
  async function cancel(): Promise<void> {
    turn++;
    clearInterval(timer);
    stopRec();
    releaseMic();
    await showList();
  }

  // ----- salvar ou não -----
  async function review(r: Recording): Promise<void> {
    list = await listRecordings(r.inst).catch(() => []);
    r.name = uniqueName(autoName(r.inst, log.heard(), new Date(r.at)), list.map((x) => x.name));
    nameBox.value = r.name;
    $('rc-len').textContent = `Duração: ${clock(r.seconds)}`;
    $('rc-chords').classList.toggle('hide', r.inst !== 'violao');
    markChord('');
    say(r.seconds >= MAX_SECONDS ? 'A gravação parou no limite de 5 minutos.' : '');
    go('review');
  }
  const markChord = (c: string): void =>
    document.querySelectorAll<HTMLElement>('#rc-chordbtns button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === c)));
  $('rc-chordbtns').innerHTML = CHORDS.map((c) => `<button type="button" data-c="${c}" aria-pressed="false">${c}</button>`).join('');
  $('rc-chordbtns').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]');
    if (!b || !take) return;
    const undo = b.getAttribute('aria-pressed') === 'true';
    nameBox.value = undo ? take.name : uniqueName(`${INST_NAME[take.inst]} · ${b.dataset.c}`, list.map((x) => x.name));
    markChord(undo ? '' : b.dataset.c!);
  };
  $('rc-play').onclick = () => take && play(take, () => setLabel('rc-play', 'Parar', 'stop'));
  $('rc-drop').onclick = async () => {
    stopPlay();
    take = null;
    await showList();
    say('Gravação descartada.');
  };
  $('rc-save').onclick = async () => {
    if (!take) return;
    const r = { ...take, name: nameBox.value.trim() || take.name };
    $('rc-save').toggleAttribute('disabled', true);
    try {
      await putRecording(r);
      // pede ao aparelho para não apagar sozinho quando faltar espaço
      void navigator.storage?.persist?.().catch(() => {});
      stopPlay();
      take = null;
      await showList();
      say('Salva neste aparelho.');
    } catch {
      say('Não consegui salvar. Pode faltar espaço no aparelho; a gravação continua aberta aqui.', true);
    } finally {
      $('rc-save').toggleAttribute('disabled', false);
    }
  };

  // ----- lista -----
  async function showList(): Promise<void> {
    openRow = renaming = deleting = 0;
    say('');
    go('list');
    try {
      list = await listRecordings(d.inst());
    } catch {
      list = [];
      say('Não consegui abrir as gravações salvas neste navegador.', true);
    }
    renderList();
  }
  /** Celular e tablet compartilham; no computador, o arquivo vai para Downloads. */
  const canShare = (files: File[]): boolean => matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files });
  const toFile = (r: Recording): File => new File([r.audio], fileName(r.name, r.audio.type), { type: r.audio.type.split(';')[0] });

  function renderList(): void {
    const share = list.length > 0 && canShare([toFile(list[0])]);
    $('rc-all').classList.toggle('hide', list.length < 2);
    $('rc-all').textContent = share ? 'Compartilhar todas' : 'Baixar todas';
    $('rc-empty').classList.toggle('hide', list.length > 0);
    $('rc-list').innerHTML = list
      .map((r) => {
        const when = new Date(r.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        const name = escapeHtml(r.name);
        const more = r.id !== openRow ? '' : r.id === renaming
          ? `<div class="rmore"><input type="text" maxlength="60" aria-label="Novo nome" value="${name}"><button data-do="ok">Pronto</button></div>`
          : `<div class="rmore"><button data-do="share">${share ? 'Compartilhar' : 'Baixar'}</button><button data-do="rename">Mudar nome</button><button data-do="del" class="del">${r.id === deleting ? 'Apagar mesmo?' : 'Apagar'}</button></div>`;
        return `<li data-id="${r.id}"><button data-do="play" aria-label="Ouvir ou parar ${name}"><svg aria-hidden="true"><use href="#i-${r.id === playing ? 'stop' : 'play'}"/></svg></button><button data-do="more" class="rname" aria-expanded="${r.id === openRow}"><b>${name}</b><small>${when} · ${clock(r.seconds)}</small></button>${more}</li>`;
      })
      .join('');
  }

  async function send(rs: Recording[]): Promise<void> {
    const files = rs.map(toFile);
    if (canShare(files)) {
      try {
        return await navigator.share({ files });
      } catch (e) {
        if ((e as DOMException).name === 'AbortError') return; // fechou sem escolher
      }
    }
    for (const f of files) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      await new Promise((r) => setTimeout(r, 300)); // o navegador ignora downloads colados
    }
    say(files.length > 1 ? `${files.length} arquivos enviados para Downloads.` : 'Arquivo enviado para Downloads.');
  }

  async function rename(r: Recording, name: string): Promise<void> {
    renaming = 0;
    const next = { ...r, name: name.trim() || r.name };
    try {
      await putRecording(next);
      list = list.map((x) => (x.id === r.id ? next : x));
    } catch {
      say('Não consegui mudar o nome.', true);
    }
    renderList();
  }
  async function remove(r: Recording): Promise<void> {
    if (deleting !== r.id) {
      deleting = r.id;
      return renderList();
    }
    deleting = 0;
    if (playing === r.id) stopPlay();
    try {
      await deleteRecording(r.id);
      list = list.filter((x) => x.id !== r.id);
      say('Gravação apagada.');
    } catch {
      say('Não consegui apagar.', true);
    }
    renderList();
  }

  $('rc-list').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do]');
    const li = b?.closest('li');
    const r = list.find((x) => x.id === Number(li?.dataset.id));
    if (!b || !li || !r) return;
    const what = b.dataset.do;
    if (what !== 'del') deleting = 0;
    if (what === 'play') play(r, renderList);
    if (what === 'more') {
      openRow = openRow === r.id ? 0 : r.id;
      renaming = 0;
      renderList();
    }
    if (what === 'share') void send([r]);
    if (what === 'rename') {
      renaming = r.id;
      renderList();
      $('rc-list').querySelector('input')?.select();
    }
    if (what === 'ok') void rename(r, li.querySelector('input')!.value);
    if (what === 'del') void remove(r);
  };
  $('rc-list').onkeydown = (e) => {
    const r = list.find((x) => x.id === renaming);
    if (e.key === 'Enter' && r && e.target instanceof HTMLInputElement) void rename(r, e.target.value);
  };
  $('rc-all').onclick = () => void send(list);

  // ----- abrir e fechar -----
  function open(): void {
    if (!box.open) box.showModal();
  }
  $('rec-new').onclick = () => {
    open();
    void start();
  };
  $('rec-list').onclick = () => {
    open();
    void showList();
  };
  $('rc-again').onclick = () => void start();
  $('rc-stop').onclick = () => (screen === 'rec' ? stopRec() : void cancel());
  $('rc-cancel').onclick = () => void cancel();
  $('rc-close').onclick = () => box.close();
  box.onclose = stopPlay;
  box.oncancel = (e) => {
    if (screen !== 'list') e.preventDefault(); // não perde a gravação com o botão voltar
  };

  return {
    get isOpen() {
      return box.open;
    },
    tick(midi, dt) {
      if (screen !== 'rec') return;
      const n = log.push(midi, dt);
      if (n !== null) $('rc-sub').textContent = `Ouvindo: ${noteName(n)}`;
    },
    micOff() {
      if (releasing) return; // foi o próprio gravador que desligou
      ownMic = false;
      if (!box.open) return;
      if (screen === 'rec') stopRec();
      else if (screen === 'count') void fail('O microfone foi interrompido. Tente de novo.');
    },
  };
}
