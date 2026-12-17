// LEVEL 4 — OFFICE PARK. C# minor, 124 BPM (locked). Crushing groove metal, stomping syncopation.
// Hook idea: syncopated low stomp cell (root . root . 5th . 3rd .) repeated three times, then a stepwise
// descent that lands on the tonic; teased on chip in the intro, twin-guitar lead in chorus, octave up at the end.
// Round 2: bouncy octave/fifth bass (root-octave bounce, t/s colour, n/c walk-ups) in intro, verse, pre and
// chorus; verse2 answers the sparse guitar with a bouncy pluck line, chorus2 with a syncopated brass answer
// (one bright 2# major-third lift) instead of the harmony third. chip stays only in the intro.
// Form: intro (tease) -> verse (sparse call) -> pre (open build) -> chorus -> verse2 (hook counter) -> chorus2
//       -> half-time breakdown -> fast solo -> final chorus (octave up).
import type { Section, SongDef } from '../types';

const HOOK =
  '5 . 5 . 9 . 7 . 9 - 7 . 5 . . . ' +
  '6 . 6 . 10 . 8 . 10 - 8 . 6 . . . ' +
  '0 . 0 . 4 . 2 . 4 - 2 . 0 . . . ' +
  '2 - 4 - 7 - 4 - 2 . 7 . 0 - - .';

// Mario-craft bass for chords 5 6 0 0: root/octave bounce with third (t) / sixth (s) colour and a walk-up (n c).
const BOUNCE_BASS =
  'r.o.r.f.r.o.rtnc' +
  'r.o.r.f.r.o.rsnc' +
  'r.o.r.f.r.o.rt.c' +
  'r.o.r.o.r.f.o.nc';

// Pre-chorus bass for chords 5 6 5 6.
const PRE_BASS =
  'r.o.r.o.r.f.o.nc' +
  'r.o.f.o.r.o.r.nc';

// Verse 2 answer (pluck): plays only in the gaps of the sparse verse lead, quoting the hook cell up front.
const VERSE_ANSWER =
  '5 . 5 . 9 . 7 . . . 5 . . . . . ' +
  '6 . 6 . 10 . 8 . . . . . . . . . ' +
  '0 . 0 . 4 . 2 . . . . . . . . . ' +
  '4 . 2 . 0 - . . . 0 . 2 . 0 . .';

// Chorus 2 answer (brass): syncopated stabs on the off-beats the hook leaves open, bright 2# lift in bar 3.
const CHORUS_ANSWER =
  '. 0 . 0 . 2 . 2 . . . . . 0 . . ' +
  '. 6 . 6 . 8 . 8 . . . . . 6 . . ' +
  '. 0 . 2# . 4 . 4 . . . . . 2# . . ' +
  '. 4 . 4 . 2 . 0 . . . 2 . 0 . .';

const verse: Section = {
  chords: '5 6 0 0 5 6 0 0',
  riff: 'x..x..x.x..x..a.',
  bass: BOUNCE_BASS,
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 10 - 8 - 6 - 4 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 - 2 - 0 - 2 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 8 - 10 - 8 - 6 - ' +
    '. . . . . . . . 7 - 6 - 4 - 2 - ' +
    '. . . . . . . . 2 - 4 - 2 - 0 -',
  leadVoice: 'guitar',
  drums: 'groove',
  fill: 'fillSnare',
  energy: 0.95,
};

const pre: Section = {
  chords: '5 6 5 6',
  riff: 'o---o---o---o---',
  bass: PRE_BASS,
  lead:
    '5 - - - 5 - 7 - 9 - - - 7 - 5 - ' +
    '6 - - - 6 - 8 - 10 - - - 8 - 6 - ' +
    '5 - - - 5 - 7 - 9 - - - 7 - 5 - ' +
    '6 - 8 - 10 - 8 - 6 - - - . . . .',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'rideDrive',
  fill: 'fillRoll',
  energy: 0.98,
};

const chorus: Section = {
  chords: '5 6 0 0',
  riff: 'o-x.o-x.o---o---',
  bass: BOUNCE_BASS,
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'chorusOpen',
  fill: 'fillToms',
  energy: 1.08,
};

// Chorus 2 swaps the twin-guitar third for the brass answer line (max 2 melodic lines at once).
const { harmony: _chorusHarmony, ...chorusCore } = chorus;

export const lvl4: SongDef = {
  bpm: 124,
  key: 'C#',
  mode: 'minor',
  sections: {
    intro: {
      chords: '5 6 0 0',
      riff: 'o---x---o---x---',
      bass: BOUNCE_BASS,
      lead: HOOK,
      leadVoice: 'chip',
      drums: 'stomp',
      fill: 'fillTomGallop',
      energy: 0.82,
    },
    verse,
    verse2: { ...verse, counter: VERSE_ANSWER, counterVoice: 'pluck', energy: 0.98 },
    pre,
    chorus,
    chorus2: { ...chorusCore, counter: CHORUS_ANSWER, counterVoice: 'brass', energy: 1.14 },
    breakdown: {
      chords: '0 0 1b 0',
      riff: 'o-----x.x.x.h---',
      bass: 'r-----r.r.r.r---',
      drums: 'halftime',
      fill: 'fillTomGallop',
      energy: 0.92,
    },
    solo: {
      chords: '0 2 3 0',
      riff: 'xxxxo.xxxxo.xxa.',
      lead:
        '0 2 4 2 0 2 4 7 4 2 0 2 4 7 9 7 ' +
        '2 4 6 4 2 4 6 9 6 4 2 4 6 9 10 9 ' +
        '3 5 7 5 3 5 7 10 7 5 3 5 7 10 12 10 ' +
        '7 - 6 - 4 - 2 - 0 - - - . . . .',
      leadVoice: 'guitar',
      drums: 'gallop',
      fill: 'fillKickRun',
      energy: 1.05,
    },
    final: { ...chorus, leadOctave: 1, energy: 1.17 },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'chorus2', 'breakdown', 'solo', 'final'],
  loopFrom: 1,
};
