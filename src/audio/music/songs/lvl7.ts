// LEVEL 7 — PLANTATION OF PLAGUE. Tribal jungle thrash, E phrygian, 142 BPM (locked). Floor toms everywhere.
// Mood: relentless war-chant run through the cane fields.
// Hook: 4 bars (A A' A B), a 16th-note chant on E-F-E, tail jumps to B-A-F-E; the answer is a held bII phrase resolving F -> E.
// Form: intro(brass) -> verse -> pre -> chorus -> breakdown -> solo -> verse2(chip counter) -> pre -> chorus2.
// Round 2: chip only in verse2, intro is a brass war-horn and the verse answers on marimba pluck; bouncy bass
// (r/o jumps, n/c walk-ups, t colour) on verse/pre; chorus2 adds brass stabs in the gaps of the hook tail.
import type { Groove, Section, SongDef } from '../types';

const HOOK =
  '0 0 1 0 0 2 1 0 0 0 1 0 4 3 1 0 ' +
  '0 0 1 0 0 2 1 0 0 0 1 0 4 5 4 3 ' +
  '0 0 1 0 0 2 1 0 0 0 1 0 4 3 1 0 ' +
  '1 - 3 - 5 - 3 - 1 - - - 0 - - -';

// Verse: driving tom-thrash with a floor-tom answer under the backbeat.
const tomThrash: Groove = {
  kick: 'x..x..x.x..x..x.',
  snare: '....x.......x...',
  hat: 'x.x.x.x.x.x.x.x.',
  tom: '..l..m.l..l..m.h',
};

// Intro: floor-tom march.
const tomGallop: Groove = {
  kick: 'x...x...x...x...',
  snare: '....x.......x...',
  hat: 'x...x...x...x...',
  tom: 'l.m.l.m.l.m.l.m.',
};

// Chorus: bigger, accented snare, floor toms on the 8ths.
const tomDrive: Groove = {
  kick: 'x.x...x.x.x...x.',
  snare: '....X.......X...',
  hat: 'x.x.x.x.x.x.x.x.',
  tom: 'l.m.l.m.l.m.l.m.',
};

// Breakdown: half-time, toms rolling at the end of the bar.
const tomDoom: Groove = {
  kick: 'x.....x...x.....',
  snare: '........x.......',
  hat: 'x...x...x...x...',
  tom: '......l...m.l.ll',
};

const verse: Section = {
  chords: '0 0 0 1 0 0 0 1',
  riff: 'xxoxxox.xo.xxo.x',
  bass:
    'r.o.r.o.r.f.r.n.' +
    'r.o.r.o.r.o.r.c.' +
    'r.o.r.o.r.t.r.n.' +
    'r.o.r.f.r.o.r.c.' +
    'r.o.r.o.r.f.r.o.' +
    'r.o.r.o.r.o.r.c.' +
    'r.o.r.o.r.t.r.n.' +
    'r.o.r.f.r.o.r.f.',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 7 - 5 - 4 - 2 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 5 - 4 - 3 - 1 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 - 2 - 0 - 2 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '1 - 2 - 3 - 4 - 5 - - - 3 - - -',
  counter:
    '0 . 4 . 0 . 3 . 0 . 4 . 2 . 3 . ' +
    '0 . 4 . 2 . 4 . . . . . . . . . ' +
    '0 . 4 . 0 . 3 . 0 . 4 . 2 . 3 . ' +
    '1 . 5 . 1 . 3 . . . . . . . . . ' +
    '0 . 4 . 0 . 3 . 0 . 4 . 2 . 3 . ' +
    '0 . 4 . 2 . 4 . . . . . . . . . ' +
    '0 . 4 . 0 . 3 . 0 . 4 . 2 . 3 . ' +
    '. 1 . 5 . 1 . 3 . . 3 . . 1 . . ',
  leadVoice: 'guitar',
  counterVoice: 'pluck',
  drums: tomThrash,
  fill: 'fillSnare',
  perc: 'tribal',
  energy: 0.92,
};

const pre: Section = {
  chords: '5 6 1 1',
  riff: 'o---x---o---x---',
  bass:
    'r.f.r.o.r.f.r.n.' +
    'r.o.r.f.r.o.r.n.' +
    'r.o.r.f.r.o.r.c.' +
    'r.o.r.f.r.o.r.f.',
  lead:
    '5 - - - 7 - - - 9 - - - 7 - - - ' +
    '6 - - - 8 - - - 10 - - - 8 - - - ' +
    '1 - - - 3 - - - 5 - - - 3 - - - ' +
    '5 - 4 - 3 - 2 - 1 - - - 0 - - -',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'tribal',
  fill: 'fillTomGallop',
  energy: 0.88,
};

const chorus: Section = {
  chords: '0 0 0 1 0 0 0 1',
  riff: 'o-o-x-o-o-o-x-o-',
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: tomDrive,
  fill: 'fillToms',
  perc: 'tribal',
  energy: 1.17,
};

// Brass answer to the hook's held tail (F-A-C = bright bII major colour), only on the holds.
const CHORUS_ANSWER =
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ' +
  '. 3 . 5 . 3 . 5 . 3 - 1 . 0 - -';

export const lvl7: SongDef = {
  bpm: 142,
  key: 'E',
  mode: 'phrygian',
  sections: {
    intro: {
      chords: '0 0 0 1',
      riff: 'x.x.x.x.x.x.x.x.',
      lead: HOOK,
      leadVoice: 'brass',
      drums: tomGallop,
      fill: 'fillToms',
      perc: 'tribal',
      energy: 0.82,
    },
    verse,
    verse2: {
      ...verse,
      counter:
        '0 0 1 0 0 2 1 0 . . . . . . . . ' +
        '4 - 2 - 0 - . . . . . . . . . . ' +
        '0 0 1 0 0 2 1 0 . . . . . . . . ' +
        '. . . . . . . . . . . . . . . . ' +
        '0 0 1 0 0 2 1 0 . . . . . . . . ' +
        '4 - 2 - 0 - . . . . . . . . . . ' +
        '0 0 1 0 0 2 1 0 . . . . . . . . ' +
        '. 1 . 3 . 5 . 3 . . . . . . . . ',
      counterVoice: 'chip',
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
      energy: 1.21,
    },
    breakdown: {
      chords: '0 0 1 0',
      riff: 'x..x..x.x.x..x.x',
      drums: tomDoom,
      fill: 'fillTomGallop',
      pad: 'doom',
      perc: 'tribal',
      energy: 0.92,
    },
    solo: {
      chords: '0 2 1 0',
      riff: 'xxx.o.xxx.o.xxo.',
      lead:
        '0 1 0 3 0 4 0 5 4 3 2 1 0 2 4 5 ' +
        '2 3 2 5 2 6 2 7 6 5 4 3 2 4 6 7 ' +
        '1 2 1 4 1 5 1 6 5 4 3 2 1 3 5 6 ' +
        '0 4 2 4 0 4 2 4 0 - 4 - 0 - - -',
      leadVoice: 'guitar',
      drums: 'dbeat',
      fill: 'fillKickRun',
      perc: 'tribal',
      energy: 1.02,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'breakdown', 'solo', 'verse2', 'pre', 'chorus2'],
  loopFrom: 1,
};
