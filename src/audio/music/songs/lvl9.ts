// LEVEL 9 — THE ROASTERY. F minor, 128 BPM (locked). Industrial grinding metal with steel anvil percussion.
// Hook idea: 4-bar A A' A B over Fm Fm Db Fm — a syncopated, late-entry chug cell (rest on beat 1, chord tone on beat 3),
// repeated, moved up to Db, then an answer that resolves to the tonic. Teased by synth, played by distorted guitar.
// Round 2: bouncy root/octave/approach bass in verse, pre and chorus; brass fanfare answers the guitar in the verse
//   (verse2 echoes the hook on pluck), pluck answers the hook in the last chorus; one major-third lift (2#) in chorus2.
// Form: intro / verse / pre / chorus / verse2 / pre / chorus / breakdown / solo / chorus2.
// Grooves: build, industrial, groove, chorusOpen, halftime, dbeat; steel perc throughout; verse2 carries the hook on pluck.
import type { Section, SongDef } from '../types';

const HOOK =
  '. . 0 . 0 2 . 2 0 . 4 - 3 - 2 . ' +
  '. . 0 . 0 2 . 2 0 . 4 - 3 - 4 . ' +
  '. . 5 . 5 7 . 7 5 . 9 - 8 - 7 . ' +
  '0 - 0 2 . 4 - 3 0 - 2 - 0 - - .';

// Last chorus lift: the "2" in bar 1 becomes the raised third (2#) — one bright note, the hook shape stays.
const HOOK_LIFT =
  '. . 0 . 0 2 . 2 0 . 4 - 3 - 2# . ' +
  '. . 0 . 0 2 . 2 0 . 4 - 3 - 4 . ' +
  '. . 5 . 5 7 . 7 5 . 9 - 8 - 7 . ' +
  '0 - 0 2 . 4 - 3 0 - 2 - 0 - - .';

// Brass fanfare in the gaps of the verse lead (empty bars 1 + 3, downbeat stab before the guitar answer).
const VERSE_ANSWER =
  '0 . . 4 . . 7 - . . . . . . . . ' +
  '0 . . . . . 4 . . . . . . . . . ' +
  '5 . . 9 . . 12 - . . . . . . . . ' +
  '5 . . . . . 9 . . . . . . . . .';

// The hook itself, played only in the empty bars of the verse (bars 1 and 3).
const VERSE_HOOK =
  '. . 0 . 0 2 . 2 0 . 4 - 3 - 2 . ' +
  '. . . . . . . . . . . . . . . . ' +
  '. . 5 . 5 7 . 7 5 . 9 - 8 - 7 . ' +
  '. . . . . . . . . . . . . . . . ';

// Brass/pluck answer in the gaps of the chorus hook (all notes start where the lead rests or holds).
const CHORUS_ANSWER =
  '4 . . 4 . . 2 . . . . . . 3 . 2 ' +
  '4 . . 4 . . 2 . . . . . . 4 . 5 ' +
  '7 . . 7 . . 5 . . . . . . 7 . 9 ' +
  '. . . . 2 . 4 . . 0 . . . 0 . .';

const verse: Section = {
  chords: '0 0 5 5',
  riff:
    'x.xx.xx.x.xx.xx.' +
    'x.xx.xx.xx.x.xo.',
  bass:
    'r.r.o.r.r.o.r.o.' +
    'r.r.r.o.r.n.r.c.' +
    'r.f.r.o.r.f.r.o.' +
    'r.f.r.o.r.n.r.c.',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 . 5 - 3 - 0 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 9 . 7 - 5 - 7 .',
  leadVoice: 'guitar',
  counter: VERSE_ANSWER,
  counterVoice: 'brass',
  drums: 'industrial',
  fill: 'fillSnare',
  perc: 'steel',
  energy: 0.95,
};

const pre: Section = {
  chords: '6 6 5 5',
  riff: 'o---x.x.o---x.x.',
  bass:
    'r.o.r.f.r.o.r.f.' +
    'r.o.r.f.r.n.r.c.' +
    'r.o.r.f.r.o.r.f.' +
    'r.o.r.f.r.o.r.o.',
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
  bass: 'r.o.r.o.r.o.r.o.',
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
    verse2: { ...verse, counter: VERSE_HOOK, counterVoice: 'pluck', counterOctave: 0 },
    pre,
    chorus,
    chorus2: {
      ...chorus,
      lead: HOOK_LIFT,
      leadOctave: 1,
      harmony: undefined,
      counter: CHORUS_ANSWER,
      counterVoice: 'pluck',
      counterOctave: 0,
      energy: 1.15,
    },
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
