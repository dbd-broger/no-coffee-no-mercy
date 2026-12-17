// LVL3 — CAFÉ DISTRICT. Dark gothic industrial rock in D minor, 130 BPM (locked): church organ, cold synth, stomp beat.
// Mood: neon rain on the café windows, stained-glass menace, a slow mechanical strut.
// Hook: a 4-bar brooding tune — long held root, a quick 3-note run (G-F-D), long fifth, step down to the tonic;
//   ends on a bVI (Bb) bar that resolves back to D: chords Dm Dm Dm Bb.
// Form: intro (synth hook, quiet) -> verse (industrial chug, synth answers) -> pre (twin guitar rise) -> chorus
//   (organ hook + 3rd) -> verse2 (organ hook over the verse groove) -> chorus2 (synth hook + guitar counter)
//   -> breakdown (half-time, big organ) -> solo -> final chorus (organ hook an octave up, loudest).
import type { Section, SongDef } from '../types';

// Chords for the hook: '0 0 0 5' (Dm Dm Dm Bb). A A' A B, answer resolves to degree 0.
const HOOK =
  '0 - - - 3 2 0 - 4 - - - 2 - 0 - ' +
  '0 - - - 3 2 0 - 4 - - - 5 - 4 - ' +
  '0 - - - 3 2 0 - 4 - - - 2 - 0 - ' +
  '5 - 4 - 2 - 0 - 2 - - - 0 - - - ';

// Counter-melody for the second chorus (chords '0 0 0 5'): slow open intervals under the hook.
const COUNTER =
  '4 - - - - - 2 - 4 - - - 7 - 4 - ' +
  '4 - - - - - 2 - 7 - - - 4 - 2 - ' +
  '4 - - - - - 2 - 4 - - - 7 - 4 - ' +
  '5 - - - - - 2 - 5 - - - 7 - 9 - ';

const verse: Section = {
  chords: '0 0 5 6 0 0 5 6',
  riff: 'x.x.x.x.o---x-x-',
  bass: 'r.r.r.r.r---r.r-',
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
  drums: 'industrial',
  fill: 'fillStop',
  pad: 'organ',
  energy: 0.92,
};

const chorus: Section = {
  chords: '0 0 0 5 0 0 0 5',
  riff: 'o---o---x-o-x-o-',
  bass: 'r---r---r-r-r-r-',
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
      bass: 'r---r-r-r---r-r-',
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
    verse2: {
      chords: '0 0 0 5 0 0 0 5',
      riff: verse.riff,
      bass: verse.bass,
      counter: HOOK,
      counterVoice: 'organ',
      drums: 'industrial',
      fill: 'fillFlam',
      pad: 'organ',
      energy: 0.96,
    },
    chorus2: {
      chords: '0 0 0 5',
      riff: chorus.riff,
      bass: chorus.bass,
      lead: HOOK,
      leadVoice: 'synth',
      counter: COUNTER,
      counterVoice: 'guitar',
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
