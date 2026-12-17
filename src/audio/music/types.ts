// Song format for the v2 music engine. See docs/sound-engine-v2-spec.md for the full notation guide.
//
// Every pattern string is a STEP STRING: one token per 16th note, 16 tokens per bar.
// Tokens may be separated by spaces (melodies, chords) or written as one char per step (riffs, drums).
// A pattern shorter than its section is looped; it must always be a whole number of bars (16, 32, 64 ... steps).

export type Mode = 'minor' | 'phrygian' | 'harmonicMinor' | 'dorian' | 'major' | 'mixolydian' | 'blues';

export type LeadVoice =
  | 'guitar' // distorted lead guitar with delay (classic metal lead)
  | 'chip' // warm modern hero lead (detuned pulse+saw, soft filter) — the catchy "earworm" voice
  | 'brass' // big-band synth brass: chorus stabs, fanfare lines (Nintendo-style punch)
  | 'pluck' // bouncy marimba / e-piano pluck: counter-melodies, arpeggios, playful bass-answer lines
  | 'synth' // detuned saw synth lead (cyber / industrial)
  | 'organ' // drawbar-ish organ (gothic / doom)
  | 'bell' // glassy bell / glockenspiel (counter-melodies, intros)
  | 'choir'; // "aah" choir voice (symphonic / epic)

export type PadKind = 'doom' | 'choir' | 'strings' | 'organ';

export type PercKind = 'tribal' | 'steel' | 'timp' | 'alarm';

/**
 * Drum groove. Each lane is a 16-step (1 bar) or 32-step (2 bar) step string, one CHAR per step:
 *  kick:  'x' hit, 'X' accent, '.' rest
 *  snare: 'x' hit, 'X' accent, 'g' ghost note, 'f' flam, '.' rest
 *  hat:   'x' closed hat, 'X' accented closed, 'o' open hat, 'r' ride, 'b' ride bell, 'c' crash, 'h' china, '.' rest
 *  tom:   'h' high tom, 'm' mid tom, 'l' low / floor tom, '.' rest (optional lane)
 */
export interface Groove {
  kick: string;
  snare: string;
  hat: string;
  tom?: string;
}

export interface Section {
  /** Chord root per bar as scale degree token: "0" tonic, "5", "6", "-1", "1b" (flat), "3#" (sharp). One per bar. */
  chords: string;
  /**
   * Rhythm guitar step string, one char per 16th:
   *  'x' palm-muted chug, 'o' open power chord (let '-' sustain it), '-' sustain previous, '.' rest,
   *  'a' accent power chord a minor third above the bar's root, 'b' stab a semitone above (phrygian),
   *  'f' power chord on the fifth, 'h' pinch harmonic squeal (sparingly!).
   */
  riff?: string;
  /** Bass step string: 'r' root, 'f' fifth, 'o' octave up, 't' third (scale-aware), 's' sixth/b6 (scale-aware),
   *  'n' next bar's root, 'c' chromatic approach (semitone below next bar's root), '-' sustain, '.' rest.
   *  Omit = bass doubles the riff's root rhythm. */
  bass?: string;
  /** Main melody, space-separated tokens, one per 16th: degree ("0", "4", "7", "-2", "3b", "5#"), '-' hold, '.' rest. */
  lead?: string;
  leadVoice?: LeadVoice;
  /** Lead octave shift (+1 / -1). Default 0 = degree 0 is the tonic in octave 4. */
  leadOctave?: number;
  /** Add a parallel harmony line N scale steps ABOVE the lead (2 = diatonic third, 4 = fifth, -3 = sixth below ...). */
  harmony?: number;
  /** Second melody (counter-melody, arpeggio, call-and-response). Same notation as lead. */
  counter?: string;
  counterVoice?: LeadVoice;
  counterOctave?: number;
  /** Drum groove for this section: a shared groove name from grooves.ts or an inline Groove. */
  drums?: string | Groove;
  /** Groove used on the LAST bar of the section (drum fill into the next section). */
  fill?: string | Groove;
  /** Crash cymbal + kick on the first beat of the section. Default true. */
  crash?: boolean;
  /** Sustained pad on every bar root. */
  pad?: PadKind;
  /** Extra percussion layer. */
  perc?: PercKind;
  /** 0..1.2 overall loudness of this section (dynamics!). Default 1. */
  energy?: number;
}

export interface SongDef {
  /** LOCKED constant tempo. Never changes during play. */
  bpm: number;
  /** Tonic note name, e.g. 'E', 'F#', 'Bb'. Guitars sit in octave 2, the lead in octave 4. */
  key: string;
  mode: Mode;
  /** 0 = straight, up to 0.33 = heavy shuffle (delays every odd 16th). */
  swing?: number;
  sections: Record<string, Section>;
  /** Arrangement: section names played in order. */
  form: string[];
  /** Index in `form` where the song restarts after the last entry (skip intro on repeat). Default 0. */
  loopFrom?: number;
}
