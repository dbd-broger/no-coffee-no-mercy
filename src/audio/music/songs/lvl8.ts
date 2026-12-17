// LEVEL 8 — TOXIC BOG. Sludge / swamp doom, D blues, 96 BPM (locked), swing 0.18, half-time drums.
// Mood: slow, thick, bubbling swamp — organ pads, blue-note slides, lazy shuffle.
// Hook: 4 bars (A A' A B), long swung notes, blue note (Ab, degree 3) sliding to the fifth, answer A-Ab-G-D resolving to the tonic.
// Form: intro(organ) -> verse -> pre -> chorus(guitar+third) -> verse2(brass counter) -> breakdown(b5) -> solo(shuffle) -> chorus2.
// Round 2: organ hook counter gone — e-piano pluck answers in the verse, brass horn-section stabs in verse2 and chorus2,
// bouncy bass in verse/pre (r/o, r/f, t/s colour, n/c walk-ups); chorus2 horn answer lifts with a bright 2# (F#) to the end.
import type { Groove, Section, SongDef } from '../types';

const HOOK =
  '0 - . . 3 - 2 - 0 - - . . . . . ' +
  '0 - . . 3 - 2 - 0 - 4 - 5 - 4 - ' +
  '0 - . . 3 - 2 - 0 - - . . . . . ' +
  '4 - 3 - 2 - 0 - - - . . 0 - - -';

// Chorus: huge half-time swamp beat with open hats and a tom pickup.
const sludgeChorus: Groove = {
  kick: 'x..x..x...x..x..',
  snare: '........x.......',
  hat: 'o...o...o...o...',
  tom: '............m.l.',
};

// Breakdown: tritone trudge, half-time snare, loose toms and ride.
const sludgeBreak: Groove = {
  kick: 'x.....x...x.....',
  snare: '........x.......',
  hat: 'r.......r.......',
  tom: '....l.l...m.m.l.',
};

const verse: Section = {
  chords: '0 0 0 0 2 2 0 0',
  riff: 'x-x..xx-x--x..x.',
  bass:
    'r.o.r.o.r.f.r.n.' +
    'r.o.r.o.r.s.r.c.' +
    'r.o.r.o.r.t.r.o.' +
    'r.o.r.o.r.f.r.c.' +
    'r.o.r.o.r.s.r.n.' +
    'r.o.r.o.r.t.r.c.' +
    'r.o.r.o.r.s.r.o.' +
    'r.o.r.f.r.o.r.f.',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 0 - 3 - 2 - 0 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 - 5 - 4 - 3 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 2 - 5 - 4 - 2 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 - 3 - 2 - 0 -',
  counter:
    '0 . 4 . 0 . 3 . 0 . 4 . 2 . . . ' +
    '0 . 4 . 5 . 4 . . . . . . . . . ' +
    '0 . 4 . 0 . 3 . 0 . 4 . 2 . . . ' +
    '0 . 4 . 2 . 4 . . . . . . . . . ' +
    '2 . 0 . 2 . 5 . 2 . 0 . 1 . . . ' +
    '2 . 5 . 2 . 1 . . . . . . . . . ' +
    '0 . 4 . 0 . 3 . 0 . 4 . 2 . . . ' +
    '0 . 4 . 5 . 4 . . . . . . . . 0 ',
  leadVoice: 'guitar',
  counterVoice: 'pluck',
  drums: 'sludge',
  fill: 'fillFlam',
  pad: 'doom',
  energy: 0.95,
};

const pre: Section = {
  chords: '2 2 4 4',
  riff: 'o---o---o---o-o-',
  bass:
    'r.o.r.o.r.f.r.n.' +
    'r.o.r.f.r.o.r.n.' +
    'r.o.r.o.r.s.r.o.' +
    'r.o.r.f.r.o.r.f.',
  lead:
    '2 - - - 4 - - - 6 - - - 4 - - - ' +
    '2 - - - 4 - - - 6 - - - 4 - - - ' +
    '4 - - - 5 - - - 6 - - - 7 - - - ' +
    '8 - 7 - 6 - 5 - 4 - - - . . . . ',
  leadVoice: 'organ',
  harmony: 2,
  drums: 'halftime',
  fill: 'fillRoll',
  pad: 'doom',
  energy: 0.95,
};

const chorus: Section = {
  chords: '0 0 0 0',
  riff: 'o--o--o--o--o--o',
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: sludgeChorus,
  fill: 'fillToms',
  pad: 'doom',
  perc: 'tribal',
  energy: 1.1,
};

// Horn-section answer in the gaps of the hook; the last bar climbs F -> F# (2#) and holds the bright major third.
const CHORUS_ANSWER =
  '. . 4 - . . . . . . . 5 4 3 2 . ' +
  '. 4 . . . . . . . . . 4 . . . 5 ' +
  '. . 4 - . . . . . . . 5 4 3 2 . ' +
  '. 0 . 1 . 5 . 4 . . . . . 2# - -';

export const lvl8: SongDef = {
  bpm: 96,
  key: 'D',
  mode: 'blues',
  swing: 0.18,
  sections: {
    intro: {
      chords: '0 0 0 0',
      riff: 'x-------x-x-x---',
      lead: HOOK,
      leadVoice: 'organ',
      drums: 'sludge',
      fill: 'fillFlam',
      pad: 'doom',
      crash: false,
      energy: 0.75,
    },
    verse,
    verse2: {
      ...verse,
      counter:
        '0 - . 4 - . 5 - . . . . . . . . ' +
        '. . 0 - . . 4 - . . . . . . . 2 ' +
        '0 - . 4 - . 5 - . . . . . . . . ' +
        '. . 0 - . . 4 - . . . . . . . 2 ' +
        '2 - . 5 - . 2 - . . . . . . . . ' +
        '. . 2 - . . 5 - . . . . . . . 0 ' +
        '0 - . 4 - . 5 - . . . . . . . . ' +
        '. . 0 - . . 4 - . . . . . . . . ',
      counterVoice: 'brass',
      energy: 0.95,
    },
    pre,
    chorus,
    chorus2: {
      ...chorus,
      leadOctave: 1,
      harmony: undefined,
      counter: CHORUS_ANSWER,
      counterVoice: 'brass',
      energy: 1.15,
    },
    breakdown: {
      chords: '0 0 3 0',
      riff: 'x-x..x.x-x..x.x.',
      bass: 'r..r..r.r..r..r.',
      drums: sludgeBreak,
      fill: 'fillTomGallop',
      pad: 'doom',
      energy: 0.9,
    },
    solo: {
      chords: '0 2 4 0',
      riff: 'xx.xo.xx.xo.x.o.',
      lead:
        '0 3 2 0 4 2 3 0 0 3 4 5 4 3 2 0 ' +
        '2 5 4 2 5 4 2 5 6 5 4 2 4 5 4 2 ' +
        '4 6 5 4 7 5 4 6 8 7 6 5 4 6 5 4 ' +
        '8 - 7 - 6 - 5 - 4 - 3 - 2 - 0 -',
      leadVoice: 'guitar',
      drums: 'shuffle',
      fill: 'fillKickRun',
      energy: 1.02,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'breakdown', 'solo', 'chorus2'],
  loopFrom: 1,
};
