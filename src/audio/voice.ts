// Uma nota sintetizada, com começo e fim suaves. Usada por todos os tocadores.
import { midiToFreq } from '../detection/pitch';

/** Agenda a nota e devolve o oscilador, para quem precisar parar antes. */
export function beep(ac: AudioContext, wave: OscillatorType, freq: number, at: number, dur: number, vol: number): OscillatorNode {
  const o = ac.createOscillator();
  const g = ac.createGain();
  const edge = Math.min(0.03, dur / 3);
  o.type = wave;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + edge);
  g.gain.setValueAtTime(vol, at + dur - edge);
  g.gain.linearRampToValueAtTime(0, at + dur);
  o.connect(g).connect(ac.destination);
  o.start(at);
  o.stop(at + dur);
  return o;
}

/** Corda puxada, com harmônicos para se ouvir até em alto-falante de celular. */
export function string(ac: AudioContext, midi: number, at: number, dur: number, vol: number): OscillatorNode {
  const f = midiToFreq(midi);
  const o = ac.createOscillator();
  const lp = ac.createBiquadFilter();
  const g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.value = f;
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.max(1400, f * 6), at);
  lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 1.5), at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(lp).connect(g).connect(ac.destination);
  o.start(at);
  o.stop(at + dur);
  return o;
}

let hiss: AudioBuffer | null = null;
/** Bateria simples: bumbo, caixa e prato. */
export function drum(ac: AudioContext, kind: 'kick' | 'snare' | 'hat', at: number): AudioScheduledSourceNode {
  const g = ac.createGain();
  g.connect(ac.destination);
  const dur = kind === 'hat' ? 0.05 : 0.16;
  g.gain.setValueAtTime(kind === 'kick' ? 0.5 : kind === 'snare' ? 0.16 : 0.05, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  let src: AudioScheduledSourceNode;
  if (kind === 'kick') {
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(170, at);
    o.frequency.exponentialRampToValueAtTime(55, at + 0.1);
    o.connect(g);
    src = o;
  } else {
    if (hiss?.sampleRate !== ac.sampleRate) {
      hiss = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const n = ac.createBufferSource();
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = kind === 'hat' ? 7000 : 1500;
    n.buffer = hiss;
    n.connect(hp).connect(g);
    src = n;
  }
  src.start(at);
  src.stop(at + dur);
  return src;
}

/** Cala tudo o que foi agendado. */
export function silence(nodes: AudioScheduledSourceNode[]): void {
  for (const o of nodes.splice(0)) {
    try {
      o.stop();
    } catch {
      /* já parou */
    }
    o.disconnect();
  }
}
