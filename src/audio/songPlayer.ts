// Toca a canção e/ou marca o pulso, usando o relógio do áudio.
import { getAudioContext } from './context';
import { beep, silence } from './voice';
import { midiToFreq } from '../detection/pitch';
import { HOLE_TO_MIDI } from '../harmonica/harmonica';
import { BEATS_PER_BAR, countInOf, positionAt, type Song, type SongPosition } from '../lessons/course';

export class SongPlayer {
  private raf = 0;
  private nodes: OscillatorNode[] = [];
  private onEnd: ((ended: boolean) => void) | null = null;

  get playing(): boolean {
    return !!this.onEnd;
  }

  /** `onPos` recebe também as batidas desde a primeira nota (negativo durante a contagem). */
  play(song: Pick<Song, 'bars' | 'meter'>, bpm: number, opt: { melody: boolean; click: boolean; countIn: boolean }, onPos: (p: SongPosition, beats: number) => void, onEnd: (ended: boolean) => void): void {
    this.stop();
    this.onEnd = onEnd;
    const ac = getAudioContext();
    const spb = 60 / bpm;
    const t0 = ac.currentTime + 0.15;
    const notes = song.bars.flat();
    const note = (...a: Parameters<typeof beep>): void => void this.nodes.push(beep(...a));
    const countIn = opt.countIn ? countInOf(song) : 0;
    const total = countIn + notes.reduce((a, n) => a + n.beats, 0);
    if (opt.melody) {
      let at = countIn;
      for (const n of notes) {
        if (n.hole) note(ac, 'triangle', midiToFreq(HOLE_TO_MIDI[n.hole]), t0 + at * spb, n.beats * spb * 0.88, 0.3);
        at += n.beats;
      }
    }
    if (opt.click) for (let b = 0; b < total; b++) note(ac, 'square', b % (song.meter ?? BEATS_PER_BAR) ? 900 : 1300, t0 + b * spb, 0.05, 0.08);
    const tick = (): void => {
      const beats = Math.max(0, (ac.currentTime - t0) / spb);
      const p = positionAt(song, beats, countIn);
      if (!p) return this.stop(true);
      onPos(p, beats - countIn);
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }

  /** `ended`: tocou até o fim (false = interrompido). */
  stop(ended = false): void {
    cancelAnimationFrame(this.raf);
    silence(this.nodes);
    const end = this.onEnd;
    this.onEnd = null;
    end?.(ended);
  }
}
