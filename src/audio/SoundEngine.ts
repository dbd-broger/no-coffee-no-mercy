import { SaveManager } from '../systems/SaveManager';

export type MusicTrack =
  | 'none'
  | 'map'
  | 'lvl1'
  | 'lvl2'
  | 'lvl3'
  | 'lvl4'
  | 'lvl5'
  | 'boss'
  // World 2: VitaBean Plantation (placeholder songs below until the audio agent composes them)
  | 'map2'
  | 'lvl7'
  | 'lvl8'
  | 'lvl9'
  | 'lvl10'
  | 'lvl11'
  | 'boss2';

const N: Record<string, number> = {
  C1: 32.7, Cs1: 34.65, D1: 36.71, Eb1: 38.89, E1: 41.2, F1: 43.65, Fs1: 46.25, G1: 49.0, Ab1: 51.91, A1: 55.0, Bb1: 58.27, B1: 61.74,
  C2: 65.41, Cs2: 69.3, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.5, G2: 98.0, Ab2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
};

function makeDistortionCurve(amount = 95): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

// Long multi-section song definition:
// Each song has 16 bars (256 sixteenth-notes = ~27-33 seconds of evolving Verse -> Chorus -> Solo -> Breakdown!)
interface SongSpec {
  bpm: number; // LOCKED constant BPM — NEVER speeds up on combo!
  // 16 bar root chords (4 sections x 4 bars: Verse A, Verse B, Chorus, Solo/Breakdown)
  roots: number[];
  // 16-step rhythm patterns per section (0=rest, 1=palm-mute chug, 2=open power chord, 3=accent fifth/flat2)
  rhythmSections: number[][];
  // Scale notes for lead guitar melodies (64-step melodies per section!)
  leadScale: number[];
  // Lead melody index patterns (32 steps each for Verse, Chorus, Solo, Breakdown; -1 = rest)
  leadSections: number[][];
  // Drum groove style
  drumStyle: 'doom' | 'thrash' | 'biker' | 'industrial' | 'groove' | 'melodeath' | 'boss';
}

const SONGS: Partial<Record<Exclude<MusicTrack, 'none'>, SongSpec>> = {
  // === OVERWORLD MAP: Moody Heavy Rock / Doom Intermission (~32s loop) ===
  map: {
    bpm: 112,
    roots: [
      N.E2, N.E2, N.G2, N.A2,
      N.E2, N.E2, N.C2, N.B1,
      N.A1, N.C2, N.D2, N.E2,
      N.C2, N.D2, N.B1, N.E2,
    ],
    rhythmSections: [
      [2, 0, 1, 1, 0, 0, 1, 0, 2, 0, 1, 1, 0, 0, 3, 0],
      [2, 0, 1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 0],
      [2, 0, 0, 0, 2, 0, 1, 1, 2, 0, 0, 0, 3, 0, 2, 0],
      [2, 1, 1, 0, 2, 1, 1, 0, 3, 0, 2, 0, 1, 1, 2, 0],
    ],
    leadScale: [N.E4, N.G4, N.A4, N.B4, N.D5, N.E5, N.Fs4, N.C5],
    leadSections: [
      [0, -1, 1, -1, 3, -1, -1, -1, 2, -1, 1, -1, 0, -1, -1, -1, 3, -1, 4, -1, 5, -1, -1, -1, 4, -1, 3, -1, 2, -1, -1, -1],
      [5, -1, 4, -1, 3, -1, 2, -1, 1, -1, 3, -1, 0, -1, -1, -1, 7, -1, 4, -1, 3, -1, 6, -1, 3, -1, -1, -1, 0, -1, -1, -1],
      [2, -1, 3, -1, 5, -1, 4, -1, 3, -1, 2, -1, 1, -1, 0, -1, 7, -1, 5, -1, 4, -1, 3, -1, 5, -1, -1, -1, 3, -1, -1, -1],
      [0, -1, -1, -1, 1, -1, 3, -1, 4, -1, 3, -1, 1, -1, 6, -1, 0, -1, 3, -1, 5, -1, -1, -1, 3, -1, 1, -1, 0, -1, -1, -1],
    ],
    drumStyle: 'doom',
  },

  // === LEVEL 1 (SUBURBS): Classic E-Minor Thrash Metal (138 BPM, ~28s loop) ===
  lvl1: {
    bpm: 138,
    roots: [
      N.E2, N.E2, N.G2, N.A2,
      N.E2, N.F2, N.G2, N.B1,
      N.C2, N.D2, N.E2, N.G2,
      N.E2, N.G2, N.F2, N.B1,
    ],
    rhythmSections: [
      [1, 1, 2, 0, 1, 1, 2, 0, 1, 1, 3, 0, 2, 0, 1, 1],
      [1, 1, 1, 2, 0, 1, 1, 2, 1, 1, 1, 3, 0, 2, 0, 0],
      [2, 0, 2, 0, 1, 1, 2, 0, 2, 0, 3, 0, 2, 0, 2, 0],
      [1, 1, 1, 1, 2, 0, 1, 1, 3, 0, 1, 1, 2, 0, 3, 0],
    ],
    leadScale: [N.E4, N.F4, N.G4, N.A4, N.Bb4, N.B4, N.D5, N.E5],
    leadSections: [
      [0, -1, 2, -1, 3, -1, 4, 3, 2, -1, 0, 2, 3, -1, 2, -1, 0, -1, 2, -1, 5, -1, 6, 5, 3, -1, 2, 1, 0, -1, -1, -1],
      [7, -1, 6, 5, 3, -1, 2, -1, 1, -1, 2, 3, 5, -1, -1, -1, 7, -1, 5, 6, 7, -1, 5, -1, 3, 2, 1, 2, 0, -1, -1, -1],
      [5, -1, 5, 6, 7, -1, 6, 5, 3, -1, 5, -1, 2, -1, -1, -1, 6, -1, 7, -1, 5, 3, 2, -1, 3, -1, 5, -1, 7, -1, -1, -1],
      [7, 6, 5, 3, 5, 3, 2, 0, 2, 3, 5, 6, 7, -1, 7, -1, 6, 5, 4, 3, 2, 1, 2, 3, 5, -1, 6, -1, 7, -1, 0, -1],
    ],
    drumStyle: 'thrash',
  },

  // === LEVEL 2 (HIGHWAY): Fast Biker Speed-Rock / Motörhead Vibe (146 BPM, ~26s loop) ===
  lvl2: {
    bpm: 146,
    roots: [
      N.A1, N.A1, N.C2, N.D2,
      N.A1, N.G2, N.F2, N.E2,
      N.D2, N.F2, N.A1, N.G2,
      N.A1, N.C2, N.D2, N.E2,
    ],
    rhythmSections: [
      [2, 1, 2, 1, 2, 1, 3, 0, 2, 1, 2, 1, 3, 0, 2, 0],
      [1, 1, 2, 0, 1, 1, 2, 1, 1, 1, 3, 0, 2, 2, 0, 0],
      [2, 0, 0, 2, 0, 2, 1, 1, 2, 0, 3, 0, 2, 0, 3, 0],
      [1, 2, 1, 2, 1, 2, 3, 0, 2, 1, 3, 1, 2, 0, 2, 0],
    ],
    leadScale: [N.A4, N.C5, N.D5, N.Eb5, N.E5, N.G5, N.A5, N.G4],
    leadSections: [
      [0, 0, 1, -1, 2, -1, 3, 2, 1, -1, 0, 7, 0, -1, -1, -1, 4, -1, 2, 1, 2, -1, 4, -1, 5, -1, 4, 2, 1, -1, 0, -1],
      [4, -1, 5, -1, 6, -1, 5, 4, 2, -1, 1, -1, 0, -1, -1, -1, 2, 3, 4, -1, 5, -1, 4, 2, 1, 0, 7, 0, 2, -1, -1, -1],
      [6, -1, 6, 5, 4, -1, 2, -1, 4, -1, 5, -1, 6, -1, -1, -1, 5, -1, 4, 2, 1, -1, 2, 4, 5, -1, 4, -1, 6, -1, -1, -1],
      [6, 5, 4, 2, 4, 2, 1, 0, 1, 2, 3, 4, 5, 4, 5, 6, 6, -1, 5, 4, 3, 2, 1, 0, 2, 4, 5, 6, 6, -1, -1, -1],
    ],
    drumStyle: 'biker',
  },

  // === LEVEL 3 (CAFÉ DISTRICT): Dark Gothic Industrial Rock (130 BPM, ~30s loop) ===
  lvl3: {
    bpm: 130,
    roots: [
      N.D2, N.D2, N.Bb1, N.C2,
      N.D2, N.F2, N.G2, N.A1,
      N.Bb1, N.C2, N.D2, N.F2,
      N.G2, N.A1, N.Bb1, N.A1,
    ],
    rhythmSections: [
      [2, 0, 1, 1, 2, 0, 0, 1, 2, 0, 1, 1, 3, 0, 2, 0],
      [1, 1, 2, 0, 1, 1, 3, 0, 2, 0, 1, 1, 2, 0, 1, 0],
      [2, 0, 0, 1, 2, 0, 2, 0, 3, 0, 0, 1, 2, 0, 3, 0],
      [2, 1, 0, 2, 1, 0, 3, 0, 1, 1, 2, 0, 3, 0, 2, 0],
    ],
    leadScale: [N.D4, N.E4, N.F4, N.G4, N.A4, N.Bb4, N.C5, N.D5],
    leadSections: [
      [7, -1, 5, -1, 4, -1, 2, -1, 0, -1, 2, 4, 5, -1, 4, -1, 7, -1, 6, -1, 5, -1, 4, 2, 1, -1, 2, -1, 4, -1, -1, -1],
      [4, -1, 5, 4, 2, -1, 0, -1, 2, -1, 4, -1, 7, -1, 6, -1, 5, -1, 4, -1, 2, 1, 0, -1, 4, -1, 5, -1, 4, -1, -1, -1],
      [7, -1, 7, 6, 5, -1, 4, -1, 5, -1, 6, -1, 7, -1, -1, -1, 6, -1, 5, 4, 2, -1, 4, 5, 4, -1, 2, -1, 0, -1, -1, -1],
      [0, 2, 4, 5, 7, 5, 4, 2, 5, 6, 7, -1, 6, 5, 4, 2, 4, 5, 6, 7, 5, 4, 2, 1, 0, -1, 4, -1, 7, -1, -1, -1],
    ],
    drumStyle: 'industrial',
  },

  // === LEVEL 4 (OFFICE PARK): Crushing Groove Metal / Pantera Stomp (124 BPM, ~31s loop) ===
  lvl4: {
    bpm: 124,
    roots: [
      N.Cs2, N.Cs2, N.D2, N.A1,
      N.Cs2, N.E2, N.D2, N.G1,
      N.A1, N.B1, N.Cs2, N.D2,
      N.Cs2, N.G1, N.D2, N.Cs2,
    ],
    rhythmSections: [
      [2, 1, 0, 1, 2, 0, 1, 1, 3, 0, 1, 0, 2, 1, 0, 3],
      [1, 1, 2, 0, 0, 1, 2, 1, 1, 1, 3, 0, 2, 0, 3, 0],
      [2, 0, 2, 1, 0, 2, 0, 1, 3, 0, 2, 1, 0, 3, 2, 0],
      [2, 1, 1, 0, 2, 1, 1, 0, 3, 0, 0, 2, 1, 1, 3, 0],
    ],
    leadScale: [N.Cs4, N.D4, N.E4, N.G4, N.Ab4, N.A4, N.B4, N.Cs5],
    leadSections: [
      [0, -1, 1, 0, 3, -1, 2, -1, 0, -1, 4, -1, 3, -1, 1, -1, 7, -1, 6, 5, 4, -1, 3, -1, 2, 1, 0, -1, -1, -1, -1, -1],
      [7, -1, 7, 5, 4, -1, 3, 2, 0, -1, 2, 3, 4, -1, -1, -1, 6, -1, 5, 4, 3, -1, 1, 0, 3, -1, 4, -1, 7, -1, -1, -1],
      [4, -1, 5, -1, 7, -1, 6, -1, 5, 4, 3, -1, 2, -1, 0, -1, 7, -1, 6, 7, 5, -1, 4, 3, 4, -1, 7, -1, -1, -1, -1, -1],
      [7, 6, 5, 4, 3, 2, 1, 0, 3, 4, 5, 7, 6, -1, 5, -1, 4, 3, 2, 3, 4, 5, 6, 7, 7, -1, 3, -1, 0, -1, -1, -1],
    ],
    drumStyle: 'groove',
  },

  // === LEVEL 5 (BLOOD-RED ROOFTOPS): Melodic Death-Metal Storm (150 BPM, ~26s loop) ===
  lvl5: {
    bpm: 150,
    roots: [
      N.D2, N.C2, N.Bb1, N.A1,
      N.D2, N.F2, N.G2, N.A1,
      N.Bb1, N.C2, N.D2, N.C2,
      N.G2, N.A1, N.Bb1, N.A1,
    ],
    rhythmSections: [
      [1, 1, 1, 1, 2, 0, 1, 1, 1, 1, 2, 0, 1, 1, 3, 0],
      [2, 1, 1, 2, 1, 1, 3, 0, 2, 1, 1, 2, 1, 1, 2, 0],
      [2, 0, 2, 0, 1, 1, 2, 1, 3, 0, 2, 0, 1, 1, 3, 0],
      [1, 1, 2, 1, 1, 2, 1, 1, 3, 0, 2, 1, 1, 3, 2, 0],
    ],
    leadScale: [N.D4, N.E4, N.F4, N.G4, N.A4, N.Bb4, N.C5, N.D5],
    leadSections: [
      [7, 6, 5, 4, 5, 4, 2, 4, 5, 6, 7, -1, 6, 5, 4, -1, 4, 5, 6, 7, 6, 5, 4, 2, 1, 2, 4, -1, 2, -1, 0, -1],
      [2, 4, 5, 7, 5, 4, 2, 0, 2, 4, 5, 6, 4, -1, -1, -1, 7, 5, 4, 2, 5, 4, 2, 1, 0, 1, 2, 4, 5, -1, 4, -1],
      [7, -1, 7, 6, 5, -1, 4, 5, 6, -1, 7, -1, 4, -1, -1, -1, 5, -1, 6, 5, 4, -1, 2, 4, 5, -1, 4, 2, 7, -1, -1, -1],
      [7, 5, 7, 6, 5, 4, 5, 2, 4, 5, 6, 7, 6, 5, 4, 2, 1, 2, 4, 5, 6, 5, 4, 2, 4, 5, 7, -1, 7, -1, 4, -1],
    ],
    drumStyle: 'melodeath',
  },

  // === LEVEL 6 (FINAL BOSS): Apocalyptic Multi-Section Boss Metal (154 BPM, ~25s loop, CONSTANT TEMPO!) ===
  boss: {
    bpm: 154,
    roots: [
      N.E2, N.F2, N.E2, N.Bb1,
      N.E2, N.G2, N.F2, N.B1,
      N.C2, N.D2, N.E2, N.G2,
      N.F2, N.E2, N.Bb1, N.B1,
    ],
    rhythmSections: [
      [1, 1, 2, 1, 1, 2, 3, 0, 1, 1, 2, 1, 3, 0, 2, 0],
      [2, 1, 1, 2, 1, 1, 2, 1, 3, 1, 1, 2, 1, 1, 3, 0],
      [2, 0, 2, 0, 2, 1, 1, 2, 3, 0, 2, 0, 3, 0, 2, 0],
      [1, 1, 1, 1, 3, 0, 1, 1, 2, 1, 1, 3, 0, 2, 3, 0],
    ],
    leadScale: [N.E4, N.F4, N.G4, N.A4, N.Bb4, N.B4, N.D5, N.E5],
    leadSections: [
      [7, 7, 5, 4, 3, -1, 2, 1, 0, -1, 1, 2, 4, -1, 3, -1, 7, -1, 6, 5, 4, -1, 3, 2, 1, 2, 3, 4, 5, -1, -1, -1],
      [4, 5, 7, -1, 6, 5, 4, 3, 2, 3, 4, 5, 7, -1, -1, -1, 7, 6, 5, 4, 3, 2, 1, 0, 1, 2, 4, 5, 7, -1, 5, -1],
      [7, -1, 7, -1, 6, 5, 4, -1, 5, -1, 6, -1, 7, -1, -1, -1, 4, -1, 5, 4, 3, -1, 2, 1, 2, 4, 5, 6, 7, -1, -1, -1],
      [7, 6, 5, 4, 5, 4, 3, 2, 3, 4, 5, 6, 7, 6, 7, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 6, 7, 7, -1, 5, -1],
    ],
    drumStyle: 'boss',
  },
};

// === WORLD 2 SONGS (PLACEHOLDERS: reuse World 1 specs until composed) ===
SONGS.map2 = SONGS.map;
SONGS.lvl7 = SONGS.lvl1;
SONGS.lvl8 = SONGS.lvl3;
SONGS.lvl9 = SONGS.lvl4;
SONGS.lvl10 = SONGS.lvl2;
SONGS.lvl11 = SONGS.lvl5;
SONGS.boss2 = SONGS.boss;

class SoundEngineImpl {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private guitarBus: WaveShaperNode | null = null;
  private sfxMuted: boolean = SaveManager.isSfxMuted();
  private musicMuted: boolean = SaveManager.isMusicMuted();
  private currentTrack: MusicTrack = 'none';
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      const shaper = this.ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(95);
      shaper.oversample = '2x';

      const cabLowpass = this.ctx.createBiquadFilter();
      cabLowpass.type = 'lowpass';
      cabLowpass.frequency.value = 2650;
      cabLowpass.Q.value = 1.4;

      const cabHighpass = this.ctx.createBiquadFilter();
      cabHighpass.type = 'highpass';
      cabHighpass.frequency.value = 95;

      const guitarGain = this.ctx.createGain();
      guitarGain.gain.value = 0.42;

      shaper.connect(cabHighpass);
      cabHighpass.connect(cabLowpass);
      cabLowpass.connect(guitarGain);
      guitarGain.connect(this.masterGain);
      this.guitarBus = shaper;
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
      this.stopSchedulerOnly();
    } else if (this.currentTrack !== 'none') {
      const tr = this.currentTrack;
      this.currentTrack = 'none';
      this.playMusic(tr);
    }
    return this.musicMuted;
  }

  private playPowerChord(
    time: number,
    rootFreq: number,
    dur: number,
    vol = 0.14,
    palmMuted = false,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.guitarBus) return;

    const actualDur = palmMuted ? Math.min(dur, 0.08) : dur;
    const ratios = palmMuted ? [1, 1.498] : [1, 1.498, 2];

    ratios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(rootFreq * ratio, time);
      osc.detune.setValueAtTime(idx === 0 ? -6 : idx === 1 ? 5 : 9, time);

      const v = vol * (idx === 0 ? 1 : idx === 1 ? 0.72 : 0.45);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(v, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, time + actualDur);

      osc.connect(gain);
      gain.connect(this.guitarBus!);
      osc.start(time);
      osc.stop(time + actualDur + 0.015);
    });
  }

  private playMetalLead(time: number, freq: number, dur: number, vol = 0.1): void {
    const ctx = this.ctx;
    if (!ctx || !this.guitarBus) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-8, time);
    osc2.detune.setValueAtTime(+8, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.guitarBus);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.015);
    osc2.stop(time + dur + 0.015);
  }

  private synthTone(
    time: number,
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    filterHz?: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), time);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), time + dur);
    }
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + Math.min(0.008, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    if (filterHz) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterHz, time);
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.015);
  }

  private synthNoiseAt(
    time: number,
    dur: number,
    vol: number,
    filterType: BiquadFilterType = 'lowpass',
    freq = 1600,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    src.connect(flt);
    flt.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
  }

  private metalKick(time: number, vol = 0.24): void {
    this.synthTone(time, 165, 38, 0.12, 'sine', vol);
    this.synthTone(time, 90, 34, 0.09, 'triangle', vol * 0.7);
    this.synthNoiseAt(time, 0.018, vol * 0.45, 'bandpass', 3600);
  }

  private metalSnare(time: number, vol = 0.17): void {
    this.synthTone(time, 235, 105, 0.085, 'triangle', vol * 0.9);
    this.synthNoiseAt(time, 0.14, vol, 'highpass', 1200);
  }

  private metalHat(time: number, crash = false, vol = 0.055): void {
    this.synthNoiseAt(time, crash ? 0.26 : 0.036, crash ? vol * 1.45 : vol, 'highpass', crash ? 4200 : 6600);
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
  // WORLD 2 + WOW-FX SOUND EFFECTS (STUBS: audio agent replaces bodies)
  // Keep these names and signatures — gameplay code already calls them.
  // =====================================================================

  /** Espresso flamethrower: short whoosh/roar, called every ~55 ms while firing. */
  playFlame(): void {
    const t = this.now();
    if (!t) return;
    this.synthNoiseAt(t, 0.06, 0.06, 'bandpass', 900);
  }

  /** Bean railgun: charged crack + long zap. */
  playRailgun(): void {
    this.playShoot('laser');
  }

  /** Mocha grenade launcher: hollow 'thoonk'. */
  playGrenadeLaunch(): void {
    this.playShoot('spread');
  }

  /** Slime / toxic mutant death: wet squelch. */
  playSlimeSplat(combo = 1): void {
    this.playZombieSplat(combo);
  }

  /** Sporeling death / spore cloud release: soft puff + hiss. */
  playSporeBurst(): void {
    this.playSpit();
  }

  /** Lab trooper plasma rifle shot. */
  playPlasmaShot(): void {
    this.playShoot('rapid');
  }

  /** Vine lasher whip crack. */
  playVineWhip(): void {
    this.playBossThrow();
  }

  /** Lab alarm klaxon blip (ambient 'alarm' effect, boss warnings). */
  playAlarm(): void {
    this.playTypeBlip(true);
  }

  /** Hydra roar (world 2 final boss phase changes / intro). */
  playHydraRoar(): void {
    this.playBossRev();
  }

  /** Deep cinematic impact: boss intro slam, level title card, huge explosions. */
  playBigImpact(): void {
    this.playExplosion(true);
  }

  /** Rising whoosh for slow-motion / cinematic moments. */
  playWhoosh(): void {
    this.playJump();
  }

  /** Thunder crack for 'lightning' ambient. */
  playThunder(): void {
    this.playExplosion(false);
  }

  /** Short glassy shatter (lab tanks, specimen jars, shields). */
  playShatter(): void {
    this.playHit();
  }

  /** Combo-frenzy sting when a combo tier is reached (tier 1-3). */
  playComboSting(tier: 1 | 2 | 3): void {
    void tier;
    this.playCheckpoint();
  }

  // --- 16-BAR (256-STEP) LONG-FORM HEAVY METAL & ROCK ENGINE (CONSTANT LOCKED BPM!) ---
  playMusic(track: MusicTrack): void {
    if (this.currentTrack === track && this.schedulerId !== null) return;
    this.stopSchedulerOnly();
    this.currentTrack = track;
    this.step = 0;
    if (track === 'none' || this.musicMuted) return;

    const ctx = this.ensureContext();
    if (!ctx) return;
    this.nextStepTime = ctx.currentTime + 0.05;

    this.schedulerId = window.setInterval(() => {
      if (this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      if (this.currentTrack === 'none') return;
      const spec = SONGS[this.currentTrack] ?? SONGS.map!;
      const stepDur = 60 / spec.bpm / 4; // LOCKED constant 16th-note duration!
      while (this.nextStepTime < this.ctx.currentTime + 0.14) {
        this.scheduleSongStep(spec, this.step, this.nextStepTime);
        this.nextStepTime += stepDur;
        this.step++;
      }
    }, 32);
  }

  private scheduleSongStep(spec: SongSpec, step: number, t: number): void {
    const s256 = step % 256; // 16 full bars (4 distinct sections x 4 bars!)
    const bar = Math.floor(s256 / 16); // 0..15
    const section = Math.floor(bar / 4); // 0=Verse A, 1=Verse B, 2=Chorus, 3=Solo/Breakdown
    const b = s256 % 16; // 16th note inside bar
    const s32 = s256 % 32; // 2-bar lead phrase position

    const root = spec.roots[bar];
    const rPat = spec.rhythmSections[section];
    const hit = rPat[b];

    // 1. Heavy Distorted Rhythm Guitar + Sub Bass
    if (hit > 0) {
      const freq = hit === 3 ? root * 1.189 : root; // accent minor3rd/tritone power chord
      const palmMuted = hit === 1;
      const dur = palmMuted ? 0.075 : hit === 3 ? 0.18 : 0.15;
      this.playPowerChord(t, freq, dur, section === 2 ? 0.16 : 0.135, palmMuted);
      this.synthTone(t, freq * 0.5, freq * 0.5, palmMuted ? 0.09 : 0.16, 'sawtooth', 0.1, 310);
    }

    // 2. Evolving Lead Guitar Melody (varies across all 4 sections + Solo octave lift in Section 3!)
    const leadIdx = spec.leadSections[section][s32];
    if (leadIdx >= 0 && leadIdx < spec.leadScale.length) {
      let leadFreq = spec.leadScale[leadIdx];
      // Chorus adds heroic punch; Section 3 Solo shreds an octave higher on bar 14-15!
      if (section === 3 && bar >= 14) {
        leadFreq *= 1.5; // harmony fifth scream!
      }
      const leadDur = section === 3 ? 0.1 : 0.14;
      const leadVol = spec.drumStyle === 'doom' ? 0.075 : section === 2 || section === 3 ? 0.1 : 0.082;
      this.playMetalLead(t, leadFreq, leadDur, leadVol);
    }

    // 3. Genre-Specific Metal / Rock Drums (with fills on bar 3, 7, 11, 15!)
    const isFillBar = bar % 4 === 3;
    const isSectionStart = b === 0 && bar % 4 === 0;

    if (isSectionStart) {
      this.metalHat(t, true, 0.11); // big crash cymbal on every section transition!
    } else if (b % 2 === 0 || (section >= 2 && spec.drumStyle === 'boss')) {
      this.metalHat(t, false, 0.045);
    }

    if (isFillBar && b >= 12) {
      // Snare/tom fill leading into next section!
      if (b === 12 || b === 14) this.metalSnare(t, 0.18);
      if (b === 13 || b === 15) this.metalKick(t, 0.25);
      return;
    }

    switch (spec.drumStyle) {
      case 'doom':
        if (b === 0 || b === 6 || b === 8 || b === 10) this.metalKick(t, 0.21);
        if (b === 4 || b === 12) this.metalSnare(t, 0.14);
        break;
      case 'thrash':
        if (b === 0 || b === 2 || b === 6 || b === 8 || b === 10 || (section >= 2 && b === 14)) {
          this.metalKick(t, 0.24);
        }
        if (b === 4 || b === 12) this.metalSnare(t, 0.17);
        break;
      case 'biker':
        if (b === 0 || b === 3 || b === 6 || b === 8 || b === 11) this.metalKick(t, 0.25);
        if (b === 4 || b === 12) this.metalSnare(t, 0.18);
        break;
      case 'industrial':
        if (b === 0 || b === 4 || b === 8 || b === 10 || b === 12) this.metalKick(t, 0.25);
        if (b === 4 || b === 12) this.metalSnare(t, 0.17);
        break;
      case 'groove':
        if (b === 0 || b === 1 || b === 6 || b === 8 || b === 10 || b === 11) this.metalKick(t, 0.26);
        if (b === 4 || b === 12) this.metalSnare(t, 0.18);
        break;
      case 'melodeath':
        if (b === 0 || b === 2 || b === 4 || b === 6 || b === 8 || b === 10 || b === 12 || b === 14) {
          this.metalKick(t, 0.24);
        }
        if (b === 4 || b === 12) this.metalSnare(t, 0.18);
        break;
      case 'boss':
        if (b === 0 || b === 2 || b === 3 || b === 6 || b === 8 || b === 10 || b === 14) {
          this.metalKick(t, 0.27);
        }
        if (b === 4 || b === 12 || (section === 3 && b === 14)) this.metalSnare(t, 0.19);
        break;
    }
  }

  private stopSchedulerOnly(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  stopMusic(): void {
    this.stopSchedulerOnly();
    this.currentTrack = 'none';
  }
}

export const SoundEngine = new SoundEngineImpl();
