// LEVEL 11 — MUTAGEN REACTOR. E phrygian, 168 BPM (locked). Blackened speed metal, blast beats, choir pad.
// Hook idea: 4-bar A A' A B over Em Em F Em — driving downbeat 16th cell with the phrygian b2 neighbour (degree 1),
// rest-capped, repeated with a changed tail, moved up to the bII chord, then a broad answer resolving to the tonic.
// Round 2: bouncy root/octave/fifth/approach bass in verse, pre and chorus (t = minor third); brass fanfare answers
//   the verse, pluck echoes the hook in verse2 and answers the hook in chorus2; raised third (2#) in chorus2.
// Form: intro / verse / pre / chorus / verse2 / pre / chorus / breakdown / solo / chorus2.
// Grooves: build, blast, gallop, doubleKick, halftime, dbeat; choir pad throughout; voices chip(1x)/guitar/brass/pluck.
import type { Section, SongDef } from '../types';

const HOOK =
  '0 . 0 2 0 . 1 0 0 . 0 2 4 . 2 0 ' +
  '0 . 0 2 0 . 1 0 0 . 0 4 3 . 2 1 ' +
  '1 . 1 3 1 . 0 1 1 . 1 3 5 . 3 1 ' +
  '0 - 0 2 . 4 - 3 0 - 2 - 0 - - .';

// Last chorus lift: the "2" in bar 1 becomes the raised third (2#) — one bright note, the hook shape stays.
const HOOK_LIFT =
  '0 . 0 2 0 . 1 0 0 . 0 2 4 . 2# 0 ' +
  '0 . 0 2 0 . 1 0 0 . 0 4 3 . 2 1 ' +
  '1 . 1 3 1 . 0 1 1 . 1 3 5 . 3 1 ' +
  '0 - 0 2 . 4 - 3 0 - 2 - 0 - - .';

// Brass fanfare in the gaps of the verse lead (empty bars 1 + 3, downbeat stab before the guitar answers).
const VERSE_ANSWER =
  '0 . . 4 . . 7 - . . . . . . . . ' +
  '0 . . . . . 4 . . . . . . . . . ' +
  '6 . . 10 . . 13 - . . . . . . . . ' +
  '0 . . . . . 4 . . . . . . . . .';

// The hook itself, played only in the empty bars of the verse (bars 1 and 3).
const VERSE_HOOK =
  '0 . 0 2 0 . 1 0 0 . 0 2 4 . 2 0 ' +
  '. . . . . . . . . . . . . . . . ' +
  '1 . 1 3 1 . 0 1 1 . 1 3 5 . 3 1 ' +
  '. . . . . . . . . . . . . . . . ';

// Brass/pluck answer on the off-16ths of the chorus hook (every note starts where the lead rests or holds).
const CHORUS_ANSWER =
  '. 2 . . . . . . . 4 . . . 2 . . ' +
  '. 4 . . . . . . . 4 . . . 2 . . ' +
  '. 3 . . . . . . . 5 . . . 3 . . ' +
  '. 2 . . . . 4 . . 2 . . . 0 . .';

const verse: Section = {
  chords: '0 0 6 0',
  riff: 'x.xxx.xxx.xxx.xx',
  bass:
    'r.r.o.r.r.t.r.o.' +
    'r.r.o.r.r.o.n.c.' +
    'r.f.r.o.r.f.r.o.' +
    'r.f.r.o.r.t.r.o.',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 . 2 . 1 . 0 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 . 3 . 2 . 0 .',
  leadVoice: 'guitar',
  counter: VERSE_ANSWER,
  counterVoice: 'brass',
  drums: 'blast',
  fill: 'fillSnare',
  pad: 'choir',
  energy: 0.9,
};

const pre: Section = {
  chords: '6 6 1 1',
  riff: 'o-o-o-o-o-o-o-o-',
  bass:
    'r.o.r.f.r.o.r.f.' +
    'r.o.r.f.r.o.n.c.' +
    'r.f.r.o.r.f.r.o.' +
    'r.o.r.f.r.o.r.n.',
  lead:
    '6 - - - 8 - 10 - 6 - - - 8 - 6 - ' +
    '6 - - - 8 - 10 - 8 - 10 - 8 - 6 - ' +
    '1 - - - 3 - 5 - 1 - - - 3 - 5 - ' +
    '1 - - - 3 - 5 - 3 - 1 - 1 - - -',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'gallop',
  fill: 'fillRoll',
  pad: 'choir',
  energy: 0.95,
};

const chorus: Section = {
  chords: '0 0 1 0',
  riff: 'o--xo--xo--xo-x.',
  bass: 'r.o.r.o.r.o.r.o.',
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'doubleKick',
  fill: 'fillToms',
  pad: 'choir',
  energy: 1.05,
};

export const lvl11: SongDef = {
  bpm: 168,
  key: 'E',
  mode: 'phrygian',
  sections: {
    intro: {
      chords: '0 0 1 0',
      riff: 'o---x---o---x-x.',
      lead: HOOK,
      leadVoice: 'chip',
      drums: 'build',
      fill: 'fillRoll',
      pad: 'choir',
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
      energy: 1.1,
    },
    breakdown: {
      chords: '0 1 0 1',
      riff: 'o-----x.x.x.x.x.',
      bass: 'r-----r.r.r.r.r.',
      drums: 'halftime',
      fill: 'fillTomGallop',
      pad: 'choir',
      energy: 0.72,
    },
    solo: {
      chords: '0 2 1 0',
      riff: 'x.xxo.x.xx.xxo.x',
      lead:
        '0 2 4 0 2 4 2 0 0 2 4 0 2 4 5 4 ' +
        '2 4 6 2 4 6 4 2 2 4 6 2 4 6 8 6 ' +
        '1 3 5 1 3 5 3 1 1 3 5 1 3 5 1 3 ' +
        '0 4 7 9 7 4 2 4 0 - - - - - - -',
      leadVoice: 'guitar',
      drums: 'dbeat',
      fill: 'fillKickRun',
      pad: 'choir',
      energy: 0.98,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'pre', 'chorus', 'breakdown', 'solo', 'chorus2'],
  loopFrom: 1,
};
