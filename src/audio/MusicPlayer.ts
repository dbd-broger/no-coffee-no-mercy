// Step sequencer for v2 songs. Constant, LOCKED tempo per song — tempo never reacts to game state.
import type { Synth } from './Synth';
import { compileSong, type CompiledSong, type CompiledStep } from './music/notation';
import type { SongDef } from './music/types';

const LEAD_VOL: Record<string, number> = { guitar: 0.09, chip: 0.11, brass: 0.1, pluck: 0.09, synth: 0.09, organ: 0.078, bell: 0.08, choir: 0.055 };
const PERC_TOMS = { h: 196, m: 140, l: 98 } as const;
const TOM_PAN = { h: -0.3, m: 0, l: 0.3 } as const;

export class MusicPlayer {
  private song: CompiledSong | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private cache = new Map<SongDef, CompiledSong>();

  constructor(private readonly synth: Synth) {}

  get playing(): boolean {
    return this.timer !== null;
  }

  /** Start a song. Fades out whatever was playing first. */
  start(def: SongDef): void {
    const ctx = this.synth.ctx;
    const g = this.synth.musicGain.gain;
    const now = ctx.currentTime;
    const wasPlaying = this.timer !== null;
    this.halt();
    let song = this.cache.get(def);
    if (!song) {
      song = compileSong(def);
      this.cache.set(def, song);
    }
    this.song = song;
    this.step = 0;
    const startAt = now + (wasPlaying ? 0.28 : 0.06);
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    if (wasPlaying) g.linearRampToValueAtTime(0, now + 0.24);
    else g.setValueAtTime(0, now);
    g.setValueAtTime(0, startAt - 0.01);
    g.linearRampToValueAtTime(0.72, startAt + 0.04);
    this.synth.setTempo(def.bpm);
    this.nextTime = startAt;
    this.timer = window.setInterval(() => this.tick(), 25);
  }

  /** Stop with a short fade. */
  stop(): void {
    if (this.timer === null) return;
    this.halt();
    const ctx = this.synth.ctx;
    const g = this.synth.musicGain.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
  }

  /** Schedule `seconds` of a song in one go (for OfflineAudioContext rendering / dev analysis). */
  scheduleOffline(def: SongDef, seconds: number, startAt = 0.05): void {
    const song = compileSong(def);
    this.synth.setTempo(def.bpm);
    this.synth.musicGain.gain.value = 0.72;
    const stepDur = 60 / song.bpm / 4;
    let t = startAt;
    let i = 0;
    while (t < seconds) {
      this.play(song.steps[i], t + (i % 2 === 1 ? song.swing * stepDur : 0), stepDur);
      t += stepDur;
      i++;
      if (i >= song.steps.length) i = song.loopStartStep;
    }
  }

  private halt(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    const ctx = this.synth.ctx;
    const song = this.song;
    if (!song || ctx.state !== 'running') return;
    const stepDur = 60 / song.bpm / 4;
    // After a long stall (background tab), skip ahead instead of firing a burst of old notes.
    if (this.nextTime < ctx.currentTime - 0.25) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.16) {
      const idx = this.step;
      const st = song.steps[idx];
      const swingOff = idx % 2 === 1 ? song.swing * stepDur : 0;
      this.play(st, this.nextTime + swingOff, stepDur);
      this.nextTime += stepDur;
      this.step++;
      if (this.step >= song.steps.length) this.step = song.loopStartStep;
    }
  }

  private play(st: CompiledStep, t: number, sd: number): void {
    const s = this.synth;
    const e = st.energy;
    const hum = () => 0.9 + Math.random() * 0.14; // velocity humanization

    if (st.guitar) {
      const g = st.guitar;
      if (g.kind === 'chug') s.powerChord(t, g.freq, sd * 0.9, 0.095 * e * hum(), true);
      else if (g.kind === 'open') s.powerChord(t, g.freq, Math.max(sd * 1.1, g.steps * sd * 0.96), 0.14 * e, false);
      else s.pinchHarmonic(t, g.freq, g.steps * sd, 0.04 * e);
    }
    if (st.bass) s.bass(t, st.bass.freq, Math.max(sd * 0.9, st.bass.steps * sd * 0.92), 0.15 * e);

    if (st.lead) {
      const l = st.lead;
      s.lead(t, l.freq, l.steps * sd * 0.95, (LEAD_VOL[l.voice] ?? 0.08) * e, l.voice, 0);
    }
    if (st.harmony) {
      const h = st.harmony;
      s.lead(t, h.freq, h.steps * sd * 0.95, (LEAD_VOL[h.voice] ?? 0.08) * 0.6 * e, h.voice, 0.45);
    }
    if (st.counter) {
      const c = st.counter;
      s.lead(t, c.freq, c.steps * sd * 0.95, (LEAD_VOL[c.voice] ?? 0.08) * 0.75 * e, c.voice, -0.4);
    }
    if (st.pad) {
      const p = st.pad;
      const f = p.kind === 'doom' ? p.freq : p.freq * 2;
      const v = p.kind === 'doom' ? 0.07 : p.kind === 'choir' ? 0.05 : 0.05;
      s.pad(t, f, p.steps * sd, v * e, p.kind);
    }

    // Drums
    const dv = Math.min(1.15, 0.75 + e * 0.25);
    if (st.kick) s.kick(t, 0.24 * st.kick * dv * hum());
    if (st.snare) {
      const sn = st.snare;
      if (sn.type === 'flam') {
        s.snare(t - 0.016, 0.07 * dv);
        s.snare(t, 0.18 * dv);
      } else s.snare(t, 0.17 * sn.vel * dv * (sn.type === 'ghost' ? 1 : hum()));
    }
    if (st.hat) {
      const jt = t + (Math.random() - 0.5) * 0.004;
      switch (st.hat) {
        case 'x':
          s.hat(jt, 'closed', 0.042 * dv * hum());
          break;
        case 'X':
          s.hat(jt, 'closed', 0.062 * dv);
          break;
        case 'o':
          s.hat(jt, 'open', 0.05 * dv);
          break;
        case 'r':
          s.hat(jt, 'ride', 0.06 * dv * hum());
          break;
        case 'b':
          s.hat(jt, 'bell', 0.06 * dv);
          break;
        case 'c':
          s.hat(t, 'crash', 0.085 * dv);
          break;
        case 'h':
          s.hat(t, 'china', 0.08 * dv);
          break;
      }
    }
    if (st.tom) s.tom(t, PERC_TOMS[st.tom], 0.19 * dv, 0.24, 'music', TOM_PAN[st.tom]);

    // Extra percussion layers
    if (st.perc) {
      const b = st.b;
      switch (st.perc) {
        case 'tribal':
          if (b === 3 || b === 11) s.tom(t, 74, 0.085, 0.2, 'music', 0.35);
          else if (b === 6 || b === 14) s.tom(t, 142, 0.055, 0.13, 'music', -0.35);
          if (b === 2 || b === 5 || b === 10 || b === 13) s.noise(t, 0.02, 0.03, 'bandpass', 1500, { bus: 'music', pan: 0.5 });
          break;
        case 'steel':
          if (b === 0) s.anvil(t, 0.05);
          else if (b === 10) s.anvil(t, 0.032);
          break;
        case 'timp':
          if (b === 0 || b === 8) s.tom(t, 62, 0.2, 0.45);
          if (st.barInSection === st.sectionBars - 1 && b >= 8 && b % 2 === 0) s.tom(t, 74, 0.1, 0.3);
          break;
        case 'alarm':
          if (b === 0) s.tone(t, 540, 800, 0.15, 'sawtooth', 0.04, { filter: 2400, bus: 'music', pan: -0.3 });
          else if (b === 8) s.tone(t, 800, 540, 0.15, 'sawtooth', 0.04, { filter: 2400, bus: 'music', pan: 0.3 });
          break;
      }
    }
  }
}
