// LEVEL 1 — SUBURBS. Reference song for the v2 format: catchy E-minor thrash, 138 BPM (locked).
// Earworm recipe used here:
//  - ONE 4-bar hook (A A' A B: the same 2-beat cell three times, then an answer that resolves to the tonic).
//  - The hook is teased in the intro (chip voice), returns as a counter-melody in verse 2 and on top of the final chorus.
//  - Chorus = long, high, singable notes with a harmony third (guitar), so it contrasts with the busy verse riff.
//  - Dynamics: intro 0.8 -> verse 0.95 -> chorus 1.1, a half-time breakdown, then a short solo back into the chorus.
import type { Section, SongDef } from '../types';

const HOOK =
  '0 . 0 2 . 3 . 2 0 . 4 - 3 - 2 . ' +
  '0 . 0 2 . 3 . 2 5 - 4 - 3 - . . ' +
  '0 . 0 2 . 3 . 2 0 . 4 - 3 - 2 . ' +
  '1 - 2 - 1 - -1 - 0 - - - . . . .';

const verse: Section = {
  chords: '0 0 5 6',
  riff: 'xxo.xxo.xxa.xxo.',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 7 . 6 . 4 . 2 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 . 5 . 6 . 7 .',
  leadVoice: 'guitar',
  drums: 'thrash',
  fill: 'fillSnare',
  energy: 0.95,
};

const chorus: Section = {
  chords: '5 6 0 0',
  riff: 'o-x.o-x.o-xxo-x.',
  lead:
    '7 - - - 6 - 5 - 4 - - - 5 - 4 - ' +
    '2 - - - 3 - 4 - 0 - - - . . . . ' +
    '7 - - - 6 - 5 - 4 - - - 5 - 7 - ' +
    '8 - - - 7 - - - 7 - - - . . . .',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'chorusOpen',
  fill: 'fillToms',
  energy: 1.1,
};

export const lvl1: SongDef = {
  bpm: 138,
  key: 'E',
  mode: 'minor',
  sections: {
    intro: {
      chords: '0 0 5 6',
      riff: 'o---------------',
      lead: HOOK,
      leadVoice: 'chip',
      drums: 'build',
      fill: 'fillRoll',
      energy: 0.8,
    },
    verse,
    verse2: { ...verse, counter: HOOK, counterVoice: 'chip' },
    pre: {
      chords: '5 6',
      riff: 'o-------o---o---',
      bass: 'r.r.r.r.r.r.r.n.',
      lead: '4 - - - - - - - 5 - - - 6 - 6 -',
      leadVoice: 'guitar',
      harmony: 2,
      drums: 'halftime',
      fill: 'fillRoll',
      energy: 1,
    },
    chorus,
    chorus2: { ...chorus, counter: HOOK, counterVoice: 'chip', counterOctave: 1, energy: 1.15 },
    breakdown: {
      chords: '0 0 1b 0',
      riff: 'o-----x.x.x.h---',
      bass: 'r-----r.r.r.r---',
      drums: 'halftime',
      fill: 'fillTomGallop',
      energy: 1,
    },
    solo: {
      chords: '0 2 3 -1',
      riff: 'xxxxo.xxxxo.xxa.',
      lead:
        '0 2 4 7 4 2 0 2 4 7 9 7 4 2 4 7 ' +
        '9 - 7 - 9 - 10 - 9 7 4 7 9 - - - ' +
        '10 9 7 9 10 9 7 4 7 9 10 12 11 - 10 - ' +
        '8 - 7 - 8 - 7 4 1 - 2 - 1 - - -',
      leadVoice: 'guitar',
      drums: 'skank',
      fill: 'fillKickRun',
      energy: 1.05,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'pre', 'chorus2', 'breakdown', 'solo', 'chorus2'],
  loopFrom: 1,
};
