// LEVEL 1 — SUBURBS. Reference song for the v2 format: catchy E-minor thrash, 138 BPM (locked).
// Earworm recipe used here:
//  - ONE 4-bar hook (A A' A B: the same 2-beat cell three times, then an answer that resolves to the tonic).
//  - The hook is teased in the intro (chip — the only chip section), carried by a marimba (pluck) in verse 2 and
//    stacked on top of the last chorus as a brass fanfare.
//  - Chorus = long, high, singable notes with a harmony third (guitar), so it contrasts with the busy verse riff.
//  - Dynamics: intro 0.8 -> verse 0.95 -> chorus 1.1, a half-time breakdown, then a short solo back into the chorus.
// Round 2: bouncy root/octave/fifth bass with chromatic walk-ups in verse, pre and chorus; short brass call-&-response
//  stabs in the verse gaps and at the end of chorus 2 (no harmony there); verse 2's hook moved from chip to pluck.
import type { Section, SongDef } from '../types';

const HOOK =
  '0 . 0 2 . 3 . 2 0 . 4 - 3 - 2 . ' +
  '0 . 0 2 . 3 . 2 5 - 4 - 3 - . . ' +
  '0 . 0 2 . 3 . 2 0 . 4 - 3 - 2 . ' +
  '1 - 2 - 1 - -1 - 0 - - - . . . .';

// Round 2: short brass answers to the verse guitar lead, placed only in the gaps (steps 4-11 of bars 1/3, pickups
// in bars 2/4 before the guitar enters on step 8). Chords: Em Em C D.
const VERSE_ANS =
  '. . . . 4 - . . 4 - 2 - . . . . ' +
  '. . . . . . 0 - . . . . . . . . ' +
  '. . . . 7 - . . 7 - 5 - . . . . ' +
  '. . . . . . 6 - . . . . . . . . ';

// Round 2: brass tag answering the chorus melody in the 4-step gap at the end of bars 2 and 4 (chords C D Em Em).
const CHORUS_ANS =
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . 6 - 8 - ' +
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . 4 - 0 - ';

const verse: Section = {
  chords: '0 0 5 6',
  riff: 'xxo.xxo.xxa.xxo.',
  bass: 'r.o.r.o.r.f.r.cn',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 7 . 6 . 4 . 2 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 . 5 . 6 . 7 .',
  leadVoice: 'guitar',
  counter: VERSE_ANS,
  counterVoice: 'brass',
  drums: 'thrash',
  fill: 'fillSnare',
  energy: 0.95,
};

const chorus: Section = {
  chords: '5 6 0 0',
  riff: 'o-x.o-x.o-xxo-x.',
  bass: 'r.o.r.f.r.o.r.n.',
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
      energy: 0.62,
    },
    verse,
    // Hook #2: bouncy pluck/marimba over the verse groove (no guitar lead, so the hook is the only melody).
    verse2: { ...verse, lead: undefined, counter: HOOK, counterVoice: 'pluck' },
    pre: {
      chords: '5 6',
      riff: 'o-------o---o---',
      bass: 'r.o.r.o.r.f.r.n.',
      lead: '4 - - - - - - - 5 - - - 6 - 6 -',
      leadVoice: 'guitar',
      harmony: 2,
      drums: 'halftime',
      fill: 'fillRoll',
      energy: 1,
    },
    chorus,
    // Second chorus: single guitar line + short brass answers in the melody's gaps (no harmony -> 2 lines max).
    chorus2: { ...chorus, harmony: undefined, counter: CHORUS_ANS, counterVoice: 'brass', energy: 1.15 },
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
    // Final chorus: HOOK #3 as a high brass fanfare over the chorus melody (the old chip counter, now brass).
    chorusFinal: {
      ...chorus,
      harmony: undefined,
      counter: HOOK,
      counterVoice: 'brass',
      counterOctave: 1,
      drums: 'chorusOpen',
      fill: 'fillRoll',
      energy: 1.2,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'pre', 'chorus2', 'breakdown', 'solo', 'chorusFinal'],
  loopFrom: 1,
};
