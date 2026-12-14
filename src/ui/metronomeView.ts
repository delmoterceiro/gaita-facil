// Janela do metrônomo avulso.
import { BPM_MAX, BPM_MIN, Metronome, TapTempo, clampBpm, type Pace } from '../audio/metronome';
import { $, onClosed, setLabel } from './dom';

const KEY = 'gaitavoz-metro';

function load(): Pace {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { bpm: clampBpm(Number(p.bpm) || 60), meter: [1, 2, 3, 4].includes(p.meter) ? p.meter : 4, half: !!p.half };
  } catch {
    return { bpm: 60, meter: 4, half: false };
  }
}

export interface MetronomeView {
  open(): void;
  readonly isOpen: boolean;
  readonly playing: boolean;
}

export function createMetronomeView(): MetronomeView {
  const box = $<HTMLDialogElement>('metro');
  const pace = load();
  const taps = new TapTempo();
  const range = $<HTMLInputElement>('mt-range');
  range.min = String(BPM_MIN);
  range.max = String(BPM_MAX);

  const dots = (now = -1): void => {
    $('mt-dots').innerHTML = Array.from({ length: pace.meter }, (_, i) => `<span class="${i === now ? 'cur' : ''}">${i + 1}</span>`).join('');
  };
  const metro = new Metronome(() => pace, dots);

  function render(): void {
    $('mt-bpm').textContent = String(pace.bpm);
    range.value = String(pace.bpm);
    setLabel('mt-go', metro.playing ? 'Parar' : 'Começar', metro.playing ? 'stop' : 'play');
    try {
      localStorage.setItem(KEY, JSON.stringify(pace));
    } catch {
      /* sem espaço: vale só agora */
    }
  }
  function set(bpm: number): void {
    pace.bpm = clampBpm(bpm);
    render();
  }
  function stop(): void {
    metro.stop();
    dots();
    render();
  }
  $('mt-less').onclick = () => set(pace.bpm - 1);
  $('mt-more').onclick = () => set(pace.bpm + 1);
  $('mt-less5').onclick = () => set(pace.bpm - 5);
  $('mt-more5').onclick = () => set(pace.bpm + 5);
  range.oninput = () => set(Number(range.value));
  $('mt-tap').onclick = (e) => {
    const bpm = taps.tap(e.timeStamp);
    if (bpm) set(bpm);
  };
  const meter = $<HTMLSelectElement>('mt-meter');
  meter.onchange = () => {
    pace.meter = Number(meter.value);
    dots();
    render();
  };
  const half = $<HTMLInputElement>('mt-half');
  half.onchange = () => {
    pace.half = half.checked;
    render();
  };
  $('mt-go').onclick = () => {
    if (metro.playing) return stop();
    metro.start();
    render();
  };
  $('mt-close').onclick = () => box.close();
  onClosed(box, stop);
  document.addEventListener('visibilitychange', () => document.hidden && metro.playing && stop());

  return {
    open() {
      meter.value = String(pace.meter);
      half.checked = pace.half;
      dots();
      render();
      if (!box.open) box.showModal();
    },
    get isOpen() {
      return box.open;
    },
    get playing() {
      return metro.playing;
    },
  };
}
