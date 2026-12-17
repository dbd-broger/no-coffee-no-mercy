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
  drumStyle:
    | 'doom'
    | 'thrash'
    | 'biker'
    | 'industrial'
    | 'groove'
    | 'melodeath'
    | 'boss'
    // World 2 styles
    | 'tribal'
    | 'sludge'
    | 'grind'
    | 'cyber'
    | 'blast'
    | 'symphonic';
  // --- Optional World-2 extra voices (omitted on World 1 songs => identical output) ---
  // Sustained pad / choir drone at every bar start
  pad?: 'doom' | 'choir' | 'strings';
  // Two-tone klaxon synth (lvl10 cyber-thrash)
  alarm?: boolean;
  // Light extra percussion layer: jungle toms/wood (map2), anvil clangs (lvl9), timpani rolls (boss2)
  perc?: 'tribal' | 'steel' | 'timp';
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

// === WORLD 2 SONGS: VITABEAN PLANTATION (each with its own LOCKED BPM + sound) ===
// Every track is 16 bars: Verse A (0-3), Verse B (4-7), Chorus (8-11), Solo/Breakdown (12-15).
Object.assign(SONGS, {
  // === WORLD 2 MAP: Ominous Jungle Doom (100 BPM, E phrygian, doom pad + tribal toms, ~38s loop) ===
  map2: {
    bpm: 100,
    roots: [
      N.E2, N.E2, N.F2, N.E2,
      N.E2, N.G2, N.F2, N.D2,
      N.C2, N.D2, N.E2, N.F2,
      N.E2, N.F2, N.D2, N.Bb1,
    ],
    rhythmSections: [
      [2, 0, 0, 0, 1, 0, 1, 0, 2, 0, 0, 1, 0, 0, 3, 0],
      [2, 0, 0, 0, 2, 0, 1, 1, 2, 0, 0, 0, 3, 0, 1, 1],
      [2, 0, 2, 0, 0, 1, 2, 0, 2, 0, 2, 0, 0, 0, 3, 0],
      [2, 1, 0, 0, 2, 1, 0, 0, 3, 0, 2, 0, 1, 1, 1, 1],
    ],
    leadScale: [N.E4, N.F4, N.G4, N.A4, N.B4, N.C5, N.D5, N.E5],
    leadSections: [
      [0, -1, -1, -1, -1, -1, 2, -1, 3, -1, -1, -1, 2, -1, -1, -1, 0, -1, -1, -1, -1, -1, 4, -1, 3, -1, -1, -1, 2, -1, -1, -1],
      [5, -1, -1, -1, 4, -1, 3, -1, 2, -1, -1, -1, 0, -1, -1, -1, 5, -1, -1, -1, 6, -1, 5, -1, 4, -1, 3, -1, 2, -1, -1, -1],
      [2, -1, -1, -1, 4, -1, -1, -1, 5, -1, 4, -1, 2, -1, -1, -1, 7, -1, -1, -1, 5, -1, 4, -1, 3, -1, 2, -1, 0, -1, -1, -1],
      [7, -1, -1, -1, -1, -1, -1, -1, 6, -1, -1, -1, 5, -1, -1, -1, 4, -1, -1, -1, 3, -1, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1],
    ],
    drumStyle: 'doom',
    pad: 'doom',
    perc: 'tribal',
  },

  // === LEVEL 7 (PLANTATION OF PLAGUE): Tribal-Drum Jungle Thrash (142 BPM, E phrygian, floor toms, ~27s loop) ===
  lvl7: {
    bpm: 142,
    roots: [
      N.E2, N.E2, N.F2, N.E2,
      N.G2, N.F2, N.E2, N.D2,
      N.C2, N.D2, N.F2, N.E2,
      N.E2, N.F2, N.G2, N.Bb1,
    ],
    rhythmSections: [
      [1, 1, 2, 0, 1, 1, 2, 0, 1, 1, 1, 2, 0, 2, 0, 0],
      [1, 1, 2, 1, 1, 2, 3, 0, 1, 1, 2, 1, 1, 3, 0, 0],
      [2, 0, 2, 0, 1, 1, 2, 0, 2, 0, 2, 0, 3, 0, 2, 0],
      [1, 2, 1, 2, 1, 1, 2, 1, 3, 0, 1, 1, 2, 1, 3, 0],
    ],
    leadScale: [N.E4, N.F4, N.G4, N.A4, N.Bb4, N.C5, N.D5, N.E5],
    leadSections: [
      [0, 0, -1, 1, 2, -1, 1, 0, 0, 0, -1, 3, 2, -1, 1, -1, 0, 0, -1, 1, 4, -1, 3, 2, 1, -1, 2, 1, 0, -1, -1, -1],
      [4, -1, 5, 4, 3, -1, 4, -1, 5, 4, 5, 6, 5, -1, -1, -1, 7, -1, 6, 5, 4, 3, 4, -1, 5, -1, 4, 3, 2, -1, 0, -1],
      [7, -1, 7, 6, 5, -1, 4, 5, 6, -1, 7, -1, 4, -1, -1, -1, 7, 6, 5, 4, 5, 4, 3, 2, 4, 5, 6, 7, 7, -1, 4, -1],
      [7, 6, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, -1, 6, -1, 7, 6, 7, 5, 4, 3, 4, 2, 3, 4, 5, 6, 7, -1, 0, -1],
    ],
    drumStyle: 'tribal',
  },

  // === LEVEL 8 (TOXIC BOG): Sludge / Swamp Doom, half-time (96 BPM, D blues/tritone, low doom drone, ~40s loop) ===
  lvl8: {
    bpm: 96,
    roots: [
      N.D2, N.D2, N.F2, N.D2,
      N.D2, N.Eb2, N.F2, N.C2,
      N.Bb1, N.C2, N.D2, N.F2,
      N.D2, N.Eb2, N.C2, N.Ab1,
    ],
    rhythmSections: [
      [2, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 1, 0, 1, 3, 0],
      [1, 1, 2, 0, 0, 1, 1, 0, 1, 1, 2, 0, 0, 1, 3, 0],
      [2, 0, 0, 2, 0, 0, 1, 1, 2, 0, 0, 2, 0, 0, 3, 0],
      [2, 0, 1, 0, 3, 0, 1, 0, 2, 0, 1, 0, 3, 3, 3, 0],
    ],
    leadScale: [N.D4, N.F4, N.G4, N.Ab4, N.A4, N.Bb4, N.C5, N.D5],
    leadSections: [
      [0, -1, -1, -1, -1, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, -1, 0, -1, -1, -1, -1, -1, -1, -1, 1, -1, -1, -1, 0, -1, -1, -1],
      [3, -1, -1, -1, 2, -1, 1, -1, 0, -1, -1, -1, -1, -1, -1, -1, 4, -1, -1, -1, 5, -1, 4, -1, 3, -1, -1, -1, 2, -1, -1, -1],
      [5, -1, -1, -1, -1, -1, 4, -1, 5, -1, -1, -1, 7, -1, -1, -1, 6, -1, 5, -1, 4, -1, -1, -1, 3, -1, 2, -1, 0, -1, -1, -1],
      [7, -1, -1, -1, -1, -1, -1, -1, 6, -1, -1, -1, -1, -1, -1, -1, 5, -1, -1, -1, 4, -1, -1, -1, 3, -1, 2, -1, 0, -1, -1, -1],
    ],
    drumStyle: 'sludge',
    pad: 'doom',
  },

  // === LEVEL 9 (THE ROASTERY): Industrial Grinding Metal (128 BPM, F minor, machine-gun double kick + anvil clangs, ~30s loop) ===
  lvl9: {
    bpm: 128,
    roots: [
      N.F2, N.F2, N.Ab2, N.G2,
      N.F2, N.F2, N.Cs2, N.C2,
      N.Cs2, N.Eb2, N.F2, N.Ab2,
      N.F2, N.G2, N.Ab2, N.F2,
    ],
    rhythmSections: [
      [1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 3, 0, 1, 1, 2, 0],
      [1, 2, 1, 1, 1, 1, 2, 1, 3, 0, 1, 1, 1, 1, 2, 0],
      [2, 0, 1, 1, 2, 0, 1, 1, 2, 0, 3, 0, 2, 0, 2, 0],
      [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 3, 0, 1, 2, 1, 3],
    ],
    leadScale: [N.F4, N.G4, N.Ab4, N.Bb4, N.C5, N.Cs5, N.Eb5, N.F5],
    leadSections: [
      [0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 2, 0, 4, -1, 3, -1, 0, 0, 2, 0, 3, 0, 2, 0, 5, -1, 4, 3, 2, -1, 0, -1],
      [2, 3, 2, 0, 2, 3, 2, 0, 5, -1, 4, -1, 3, -1, 2, -1, 2, 3, 2, 0, 4, 5, 4, 2, 3, -1, 2, -1, 0, -1, -1, -1],
      [7, -1, 7, 5, 4, -1, 5, -1, 7, -1, 6, 5, 4, -1, -1, -1, 7, -1, 7, 5, 6, -1, 5, 4, 3, -1, 4, -1, 5, -1, -1, -1],
      [0, 0, 1, 0, 2, 0, 1, 0, 3, 0, 4, 0, 5, -1, 6, -1, 7, 6, 5, 4, 3, 2, 1, 0, 2, 3, 4, 5, 6, -1, 7, -1],
    ],
    drumStyle: 'grind',
    perc: 'steel',
  },

  // === LEVEL 10 (SECRET LAB SECTOR B): Cyber-Thrash with alarm synth (158 BPM, D harmonic minor, double-bass + klaxon, ~24s loop) ===
  lvl10: {
    bpm: 158,
    roots: [
      N.D2, N.D2, N.F2, N.D2,
      N.D2, N.Eb2, N.F2, N.G2,
      N.Bb1, N.C2, N.D2, N.F2,
      N.Ab2, N.G2, N.F2, N.Eb2,
    ],
    rhythmSections: [
      [1, 1, 1, 1, 2, 0, 1, 1, 1, 1, 1, 1, 3, 0, 2, 0],
      [1, 2, 1, 1, 1, 2, 1, 1, 3, 0, 1, 1, 2, 1, 1, 0],
      [2, 0, 2, 0, 1, 1, 3, 0, 2, 0, 2, 0, 1, 1, 2, 0],
      [1, 1, 1, 1, 1, 1, 2, 1, 3, 0, 1, 1, 1, 1, 2, 3],
    ],
    leadScale: [N.D4, N.E4, N.F4, N.G4, N.A4, N.Bb4, N.Cs5, N.D5],
    leadSections: [
      [0, 2, 3, 2, 0, 2, 3, 4, 3, 2, 0, -1, 2, 3, 4, 3, 0, 2, 3, 2, 0, 2, 5, 4, 3, -1, 4, 3, 2, -1, 0, -1],
      [4, 3, 2, 3, 4, 5, 4, 3, 2, -1, 3, -1, 4, -1, 2, -1, 4, 3, 2, 3, 5, 6, 7, 6, 5, -1, 4, 3, 2, -1, 0, -1],
      [7, -1, 6, 7, 5, -1, 4, 5, 7, -1, 7, 6, 5, -1, -1, -1, 7, -1, 6, 7, 6, 5, 4, 5, 6, -1, 7, -1, 5, -1, -1, -1],
      [7, 6, 5, 4, 3, 4, 5, 6, 7, 6, 5, 4, 3, -1, 2, -1, 4, 5, 6, 7, 6, 5, 4, 3, 2, 3, 4, 5, 6, -1, 7, -1],
    ],
    drumStyle: 'cyber',
    alarm: true,
  },

  // === LEVEL 11 (MUTAGEN REACTOR): Blackened Speed Metal (168 BPM, E phrygian w/ A-phrygian lead, constant blast-beats, ~23s loop) ===
  lvl11: {
    bpm: 168,
    roots: [
      N.E2, N.E2, N.F2, N.E2,
      N.E2, N.F2, N.G2, N.F2,
      N.C2, N.D2, N.E2, N.F2,
      N.E2, N.F2, N.Bb1, N.B1,
    ],
    rhythmSections: [
      [1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 1, 1, 1, 1, 3, 0],
      [1, 1, 1, 1, 2, 0, 1, 1, 1, 1, 1, 1, 3, 0, 2, 0],
      [2, 0, 2, 0, 1, 1, 1, 1, 2, 0, 2, 0, 3, 0, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 3, 0, 1, 1, 1, 1, 1, 1],
    ],
    leadScale: [N.A4, N.Bb4, N.C5, N.D5, N.Eb5, N.E5, N.F5, N.G5],
    leadSections: [
      [0, 1, 0, 1, 2, 1, 0, 1, 2, 3, 2, 3, 4, -1, -1, -1, 0, 1, 0, 1, 2, 1, 0, 1, 5, -1, 4, 3, 2, -1, 1, -1],
      [3, 4, 5, 4, 3, 2, 1, 0, 3, 4, 5, 4, 6, -1, -1, -1, 5, 6, 5, 4, 3, 4, 3, 2, 1, 2, 1, 0, 7, -1, -1, -1],
      [7, -1, 7, 7, 6, -1, 5, 6, 7, -1, 7, 7, 4, -1, -1, -1, 7, 6, 5, 4, 3, 4, 5, 6, 7, -1, 6, -1, 7, -1, -1, -1],
      [0, 1, 2, 1, 0, 1, 2, 1, 3, 2, 1, 2, 3, -1, 4, -1, 4, 5, 6, 5, 4, 5, 6, 5, 7, 6, 7, 6, 7, -1, 0, -1],
    ],
    drumStyle: 'blast',
    pad: 'choir',
  },

  // === LEVEL 12 (FINAL BOSS VITABEAN HYDRA): Epic Symphonic Boss Metal (160 BPM, C minor, choir + timpani + double kick, ~24s loop) ===
  boss2: {
    bpm: 160,
    roots: [
      N.C2, N.C2, N.Ab1, N.Bb1,
      N.C2, N.Eb2, N.F2, N.G1,
      N.Ab1, N.Bb1, N.C2, N.Eb2,
      N.F2, N.G2, N.Ab2, N.G2,
    ],
    rhythmSections: [
      [2, 0, 1, 1, 2, 0, 1, 1, 2, 0, 1, 1, 3, 0, 2, 0],
      [1, 1, 2, 0, 1, 1, 2, 0, 1, 1, 3, 0, 2, 0, 3, 0],
      [2, 0, 2, 2, 0, 2, 0, 2, 2, 0, 2, 2, 3, 0, 2, 0],
      [2, 1, 1, 1, 2, 1, 1, 1, 2, 0, 2, 0, 3, 1, 1, 1],
    ],
    leadScale: [N.C4, N.D4, N.Eb4, N.F4, N.G4, N.Ab4, N.Bb4, N.C5],
    leadSections: [
      [7, -1, -1, -1, 5, -1, -1, -1, 4, -1, 5, -1, 7, -1, -1, -1, 6, -1, 5, -1, 4, -1, 3, -1, 4, -1, 5, -1, 7, -1, -1, -1],
      [2, 3, 4, 5, 4, 3, 4, -1, 5, -1, 6, 5, 4, -1, -1, -1, 2, 3, 4, 5, 7, 6, 5, 4, 3, -1, 4, -1, 5, -1, 2, -1],
      [7, -1, 7, -1, 5, -1, 7, -1, 6, 5, 4, 5, 7, -1, -1, -1, 7, -1, 7, -1, 6, -1, 5, -1, 4, 5, 6, 7, 7, -1, -1, -1],
      [0, -1, 2, -1, 4, -1, 5, -1, 7, -1, 6, -1, 5, -1, 4, -1, 2, 3, 4, 5, 6, 5, 4, 3, 2, -1, 4, -1, 7, -1, -1, -1],
    ],
    drumStyle: 'symphonic',
    pad: 'choir',
    perc: 'timp',
  },
});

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

  // --- World-2 voices: pad/choir drone, floor tom, anvil clang ---
  private padVoice(time: number, freq: number, dur: number, vol: number, kind: 'doom' | 'choir' | 'strings'): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(kind === 'doom' ? 460 : kind === 'choir' ? 1250 : 2200, time);
    flt.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + Math.min(0.4, dur * 0.3));
    g.gain.setValueAtTime(vol, time + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    flt.connect(g);
    g.connect(this.masterGain);
    const voices: Array<{ r: number; t: OscillatorType; d: number; v: number }> =
      kind === 'doom'
        ? [
            { r: 1, t: 'sawtooth', d: -7, v: 1 },
            { r: 1.5, t: 'triangle', d: 4, v: 0.55 },
            { r: 0.5, t: 'sine', d: 0, v: 0.5 },
          ]
        : kind === 'choir'
          ? [
              { r: 1, t: 'sawtooth', d: -11, v: 0.62 },
              { r: 1.5, t: 'sawtooth', d: 9, v: 0.4 },
              { r: 2, t: 'sawtooth', d: -5, v: 0.34 },
              { r: 3, t: 'triangle', d: 6, v: 0.16 },
            ]
          : [
              { r: 1, t: 'sawtooth', d: -8, v: 0.8 },
              { r: 2, t: 'sawtooth', d: 9, v: 0.45 },
            ];
    for (const v of voices) {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = v.t;
      osc.frequency.setValueAtTime(freq * v.r, time);
      osc.detune.setValueAtTime(v.d, time);
      og.gain.value = v.v;
      osc.connect(og);
      og.connect(flt);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  private metalTom(time: number, freq: number, vol = 0.2, dur = 0.22): void {
    this.synthTone(time, freq, freq * 0.52, dur, 'sine', vol);
    this.synthTone(time, freq * 1.6, freq * 0.9, dur * 0.45, 'triangle', vol * 0.4);
    this.synthNoiseAt(time, 0.035, vol * 0.3, 'lowpass', freq * 6);
  }

  private metalAnvil(time: number, vol = 0.05): void {
    this.synthTone(time, 1240, 1230, 0.17, 'square', vol, 3400);
    this.synthTone(time, 1760, 1750, 0.11, 'triangle', vol * 0.7, 4200);
    this.synthNoiseAt(time, 0.035, vol * 0.9, 'bandpass', 5200);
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
      const leadVol =
        spec.drumStyle === 'doom' || spec.drumStyle === 'sludge'
          ? 0.075
          : section === 2 || section === 3
            ? 0.1
            : 0.082;
      this.playMetalLead(t, leadFreq, leadDur, leadVol);
    }

    // 2b. World-2 extra voices (pad/choir, alarm synth, extra percussion).
    //     Only active when the SongSpec opts in => World 1 songs are 100% unchanged.
    if (spec.pad && b === 0) {
      const barSec = (60 / spec.bpm) * 4;
      const padFreq = spec.pad === 'doom' ? root : root * 2;
      const padVol = spec.pad === 'doom' ? 0.07 : spec.pad === 'choir' ? 0.05 : 0.055;
      this.padVoice(t, padFreq, barSec, padVol, spec.pad);
    }
    if (spec.alarm && (b === 0 || b === 8)) {
      if (b === 0) this.synthTone(t, 540, 800, 0.15, 'sawtooth', 0.042, 2400);
      else this.synthTone(t, 800, 540, 0.15, 'sawtooth', 0.042, 2400);
    }
    if (spec.perc === 'tribal') {
      if (b === 3 || b === 11) this.metalTom(t, 74, 0.085, 0.2);
      else if (b === 6 || b === 14) this.metalTom(t, 142, 0.055, 0.13);
      if (b === 2 || b === 5 || b === 10 || b === 13) this.synthNoiseAt(t, 0.02, 0.03, 'bandpass', 1500);
    } else if (spec.perc === 'steel') {
      if (b === 0) this.metalAnvil(t, 0.05);
      else if (b === 10) this.metalAnvil(t, 0.032);
    } else if (spec.perc === 'timp' && section === 3) {
      if (b === 0 || b === 8) this.metalTom(t, 62, 0.22, 0.45);
      if (bar === 15 && b >= 8 && b % 2 === 0) this.metalTom(t, 74, 0.11, 0.3);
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
      case 'tribal':
        // Jungle thrash: driving kick, backbeat, syncopated floor/mid/high toms answering each other
        if (b === 0 || b === 3 || b === 6 || b === 8 || b === 11 || b === 14) this.metalKick(t, 0.24);
        if (b === 4 || b === 12) this.metalSnare(t, 0.16);
        if (b === 2 || b === 10) this.metalTom(t, 74, 0.2);
        if (b === 5 || b === 13) this.metalTom(t, 112, 0.14);
        if (b === 7 || b === 15) this.metalTom(t, 158, 0.11);
        break;
      case 'sludge':
        // Half-time swamp doom: snare only on beat 3, sagging tom pickups
        if (b === 0 || b === 3 || b === 6 || b === 10) this.metalKick(t, 0.26);
        if (b === 8) this.metalSnare(t, 0.17);
        if (b === 14) this.metalTom(t, 82, 0.14, 0.26);
        if (b === 15) this.metalTom(t, 66, 0.16, 0.3);
        break;
      case 'grind':
        // Industrial: relentless machine-gun 8th double kick + ghost snares in chorus/solo
        if (b === 0 || b === 2 || b === 4 || b === 6 || b === 8 || b === 10 || b === 12 || b === 14) {
          this.metalKick(t, 0.235);
        }
        if (b === 4 || b === 12) this.metalSnare(t, 0.175);
        if (section >= 2 && (b === 7 || b === 15)) this.metalSnare(t, 0.12);
        break;
      case 'cyber':
        // Cyber-thrash: double-bass bursts + digital ticks
        if (b === 0 || b === 1 || b === 2 || b === 4 || b === 6 || b === 8 || b === 10 || b === 12 || b === 13 || b === 14) {
          this.metalKick(t, 0.225);
        }
        if (b === 4 || b === 12) this.metalSnare(t, 0.175);
        if (b === 3 || b === 11) this.synthNoiseAt(t, 0.03, 0.05, 'bandpass', 3600);
        break;
      case 'blast':
        // Blackened speed metal: constant 16th blast-beats, snare-forward in chorus/solo
        if (b === 4 || b === 12) {
          this.metalSnare(t, 0.19);
          this.metalKick(t, 0.2);
        } else if (section >= 2 && b % 2 === 1) {
          this.metalSnare(t, 0.135);
        } else {
          this.metalKick(t, b % 2 === 0 ? 0.23 : 0.17);
        }
        break;
      case 'symphonic':
        // Symphonic boss: galloping double kick + timpani accents under the breakdown
        if (b === 0 || b === 2 || b === 3 || b === 4 || b === 6 || b === 8 || b === 10 || b === 11 || b === 12 || b === 14) {
          this.metalKick(t, 0.24);
        }
        if (b === 4 || b === 12) this.metalSnare(t, 0.185);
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
