// LEVEL 9 — THE ROASTERY. F minor, 128 BPM (locked). Industrial grinding metal with steel anvil percussion.
// Hook idea: 4-bar A A' A B over Fm Fm Db Fm — a syncopated, late-entry chug cell (rest on beat 1, chord tone on beat 3),
// repeated, moved up to Db, then an answer that resolves to the tonic. Teased by synth, played by distorted guitar.
// Form: intro / verse / pre / chorus / verse2 / pre / chorus / breakdown / solo / chorus2.
// Grooves: build, industrial, groove, chorusOpen, halftime, dbeat; steel perc throughout; verse2 carries the hook on bell.
import type { Section, SongDef } from '../types';

const HOOK =
  '. . 0 . 0 2 . 2 0 . 4 - 3 - 2 . ' +
  '. . 0 . 0 2 . 2 0 . 4 - 3 - 4 . ' +
  '. . 5 . 5 7 . 7 5 . 9 - 8 - 7 . ' +
  '0 - 0 2 . 4 - 3 0 - 2 - 0 - - .';

const verse: Section = {
  chords: '0 0 5 5',
  riff:
    'x.xx.xx.x.xx.xx.' +
    'x.xx.xx.xx.x.xo.',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 . 5 - 3 - 0 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 9 . 7 - 5 - 7 .',
  leadVoice: 'guitar',
  drums: 'industrial',
  fill: 'fillSnare',
  perc: 'steel',
  energy: 0.95,
};

const pre: Section = {
  chords: '6 6 5 5',
  riff: 'o---x.x.o---x.x.',
  bass: 'r---r.r.r---r.r.',
  lead:
    '6 - - - 8 - - - 6 - - - 5 - 4 - ' +
    '6 - - - 8 - - - 10 - 9 - 8 - 6 - ' +
    '5 - - - 7 - - - 9 - - - 8 - 7 - ' +
    '7 - - - 9 - - - 7 - 5 - 5 - - -',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'groove',
  fill: 'fillRoll',
  perc: 'steel',
  energy: 1,
};

const chorus: Section = {
  chords: '0 0 5 0',
  riff: 'o-x.o-x.o-x.x-x.',
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'chorusOpen',
  fill: 'fillToms',
  perc: 'steel',
  energy: 1.1,
};

export const lvl9: SongDef = {
  bpm: 128,
  key: 'F',
  mode: 'minor',
  sections: {
    intro: {
      chords: '0 0 5 0',
      riff: 'o-----x.x.x.x.x.',
      lead: HOOK,
      leadVoice: 'synth',
      drums: 'build',
      fill: 'fillRoll',
      perc: 'steel',
      energy: 0.7,
    },
    verse,
    verse2: { ...verse, counter: HOOK, counterVoice: 'bell', counterOctave: 1 },
    pre,
    chorus,
    chorus2: { ...chorus, leadOctave: 1, energy: 1.15 },
    breakdown: {
      chords: '0 0 1b 0',
      riff: 'o-------x.x.x.x.',
      bass: 'r-------r.r.r.r.',
      drums: 'halftime',
      fill: 'fillTomGallop',
      perc: 'steel',
      energy: 0.6,
    },
    solo: {
      chords: '0 3 5 0',
      riff: 'x.xxo.x.x.xxo.x.',
      lead:
        '0 2 4 0 2 4 7 4 0 2 4 0 2 4 5 4 ' +
        '3 5 7 3 5 7 10 7 3 5 7 3 5 7 8 7 ' +
        '5 7 9 5 7 9 12 9 5 7 9 5 7 9 10 9 ' +
        '0 4 7 9 7 4 2 4 0 - - - - - - -',
      leadVoice: 'guitar',
      drums: 'dbeat',
      fill: 'fillKickRun',
      perc: 'steel',
      energy: 1.05,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'pre', 'chorus', 'breakdown', 'solo', 'chorus2'],
  loopFrom: 1,
};
