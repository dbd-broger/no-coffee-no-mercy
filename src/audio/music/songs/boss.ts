// FINAL BOSS World 1 — HOA DOOM-HARVESTER MECH. E phrygian, 154 BPM (locked). Apocalyptic boss metal, relentless.
// Hook idea: driving phrygian cell that stabs the b2 and snaps back to the root, answered by a b2-b3-root
// descent onto the tonic; organ teaser in the intro, twin-guitar lead in chorus, octave-up final chorus.
// Form: intro (organ hook) -> verse (phrygian stabs) -> pre (rising fifths) -> chorus -> verse2 (organ counter)
//       -> chorus2 -> doom-pad half-time breakdown -> 16th solo -> final chorus (octave up).
import type { Section, SongDef } from '../types';

const HOOK =
  '0 - 0 1 0 - 4 - 2 - 3 - 0 . 0 . ' +
  '1 - 1 2 1 - 5 - 3 - 4 - 1 . 1 . ' +
  '0 - 0 1 0 - 4 - 2 - 3 - 0 . 0 . ' +
  '4 - 3 - 2 - 1 - 0 - - - . . . .';

const verse: Section = {
  chords: '0 1 0 0 0 1 6 0',
  riff: 'x.xxb.xxx.xxb.xx',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 5 - 4 - 3 - 1 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 - 2 - 0 - 2 - ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 3 - 4 - 5 - 4 - ' +
    '. . . . . . . . 10 - 8 - 6 - 8 - ' +
    '. . . . . . . . 7 - 4 - 2 - 0 -',
  leadVoice: 'guitar',
  drums: 'dbeat',
  fill: 'fillSnare',
  energy: 0.96,
};

const pre: Section = {
  chords: '1 6 1 6',
  riff: 'o---o---o---o---',
  bass: 'r.r.r.r.r.r.r.n.',
  lead:
    '1 - - - 3 - - - 5 - - - 3 - 1 - ' +
    '6 - - - 8 - - - 10 - - - 8 - 6 - ' +
    '1 - - - 3 - - - 5 - - - 3 - 1 - ' +
    '8 - 10 - 12 - 10 - 8 - - - 6 - - -',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'rideDrive',
  fill: 'fillRoll',
  energy: 0.98,
};

const chorus: Section = {
  chords: '0 1 0 0',
  riff: 'o--xx--xo--xx--x',
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'doubleKick',
  fill: 'fillToms',
  energy: 1.1,
};

export const boss: SongDef = {
  bpm: 154,
  key: 'E',
  mode: 'phrygian',
  sections: {
    intro: {
      chords: '0 1 0 0',
      riff: 'x---x---x---x---',
      lead: HOOK,
      leadVoice: 'organ',
      drums: 'build',
      fill: 'fillTomGallop',
      energy: 0.82,
    },
    verse,
    verse2: { ...verse, counter: HOOK, counterVoice: 'organ', energy: 1 },
    pre,
    chorus,
    chorus2: { ...chorus, energy: 1.14 },
    breakdown: {
      chords: '0 1 0 0',
      riff: 'o---x---x---o-x-',
      bass: 'r---r.r.r.r.r.r-',
      pad: 'doom',
      drums: 'halftime',
      fill: 'fillTomGallop',
      energy: 0.9,
    },
    solo: {
      chords: '0 3 6 0',
      riff: 'xxxxo.xxxxo.xxx.',
      lead:
        '0 2 4 2 0 2 4 7 2 4 2 0 2 4 2 0 ' +
        '3 5 7 5 3 5 7 10 5 7 5 3 5 7 5 3 ' +
        '6 8 10 8 6 8 10 13 8 10 8 6 8 10 12 10 ' +
        '7 4 2 4 2 0 2 0 0 - - - . . . .',
      leadVoice: 'guitar',
      drums: 'gallop',
      fill: 'fillKickRun',
      energy: 1.06,
    },
    final: { ...chorus, leadOctave: 1, energy: 1.17 },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'chorus2', 'breakdown', 'solo', 'final'],
  loopFrom: 1,
};
