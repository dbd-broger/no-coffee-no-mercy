import { SaveManager } from '../systems/SaveManager';
import { Synth } from './Synth';
import { MusicPlayer } from './MusicPlayer';
import { SONGS } from './music/songs';
import { validateSong } from './music/notation';
import type { LeadVoice, PadKind } from './music/types';

export type MusicTrack =
  | 'none'
  | 'map'
  | 'lvl1'
  | 'lvl2'
  | 'lvl3'
  | 'lvl4'
  | 'lvl5'
  | 'boss'
  | 'map2'
  | 'lvl7'
  | 'lvl8'
  | 'lvl9'
  | 'lvl10'
  | 'lvl11'
  | 'boss2';

// Note frequencies used by the SFX stingers.
const N: Record<string, number> = {
  C1: 32.7, Cs1: 34.65, D1: 36.71, Eb1: 38.89, E1: 41.2, F1: 43.65, Fs1: 46.25, G1: 49.0, Ab1: 51.91, A1: 55.0, Bb1: 58.27, B1: 61.74,
  C2: 65.41, Cs2: 69.3, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.5, G2: 98.0, Ab2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
};

if (import.meta.env.DEV) {
  for (const [name, def] of Object.entries(SONGS)) {
    const errs = validateSong(name, def);
    if (errs.length) console.warn(`[music] ${name}:\n` + errs.join('\n'));
  }
}

class SoundEngineImpl {
  private ctx: AudioContext | null = null;
  private synth: Synth | null = null;
  private music: MusicPlayer | null = null;
  private sfxMuted: boolean = SaveManager.isSfxMuted();
  private musicMuted: boolean = SaveManager.isMusicMuted();
  private currentTrack: MusicTrack = 'none';

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.synth = new Synth(this.ctx);
      this.music = new MusicPlayer(this.synth);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  toggleSfxMute(): boolean {
    this.sfxMuted = !this.sfxMuted;
    SaveManager.setSfxMuted(this.sfxMuted);
    return this.sfxMuted;
  }

  isMusicMuted(): boolean {
    return this.musicMuted;
  }

  toggleMusicMute(): boolean {
    this.musicMuted = !this.musicMuted;
    SaveManager.setMusicMuted(this.musicMuted);
    if (this.musicMuted) {
      this.music?.stop();
    } else if (this.currentTrack !== 'none') {
      const tr = this.currentTrack;
      this.currentTrack = 'none';
      this.playMusic(tr);
    }
    return this.musicMuted;
  }

  // ---------------------------------------------------------------------------------------------
  // SFX helpers: thin wrappers around the shared Synth, always on the SFX bus.
  // ---------------------------------------------------------------------------------------------

  private get s(): Synth {
    return this.synth!;
  }

  /** Random pitch/level variation: ±pct (0.05 = ±5 %). Keeps repeated sounds from sounding identical. */
  private vary(x: number, pct = 0.05): number {
    return x * (1 + (Math.random() * 2 - 1) * pct);
  }

  private rand(a: number, b: number): number {
    return a + Math.random() * (b - a);
  }

  private rrCounters = new Map<string, number>();

  /** Round-robin counter per sound key: returns 0..n-1 and advances, so consecutive hits cycle variants. */
  private rr(key: string, n: number): number {
    const next = (this.rrCounters.get(key) ?? 0) + 1;
    this.rrCounters.set(key, next);
    return (next - 1) % n;
  }

  private playPowerChord(time: number, rootFreq: number, dur: number, vol = 0.14, palmMuted = false): void {
    this.s.powerChord(time, rootFreq, dur, vol, palmMuted, 'sfx');
  }

  private playMetalLead(time: number, freq: number, dur: number, vol = 0.1, pan = 0): void {
    this.s.lead(time, freq, dur, vol, 'guitar', pan, 'sfx');
  }

  /** Clean melodic voice on the SFX bus (bell / chip / synth / organ / choir). */
  private leadSfx(time: number, freq: number, dur: number, vol: number, voice: LeadVoice, pan = 0): void {
    this.s.lead(time, freq, dur, vol, voice, pan, 'sfx');
  }

  private synthTone(
    time: number,
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    filterHz?: number,
    opts: { pan?: number; reverb?: number; attack?: number } = {},
  ): void {
    this.s.tone(time, freq, endFreq, dur, type, vol, { filter: filterHz, bus: 'sfx', ...opts });
  }

  private synthNoiseAt(
    time: number,
    dur: number,
    vol: number,
    filterType: BiquadFilterType = 'lowpass',
    freq = 1600,
    opts: { pan?: number; endFreq?: number; q?: number; reverb?: number } = {},
  ): void {
    this.s.noise(time, dur, vol, filterType, freq, { bus: 'sfx', ...opts });
  }

  private metalKick(time: number, vol = 0.24): void {
    this.s.kick(time, vol, 'sfx');
  }

  private metalSnare(time: number, vol = 0.17): void {
    this.s.snare(time, vol, 'sfx');
  }

  private metalHat(time: number, crash = false, vol = 0.055): void {
    this.s.hat(time, crash ? 'crash' : 'closed', vol, 'sfx');
  }

  private padVoice(time: number, freq: number, dur: number, vol: number, kind: PadKind): void {
    this.s.pad(time, freq, dur, vol, kind, 'sfx');
  }

  private metalTom(time: number, freq: number, vol = 0.2, dur = 0.22): void {
    this.s.tom(time, freq, vol, dur, 'sfx');
  }

  private metalAnvil(time: number, vol = 0.05): void {
    this.s.anvil(time, vol, 'sfx');
  }

  // --- BRUTAL SFX (guarded exclusively by sfxMuted!) ---
  private now(): number {
    if (this.sfxMuted) return 0;
    const ctx = this.ensureContext();
    return ctx ? ctx.currentTime : 0;
  }

  playShoot(weapon: 'stapler' | 'spread' | 'rapid' | 'laser' | 'flame' | 'rail' | 'grenade' = 'stapler'): void {
    const t = this.now();
    if (!t) return;
    if (weapon === 'stapler') {
      // Metallic click + compressed-air punch + sub thump; 3 round-robin voicings for the tail.
      const v = this.rr('stapler', 3);
      const p = this.vary(1, 0.05);
      this.synthNoiseAt(t, 0.022, 0.085, 'highpass', 4200 * p, { q: 1.2 }); // metallic click
      this.synthTone(t, 470 * p, 112 * p, 0.08, 'sawtooth', 0.12, 2400); // punch
      this.synthTone(t, 150 * p, 60 * p, 0.06, 'sine', 0.07); // air thump
      if (v === 1) {
        this.synthTone(t + 0.012, 1850 * p, 900 * p, 0.035, 'triangle', 0.035, 5000); // spring twang
      } else if (v === 2) {
        this.synthNoiseAt(t + 0.015, 0.045, 0.05, 'bandpass', 2600 * p, { endFreq: 1100 }); // spent-air hiss
      }
      // v === 0 stays tight and dry.
    } else if (weapon === 'spread') {
      const p = this.vary(1, 0.04);
      this.metalKick(t, 0.22);
      this.synthTone(t, 240 * p, 50 * p, 0.19, 'sawtooth', 0.17, 1400);
      this.synthNoiseAt(t, 0.17, 0.2, 'lowpass', 1500 * p, { endFreq: 380 });
      this.synthNoiseAt(t + 0.025, 0.1, 0.07, 'bandpass', 2500, { endFreq: 1100, q: 1.3, pan: this.rand(-0.15, 0.15) }); // pellet scatter
    } else if (weapon === 'rapid') {
      // Alternating two timbres with pitch jitter: machine-gun chatter instead of one repeated beep.
      const v = this.rr('rapid', 2);
      const p = this.vary(1, 0.06);
      this.synthTone(t, 620 * p, 180 * p, 0.052, v === 0 ? 'sawtooth' : 'square', 0.095, 3200);
      this.synthNoiseAt(t, 0.038, 0.082, 'bandpass', v === 0 ? 2000 : 2600, { endFreq: 900, q: 1.6 });
      this.synthTone(t, 130 * p, 70 * p, 0.048, 'sine', 0.055); // body thump
    } else if (weapon === 'flame') {
      this.playFlame();
    } else if (weapon === 'rail') {
      this.playRailgun();
    } else if (weapon === 'grenade') {
      this.playGrenadeLaunch();
    } else {
      const p = this.vary(1, 0.03);
      this.playMetalLead(t, 880 * p, 0.18, 0.13);
      this.synthTone(t, 1280 * p, 320 * p, 0.18, 'sawtooth', 0.125, 4000);
      this.synthTone(t + 0.02, 2200 * p, 900 * p, 0.12, 'triangle', 0.048); // energy tail
      this.synthNoiseAt(t, 0.11, 0.1, 'highpass', 2600, { endFreq: 5200 });
    }
  }

  playJump(): void {
    const t = this.now();
    if (!t) return;
    const v = this.rr('jump', 2);
    const p = this.vary(1, 0.04);
    const end = (v === 0 ? 480 : 520) * p;
    this.synthTone(t, 190 * p, end, 0.1, 'sawtooth', 0.055, 1500); // warm filtered body
    this.synthTone(t, 190 * p, end, 0.1, 'triangle', 0.05, 2600); // rounded attack
    this.synthTone(t, 95 * p, 240 * p, 0.08, 'sine', 0.048); // sub-octave body
    this.synthNoiseAt(t + 0.01, 0.05, 0.026, 'bandpass', 1200 * p, { endFreq: 2600 }); // cloth whoosh
  }

  playLand(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.06);
    const hard = this.rr('land', 3);
    this.synthNoiseAt(t, 0.05, 0.075, 'lowpass', 480 * p, { endFreq: 180 });
    this.synthTone(t, 105 * p, 48 * p, 0.07, 'sine', 0.055); // boot thud
    this.synthNoiseAt(t, 0.014, hard === 2 ? 0.04 : 0.024, 'highpass', 2400 * p); // grit
  }

  playHit(): void {
    const t = this.now();
    if (!t) return;
    const v = this.rr('hit', 3);
    const p = this.vary(1, 0.06);
    const base = [210, 235, 190][v] * p;
    this.synthTone(t, base, base * 0.4, 0.055, 'sawtooth', 0.105, 2600);
    this.synthNoiseAt(t, 0.045, 0.095, 'lowpass', this.vary(1700, 0.1), { endFreq: 500 });
    this.synthNoiseAt(t, 0.012, 0.05, 'highpass', 3600 * p); // flesh tick transient
  }

  playZombieSplat(combo = 1): void {
    const t = this.now();
    if (!t) return;
    const pitchBoost = Math.min(combo - 1, 8) * 28;
    const v = this.rr('zsplat', 2);
    const p = this.vary(1, 0.05);
    // Low body thud
    this.synthTone(t, 250 * p, 46 * p, 0.17, 'sawtooth', 0.15, 900);
    this.synthTone(t, 120 * p, 40 * p, 0.14, 'sine', 0.105);
    // Wet crunch + goo + bone snap
    this.synthNoiseAt(t, 0.17, 0.175, 'lowpass', 900 * p, { endFreq: 300 });
    this.synthNoiseAt(t + 0.015, 0.08, 0.105, 'bandpass', 2200 * p, { endFreq: 900, q: 2.5 });
    this.synthNoiseAt(t + (v === 0 ? 0.03 : 0.045), 0.028, 0.075, 'highpass', 3400 * p); // bone crack
    this.synthTone(t + 0.07, 320 * p, 110 * p, 0.09, 'triangle', 0.048, 1400, { pan: this.rand(-0.15, 0.15) }); // wet squelch tail
    if (combo >= 2) {
      this.playMetalLead(t + 0.03, 440 + pitchBoost, 0.1, 0.085);
    }
    if (combo >= 4) {
      this.leadSfx(t + 0.05, 880 + pitchBoost, 0.07, 0.045, 'bell', 0.1); // combo sparkle
    }
  }

  playSpit(): void {
    const t = this.now();
    if (!t) return;
    const v = this.rr('spit', 3);
    const p = this.vary(1, 0.07);
    const base = [210, 235, 190][v] * p;
    this.synthTone(t, base, base * 2.3, 0.09, 'sawtooth', 0.095, 1400);
    this.synthNoiseAt(t + 0.02, 0.08, 0.075, 'bandpass', 1100 * p, {
      endFreq: 2200,
      q: 1.5,
      pan: v === 1 ? -0.12 : v === 2 ? 0.12 : 0,
    });
  }

  playPlayerHurt(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.04);
    this.metalKick(t, 0.24);
    this.synthTone(t, 220 * p, 58 * p, 0.25, 'sawtooth', 0.165, 780);
    this.leadSfx(t + 0.005, 132 * p, 0.17, 0.085, 'choir'); // grunt-like formant
    this.synthNoiseAt(t, 0.18, 0.16, 'lowpass', 780 * p, { endFreq: 240 });
    this.synthNoiseAt(t, 0.025, 0.065, 'highpass', 3000 * p); // sharp slap transient
  }

  playPickup(isWeapon = false): void {
    const t = this.now();
    if (!t) return;
    if (isWeapon) {
      // Quick E-minor riff: chugging E-G-A power chords under a rising bell motif E5-G5-B5.
      this.playPowerChord(t, N.E3, 0.1, 0.16);
      this.playPowerChord(t + 0.085, N.G3, 0.1, 0.16);
      this.playPowerChord(t + 0.17, N.A3, 0.2, 0.18);
      this.leadSfx(t, N.E5, 0.09, 0.075, 'bell', -0.12);
      this.leadSfx(t + 0.085, N.G5, 0.09, 0.075, 'bell', 0.12);
      this.leadSfx(t + 0.17, N.B5, 0.16, 0.085, 'bell');
      this.leadSfx(t + 0.17, N.B5, 0.18, 0.06, 'brass'); // brass punch on the final stab
      this.metalHat(t + 0.17, true, 0.07);
    } else {
      // Warm pluck pair rising a fifth (E5 -> B5) with a glassy bell sparkle on top.
      const p = this.vary(1, 0.03);
      this.leadSfx(t, N.E5 * p, 0.06, 0.105, 'pluck', -0.1);
      this.leadSfx(t + 0.058, N.B5 * p, 0.075, 0.105, 'pluck', 0.1);
      this.leadSfx(t + 0.058, N.B5 * p * 2, 0.12, 0.04, 'bell', 0.05);
      this.synthNoiseAt(t, 0.018, 0.02, 'highpass', 6200);
    }
  }

  playCheckpoint(): void {
    const t = this.now();
    if (!t) return;
    // Rising fifth + octave motif: E5 - B5 - E5' over E-B-E power chords, crash on the last note.
    this.playPowerChord(t, N.E3, 0.1, 0.14);
    this.playPowerChord(t + 0.1, N.B3, 0.13, 0.15);
    this.playPowerChord(t + 0.2, N.E4, 0.2, 0.16);
    this.leadSfx(t, N.E5, 0.11, 0.115, 'brass', -0.1);
    this.leadSfx(t + 0.1, N.B5, 0.14, 0.125, 'brass', 0.1);
    this.playMetalLead(t + 0.2, N.E5 * 2, 0.24, 0.105);
    this.leadSfx(t + 0.2, N.B5, 0.24, 0.13, 'brass', 0.05);
    this.leadSfx(t + 0.2, N.B5 * 2, 0.2, 0.04, 'bell', -0.08);
    this.metalHat(t + 0.2, true, 0.085);
  }

  playBossRev(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.02);
    this.synthTone(t, 62 * p, 230 * p, 0.36, 'sawtooth', 0.17, 700, { pan: -0.2 }); // engine rising, left
    this.synthTone(t + 0.1, 88 * p, 290 * p, 0.32, 'sawtooth', 0.13, 900, { pan: 0.2 }); // second rotor, right
    this.synthTone(t + 0.2, 44 * p, 90 * p, 0.3, 'square', 0.07, 300); // sub growl
    this.synthNoiseAt(t, 0.38, 0.15, 'bandpass', 950, { endFreq: 2100, q: 1.4, reverb: 0.12 }); // revving hiss
  }

  playBossLaser(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.03);
    this.synthTone(t, 920 * p, 180 * p, 0.55, 'sawtooth', 0.17, 4200, { reverb: 0.15 });
    this.synthTone(t, 460 * p, 120 * p, 0.55, 'square', 0.115, 2400);
    this.synthTone(t, 1840 * p, 300 * p, 0.18, 'triangle', 0.048); // high shimmer
    this.synthNoiseAt(t, 0.5, 0.17, 'bandpass', 1800, { endFreq: 420, q: 2.2 }); // beam hiss falling
  }

  playBossThrow(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.06);
    this.synthTone(t, 380 * p, 160 * p, 0.13, 'sawtooth', 0.115, 1600);
    this.synthNoiseAt(t, 0.11, 0.068, 'bandpass', 900 * p, { endFreq: 2400, q: 1.5, pan: this.rand(-0.15, 0.15) }); // grab-whoosh
  }

  playShockwave(): void {
    const t = this.now();
    if (!t) return;
    this.metalKick(t, 0.28);
    this.synthTone(t, 120, 32, 0.34, 'sawtooth', 0.18, 500, { reverb: 0.18 });
    this.synthNoiseAt(t, 0.28, 0.2, 'lowpass', 580, { endFreq: 140, reverb: 0.15 });
    this.synthNoiseAt(t + 0.02, 0.12, 0.085, 'bandpass', 1500, { endFreq: 300, q: 1.3 }); // debris crunch
    this.metalTom(t + 0.03, 90, 0.13, 0.28);
  }

  playExplosion(big = false): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, big ? 0.04 : 0.06);
    const pan = this.rand(-0.12, 0.12);
    // Crack transient -> body -> boom -> debris -> rumble tail.
    this.synthNoiseAt(t, 0.035, big ? 0.17 : 0.13, 'highpass', 2800 * p, { pan }); // crack
    this.synthNoiseAt(t, big ? 0.45 : 0.28, big ? 0.23 : 0.17, 'lowpass', big ? 820 * p : 680 * p, { endFreq: 120, pan }); // body
    this.metalKick(t, big ? 0.3 : 0.22);
    this.synthTone(t, (big ? 125 : 150) * p, 24, big ? 0.4 : 0.26, 'sawtooth', big ? 0.18 : 0.13, 600); // drop
    if (big) this.synthTone(t + 0.01, 70, 22, 0.6, 'sine', 0.15); // sub
    this.synthNoiseAt(t + 0.07, big ? 0.35 : 0.2, big ? 0.09 : 0.062, 'bandpass', 1700, { endFreq: 420, q: 1.4, pan: -pan }); // debris
    this.synthNoiseAt(t + 0.18, big ? 0.45 : 0.24, big ? 0.055 : 0.04, 'highpass', 3800, { endFreq: 1600, pan }); // falling shrapnel
    this.synthNoiseAt(t + 0.08, big ? 0.85 : 0.45, big ? 0.11 : 0.065, 'lowpass', 180, { reverb: big ? 0.25 : 0.12 }); // rumble tail
  }

  playTypeBlip(high = false): void {
    const t = this.now();
    if (!t) return;
    const v = this.rr('blip', 4);
    const p = this.vary(1, 0.035);
    const f = (high ? 540 : 320) * p * [1, 0.97, 1.04, 0.95][v];
    // Soft sine/triangle blip (no raw square) with a warm 2nd harmonic.
    this.synthTone(t, f, f * 0.9, 0.03, v % 2 === 0 ? 'triangle' : 'sine', 0.05, 2400);
    this.synthTone(t, f * 2, f * 1.8, 0.022, 'sine', 0.022, 4200);
    if (v === 3) this.synthNoiseAt(t, 0.01, 0.018, 'highpass', 5000); // tiny key click
  }

  playMenuClick(): void {
    const t = this.now();
    if (!t) return;
    const v = this.rr('click', 3);
    const p = this.vary(1, 0.05);
    // Rounded UI blip: filtered triangle body + glassy sine octave (no raw saw/square), soft air tick.
    const end = (v === 1 ? 700 : 660) * p;
    if (v === 2) {
      this.synthTone(t, 520 * p, 780 * p, 0.055, 'triangle', 0.07, 2400);
      this.synthTone(t, 1040 * p, 1560 * p, 0.042, 'sine', 0.032, 4200);
    } else {
      this.synthTone(t, 440 * p, end, 0.052, 'triangle', 0.075, 2400);
      this.synthTone(t, 880 * p, end * 2, 0.042, 'sine', 0.03, 4200);
    }
    this.synthNoiseAt(t, 0.012, 0.038, 'highpass', 4200 * p); // crisp UI tick
    if (v === 1) this.leadSfx(t + 0.035, 1175 * p, 0.07, 0.055, 'pluck', 0.06); // confirm chirp
  }

  playUnlockFanfare(): void {
    const t = this.now();
    if (!t) return;
    // bVII - bIII - IV - V - I in E minor: D - G - A - B - E, with a five-note bell/guitar lead on top.
    const beat = 0.13;
    const chords = [N.D2, N.G2, N.A2, N.B2, N.E3];
    const lead: Array<[number, number, number]> = [
      [0, N.D5, 0.11],
      [beat, N.G5, 0.11],
      [beat * 2, N.A5, 0.11],
      [beat * 3, N.B5, 0.16],
      [beat * 4, N.E5 * 2, 0.42],
    ];
    chords.forEach((root, i) => {
      const last = i === chords.length - 1;
      this.playPowerChord(t + i * beat, root, last ? 0.42 : 0.12, last ? 0.2 : 0.18);
    });
    for (const [off, freq, dur] of lead) {
      this.playMetalLead(t + off, freq, dur, 0.095);
      this.leadSfx(t + off, freq, dur, 0.11, 'brass'); // modern fanfare brass on top of the guitar
      this.leadSfx(t + off, freq * 2, dur * 0.7, 0.032, 'bell', 0.12);
    }
    this.metalKick(t, 0.22);
    this.metalKick(t + beat * 2, 0.22);
    this.metalKick(t + beat * 4, 0.28);
    this.metalSnare(t + beat * 3, 0.15);
    this.metalHat(t + beat * 4, true, 0.1);
  }

  playVictory(): void {
    const t = this.now();
    if (!t) return;
    // E-minor anthem: E - G - A - B - E with a singable lead hook, bell doubling and a tom fill into the final chord.
    const lead: Array<[number, number, number]> = [
      [0.0, N.E5, 0.16],
      [0.18, N.G5, 0.16],
      [0.36, N.A5, 0.16],
      [0.54, N.B5, 0.18],
      [0.74, N.E5 * 2, 0.5],
    ];
    this.playPowerChord(t, N.E2, 0.17, 0.2);
    this.playPowerChord(t + 0.18, N.G2, 0.17, 0.2);
    this.playPowerChord(t + 0.36, N.A2, 0.17, 0.2);
    this.playPowerChord(t + 0.54, N.B2, 0.2, 0.22);
    this.playPowerChord(t + 0.78, N.E3, 0.55, 0.24);
    for (const [off, freq, dur] of lead) {
      this.playMetalLead(t + off, freq, dur, 0.105);
      this.leadSfx(t + off, freq, dur, 0.12, 'brass'); // brass anthem line doubling the guitar
      this.leadSfx(t + off, freq, dur * 0.8, 0.036, 'bell', 0.12);
    }
    this.leadSfx(t + 0.78, N.B4, 0.55, 0.1, 'brass', -0.1); // sustained brass fifth under the final chord
    this.metalKick(t, 0.25);
    this.metalKick(t + 0.36, 0.25);
    this.metalKick(t + 0.78, 0.3);
    this.metalSnare(t + 0.54, 0.16);
    this.metalTom(t + 0.64, 150, 0.15, 0.15);
    this.metalTom(t + 0.72, 120, 0.17, 0.17);
    this.metalHat(t + 0.78, true, 0.12);
    this.leadSfx(t + 0.78, N.E5 * 2, 0.55, 0.06, 'bell'); // sparkle doubles the final note
  }


  // =====================================================================
  // WORLD 2 + WOW-FX SOUND EFFECTS (all pure Web Audio synthesis)
  // Keep these names and signatures — gameplay code already calls them.
  // =====================================================================

  /** Espresso flamethrower: short whoosh/roar, called every ~55 ms while firing. */
  playFlame(): void {
    const t = this.now();
    if (!t) return;
    // Cheap (max 3 voices) and quiet so ~18 overlapping calls per second fuse into one roaring cone.
    // The filter sweeps down over each burst so the cone reads as a fluttering puff, not static hiss.
    const j = Math.random();
    const p = 1 + (Math.random() - 0.5) * 0.1;
    this.synthNoiseAt(t, 0.062, 0.16 + j * 0.04, 'bandpass', (520 + j * 420) * p, { endFreq: (240 + j * 180) * p, q: 1.1 });
    this.synthTone(t, (118 + j * 24) * p, 62, 0.06, 'sawtooth', 0.06, 420);
    if (j > 0.72) this.synthNoiseAt(t, 0.026, 0.055, 'highpass', 3200); // random crackle
  }

  /** Bean railgun: charged crack + long zap. */
  playRailgun(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.03);
    this.synthNoiseAt(t, 0.055, 0.25, 'highpass', 3000 * p, { endFreq: 6500 }); // whip crack
    this.synthTone(t, 150 * p, 28, 0.4, 'sine', 0.23); // sub boom
    this.synthTone(t, 2600 * p, 130 * p, 0.42, 'sawtooth', 0.14, 5200); // falling zap
    this.synthTone(t, 760 * p, 90 * p, 0.36, 'square', 0.105, 2600); // body
    this.synthTone(t + 0.015, 2200 * p, 420 * p, 0.2, 'triangle', 0.05); // ring
    this.synthNoiseAt(t + 0.04, 0.34, 0.072, 'bandpass', 3600, { endFreq: 700, q: 2.5, reverb: 0.2 }); // sizzling tail
  }

  /** Mocha grenade launcher: hollow 'thoonk'. */
  playGrenadeLaunch(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.05);
    this.synthTone(t, 205 * p, 52 * p, 0.17, 'sine', 0.23); // hollow thoomp
    this.synthTone(t, 158 * p, 70 * p, 0.15, 'triangle', 0.15);
    this.synthNoiseAt(t, 0.09, 0.105, 'bandpass', 380 * p, { endFreq: 620, q: 1.2 }); // tube air
    this.synthTone(t, 330 * p, 240 * p, 0.045, 'square', 0.065, 1100); // shell clunk
    this.synthNoiseAt(t + 0.02, 0.05, 0.048, 'highpass', 2400 * p, { pan: this.rand(-0.1, 0.1) });
  }

  /** Slime / toxic mutant death: wet squelch. */
  playSlimeSplat(combo = 1): void {
    const t = this.now();
    if (!t) return;
    const boost = Math.min(Math.max(combo - 1, 0), 8) * 22;
    const v = this.rr('slime', 2);
    const p = this.vary(1, 0.05);
    this.synthTone(t, (330 + boost) * p, 62 * p, 0.17, 'sine', 0.14); // wet drop
    this.synthTone(t, (170 + boost * 0.5) * p, 54 * p, 0.13, 'triangle', 0.095);
    this.synthNoiseAt(t, 0.14, 0.115, 'bandpass', 720 * p, { endFreq: 380, q: 1.4 }); // squelch
    this.synthNoiseAt(t + 0.03, 0.09, 0.075, 'bandpass', (v === 0 ? 1650 : 1950) * p, {
      endFreq: 900,
      q: 1.2,
      pan: v === 0 ? -0.1 : 0.1,
    }); // goo
    this.synthTone(t + 0.06, (230 + boost) * p, (430 + boost) * p, 0.055, 'sine', 0.065); // bubble blip
    this.synthTone(t + 0.115, (180 + boost) * p, (320 + boost) * p, 0.045, 'sine', 0.048);
    if (combo >= 2) this.playMetalLead(t + 0.04, 400 + boost, 0.085, 0.07);
  }

  /** Sporeling death / spore cloud release: soft puff + hiss. */
  playSporeBurst(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.06);
    const pan = this.rand(-0.15, 0.15);
    this.synthTone(t, 150 * p, 52, 0.2, 'sine', 0.13); // soft thump
    this.synthNoiseAt(t, 0.24, 0.14, 'lowpass', 620 * p, { endFreq: 260, pan }); // puff
    this.synthNoiseAt(t + 0.02, 0.3, 0.07, 'bandpass', 2700 * p, { endFreq: 4200, q: 1.5, pan }); // hiss rising
    this.synthNoiseAt(t + 0.07, 0.16, 0.045, 'highpass', 5200 * p, { pan: -pan }); // spore sizzle
  }

  /** Lab trooper plasma rifle shot. */
  playPlasmaShot(): void {
    const t = this.now();
    if (!t) return;
    const v = this.rr('plasma', 2);
    const p = this.vary(1, 0.05);
    const pan = v === 0 ? -0.1 : 0.1;
    this.synthTone(t, 1500 * p, 230 * p, 0.12, 'square', 0.095, 3200, { pan }); // pew
    this.synthTone(t, 760 * p, 130 * p, 0.11, 'sawtooth', 0.085, 2000, { pan }); // body
    this.synthTone(t + 0.01, 2100 * p, 900 * p, 0.06, 'triangle', 0.047, undefined, { pan }); // energy tail
    this.synthNoiseAt(t, 0.05, 0.065, 'bandpass', 2500 * p, { endFreq: 1100, pan });
  }

  /** Vine lasher whip crack. */
  playVineWhip(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.06);
    const dir = this.rr('whip', 2) === 0 ? -0.18 : 0.18;
    this.synthNoiseAt(t, 0.055, 0.095, 'bandpass', 1300, { endFreq: 3000, q: 1.6, pan: dir }); // swish
    const hit = t + 0.05;
    this.synthNoiseAt(hit, 0.032, 0.22, 'highpass', 4300 * p, { pan: -dir }); // crack!
    this.synthTone(hit, 1900 * p, 480 * p, 0.055, 'sawtooth', 0.08, 5200, { pan: -dir });
    this.synthTone(hit, 165 * p, 58 * p, 0.09, 'triangle', 0.105); // thwack body
  }

  /** Lab alarm klaxon blip (ambient 'alarm' effect, boss warnings). */
  playAlarm(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.015);
    // Two-tone klaxon with a rounded filtered saw+triangle body instead of a raw square.
    for (const [off, lo, hi] of [[0, 610, 770], [0.18, 770, 610]] as Array<[number, number, number]>) {
      this.synthTone(t + off, lo * p, hi * p, 0.17, 'sawtooth', 0.042, 1600, { reverb: 0.08 }); // warmth
      this.synthTone(t + off, lo * p, hi * p, 0.17, 'triangle', 0.062, 3000, { reverb: 0.08 }); // body
      this.synthTone(t + off, lo * 2 * p, hi * 2 * p, 0.17, 'sawtooth', 0.022, 3400); // overtone edge
    }
  }

  /** Hydra roar (world 2 final boss phase changes / intro). */
  playHydraRoar(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.03);
    this.metalKick(t, 0.26);
    // Layered growl: chest, throat saw, sub rumble — left/right for a wide head.
    this.synthTone(t, 96 * p, 40, 1.05, 'sawtooth', 0.17, 680, { pan: -0.12, reverb: 0.25 });
    this.synthTone(t + 0.03, 134 * p, 54, 0.88, 'sawtooth', 0.12, 920, { pan: 0.12, reverb: 0.2 });
    this.synthTone(t, 62 * p, 36, 1.15, 'square', 0.1, 380);
    // Throat flutter: rasping shrieks sagging in pitch, bouncing side to side.
    this.synthTone(t + 0.08, 230 * p, 88, 0.24, 'sawtooth', 0.068, 1300, { pan: -0.18 });
    this.synthTone(t + 0.24, 205 * p, 76, 0.26, 'sawtooth', 0.062, 1200, { pan: 0.18 });
    this.synthTone(t + 0.42, 172 * p, 62, 0.3, 'sawtooth', 0.058, 1050, { pan: -0.1 });
    // Air / spit noise with a dying breath tail.
    this.synthNoiseAt(t, 0.95, 0.15, 'bandpass', 440, { endFreq: 180, q: 1.2, reverb: 0.22 });
    this.synthNoiseAt(t + 0.12, 0.55, 0.052, 'highpass', 1900, { endFreq: 900, pan: 0.15 });
    this.synthNoiseAt(t + 0.5, 0.5, 0.06, 'lowpass', 320, { endFreq: 120, reverb: 0.15 });
  }

  /** Deep cinematic impact: boss intro slam, level title card, huge explosions. */
  playBigImpact(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.03);
    this.metalKick(t, 0.3);
    this.synthTone(t, 125 * p, 24, 0.85, 'sine', 0.25, undefined, { reverb: 0.28 }); // sub drop
    this.synthTone(t, 92 * p, 30, 0.5, 'sawtooth', 0.155, 520, { reverb: 0.2 });
    this.synthTone(t, 290 * p, 58, 0.22, 'triangle', 0.125); // metal slam
    this.synthNoiseAt(t, 0.24, 0.125, 'lowpass', 2400, { endFreq: 500 }); // crunch transient
    this.synthNoiseAt(t + 0.02, 0.65, 0.2, 'lowpass', 460, { endFreq: 110, reverb: 0.25 }); // boom
    this.synthNoiseAt(t + 0.1, 0.9, 0.105, 'lowpass', 150, { endFreq: 70, reverb: 0.15 }); // rumble tail
    this.metalAnvil(t + 0.01, 0.045); // metallic ring for title-card hits
  }

  /** Rising whoosh for slow-motion / cinematic moments. */
  playWhoosh(): void {
    const t = this.now();
    if (!t) return;
    // Layers pan gradually left -> right so the sweep travels across the stereo field.
    this.synthTone(t, 80, 540, 0.34, 'sawtooth', 0.038, 900, { pan: -0.1 }); // rising wind pitch
    this.synthNoiseAt(t, 0.16, 0.095, 'bandpass', 520, { endFreq: 900, q: 1.2, pan: -0.18 });
    this.synthNoiseAt(t + 0.1, 0.16, 0.13, 'bandpass', 1150, { endFreq: 1900, q: 1.3, pan: -0.05 });
    this.synthNoiseAt(t + 0.2, 0.18, 0.17, 'bandpass', 2400, { endFreq: 3600, q: 1.3, pan: 0.1 });
    this.synthNoiseAt(t + 0.29, 0.12, 0.105, 'highpass', 4200, { endFreq: 6200, pan: 0.2 }); // airy peak
    this.synthTone(t + 0.36, 145, 46, 0.2, 'sine', 0.14); // soft landing thump
  }

  /** Thunder crack for 'lightning' ambient. */
  playThunder(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.08);
    const pan = this.rand(-0.15, 0.15);
    this.synthNoiseAt(t, 0.07, 0.22, 'highpass', 1900 * p, { pan }); // crack
    this.synthNoiseAt(t, 0.16, 0.185, 'lowpass', 5200, { endFreq: 1800, pan }); // flash snap
    this.synthNoiseAt(t + 0.012, 0.05, 0.09, 'bandpass', 3600 * p, { pan: -pan }); // secondary crackle
    this.synthTone(t, 82 * p, 26, 0.8, 'sine', 0.185); // sub
    this.synthNoiseAt(t + 0.05, 0.7, 0.155, 'lowpass', 190, { endFreq: 90, pan: pan * 0.6, reverb: 0.2 }); // rolling rumble 1
    this.synthNoiseAt(t + 0.3, 0.9, 0.115, 'lowpass', 140, { endFreq: 70, pan: -pan * 0.5, reverb: 0.25 }); // rolling rumble 2
    this.synthNoiseAt(t + 0.62, 1.05, 0.08, 'lowpass', 110, { endFreq: 60, reverb: 0.3 }); // far tail
  }

  /** Short glassy shatter (lab tanks, specimen jars, shields). */
  playShatter(): void {
    const t = this.now();
    if (!t) return;
    const p = this.vary(1, 0.06);
    const pan = this.rand(-0.15, 0.15);
    this.synthNoiseAt(t, 0.05, 0.125, 'highpass', 4800 * p, { pan: -pan * 0.5 }); // burst
    this.synthNoiseAt(t, 0.2, 0.085, 'highpass', 5600, { endFreq: 3800 }); // spray
    this.synthTone(t, 3400 * p, 1900 * p, 0.07, 'sawtooth', 0.038, 6200);
    // Glass shards: ringing pings falling in pitch, random pitches + alternating pan.
    this.synthTone(t + 0.01, this.rand(2400, 2900), this.rand(2100, 2500), 0.14, 'sine', 0.038, undefined, { pan });
    this.synthTone(t + 0.045, this.rand(3100, 3600), this.rand(2700, 3100), 0.12, 'sine', 0.034, undefined, { pan: -pan });
    this.synthTone(t + 0.085, this.rand(2200, 2700), this.rand(1800, 2200), 0.13, 'sine', 0.03, undefined, { pan });
    this.synthTone(t + 0.13, this.rand(3500, 4200), this.rand(3000, 3500), 0.1, 'triangle', 0.025, undefined, { pan: -pan });
    this.synthNoiseAt(t + 0.1, 0.18, 0.04, 'highpass', 6800, { endFreq: 5200 }); // tinkling tail
  }

  /** Combo-frenzy sting when a combo tier is reached (tier 1-3). */
  playComboSting(tier: 1 | 2 | 3): void {
    const t = this.now();
    if (!t) return;
    if (tier === 1) {
      this.playPowerChord(t, N.E3, 0.1, 0.15);
      this.playPowerChord(t + 0.085, N.B3, 0.14, 0.16);
      this.playMetalLead(t + 0.085, N.E5, 0.18, 0.1);
      this.leadSfx(t + 0.085, N.E5, 0.18, 0.1, 'brass', -0.06);
      this.leadSfx(t + 0.085, N.B5, 0.14, 0.045, 'bell', 0.12);
      this.metalHat(t + 0.085, false, 0.045);
    } else if (tier === 2) {
      this.playPowerChord(t, N.E3, 0.09, 0.16);
      this.playPowerChord(t + 0.075, N.G3, 0.09, 0.16);
      this.playPowerChord(t + 0.15, N.B3, 0.18, 0.18);
      this.playMetalLead(t + 0.15, N.B5, 0.22, 0.1);
      this.playMetalLead(t + 0.15, N.E5, 0.22, 0.075);
      this.leadSfx(t + 0.15, N.B5, 0.22, 0.105, 'brass', -0.06);
      this.leadSfx(t + 0.15, N.E5, 0.22, 0.075, 'brass', 0.08);
      this.leadSfx(t + 0.15, N.E5 * 2, 0.18, 0.045, 'bell', 0.12);
      this.metalSnare(t + 0.15, 0.12);
      this.metalHat(t + 0.15, true, 0.09);
    } else {
      this.metalKick(t, 0.25);
      this.playPowerChord(t, N.E3, 0.08, 0.16);
      this.playPowerChord(t + 0.07, N.G3, 0.08, 0.17);
      this.playPowerChord(t + 0.14, N.B3, 0.08, 0.18);
      this.playPowerChord(t + 0.21, N.D4, 0.08, 0.18);
      this.playPowerChord(t + 0.28, N.E4, 0.3, 0.2);
      this.playMetalLead(t + 0.28, N.B5, 0.32, 0.11);
      this.playMetalLead(t + 0.28, N.E5, 0.32, 0.085);
      this.leadSfx(t + 0.28, N.B5, 0.32, 0.12, 'brass', -0.06);
      this.leadSfx(t + 0.28, N.E5, 0.32, 0.085, 'brass', 0.08);
      this.leadSfx(t + 0.28, N.B5 * 2, 0.26, 0.045, 'bell', 0.12);
      this.metalKick(t + 0.28, 0.28);
      this.metalTom(t + 0.14, 165, 0.14, 0.14);
      this.metalTom(t + 0.21, 130, 0.15, 0.15);
      this.metalSnare(t + 0.28, 0.14);
      this.metalHat(t + 0.28, true, 0.12);
    }
  }

  // =====================================================================
  // LIVES / COLLECTIBLES SFX
  // =====================================================================

  /** Coffee bean pickup: short bright 'bling' (called often — keep it tiny and quiet). */
  playBean(): void {
    const t = this.now();
    if (!t) return;
    // Bright two-note pling: marimba pluck up a fourth (E5 -> A5 colour) answered by a bell sparkle.
    // Collecting a row cycles E-minor colours (unison / G / A) so it plays like a little scale. Max 4 voices.
    const bend = 1 + (Math.random() * 0.06 - 0.03);
    const v = this.rr('bean', 3);
    const f = 1046 * bend * [1, 1.122, 1.189][v];
    const pan = v === 1 ? -0.1 : v === 2 ? 0.1 : 0;
    this.leadSfx(t, f, 0.05, 0.095, 'pluck', pan); // first pling
    this.leadSfx(t + 0.042, f * 1.335, 0.06, 0.085, 'pluck', pan); // rising fourth answer
    this.leadSfx(t + 0.042, f * 1.335 * 2, 0.09, 0.03, 'bell', -pan); // glossy sparkle
    this.synthNoiseAt(t, 0.014, 0.022, 'highpass', 6200); // air tick
  }

  /** Golden Mug found: sparkling rising arpeggio (E-major) with a bell tail. */
  playMug(): void {
    const t = this.now();
    if (!t) return;
    // E-major arpeggio E5-Ab5-B5-E6-Ab6 bouncing left/right: marimba plucks + bells, guitar punch, bell tail.
    const notes = [N.E5, N.Ab5, N.B5, N.E5 * 2, N.Ab5 * 2];
    notes.forEach((freq, i) => {
      const at = t + i * 0.055;
      const pan = i % 2 === 0 ? -0.14 : 0.14;
      this.leadSfx(at, freq, 0.07, 0.11, 'pluck', pan);
      this.leadSfx(at, freq * 2, 0.13, 0.045, 'bell', pan);
    });
    this.playPowerChord(t + 0.2, N.E3, 0.2, 0.13);
    this.playMetalLead(t + 0.26, N.E5 * 2, 0.3, 0.09);
    this.metalHat(t + 0.26, true, 0.09);
    this.synthNoiseAt(t + 0.04, 0.26, 0.05, 'highpass', 5200, { endFreq: 7200 }); // shimmer
  }

  /** Extra life (1-UP item or 100 beans): triumphant heavy-metal lick. */
  playOneUp(): void {
    const t = this.now();
    if (!t) return;
    // Cheerful six-note brass + pluck motif in E major over rising power chords.
    this.playPowerChord(t, N.E2, 0.12, 0.19);
    this.playPowerChord(t + 0.12, N.B2, 0.12, 0.19);
    this.playPowerChord(t + 0.24, N.E3, 0.12, 0.2);
    this.playPowerChord(t + 0.36, N.Ab3, 0.12, 0.2);
    this.playPowerChord(t + 0.55, N.E3, 0.42, 0.22);
    const lead: Array<[number, number, number]> = [
      [0.0, N.E5, 0.115],
      [0.11, N.Ab5, 0.115],
      [0.22, N.B5, 0.115],
      [0.33, N.E5 * 2, 0.115],
      [0.44, N.B5, 0.115],
      [0.55, N.E5 * 2, 0.4],
    ];
    for (const [off, freq, dur] of lead) {
      this.leadSfx(t + off, freq, dur, 0.125, 'brass', off < 0.3 ? -0.08 : 0.08); // brass carries the tune
      this.leadSfx(t + off, freq, dur, 0.075, 'pluck', 0); // marimba bounce doubling
      this.leadSfx(t + off, freq * 2, dur * 0.85, 0.032, 'bell', off < 0.3 ? 0.12 : -0.12); // sparkle
    }
    this.playMetalLead(t + 0.55, N.E5 * 2, 0.38, 0.075); // guitar harmony under the last note
    this.metalKick(t, 0.24);
    this.metalKick(t + 0.24, 0.24);
    this.metalKick(t + 0.55, 0.3);
    this.metalSnare(t + 0.36, 0.16);
    this.metalTom(t + 0.47, 150, 0.14, 0.13);
    this.metalTom(t + 0.51, 120, 0.15, 0.14);
    this.metalHat(t + 0.55, true, 0.11);
  }

  /** Life lost: short descending doom chord (heavy, but shorter than game over). */
  playLifeLost(): void {
    const t = this.now();
    if (!t) return;
    // Falling E-minor power chords (E - D - C - B) with a descending lead line and sinking sub sweep.
    this.playPowerChord(t, N.E3, 0.2, 0.2);
    this.playPowerChord(t + 0.16, N.D3, 0.2, 0.2);
    this.playPowerChord(t + 0.32, N.C3, 0.24, 0.21);
    this.playPowerChord(t + 0.54, N.B2, 0.46, 0.22, true);
    this.playMetalLead(t, N.E4, 0.18, 0.09);
    this.playMetalLead(t + 0.16, N.D4, 0.18, 0.09);
    this.playMetalLead(t + 0.32, N.C4, 0.22, 0.095);
    this.playMetalLead(t + 0.54, N.B3, 0.46, 0.1);
    this.synthTone(t, 330, 55, 0.95, 'sawtooth', 0.165, 620, { reverb: 0.15 });
    this.synthTone(t + 0.02, 165, 41, 0.95, 'square', 0.095, 420);
    this.metalKick(t, 0.26);
    this.metalTom(t + 0.32, 140, 0.22, 0.26);
    this.metalTom(t + 0.54, 110, 0.24, 0.34);
    this.metalSnare(t + 0.54, 0.14);
    this.synthNoiseAt(t + 0.5, 0.42, 0.135, 'lowpass', 520, { endFreq: 180, reverb: 0.2 });
  }

  /** Game over: heavy slow doom sting (long, dark, final). */
  playGameOver(): void {
    const t = this.now();
    if (!t) return;
    // Slow three-chord doom cadence: Dm -> C -> low Bb (the first two palm-muted for a chugging death march).
    this.playPowerChord(t, N.D2, 0.46, 0.24);
    this.playPowerChord(t + 0.46, N.C2, 0.46, 0.24);
    this.playPowerChord(t + 0.92, N.Bb1, 1.6, 0.28);
    this.playPowerChord(t + 0.92, N.Bb2 * 0.5, 1.6, 0.12);
    // Deep doom pad + sub drop underneath the final chord.
    this.padVoice(t + 0.92, N.Bb1, 1.6, 0.15, 'doom');
    this.synthTone(t, 110, 28, 2.4, 'sawtooth', 0.17, 320, { reverb: 0.22 });
    // Slow, crushing drums.
    this.metalKick(t, 0.3);
    this.metalKick(t + 0.46, 0.3);
    this.metalKick(t + 0.92, 0.34);
    this.metalTom(t + 0.6, 120, 0.22, 0.3);
    this.metalTom(t + 1.1, 96, 0.26, 0.36);
    this.metalSnare(t + 1.24, 0.18);
    this.metalHat(t + 1.24, true, 0.12);
    // Descending lead wail + funeral bell toll on the final chord.
    const wail: Array<[number, number, number]> = [
      [0.0, N.D4, 0.4],
      [0.46, N.C4, 0.4],
      [0.92, N.Bb3, 1.4],
    ];
    for (const [off, freq, dur] of wail) this.playMetalLead(t + off, freq, dur, 0.1);
    this.leadSfx(t + 0.92, N.Bb3, 1.5, 0.05, 'bell');
    this.metalAnvil(t + 0.92, 0.04);
    this.synthNoiseAt(t + 0.92, 1.5, 0.115, 'lowpass', 400, { endFreq: 120, reverb: 0.25 });
  }

  // ---------------------------------------------------------------------------------------------
  // MUSIC (v2 song engine, constant locked BPM per track)
  // ---------------------------------------------------------------------------------------------
  playMusic(track: MusicTrack): void {
    if (this.currentTrack === track && this.music?.playing) return;
    this.currentTrack = track;
    if (track === 'none') {
      this.music?.stop();
      return;
    }
    if (this.musicMuted) return;
    if (!this.ensureContext() || !this.music) return;
    const def = SONGS[track] ?? SONGS.map;
    this.music.start(def);
  }

  stopMusic(): void {
    this.music?.stop();
    this.currentTrack = 'none';
  }
}

export const SoundEngine = new SoundEngineImpl();

if (import.meta.env.DEV) {
  void import('./devMusic').then((m) =>
    m.installDevMusicTools(
      (name) => {
        SoundEngine.unlock();
        SoundEngine.playMusic(name as MusicTrack);
      },
      () => SoundEngine.stopMusic(),
    ),
  );
}