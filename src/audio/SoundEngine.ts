import { SaveManager } from '../systems/SaveManager';
import { Synth } from './Synth';
import { MusicPlayer } from './MusicPlayer';
import { SONGS } from './music/songs';
import { validateSong } from './music/notation';
import type { PadKind } from './music/types';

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

  private playPowerChord(time: number, rootFreq: number, dur: number, vol = 0.14, palmMuted = false): void {
    this.s.powerChord(time, rootFreq, dur, vol, palmMuted, 'sfx');
  }

  private playMetalLead(time: number, freq: number, dur: number, vol = 0.1): void {
    this.s.lead(time, freq, dur, vol, 'guitar', 0, 'sfx');
  }

  private synthTone(time: number, freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number, filterHz?: number): void {
    this.s.tone(time, freq, endFreq, dur, type, vol, { filter: filterHz, bus: 'sfx' });
  }

  private synthNoiseAt(time: number, dur: number, vol: number, filterType: BiquadFilterType = 'lowpass', freq = 1600): void {
    this.s.noise(time, dur, vol, filterType, freq, { bus: 'sfx' });
  }

  private metalKick(time: number, vol = 0.24): void {
    this.s.kick(time, vol, 'sfx');
  }

  private metalSnare(time: number, vol = 0.17): void {
    this.s.snare(time, vol, 'sfx');
  }

  private metalHat(time: number, crash = false, vol = 0.055): void {
    this.s.hat(time, crash ? 'crash' : 'closed', crash ? vol : vol, 'sfx');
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
      this.synthTone(t, 440, 110, 0.085, 'sawtooth', 0.13);
      this.synthNoiseAt(t, 0.06, 0.12, 'lowpass', 2200);
    } else if (weapon === 'spread') {
      this.metalKick(t, 0.22);
      this.synthTone(t, 240, 52, 0.18, 'sawtooth', 0.18);
      this.synthNoiseAt(t, 0.17, 0.22, 'lowpass', 1500);
    } else if (weapon === 'rapid') {
      this.synthTone(t, 620, 180, 0.055, 'sawtooth', 0.11);
      this.synthNoiseAt(t, 0.04, 0.09, 'bandpass', 2000);
    } else if (weapon === 'flame') {
      this.playFlame();
    } else if (weapon === 'rail') {
      this.playRailgun();
    } else if (weapon === 'grenade') {
      this.playGrenadeLaunch();
    } else {
      this.playMetalLead(t, 880, 0.18, 0.13);
      this.synthTone(t, 1280, 320, 0.18, 'sawtooth', 0.14);
      this.synthNoiseAt(t, 0.11, 0.11, 'highpass', 2600);
    }
  }

  playJump(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 190, 480, 0.1, 'sawtooth', 0.08, 1800);
  }

  playLand(): void {
    const t = this.now();
    if (!t) return;
    this.synthNoiseAt(t, 0.05, 0.08, 'lowpass', 480);
  }

  playHit(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 210, 85, 0.055, 'sawtooth', 0.11);
    this.synthNoiseAt(t, 0.045, 0.1, 'lowpass', 1700);
  }

  playZombieSplat(combo = 1): void {
    const t = this.now();
    if (!t) return;
    const pitchBoost = Math.min(combo - 1, 8) * 28;
    this.synthTone(t, 260, 48, 0.19, 'sawtooth', 0.16);
    this.synthNoiseAt(t, 0.17, 0.19, 'lowpass', 900);
    this.synthNoiseAt(t + 0.02, 0.09, 0.12, 'bandpass', 2200);
    if (combo >= 2) {
      this.playMetalLead(t + 0.03, 440 + pitchBoost, 0.1, 0.085);
    }
  }

  playSpit(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 210, 480, 0.09, 'sawtooth', 0.1, 1400);
    this.synthNoiseAt(t + 0.03, 0.07, 0.08, 'bandpass', 1200);
  }

  playPlayerHurt(): void {
    const t = this.now();
    if (!t) return;
    this.metalKick(t, 0.24);
    this.synthTone(t, 220, 58, 0.25, 'sawtooth', 0.18);
    this.synthNoiseAt(t, 0.18, 0.17, 'lowpass', 780);
  }

  playPickup(isWeapon = false): void {
    const t = this.now();
    if (!t) return;
    if (isWeapon) {
      this.playPowerChord(t, N.E3, 0.11, 0.16);
      this.playPowerChord(t + 0.09, N.G3, 0.11, 0.16);
      this.playPowerChord(t + 0.18, N.A3, 0.18, 0.18);
    } else {
      this.synthTone(t, 440, 660, 0.09, 'triangle', 0.12);
      this.synthTone(t + 0.08, 660, 880, 0.14, 'triangle', 0.12);
    }
  }

  playCheckpoint(): void {
    const t = this.now();
    if (!t) return;
    this.playPowerChord(t, N.E3, 0.1, 0.14);
    this.playPowerChord(t + 0.1, N.B3, 0.14, 0.15);
    this.playMetalLead(t + 0.2, N.E5, 0.22, 0.11);
  }

  playBossRev(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 62, 230, 0.36, 'sawtooth', 0.18);
    this.synthTone(t + 0.1, 88, 290, 0.32, 'sawtooth', 0.14);
    this.synthNoiseAt(t, 0.38, 0.16, 'bandpass', 950);
  }

  playBossLaser(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 920, 180, 0.55, 'sawtooth', 0.18);
    this.synthTone(t, 460, 120, 0.55, 'square', 0.12);
    this.synthNoiseAt(t, 0.5, 0.18, 'bandpass', 1800);
  }

  playBossThrow(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 380, 160, 0.13, 'sawtooth', 0.12, 1600);
  }

  playShockwave(): void {
    const t = this.now();
    if (!t) return;
    this.metalKick(t, 0.28);
    this.synthTone(t, 120, 32, 0.34, 'sawtooth', 0.19);
    this.synthNoiseAt(t, 0.28, 0.22, 'lowpass', 580);
  }

  playExplosion(big = false): void {
    const t = this.now();
    if (!t) return;
    this.metalKick(t, big ? 0.3 : 0.22);
    this.synthNoiseAt(t, big ? 0.45 : 0.28, big ? 0.26 : 0.19, 'lowpass', big ? 820 : 680);
    this.synthTone(t, big ? 125 : 150, 24, big ? 0.4 : 0.26, 'sawtooth', big ? 0.2 : 0.15);
  }

  playTypeBlip(high = false): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, high ? 540 : 320, high ? 480 : 280, 0.028, 'sawtooth', 0.04, 1800);
  }

  playMenuClick(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 440, 660, 0.055, 'sawtooth', 0.08, 2200);
  }

  playUnlockFanfare(): void {
    const t = this.now();
    if (!t) return;
    this.playPowerChord(t, N.D2, 0.14, 0.18);
    this.playPowerChord(t + 0.14, N.G2, 0.14, 0.18);
    this.playPowerChord(t + 0.28, N.A2, 0.28, 0.2);
    this.playMetalLead(t + 0.28, N.D5, 0.3, 0.12);
  }

  playVictory(): void {
    const t = this.now();
    if (!t) return;
    this.playPowerChord(t, N.E2, 0.18, 0.2);
    this.playPowerChord(t + 0.18, N.G2, 0.18, 0.2);
    this.playPowerChord(t + 0.36, N.A2, 0.18, 0.2);
    this.playPowerChord(t + 0.54, N.B2, 0.22, 0.22);
    this.playPowerChord(t + 0.78, N.E3, 0.55, 0.24);
    this.metalKick(t, 0.25);
    this.metalKick(t + 0.36, 0.25);
    this.metalKick(t + 0.78, 0.3);
    this.metalHat(t + 0.78, true, 0.12);
    this.playMetalLead(t + 0.78, N.E5, 0.55, 0.14);
  }


  // =====================================================================
  // WORLD 2 + WOW-FX SOUND EFFECTS (all pure Web Audio synthesis)
  // Keep these names and signatures — gameplay code already calls them.
  // =====================================================================

  /** Espresso flamethrower: short whoosh/roar, called every ~55 ms while firing. */
  playFlame(): void {
    const t = this.now();
    if (!t) return;
    // Short, cheap and quiet so ~18 overlapping calls per second fuse into one roaring cone without clipping.
    const j = Math.random();
    this.synthNoiseAt(t, 0.062, 0.17 + j * 0.04, 'bandpass', 520 + j * 420);
    this.synthTone(t, 118 + j * 24, 62, 0.06, 'sawtooth', 0.065, 420);
    if (j > 0.72) this.synthNoiseAt(t, 0.028, 0.06, 'highpass', 3200); // random crackle
  }

  /** Bean railgun: charged crack + long zap. */
  playRailgun(): void {
    const t = this.now();
    if (!t) return;
    this.synthNoiseAt(t, 0.055, 0.26, 'highpass', 3000); // whip crack
    this.synthTone(t, 150, 28, 0.4, 'sine', 0.24); // sub boom
    this.synthTone(t, 2600, 130, 0.42, 'sawtooth', 0.15, 5200); // falling zap
    this.synthTone(t, 760, 90, 0.36, 'square', 0.11, 2600); // body
    this.synthTone(t + 0.015, 2200, 420, 0.2, 'triangle', 0.055); // ring
  }

  /** Mocha grenade launcher: hollow 'thoonk'. */
  playGrenadeLaunch(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 205, 52, 0.17, 'sine', 0.24); // hollow thoomp
    this.synthTone(t, 158, 70, 0.15, 'triangle', 0.16);
    this.synthNoiseAt(t, 0.09, 0.11, 'bandpass', 380);
    this.synthTone(t, 330, 240, 0.045, 'square', 0.07, 1100); // shell clunk
    this.synthNoiseAt(t + 0.02, 0.05, 0.05, 'highpass', 2400);
  }

  /** Slime / toxic mutant death: wet squelch. */
  playSlimeSplat(combo = 1): void {
    const t = this.now();
    if (!t) return;
    const boost = Math.min(Math.max(combo - 1, 0), 8) * 22;
    this.synthTone(t, 330 + boost, 62, 0.17, 'sine', 0.15); // wet drop
    this.synthTone(t, 170 + boost * 0.5, 54, 0.13, 'triangle', 0.1);
    this.synthNoiseAt(t, 0.14, 0.12, 'bandpass', 720); // squelch
    this.synthNoiseAt(t + 0.03, 0.09, 0.08, 'bandpass', 1650); // goo
    this.synthTone(t + 0.06, 230 + boost, 430 + boost, 0.055, 'sine', 0.07); // bubble blip
    this.synthTone(t + 0.115, 180 + boost, 320 + boost, 0.045, 'sine', 0.05);
    if (combo >= 2) this.playMetalLead(t + 0.04, 400 + boost, 0.085, 0.07);
  }

  /** Sporeling death / spore cloud release: soft puff + hiss. */
  playSporeBurst(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 150, 52, 0.2, 'sine', 0.14); // soft thump
    this.synthNoiseAt(t, 0.24, 0.15, 'lowpass', 620); // puff
    this.synthNoiseAt(t + 0.02, 0.3, 0.075, 'bandpass', 2700); // hiss
    this.synthNoiseAt(t + 0.07, 0.16, 0.05, 'highpass', 5200); // spore sizzle
  }

  /** Lab trooper plasma rifle shot. */
  playPlasmaShot(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 1500, 230, 0.12, 'square', 0.1, 3200); // pew
    this.synthTone(t, 760, 130, 0.11, 'sawtooth', 0.09, 2000); // body
    this.synthTone(t + 0.01, 2100, 900, 0.06, 'triangle', 0.05); // energy tail
    this.synthNoiseAt(t, 0.05, 0.07, 'bandpass', 2500);
  }

  /** Vine lasher whip crack. */
  playVineWhip(): void {
    const t = this.now();
    if (!t) return;
    this.synthNoiseAt(t, 0.055, 0.1, 'bandpass', 1500); // swish
    const hit = t + 0.05;
    this.synthNoiseAt(hit, 0.032, 0.23, 'highpass', 4300); // crack!
    this.synthTone(hit, 1900, 480, 0.055, 'sawtooth', 0.085, 5200);
    this.synthTone(hit, 165, 58, 0.09, 'triangle', 0.11); // thwack body
  }

  /** Lab alarm klaxon blip (ambient 'alarm' effect, boss warnings). */
  playAlarm(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 610, 770, 0.17, 'square', 0.075, 2100); // hi-klaxon
    this.synthTone(t + 0.18, 770, 610, 0.17, 'square', 0.075, 2100); // lo-klaxon
    this.synthTone(t, 1520, 1930, 0.17, 'sawtooth', 0.028, 3600); // overtone edge
    this.synthTone(t + 0.18, 1930, 1520, 0.17, 'sawtooth', 0.028, 3600);
  }

  /** Hydra roar (world 2 final boss phase changes / intro). */
  playHydraRoar(): void {
    const t = this.now();
    if (!t) return;
    this.metalKick(t, 0.26);
    // Layered growl: chest, throat saw, sub rumble
    this.synthTone(t, 96, 40, 1.05, 'sawtooth', 0.18, 680);
    this.synthTone(t + 0.03, 134, 54, 0.88, 'sawtooth', 0.125, 920);
    this.synthTone(t, 62, 36, 1.15, 'square', 0.1, 380);
    // Throat flutter: rasping shrieks sagging in pitch
    this.synthTone(t + 0.08, 230, 88, 0.24, 'sawtooth', 0.07, 1300);
    this.synthTone(t + 0.24, 205, 76, 0.26, 'sawtooth', 0.065, 1200);
    this.synthTone(t + 0.42, 172, 62, 0.3, 'sawtooth', 0.06, 1050);
    // Air / spit noise
    this.synthNoiseAt(t, 0.95, 0.16, 'bandpass', 440);
    this.synthNoiseAt(t + 0.12, 0.55, 0.055, 'highpass', 1900);
  }

  /** Deep cinematic impact: boss intro slam, level title card, huge explosions. */
  playBigImpact(): void {
    const t = this.now();
    if (!t) return;
    this.metalKick(t, 0.3);
    this.synthTone(t, 125, 24, 0.85, 'sine', 0.26); // sub drop
    this.synthTone(t, 92, 30, 0.5, 'sawtooth', 0.16, 520);
    this.synthTone(t, 290, 58, 0.22, 'triangle', 0.13); // metal slam
    this.synthNoiseAt(t, 0.24, 0.13, 'lowpass', 2400); // crunch transient
    this.synthNoiseAt(t, 0.65, 0.21, 'lowpass', 460); // boom
    this.synthNoiseAt(t + 0.1, 0.9, 0.11, 'lowpass', 150); // rumble tail
  }

  /** Rising whoosh for slow-motion / cinematic moments. */
  playWhoosh(): void {
    const t = this.now();
    if (!t) return;
    this.synthTone(t, 80, 540, 0.34, 'sawtooth', 0.04, 900); // rising wind pitch
    this.synthNoiseAt(t, 0.16, 0.1, 'bandpass', 520);
    this.synthNoiseAt(t + 0.1, 0.16, 0.14, 'bandpass', 1150);
    this.synthNoiseAt(t + 0.2, 0.18, 0.18, 'bandpass', 2400);
    this.synthNoiseAt(t + 0.29, 0.12, 0.11, 'highpass', 4200); // airy peak
    this.synthTone(t + 0.36, 145, 46, 0.2, 'sine', 0.15); // soft landing thump
  }

  /** Thunder crack for 'lightning' ambient. */
  playThunder(): void {
    const t = this.now();
    if (!t) return;
    this.synthNoiseAt(t, 0.07, 0.24, 'highpass', 1900); // crack
    this.synthNoiseAt(t, 0.16, 0.2, 'lowpass', 5200); // flash snap
    this.synthTone(t, 82, 26, 0.8, 'sine', 0.19); // sub
    this.synthNoiseAt(t + 0.05, 0.7, 0.16, 'lowpass', 190); // rolling rumble 1
    this.synthNoiseAt(t + 0.3, 0.9, 0.12, 'lowpass', 140); // rolling rumble 2
    this.synthNoiseAt(t + 0.62, 1.05, 0.085, 'lowpass', 110); // far tail
  }

  /** Short glassy shatter (lab tanks, specimen jars, shields). */
  playShatter(): void {
    const t = this.now();
    if (!t) return;
    this.synthNoiseAt(t, 0.05, 0.13, 'highpass', 4800); // burst
    this.synthNoiseAt(t, 0.2, 0.09, 'highpass', 5600); // spray
    this.synthTone(t, 3400, 1900, 0.07, 'sawtooth', 0.04, 6200);
    // Glass shards: ringing pings falling in pitch
    this.synthTone(t + 0.01, 2650, 2350, 0.14, 'sine', 0.04);
    this.synthTone(t + 0.045, 3350, 2900, 0.12, 'sine', 0.036);
    this.synthTone(t + 0.085, 2380, 2050, 0.13, 'sine', 0.032);
    this.synthTone(t + 0.13, 3900, 3300, 0.1, 'triangle', 0.026);
    this.synthNoiseAt(t + 0.1, 0.18, 0.045, 'highpass', 6800); // tinkling tail
  }

  /** Combo-frenzy sting when a combo tier is reached (tier 1-3). */
  playComboSting(tier: 1 | 2 | 3): void {
    const t = this.now();
    if (!t) return;
    if (tier === 1) {
      this.playPowerChord(t, N.E3, 0.1, 0.15);
      this.playPowerChord(t + 0.085, N.B3, 0.14, 0.16);
      this.playMetalLead(t + 0.085, N.E5, 0.18, 0.1);
    } else if (tier === 2) {
      this.playPowerChord(t, N.E3, 0.09, 0.16);
      this.playPowerChord(t + 0.075, N.G3, 0.09, 0.16);
      this.playPowerChord(t + 0.15, N.B3, 0.18, 0.18);
      this.playMetalLead(t + 0.15, N.B5, 0.22, 0.1);
      this.playMetalLead(t + 0.15, N.E5, 0.22, 0.075);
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
      this.metalKick(t + 0.28, 0.28);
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
    // Tiny coin-like ping: quick triangle blip up + a breath of high sine shimmer.
    const bend = 1 + (Math.random() * 0.06 - 0.03); // slight random detune so spammed rows feel musical
    this.synthTone(t, 1046 * bend, 1396 * bend, 0.045, 'triangle', 0.085);
    this.synthTone(t + 0.012, 1568 * bend, 2093 * bend, 0.055, 'sine', 0.045);
    this.synthNoiseAt(t, 0.018, 0.03, 'highpass', 6200);
  }

  /** Golden Mug found: sparkling rising arpeggio (E-major) with a bell tail. */
  playMug(): void {
    const t = this.now();
    if (!t) return;
    const notes = [N.E5, N.Ab5, N.B5, N.E5 * 2, N.Ab5 * 2];
    notes.forEach((freq, i) => {
      const at = t + i * 0.065;
      this.synthTone(at, freq, freq, 0.16, 'triangle', 0.12);
      this.synthTone(at, freq * 2, freq * 2, 0.09, 'sine', 0.05);
    });
    // Shimmering sparkle tail + gold power-chord punch underneath.
    this.playPowerChord(t + 0.2, N.E3, 0.2, 0.13);
    this.playMetalLead(t + 0.26, N.E5 * 2, 0.3, 0.09);
    this.metalHat(t + 0.26, true, 0.09);
    this.synthNoiseAt(t + 0.04, 0.26, 0.05, 'highpass', 5200);
  }

  /** Extra life (1-UP item or 100 beans): triumphant heavy-metal lick. */
  playOneUp(): void {
    const t = this.now();
    if (!t) return;
    // Rising E-major fanfare on the distorted guitar + lead melody on top.
    this.playPowerChord(t, N.E2, 0.13, 0.19);
    this.playPowerChord(t + 0.12, N.B2, 0.13, 0.19);
    this.playPowerChord(t + 0.24, N.E3, 0.13, 0.2);
    this.playPowerChord(t + 0.36, N.Ab3, 0.13, 0.2);
    this.playPowerChord(t + 0.5, N.B3, 0.42, 0.22);
    const lead: Array<[number, number, number]> = [
      [0.0, N.E5, 0.11],
      [0.12, N.Ab5, 0.11],
      [0.24, N.B5, 0.11],
      [0.36, N.E5 * 2, 0.14],
      [0.5, N.B5 * 1.5, 0.38],
    ];
    for (const [off, freq, dur] of lead) this.playMetalLead(t + off, freq, dur, 0.12);
    this.metalKick(t, 0.24);
    this.metalKick(t + 0.24, 0.24);
    this.metalKick(t + 0.5, 0.3);
    this.metalSnare(t + 0.36, 0.16);
    this.metalHat(t + 0.5, true, 0.11);
  }

  /** Life lost: short descending doom chord (heavy, but shorter than game over). */
  playLifeLost(): void {
    const t = this.now();
    if (!t) return;
    // Falling detuned power chords + sinking sub sweep.
    this.playPowerChord(t, N.E3, 0.2, 0.2);
    this.playPowerChord(t + 0.16, N.D3, 0.2, 0.2);
    this.playPowerChord(t + 0.32, N.C3, 0.24, 0.21);
    this.playPowerChord(t + 0.54, N.B2, 0.46, 0.22, true);
    this.synthTone(t, 330, 55, 0.95, 'sawtooth', 0.17, 620);
    this.synthTone(t + 0.02, 165, 41, 0.95, 'square', 0.1, 420);
    this.metalKick(t, 0.26);
    this.metalTom(t + 0.32, 140, 0.22, 0.26);
    this.metalTom(t + 0.54, 110, 0.24, 0.34);
    this.synthNoiseAt(t + 0.5, 0.42, 0.14, 'lowpass', 520);
  }

  /** Game over: heavy slow doom sting (long, dark, final). */
  playGameOver(): void {
    const t = this.now();
    if (!t) return;
    // Slow three-chord doom cadence: Dm -> C -> low Bb (distorted, palm-muted feel on the first two).
    this.playPowerChord(t, N.D2, 0.46, 0.24);
    this.playPowerChord(t + 0.46, N.C2, 0.46, 0.24);
    this.playPowerChord(t + 0.92, N.Bb1, 1.6, 0.28);
    this.playPowerChord(t + 0.92, N.Bb2 * 0.5, 1.6, 0.12);
    // Deep doom pad + sub drop underneath the final chord.
    this.padVoice(t + 0.92, N.Bb1, 1.6, 0.16, 'doom');
    this.synthTone(t, 110, 28, 2.4, 'sawtooth', 0.18, 320);
    // Slow, crushing drums.
    this.metalKick(t, 0.3);
    this.metalKick(t + 0.46, 0.3);
    this.metalKick(t + 0.92, 0.34);
    this.metalTom(t + 0.6, 120, 0.22, 0.3);
    this.metalTom(t + 1.1, 96, 0.26, 0.36);
    this.metalSnare(t + 1.24, 0.18);
    this.metalHat(t + 1.24, true, 0.12);
    // Descending lead wail on top.
    const wail: Array<[number, number, number]> = [
      [0.0, N.D4, 0.4],
      [0.46, N.C4, 0.4],
      [0.92, N.Bb3, 1.4],
    ];
    for (const [off, freq, dur] of wail) this.playMetalLead(t + off, freq, dur, 0.1);
    this.synthNoiseAt(t + 0.92, 1.5, 0.12, 'lowpass', 400);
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
