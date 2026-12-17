// LEVEL 5 — BLOOD-RED ROOFTOPS. D minor, 150 BPM (locked). Melodic death metal, twin-guitar harmonies.
// Hook idea: upbeat-started flowing 8th cell (. . root 3rd 5th - 3rd root), three times, then an answer
// that climbs and resolves down to the tonic; bell tease in intro, twin-guitar thirds in the chorus.
// Form: intro (bell teaser) -> verse (tremolo riff, sparse lead) -> pre (long twin harmonies) -> chorus
//       -> verse2 (hook as bell counter) -> chorus2 -> half-time choir breakdown -> 16th solo -> final chorus.
import type { Section, SongDef } from '../types';

const HOOK =
  '. . 5 7 9 - 7 5 7 - 9 10 9 - 7 - ' +
  '. . 6 8 10 - 8 6 8 - 10 11 10 - 8 - ' +
  '. . 0 2 4 - 2 0 2 - 4 5 4 - 2 - ' +
  '4 - 5 - 4 - 2 - 0 - - - 2 - . .';

const verse: Section = {
  chords: '5 6 0 0 5 6 0 0',
  riff: 'xxxxxx.xxxxxx.xx',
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
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'doubleKick',
  fill: 'fillToms',
  energy: 1.08,
};

export const lvl5: SongDef = {
  bpm: 150,
  key: 'D',
  mode: 'minor',
  sections: {
    intro: {
      chords: '5 6 0 0',
      riff: 'o---x---o---x---',
      lead: HOOK,
      leadVoice: 'bell',
      drums: 'build',
      fill: 'fillSnare',
      energy: 0.8,
    },
    verse,
    verse2: { ...verse, counter: HOOK, counterVoice: 'bell', energy: 0.98 },
    pre,
    chorus,
    chorus2: { ...chorus, energy: 1.12 },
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
