// MAP 2 — WORLD-2 OVERWORLD. Ominous jungle doom, E phrygian, 100 BPM (locked). Tribal percussion + doom pad.
// Mood: slow, heavy, watchful — a swamp temple map theme.
// Hook: 4 bars (A A' A B), syncopated with a rest on the 2nd 16th, E-B leap, answer climbs to the octave; b2 (F) is the phrygian colour.
// Form: intro(pluck) -> verse -> pre -> chorus(organ+third) -> breakdown -> verse2(brass counter) -> chorus2 -> solo -> pre -> chorus2.
// Round 2: bell replaced by marimba pluck (intro/verse answers) and brass stabs (verse2, chorus2 fanfare with a bright 2# lift);
// bouncy bass with r/o jumps, n/c walk-ups and t colour on verse/pre/chorus.
import type { Groove, Section, SongDef } from '../types';

const HOOK =
  '0 . . 0 4 - 3 1 0 . 1 - 0 - - . ' +
  '1 . . 1 5 - 4 2 1 . 2 - 1 - - . ' +
  '0 . . 0 4 - 3 1 0 . 1 - 0 - - . ' +
  '4 - 3 - 2 - 3 - 0 - - - 7 - - -';

// Sparse ritual groove for the intro: half-time, tom figure, no backbeat snare.
const jungleIntro: Groove = {
  kick: 'x.....x.x..x....',
  snare: '........x.......',
  hat: 'x...x.x.x...x.x.',
  tom: '..l...m...h...m.',
};

// Heavy half-time chug for the breakdown.
const doomChug: Groove = {
  kick: 'x..x..x.x..x..x.',
  snare: '........x.......',
  hat: 'r...r...r...r...',
  tom: 'l..l..m.l..l..m.',
};

const verse: Section = {
  chords: '0 1 0 0',
  riff: 'x..o..x.x..o..x.',
  bass:
    'r.o.r.o.r.o.r.n.' +
    'r.o.r.o.r.f.r.c.' +
    'r.o.r.o.r.t.r.o.' +
    'r.o.r.f.r.o.r.n.',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 1 - 2 - 3 - 1 - ' +
    '. . . . . . . . 4 - 3 - 1 - 0 . ' +
    '. . . . . . . . 0 - 1 - 0 - - . ',
  counter:
    '0 . 4 . 0 . 4 . 3 . 2 . 0 . 2 . ' +
    '1 . 5 . 1 . 3 . . . . . . . . . ' +
    '0 . 4 . 2 . 4 . . . . . . . . . ' +
    '0 . 4 . 0 . 4 . . . . . . . . 2 ',
  leadVoice: 'guitar',
  counterVoice: 'pluck',
  drums: 'tribal',
  fill: 'fillSnare',
  perc: 'tribal',
  energy: 0.92,
};

const pre: Section = {
  chords: '5 6 1 0',
  riff: 'o---x---o---x---',
  bass:
    'r.f.r.o.r.f.r.n.' +
    'r.o.r.f.r.o.r.n.' +
    'r.o.r.f.r.o.r.c.' +
    'r.o.r.f.r.o.r.o.',
  lead:
    '5 - - - - - 7 - - - - - 9 - - - ' +
    '6 - - - - - 8 - - - - - 10 - - - ' +
    '1 - - - - - 3 - - - - - 5 - - - ' +
    '4 - - - 3 - 0 - - - - - . . . . ',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'halftime',
  fill: 'fillTomGallop',
  pad: 'doom',
  energy: 0.82,
};

// Brass fanfare answering the hook's rest on the 2nd 16th; bar 4 lifts to the major third (2#).
const CHORUS_ANSWER =
  '. 2 4 . . . . . . 4 . . . . 3 2 ' +
  '. 1 3 . . . . . . 5 . . . . 4 3 ' +
  '. 2 4 . . . . . . 4 . . . . 3 2 ' +
  '. 4 . 2# . 4 . 0 . 0 - - . . . .';

const chorus: Section = {
  chords: '0 1 0 0',
  riff: 'o--o--o-o--o--o-',
  bass:
    'r.o.r.o.r.o.r.n.' +
    'r.f.r.o.r.f.r.n.' +
    'r.o.r.o.r.o.r.o.' +
    'r.f.r.o.r.f.r.n.',
  lead: HOOK,
  leadVoice: 'organ',
  harmony: 2,
  drums: 'doom',
  fill: 'fillToms',
  pad: 'doom',
  perc: 'tribal',
  energy: 1.08,
};

export const map2: SongDef = {
  bpm: 100,
  key: 'E',
  mode: 'phrygian',
  sections: {
    intro: {
      chords: '0 1 0 0',
      riff: 'x---x---x---x---',
      lead: HOOK,
      leadVoice: 'pluck',
      drums: jungleIntro,
      fill: 'fillToms',
      pad: 'doom',
      perc: 'tribal',
      crash: false,
      energy: 0.8,
    },
    verse,
    verse2: {
      ...verse,
      counter:
        '. . 4 - . . 4 - . . 3 - 2 - . . ' +
        '. . 1 - . 3 - . . . . . . . . . ' +
        '. . 4 - . . 4 - . . . . . . . . ' +
        '. . 4 - . 0 - . . . . . . . . 2 ',
      counterVoice: 'brass',
      energy: 0.95,
    },
    pre,
    chorus,
    chorus2: { ...chorus, harmony: undefined, counter: CHORUS_ANSWER, counterVoice: 'brass', counterOctave: 1, energy: 1.15 },
    breakdown: {
      chords: '0 0 1 0',
      riff: 'x.x..x.x.x..x.h.',
      bass: 'r.r..r.r.r..r...',
      drums: doomChug,
      fill: 'fillTomGallop',
      pad: 'doom',
      perc: 'tribal',
      energy: 0.95,
    },
    solo: {
      chords: '0 2 1 0',
      riff: 'x.xxo.x.x.xxo.x.',
      lead:
        '0 2 4 2 0 2 4 7 4 2 0 2 4 3 2 1 ' +
        '2 4 6 4 2 4 6 8 6 4 2 4 6 5 4 3 ' +
        '1 3 5 3 1 3 5 1 5 3 1 3 5 4 3 2 ' +
        '0 2 4 7 4 2 0 2 4 - 3 - 0 - - -',
      leadVoice: 'guitar',
      drums: 'stomp',
      fill: 'fillKickRun',
      perc: 'tribal',
      energy: 1.05,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'breakdown', 'verse2', 'chorus2', 'solo', 'pre', 'chorus2'],
  loopFrom: 1,
};
