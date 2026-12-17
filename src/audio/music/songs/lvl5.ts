// LEVEL 5 — BLOOD-RED ROOFTOPS. D minor, 150 BPM (locked). Melodic death metal, twin-guitar harmonies.
// Hook idea: upbeat-started flowing 8th cell (. . root 3rd 5th - 3rd root), three times, then an answer
// that climbs and resolves down to the tonic; marimba-pluck tease in intro, twin-guitar thirds in the chorus.
// Round 2: bell is gone — intro hook is now bouncy `pluck`, verse2 answers the tremolo lead with a pluck
// arpeggio, chorus2 trades the harmony third for a brass stab answer with a bright 2# lift. Bouncy
// octave/fifth bass (t/s colour, n/c walk-ups) in intro, verse, pre and chorus.
// Form: intro (pluck teaser) -> verse (tremolo riff, sparse lead) -> pre (long twin harmonies) -> chorus
//       -> verse2 (pluck counter) -> chorus2 (brass answer) -> half-time choir breakdown -> 16th solo
//       -> final chorus.
import type { Section, SongDef } from '../types';

const HOOK =
  '. . 5 7 9 - 7 5 7 - 9 10 9 - 7 - ' +
  '. . 6 8 10 - 8 6 8 - 10 11 10 - 8 - ' +
  '. . 0 2 4 - 2 0 2 - 4 5 4 - 2 - ' +
  '4 - 5 - 4 - 2 - 0 - - - 2 - . .';

// Mario-craft bass for chords 5 6 0 0: root/octave bounce, fifth walks, third (t) colour, n/c walk-up.
const BOUNCE_BASS =
  'r.o.r.o.r.f.o.nc' +
  'r.o.f.o.r.o.f.nc' +
  'r.o.t.o.r.f.o.nc' +
  'r.o.r.o.r.o.f.nc';

// Pre-chorus bass for chords 3 5 6 6.
const PRE_BASS =
  'r.o.r.o.r.f.o.nc' +
  'r.o.f.o.r.o.f.nc' +
  'r.o.t.o.r.f.o.nc' +
  'r.o.f.o.r.o.t.nc';

// Verse 2 answer (pluck): bouncy 8th arpeggios in the first half of each bar, off-beat echoes in the gaps.
const VERSE_ANSWER =
  '5 . 7 . 9 . 12 . 9 . 7 . 5 . 7 . ' +
  '6 . 8 . 10 . 13 . . 10 . 13 . 8 . 6 ' +
  '0 . 2 . 4 . 7 . . 4 . 7 . 4 . 2 ' +
  '0 . 2 . 4 . 7 . . 0 . 2 . 4 . .';

// Chorus 2 answer (brass): short off-beat stabs in the hook's gaps, bright 2# major-third lift in bars 3-4.
const CHORUS_ANSWER =
  '. 5 . . . 9 . . . 7 . . . 9 . 7 ' +
  '. 6 . . . 10 . . . 8 . . . 10 . 8 ' +
  '. 0 . . . 4 . . . 2# . . . 4 . 2 ' +
  '. 4 . 4 . 2# . 4 . . . 2# . 0 . .';

const verse: Section = {
  chords: '5 6 0 0 5 6 0 0',
  riff: 'xxxxxx.xxxxxx.xx',
  bass: BOUNCE_BASS,
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 10 - 8 - 6 - 4 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 - 2 - 0 - 2 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 8 - 10 - 8 - 6 - ' +
    '. . . . . . . . 7 - 6 - 4 - 2 - ' +
    '. . . . . . . . 4 - 2 - 0 - - .',
  leadVoice: 'guitar',
  drums: 'thrash',
  fill: 'fillSnare',
  energy: 0.96,
};

const pre: Section = {
  chords: '3 5 6 6',
  riff: 'o-------o---o---',
  bass: PRE_BASS,
  lead:
    '3 - - - 5 - - - 7 - - - 5 - 3 - ' +
    '5 - - - 7 - - - 9 - - - 7 - 5 - ' +
    '6 - - - 8 - - - 10 - - - 8 - 6 - ' +
    '8 - 10 - 12 - 10 - 8 - - - 6 - - -',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'rockDrive',
  fill: 'fillRoll',
  energy: 0.98,
};

const chorus: Section = {
  chords: '5 6 0 0',
  riff: 'o--.o--.o---o---',
  bass: BOUNCE_BASS,
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'doubleKick',
  fill: 'fillToms',
  energy: 1.08,
};

// Chorus 2 swaps the twin-guitar third for the brass answer line (max 2 melodic lines at once).
const { harmony: _chorusHarmony, ...chorusCore } = chorus;

export const lvl5: SongDef = {
  bpm: 150,
  key: 'D',
  mode: 'minor',
  sections: {
    intro: {
      chords: '5 6 0 0',
      riff: 'o---x---o---x---',
      bass: BOUNCE_BASS,
      lead: HOOK,
      leadVoice: 'pluck',
      drums: 'build',
      fill: 'fillSnare',
      energy: 0.8,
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
      pad: 'choir',
      drums: 'halftime',
      fill: 'fillTomGallop',
      energy: 0.9,
    },
    solo: {
      chords: '0 3 5 0',
      riff: 'x.xx.xxx.xx.xxx.',
      lead:
        '0 2 4 2 0 2 4 7 4 7 9 7 4 2 4 7 ' +
        '3 5 7 5 3 5 7 10 7 10 12 10 7 5 7 10 ' +
        '5 7 9 7 5 7 9 12 9 12 14 12 9 7 9 12 ' +
        '7 6 4 2 4 2 0 2 0 - - - . . . .',
      leadVoice: 'guitar',
      drums: 'gallop',
      fill: 'fillKickRun',
      energy: 1.05,
    },
    final: { ...chorus, leadOctave: 1, energy: 1.16 },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'chorus2', 'breakdown', 'solo', 'final'],
  loopFrom: 1,
};
