// FINAL BOSS World 1 — HOA DOOM-HARVESTER MECH. E phrygian, 154 BPM (locked). Apocalyptic boss metal, relentless.
// Hook idea: driving phrygian cell that stabs the b2 and snaps back to the root, answered by a b2-b3-root
// descent onto the tonic; organ teaser in the intro, twin-guitar lead in chorus, octave-up final chorus.
// Round 2: bouncy octave/fifth bass (t/s colour, n/c walk-ups) under intro, verse, pre and chorus; verse2
// answers the guitar stabs with a menacing pluck counter (b2 bounce), chorus2 swaps the harmony third for a
// syncopated brass stab answer with one bright 2# lift. Organ intro stays.
// Form: intro (organ hook) -> verse (phrygian stabs) -> pre (rising fifths) -> chorus -> verse2 (pluck counter)
//       -> chorus2 (brass answer) -> doom-pad half-time breakdown -> 16th solo -> final chorus (octave up).
import type { Section, SongDef } from '../types';

const HOOK =
  '0 - 0 1 0 - 4 - 2 - 3 - 0 . 0 . ' +
  '1 - 1 2 1 - 5 - 3 - 4 - 1 . 1 . ' +
  '0 - 0 1 0 - 4 - 2 - 3 - 0 . 0 . ' +
  '4 - 3 - 2 - 1 - 0 - - - . . . .';

// Mario-craft bass for chords 0 1 0 0: root/octave bounce, fifth walks, t/s colour, n/c walk-up.
const BOUNCE_BASS =
  'r.o.r.f.r.o.rtnc' +
  'r.o.r.f.r.o.rsnc' +
  'r.o.r.f.r.o.rt.c' +
  'r.o.r.o.r.f.o.nc';

// Pre-chorus bass for chords 1 6 1 6.
const PRE_BASS =
  'r.o.r.f.r.o.rtnc' +
  'r.o.f.o.r.o.rsnc' +
  'r.o.r.t.r.o.rfnc' +
  'r.o.f.o.r.o.f.nc';

// Verse 2 answer (pluck): bouncy phrygian root/b2 stabs in the gaps of the guitar lead.
const VERSE_ANSWER =
  '0 . 0 . 1 . 0 . 4 . 0 . 1 . 0 . ' +
  '1 . 1 2 1 . 5 . . 4 . 3 . 1 . 1 ' +
  '0 . 4 . 0 . 4 . 0 . 4 . 0 . 1 . ' +
  '0 . 4 . 0 . 4 . . 0 . 4 . 0 . 1 ' +
  '0 . 0 . 4 . 0 . 0 . 1 . 0 . 4 . ' +
  '1 . 1 2 1 . 5 . . 4 . 3 . 1 . 1 ' +
  '6 . 6 8 6 . 10 . . 8 . 6 . 6 . 8 ' +
  '0 . 4 . 0 . 4 . . 0 . 4 . 0 . 0';

// Chorus 2 answer (brass): off-beat stabs in the hook's gaps, mirroring its answer; bright 2# lift in bar 3.
const CHORUS_ANSWER =
  '. 0 . . . 4 . 4 . 3 . 4 . 0 . 0 ' +
  '. 1 . . . 5 . 5 . 3 . 5 . 1 . 1 ' +
  '. 0 . . . 4 . 4 . 2# . 4 . 0 . 0 ' +
  '. 4 . 3 . 2 . 1 . . . 0 . 0 . .';

const verse: Section = {
  chords: '0 1 0 0 0 1 6 0',
  riff: 'x.xxb.xxx.xxb.xx',
  bass: BOUNCE_BASS,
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
  bass: PRE_BASS,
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
  bass: BOUNCE_BASS,
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'doubleKick',
  fill: 'fillToms',
  energy: 1.1,
};

// Chorus 2 swaps the twin-guitar third for the brass answer line (max 2 melodic lines at once).
const { harmony: _chorusHarmony, ...chorusCore } = chorus;

export const boss: SongDef = {
  bpm: 154,
  key: 'E',
  mode: 'phrygian',
  sections: {
    intro: {
      chords: '0 1 0 0',
      riff: 'x---x---x---x---',
      bass: BOUNCE_BASS,
      lead: HOOK,
      leadVoice: 'organ',
      drums: 'build',
      fill: 'fillTomGallop',
      energy: 0.82,
    },
    verse,
    verse2: { ...verse, counter: VERSE_ANSWER, counterVoice: 'pluck', energy: 1 },
    pre,
    chorus,
    chorus2: { ...chorusCore, counter: CHORUS_ANSWER, counterVoice: 'brass', energy: 1.14 },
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
