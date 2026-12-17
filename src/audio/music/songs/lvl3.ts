// LVL3 — CAFÉ DISTRICT. Dark gothic industrial rock in D minor, 130 BPM (locked): church organ, cold synth, stomp beat.
// Mood: neon rain on the café windows, stained-glass menace, a slow mechanical strut.
// Hook: a 4-bar brooding tune — long held root, a quick 3-note run (G-F-D), long fifth, step down to the tonic;
//   ends on a bVI (Bb) bar that resolves back to D: chords Dm Dm Dm Bb.
// Form: intro (synth hook, quiet) -> verse (industrial chug, synth answers) -> pre (twin guitar rise) -> chorus
//   (organ hook + 3rd) -> verse2 (organ hook over the verse groove) -> chorus2 (synth hook + guitar counter)
//   -> breakdown (half-time, big organ) -> solo -> final chorus (organ hook an octave up, loudest).
// Round 2: bouncy root/octave/fifth bass with thirds on the Dm bars and c/n walk-ups in verse, pre, chorus; brass
//   call-&-response stabs in the verse gaps; organ HOOK in verse2 now the only melody; chorus2 = brass hook with a
//   marimba (pluck) tag in its new bar-4 gap (bright 2# = F# lift).
import type { Section, SongDef } from '../types';

// Chords for the hook: '0 0 0 5' (Dm Dm Dm Bb). A A' A B, answer resolves to degree 0.
const HOOK =
  '0 - - - 3 2 0 - 4 - - - 2 - 0 - ' +
  '0 - - - 3 2 0 - 4 - - - 5 - 4 - ' +
  '0 - - - 3 2 0 - 4 - - - 2 - 0 - ' +
  '5 - 4 - 2 - 0 - 2 - - - 0 - - - ';

// Round 2: bouncier HOOK variant for chorus2 — same notes, but the last tonic is staccato (4-step gap at the end of
// bar 4) so the pluck can answer.
const HOOK_BNC =
  '0 - - - 3 2 0 - 4 - - - 2 - 0 - ' +
  '0 - - - 3 2 0 - 4 - - - 5 - 4 - ' +
  '0 - - - 3 2 0 - 4 - - - 2 - 0 - ' +
  '5 - 4 - 2 - 0 - 2 - - - 0 . . . ';

// Round 2: brass answers to the verse synth lead, only in the gaps (bars 1-4/6-7 steps 4-7, bar 5 steps 12-15).
// Chords: Dm Dm Bb C Dm Dm Bb C.
const VERSE_ANS =
  '. . . . 4 - 3 - . . . . . . . . ' +
  '. . . . 4 - 3 - . . . . . . . . ' +
  '. . . . 5 - 7 - . . . . . . . . ' +
  '. . . . 6 - 8 - . . . . . . . . ' +
  '. . . . . . . . . . . . 4 - 3 - ' +
  '. . . . 3 - 2 - . . . . . . . . ' +
  '. . . . 5 - 7 - . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ';

// Round 2: marimba tag answering the brass hook in its bar-4 gap (steps 13-15). The raised third 2# (F# over Dm) makes
// the last answer land on a bright D-major tonic — the single Nintendo-bright moment of the track.
const CHORUS_TAG =
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . . 2# - 0 ';

const verse: Section = {
  chords: '0 0 5 6 0 0 5 6',
  riff: 'x.x.x.x.o---x-x-',
  // 8-bar bass: third (t) on the Dm bars, plain root/fifth on the Bb and C bars, c/n walk-up in every bar.
  bass:
    'r.o.t.o.r.f.r.cn' +
    'r.o.t.o.r.f.r.cn' +
    'r.o.r.f.r.o.r.cn' +
    'r.o.r.f.r.o.r.cn' +
    'r.o.t.o.r.f.r.cn' +
    'r.o.t.o.r.f.r.cn' +
    'r.o.r.f.r.o.r.cn' +
    'r.o.r.f.r.o.r.cn',
  lead:
    '. . . . . . . . 4 - 2 - 0 . . . ' +
    '. . . . . . . . 7 - 4 - 2 . . . ' +
    '. . . . . . . . 5 - 7 - 9 . . . ' +
    '. . . . . . . . 6 - 8 - 10 . . . ' +
    '. . . 4 . 5 . 4 . 2 . 0 . . . . ' +
    '. . . . . . . . 7 - 5 - 4 - 2 - ' +
    '. . . . . . . . 5 - 7 - 9 - 7 - ' +
    '. . 6 . 7 . 8 . 10 . 8 . 6 . 5 . ',
  leadVoice: 'synth',
  counter: VERSE_ANS,
  counterVoice: 'brass',
  drums: 'industrial',
  fill: 'fillStop',
  pad: 'organ',
  energy: 0.92,
};

const chorus: Section = {
  chords: '0 0 0 5 0 0 0 5',
  riff: 'o---o---x-o-x-o-',
  // 4-bar bass: t = F on the Dm bars, plain on the Bb bar.
  bass:
    'r.o.t.o.r.f.r.cn' +
    'r.o.t.o.r.f.r.cn' +
    'r.o.t.o.r.f.r.cn' +
    'r.o.r.f.r.o.r.n.',
  lead: HOOK,
  leadVoice: 'organ',
  harmony: 2,
  drums: 'stomp',
  fill: 'fillToms',
  pad: 'strings',
  energy: 1.06,
};

export const lvl3: SongDef = {
  bpm: 130,
  key: 'D',
  mode: 'minor',
  sections: {
    intro: {
      chords: '0 0 0 5',
      riff: 'o-------x-x-x---',
      bass: 'r-------r-r-r---',
      lead: HOOK,
      leadVoice: 'synth',
      drums: 'pulse',
      fill: 'fillSnare',
      pad: 'organ',
      crash: false,
      energy: 0.58,
    },
    verse,
    pre: {
      chords: '3 5 6 6',
      riff: 'o---o-x-o---o-x-',
      bass: 'r.o.r.f.r.o.r.cn',
      lead:
        '3 - - - 5 - - - 7 - - - 5 - 3 - ' +
        '5 - - - 7 - - - 9 - - - 7 - 5 - ' +
        '6 - - - 8 - - - 10 - - - 8 - 6 - ' +
        '8 - 7 - 6 - 8 - 10 - 8 - 6 - 4 - ',
      leadVoice: 'guitar',
      harmony: 2,
      drums: 'rockDrive',
      fill: 'fillSnare',
      pad: 'organ',
      energy: 1,
    },
    chorus,
    // Hook #2: organ HOOK over the verse groove (no synth lead -> the hook is the only melody).
    verse2: {
      ...verse,
      chords: '0 0 0 5 0 0 0 5',
      lead: undefined,
      counter: HOOK,
      counterVoice: 'organ',
      drums: 'industrial',
      fill: 'fillFlam',
      pad: 'organ',
      energy: 0.96,
    },
    // Second chorus: brass hook (no harmony) + pluck tag answering in the new bar-4 gap.
    chorus2: {
      chords: '0 0 0 5',
      riff: chorus.riff,
      bass: chorus.bass,
      lead: HOOK_BNC,
      leadVoice: 'brass',
      counter: CHORUS_TAG,
      counterVoice: 'pluck',
      drums: 'stomp',
      fill: 'fillFlam',
      energy: 1.12,
    },
    breakdown: {
      chords: '0 0 5 1b',
      riff: 'o-----x-x-x-o-x-',
      bass: 'r-----r-r-r-r-r-',
      drums: 'halftime',
      fill: 'fillTomGallop',
      pad: 'organ',
      energy: 0.62,
    },
    solo: {
      chords: '0 2 5 6 0 2 5 0',
      riff: 'xxo-xxo-xxo-xxo-',
      lead:
        '0 2 4 7 4 2 0 2 4 - 7 - 9 - 7 - ' +
        '2 4 6 9 6 4 2 4 6 - 9 - 11 - 9 - ' +
        '5 7 9 12 9 7 5 7 9 - 12 - 9 - 7 - ' +
        '6 8 10 13 10 8 6 8 10 - 13 - 12 - 10 - ' +
        '7 - 4 - 2 - 0 - 2 4 7 9 4 7 4 2 ' +
        '2 4 2 0 2 4 6 4 2 - 4 - 6 - 9 - ' +
        '5 7 9 7 9 7 5 4 5 - 7 - 9 - 7 - ' +
        '7 - 6 - 4 - 2 - 0 - 2 - 4 - 0 - ',
      leadVoice: 'guitar',
      drums: 'cyber',
      fill: 'fillKickRun',
      energy: 1.05,
    },
    chorusFinal: {
      chords: '0 0 0 5 0 0 0 5',
      riff: chorus.riff,
      bass: chorus.bass,
      lead: HOOK,
      leadVoice: 'organ',
      leadOctave: 1,
      harmony: 2,
      drums: 'stomp',
      fill: 'fillRoll',
      pad: 'strings',
      energy: 1.2,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'chorus2', 'breakdown', 'solo', 'chorusFinal'],
  loopFrom: 1,
};
