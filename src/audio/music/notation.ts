// Parser / compiler / validator for the v2 song notation (see types.ts and docs/sound-engine-v2-spec.md).
import type { Groove, LeadVoice, Mode, PadKind, PercKind, Section, SongDef } from './types';
import { GROOVES } from './grooves';

export const SCALES: Record<Mode, number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  blues: [0, 3, 5, 6, 7, 10],
};

const NOTE_SEMIS: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

const C1 = 32.7032;
const semisToFreq = (semisFromC1: number): number => C1 * Math.pow(2, semisFromC1 / 12);

const DEG_RE = /^(-?\d+)([b#]?)$/;

export type GuitarKind = 'chug' | 'open' | 'harm';

export interface NoteEv {
  freq: number;
  steps: number; // duration in 16ths
}

export interface CompiledStep {
  energy: number;
  guitar?: NoteEv & { kind: GuitarKind };
  bass?: NoteEv;
  lead?: NoteEv & { voice: LeadVoice };
  harmony?: NoteEv & { voice: LeadVoice };
  counter?: NoteEv & { voice: LeadVoice };
  kick?: number; // velocity 0..1.3
  snare?: { vel: number; type: 'hit' | 'ghost' | 'flam' };
  hat?: 'x' | 'X' | 'o' | 'r' | 'b' | 'c' | 'h';
  tom?: 'h' | 'm' | 'l';
  pad?: NoteEv & { kind: PadKind };
  perc?: PercKind;
  /** Position inside the bar 0..15 and bar index inside the section (for perc layers). */
  b: number;
  barInSection: number;
  sectionBars: number;
}

export interface CompiledSong {
  bpm: number;
  swing: number;
  steps: CompiledStep[];
  loopStartStep: number;
}

/** Split a step string into tokens: whitespace-separated if it contains spaces, else one char per token. */
export function tokenize(pattern: string): string[] {
  const p = pattern.trim();
  if (/\s/.test(p)) return p.split(/\s+/);
  return p.replace(/\|/g, '').split('');
}

function charTokens(pattern: string): string[] {
  return pattern.replace(/[\s|]/g, '').split('');
}

class SongCtx {
  readonly scale: number[];
  readonly tonic: number; // semitone 0..11
  constructor(readonly def: SongDef) {
    this.scale = SCALES[def.mode];
    this.tonic = NOTE_SEMIS[def.key] ?? 4;
  }
  /** Semitone offset from tonic for a degree token, or null if invalid. */
  degSemis(tok: string): number | null {
    const m = DEG_RE.exec(tok);
    if (!m) return null;
    const d = parseInt(m[1], 10);
    const len = this.scale.length;
    const oct = Math.floor(d / len);
    const idx = d - oct * len;
    let s = this.scale[idx] + 12 * oct;
    if (m[2] === 'b') s -= 1;
    if (m[2] === '#') s += 1;
    return s;
  }
  /** Guitar root frequency for a chord token. Degrees 0..6 are folded into a tight drop-tuned range. */
  chordFreq(tok: string): number {
    let s = this.degSemis(tok) ?? 0;
    const d = parseInt(tok, 10);
    if (d >= 0 && d < this.scale.length) {
      while (s > 6) s -= 12;
      while (s < -5) s += 12;
    }
    const tonicSemis = this.tonic <= 4 ? 12 + this.tonic : this.tonic; // C2..E2 or F1..B1
    return semisToFreq(tonicSemis + s);
  }
  leadFreq(tok: string, octaveShift = 0): number | null {
    const s = this.degSemis(tok);
    if (s === null) return null;
    return semisToFreq(36 + this.tonic + s + 12 * octaveShift); // tonic in octave 4
  }
  /** Degree token shifted by N scale steps (for diatonic harmony). */
  shiftDeg(tok: string, by: number): string {
    const m = DEG_RE.exec(tok);
    if (!m) return tok;
    return `${parseInt(m[1], 10) + by}${m[2]}`;
  }
}

function resolveGroove(g: string | Groove | undefined): Groove | null {
  if (!g) return null;
  if (typeof g === 'string') return GROOVES[g] ?? null;
  return g;
}

/** Expand a pattern to exactly n tokens by looping (or truncating). */
function loopTo(tokens: string[], n: number): string[] {
  if (tokens.length === 0) return [];
  const out: string[] = new Array(n);
  for (let i = 0; i < n; i++) out[i] = tokens[i % tokens.length];
  return out;
}

/** Duration (in steps) of the event at i: itself + following '-' holds. */
function holdLen(tokens: string[], i: number): number {
  let n = 1;
  while (i + n < tokens.length && tokens[i + n] === '-') n++;
  return n;
}

function compileMelody(
  ctx: SongCtx,
  pattern: string | undefined,
  n: number,
  octave: number,
  shift: number,
): Array<NoteEv | undefined> {
  const out: Array<NoteEv | undefined> = new Array(n);
  if (!pattern) return out;
  const toks = loopTo(tokenize(pattern), n);
  for (let i = 0; i < n; i++) {
    const t = toks[i];
    if (t === '-' || t === '.') continue;
    const f = ctx.leadFreq(shift ? ctx.shiftDeg(t, shift) : t, octave);
    if (f !== null) out[i] = { freq: f, steps: holdLen(toks, i) };
  }
  return out;
}

function compileSection(ctx: SongCtx, sec: Section): CompiledStep[] {
  const chords = tokenize(sec.chords);
  const bars = Math.max(1, chords.length);
  const n = bars * 16;
  const chordF = chords.map((c) => ctx.chordFreq(c));
  const rootAt = (i: number) => chordF[Math.floor(i / 16)] ?? chordF[0];
  const energy = sec.energy ?? 1;

  const riff = sec.riff ? loopTo(charTokens(sec.riff), n) : [];
  const bass = sec.bass ? loopTo(charTokens(sec.bass), n) : null;
  const lead = compileMelody(ctx, sec.lead, n, sec.leadOctave ?? 0, 0);
  const harm = sec.harmony ? compileMelody(ctx, sec.lead, n, sec.leadOctave ?? 0, sec.harmony) : null;
  const counter = compileMelody(ctx, sec.counter, n, sec.counterOctave ?? 0, 0);
  const groove = resolveGroove(sec.drums);
  const fill = resolveGroove(sec.fill);
  const leadVoice = sec.leadVoice ?? 'guitar';
  const counterVoice = sec.counterVoice ?? 'bell';

  const steps: CompiledStep[] = [];
  for (let i = 0; i < n; i++) {
    const b = i % 16;
    const bar = Math.floor(i / 16);
    const st: CompiledStep = { energy, b, barInSection: bar, sectionBars: bars };
    const root = rootAt(i);

    // Rhythm guitar
    const r = riff[i];
    if (r && r !== '-' && r !== '.') {
      const len = holdLen(riff, i);
      if (r === 'x') st.guitar = { kind: 'chug', freq: root, steps: 1 };
      else if (r === 'o') st.guitar = { kind: 'open', freq: root, steps: len };
      else if (r === 'a') st.guitar = { kind: 'open', freq: root * Math.pow(2, 3 / 12), steps: len };
      else if (r === 'b') st.guitar = { kind: 'open', freq: root * Math.pow(2, 1 / 12), steps: len };
      else if (r === 'f') st.guitar = { kind: 'open', freq: root * Math.pow(2, 7 / 12), steps: len };
      else if (r === 'h') st.guitar = { kind: 'harm', freq: root, steps: Math.max(2, len) };
    }

    // Bass
    if (bass) {
      const c = bass[i];
      if (c && c !== '-' && c !== '.') {
        const len = holdLen(bass, i);
        const base = root / 2;
        const nextRoot = chordF[Math.floor(i / 16) + 1] ?? chordF[0];
        const third = Math.pow(2, (ctx.scale[2] ?? 3) / 12);
        const sixth = Math.pow(2, (ctx.scale[5] ?? 8) / 12);
        const f =
          c === 'f'
            ? base * Math.pow(2, 7 / 12)
            : c === 'o'
              ? base * 2
              : c === 'n'
                ? nextRoot / 2
                : c === 'c'
                  ? (nextRoot / 2) * Math.pow(2, -1 / 12)
                  : c === 't'
                    ? base * third
                    : c === 's'
                      ? base * sixth
                      : base;
        st.bass = { freq: f, steps: len };
      }
    } else if (st.guitar && st.guitar.kind !== 'harm') {
      st.bass = { freq: st.guitar.freq / 2, steps: st.guitar.steps };
    }

    if (lead[i]) st.lead = { ...lead[i]!, voice: leadVoice };
    if (harm && harm[i]) st.harmony = { ...harm[i]!, voice: leadVoice };
    if (counter[i]) st.counter = { ...counter[i]!, voice: counterVoice };

    // Drums (fill replaces the groove on the last bar)
    const g = fill && bar === bars - 1 ? fill : groove;
    if (g) {
      const at = (lane: string | undefined) => {
        if (!lane) return '.';
        const t = charTokens(lane);
        return t.length ? t[i % t.length] : '.';
      };
      const k = at(g.kick);
      if (k === 'x') st.kick = 1;
      else if (k === 'X') st.kick = 1.2;
      const s = at(g.snare);
      if (s === 'x') st.snare = { vel: 1, type: 'hit' };
      else if (s === 'X') st.snare = { vel: 1.2, type: 'hit' };
      else if (s === 'g') st.snare = { vel: 0.3, type: 'ghost' };
      else if (s === 'f') st.snare = { vel: 1.1, type: 'flam' };
      const h = at(g.hat);
      if ('xXorbch'.includes(h) && h !== '.') st.hat = h as CompiledStep['hat'];
      const tm = at(g.tom);
      if (tm === 'h' || tm === 'm' || tm === 'l') st.tom = tm;
    }
    if (i === 0 && sec.crash !== false) {
      st.hat = 'c';
      st.kick = Math.max(st.kick ?? 0, 1.1);
    }

    if (sec.pad && b === 0) st.pad = { kind: sec.pad, freq: root, steps: 16 };
    if (sec.perc) st.perc = sec.perc;
    steps.push(st);
  }
  return steps;
}

export function compileSong(def: SongDef): CompiledSong {
  const ctx = new SongCtx(def);
  const cache = new Map<string, CompiledStep[]>();
  const steps: CompiledStep[] = [];
  let loopStartStep = 0;
  def.form.forEach((name, idx) => {
    if (idx === (def.loopFrom ?? 0)) loopStartStep = steps.length;
    const sec = def.sections[name];
    if (!sec) return;
    let c = cache.get(name);
    if (!c) {
      c = compileSection(ctx, sec);
      cache.set(name, c);
    }
    for (const s of c) steps.push(s);
  });
  if (steps.length === 0) {
    steps.push({ energy: 1, b: 0, barInSection: 0, sectionBars: 1 });
  }
  return { bpm: def.bpm, swing: Math.min(0.33, Math.max(0, def.swing ?? 0)), steps, loopStartStep };
}

// ---------------------------------------------------------------------------------------------
// Validation (used by `npm run songs:check` and logged in dev builds)
// ---------------------------------------------------------------------------------------------

const RIFF_OK = new Set(['x', 'o', '-', '.', 'a', 'b', 'f', 'h']);
const BASS_OK = new Set(['r', 'f', 'o', 'n', 'c', 't', 's', '-', '.']);
const LANES: Record<keyof Groove, Set<string>> = {
  kick: new Set(['x', 'X', '.']),
  snare: new Set(['x', 'X', 'g', 'f', '.']),
  hat: new Set(['x', 'X', 'o', 'r', 'b', 'c', 'h', '.']),
  tom: new Set(['h', 'm', 'l', '.']),
};

function checkGroove(where: string, g: string | Groove | undefined, errs: string[]): void {
  if (g === undefined) return;
  if (typeof g === 'string') {
    if (!GROOVES[g]) errs.push(`${where}: unknown groove "${g}"`);
    return;
  }
  (Object.keys(LANES) as Array<keyof Groove>).forEach((lane) => {
    const p = g[lane];
    if (p === undefined) {
      if (lane !== 'tom') errs.push(`${where}.${lane}: missing lane`);
      return;
    }
    const t = charTokens(p);
    if (t.length !== 16 && t.length !== 32) errs.push(`${where}.${lane}: ${t.length} steps (must be 16 or 32)`);
    t.forEach((c) => {
      if (!LANES[lane].has(c)) errs.push(`${where}.${lane}: bad char "${c}"`);
    });
  });
}

export function validateSong(name: string, def: SongDef): string[] {
  const errs: string[] = [];
  if (!(def.bpm >= 60 && def.bpm <= 220)) errs.push(`${name}: bpm ${def.bpm} out of range`);
  if (NOTE_SEMIS[def.key] === undefined) errs.push(`${name}: unknown key "${def.key}"`);
  if (!SCALES[def.mode]) errs.push(`${name}: unknown mode "${def.mode}"`);
  if (!def.form.length) errs.push(`${name}: empty form`);
  def.form.forEach((s) => {
    if (!def.sections[s]) errs.push(`${name}: form references unknown section "${s}"`);
  });
  if ((def.loopFrom ?? 0) >= def.form.length) errs.push(`${name}: loopFrom outside form`);
  for (const [sn, sec] of Object.entries(def.sections)) {
    const w = `${name}.${sn}`;
    const chords = tokenize(sec.chords);
    if (!chords.length) errs.push(`${w}: no chords`);
    chords.forEach((c) => {
      if (!DEG_RE.test(c)) errs.push(`${w}.chords: bad token "${c}"`);
    });
    const n = chords.length * 16;
    const stepCheck = (field: string, toks: string[], ok: (t: string) => boolean) => {
      if (toks.length % 16 !== 0) errs.push(`${w}.${field}: ${toks.length} steps (must be a multiple of 16)`);
      if (toks.length > n) errs.push(`${w}.${field}: ${toks.length} steps is longer than the section (${n})`);
      toks.forEach((t, i) => {
        if (!ok(t)) errs.push(`${w}.${field}: bad token "${t}" at step ${i}`);
      });
    };
    if (sec.riff) stepCheck('riff', charTokens(sec.riff), (t) => RIFF_OK.has(t));
    if (sec.bass) stepCheck('bass', charTokens(sec.bass), (t) => BASS_OK.has(t));
    const mel = (t: string) => t === '-' || t === '.' || DEG_RE.test(t);
    if (sec.lead) stepCheck('lead', tokenize(sec.lead), mel);
    if (sec.counter) stepCheck('counter', tokenize(sec.counter), mel);
    checkGroove(`${w}.drums`, sec.drums, errs);
    checkGroove(`${w}.fill`, sec.fill, errs);
    if (sec.energy !== undefined && (sec.energy < 0 || sec.energy > 1.3)) errs.push(`${w}: energy out of range`);
  }
  return errs;
}

/** Length of one full pass (seconds) and of the looping part — handy for the check script. */
export function songDuration(def: SongDef): { total: number; loop: number; bars: number } {
  const c = compileSong(def);
  const step = 60 / def.bpm / 4;
  return { total: c.steps.length * step, loop: (c.steps.length - c.loopStartStep) * step, bars: c.steps.length / 16 };
}
