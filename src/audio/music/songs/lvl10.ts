// LEVEL 10 — SECRET LAB SECTOR B. D harmonic minor, 158 BPM (locked). Cyber-thrash with alarm percussion & synth leads.
// Hook idea: 4-bar A A' A B over Dm Dm Bb Bb — snappy staccato 16th cell with the harmonic-minor b6->7 leap (degrees 5->6),
// repeated with a changed tail, moved onto the bVI chord, then an answer that settles on degree 7 (tonic octave) near that chord.
// Form: intro / verse / pre / chorus / verse2 / pre / chorus / breakdown / solo / chorus2.
// Grooves: build, cyber, groove, dbeat, halftime, skank; alarm perc; voices chip/synth/bell.
import type { Section, SongDef } from '../types';

const HOOK =
  '0 . 0 4 . 6 5 4 0 . 2 4 . 4 2 . ' +
  '0 . 0 4 . 6 5 4 0 . 2 4 . 5 . . ' +
  '5 . 5 7 . 9 8 7 5 . 7 9 . 9 7 . ' +
  '7 - 7 9 . 10 - 9 7 - 5 - 7 - - .';

const verse: Section = {
  chords: '0 0 5 5',
  riff:
    'xx.xx.xxx.xx.xx.' +
    'xxx.xx.xxx.x.xx.',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 . 5 . 4 . 0 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 7 . 9 . 7 . 5 .',
  leadVoice: 'synth',
  drums: 'cyber',
  fill: 'fillSnare',
  perc: 'alarm',
  energy: 0.95,
};

const pre: Section = {
  chords: '4 4 5 5',
  riff: 'o-x.o-x.o-x.o-x.',
  bass: 'r.r.r.r.r.r.r.r.',
  lead:
    '4 - - - 6 - 8 - 4 - - - 6 - 4 - ' +
    '4 - - - 6 - 8 - 6 - 5 - 4 - - - ' +
    '5 - - - 7 - 9 - 5 - - - 7 - 9 - ' +
    '7 - 9 - 7 - 5 - 7 - - - 5 - - -',
  leadVoice: 'synth',
  harmony: 2,
  drums: 'groove',
  fill: 'fillRoll',
  perc: 'alarm',
  energy: 1,
};

const chorus: Section = {
  chords: '0 0 5 0',
  riff: 'o--x.o--x.o--x.x',
  lead: HOOK,
  leadVoice: 'synth',
  harmony: 2,
  drums: 'dbeat',
  fill: 'fillToms',
  perc: 'alarm',
  energy: 1.1,
};

export const lvl10: SongDef = {
  bpm: 158,
  key: 'D',
  mode: 'harmonicMinor',
  sections: {
    intro: {
      chords: '0 0 5 0',
      riff: 'o---x---o-x-x---',
      lead: HOOK,
      leadVoice: 'chip',
      drums: 'build',
      fill: 'fillRoll',
      perc: 'alarm',
      energy: 0.75,
    },
    verse,
    verse2: { ...verse, counter: HOOK, counterVoice: 'bell', counterOctave: 1 },
    pre,
    chorus,
    chorus2: { ...chorus, leadOctave: 1, energy: 1.15 },
    breakdown: {
      chords: '0 0 6 0',
      riff: 'o-----x.x.x.x.x.',
      bass: 'r-----r.r.r.r.r.',
      drums: 'halftime',
      fill: 'fillTomGallop',
      perc: 'alarm',
      energy: 0.6,
    },
    solo: {
      chords: '0 2 4 0',
      riff: 'xx.xx.xx.xx.xx.x',
      lead:
        '0 2 4 0 2 4 6 4 0 2 4 0 2 4 2 0 ' +
        '2 4 6 2 4 6 8 6 2 4 6 2 4 6 5 4 ' +
        '4 6 8 4 6 8 10 8 4 6 8 4 6 8 7 6 ' +
        '0 4 7 8 7 4 2 4 0 - - - - - - -',
      leadVoice: 'synth',
      harmony: 2,
      drums: 'skank',
      fill: 'fillKickRun',
      perc: 'alarm',
      energy: 1.05,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'pre', 'chorus', 'breakdown', 'solo', 'chorus2'],
  loopFrom: 1,
};
