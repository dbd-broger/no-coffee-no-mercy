// LEVEL 4 — OFFICE PARK. C# minor, 124 BPM (locked). Crushing groove metal, stomping syncopation.
// Hook idea: syncopated low stomp cell (root . root . 5th . 3rd .) repeated three times, then a stepwise
// descent that lands on the tonic; played on chip in the intro, twin-guitar lead in chorus, octave up at the end.
// Form: intro (tease) -> verse (sparse call) -> pre (open build) -> chorus -> verse2 (hook counter) -> chorus2
//       -> half-time breakdown -> fast solo -> final chorus (octave up).
import type { Section, SongDef } from '../types';

const HOOK =
  '5 . 5 . 9 . 7 . 9 - 7 . 5 . . . ' +
  '6 . 6 . 10 . 8 . 10 - 8 . 6 . . . ' +
  '0 . 0 . 4 . 2 . 4 - 2 . 0 . . . ' +
  '2 - 4 - 7 - 4 - 2 . 7 . 0 - - .';

const verse: Section = {
  chords: '5 6 0 0 5 6 0 0',
  riff: 'x..x..x.x..x..a.',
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
  bass: 'r.r.r.r.r.r.r.n.',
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
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'chorusOpen',
  fill: 'fillToms',
  energy: 1.08,
};

export const lvl4: SongDef = {
  bpm: 124,
  key: 'C#',
  mode: 'minor',
  sections: {
    intro: {
      chords: '5 6 0 0',
      riff: 'o---x---o---x---',
      lead: HOOK,
      leadVoice: 'chip',
      drums: 'stomp',
      fill: 'fillTomGallop',
      energy: 0.82,
    },
    verse,
    verse2: { ...verse, counter: HOOK, counterVoice: 'chip', energy: 0.98 },
    pre,
    chorus,
    chorus2: { ...chorus, energy: 1.12 },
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
