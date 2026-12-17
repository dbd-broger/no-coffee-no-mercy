// MAP — World-1 overworld + start menu. Moody heavy rock in E minor, 112 BPM (locked). The game's main theme.
// Mood: brooding dusk over the suburbs, a grudge you can hum.
// Hook: an anthemic 4-bar "commute" tune — steady rising 8ths (A A' A moved onto the B chord) that step down to a
//   held tonic (B): Em Em Bm Em, lead on organ / twin guitar / chip with a harmony third.
// Form: intro (chip tease, quiet) -> verse (sparse guitar answers) -> pre -> chorus (organ hook) -> verse2 (bell hook
//   over the verse groove) -> chorus2 (twin guitar) -> breakdown (half-time) -> solo -> final chorus (chip hook, loudest).
// Round 2: bouncy root/octave/fifth bass with n/c walk-ups in verse, pre and chorus; brass call-&-response stabs in
//   the verse; verse2's hook moved from bell to marimba (pluck); final chorus = brass hook + pluck tag in the hook's
//   gaps (with a bright 2# lift); chip now only in the intro.
import type { Section, SongDef } from '../types';

// Chords for the hook: '0 0 4 0' (Em Em Bm Em). A A' A B, answer resolves to degree 0.
const HOOK =
  '0 - 2 - 3 - 5 - 4 - 3 - 2 . . . ' +
  '0 - 2 - 3 - 5 - 7 - 5 - 4 . . . ' +
  '4 - 6 - 7 - 9 - 8 - 7 - 6 . . . ' +
  '4 - 3 - 2 - 1 - 2 - 1 - 0 . . . ';

// Round 2: brass answers to the verse guitar, only in the gaps (steps 4-7 of every bar; bar 8 stays free for the
// guitar turnaround). Chords: Em Em C D Em Em C D.
const VERSE_ANS =
  '. . . . 4 - 2 - . . . . . . . . ' +
  '. . . . 4 - 6 - . . . . . . . . ' +
  '. . . . 5 - 7 - . . . . . . . . ' +
  '. . . . 6 - 8 - . . . . . . . . ' +
  '. . . . 4 - 2 - . . . . . . . . ' +
  '. . . . 4 - 7 - . . . . . . . . ' +
  '. . . . 5 - 7 - . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ';

// Round 2: pluck tag answering the HOOK in its last 3 steps of each bar (steps 13-15). Bar 4 lifts through the raised
// third 2# (G# over Em) into the tonic — the one bright Nintendo moment of the track.
const CHORUS_TAG =
  '. . . . . . . . . . . . . 4 . 2 ' +
  '. . . . . . . . . . . . . 4 . 7 ' +
  '. . . . . . . . . . . . . 8 . 6 ' +
  '. . . . . . . . . . . . . 2# - 0 ';

const verse: Section = {
  chords: '0 0 5 6 0 0 5 6',
  riff: 'o--x--x-o--x--x-',
  bass: 'r.o.r.o.r.f.r.cn',
  lead:
    '. . . . . . . . 4 . 3 . 2 . 0 . ' +
    '. . . . . . . . 7 . 6 . 4 . 2 . ' +
    '. . . . . . . . 5 . 4 . 5 . 7 . ' +
    '. . . . . . . . 6 . 5 . 6 . 8 . ' +
    '. . . . . . . . 4 . 3 . 2 . 0 . ' +
    '. . . . . . . . 7 . 6 . 4 . 7 . ' +
    '. . . . . . . . 5 . 7 . 5 . 4 . ' +
    '. . . . 6 . 7 . 8 . 7 . 6 . - . ',
  leadVoice: 'guitar',
  counter: VERSE_ANS,
  counterVoice: 'brass',
  drums: 'rock',
  fill: 'fillStop',
  energy: 0.9,
};

const chorus: Section = {
  chords: '0 0 4 0 0 0 4 0',
  riff: 'o---o---o-x-o-x-',
  bass: 'r.o.r.f.r.o.r.n.',
  lead: HOOK,
  leadVoice: 'organ',
  harmony: 2,
  drums: 'chorusOpen',
  fill: 'fillToms',
  pad: 'strings',
  energy: 1.08,
};

export const map: SongDef = {
  bpm: 112,
  key: 'E',
  mode: 'minor',
  sections: {
    intro: {
      chords: '0 0 4 0',
      riff: 'o-------x---x---',
      bass: 'r-------r---r---',
      lead: HOOK,
      leadVoice: 'chip',
      drums: 'build',
      fill: 'fillSnare',
      pad: 'organ',
      crash: false,
      energy: 0.6,
    },
    verse,
    pre: {
      chords: '3 5 6 6',
      riff: 'o---o---o-o-x-x-',
      bass: 'r.o.r.f.r.o.r.cn',
      lead:
        '3 - - - 5 - - - 7 - - - 5 - - - ' +
        '7 - - - 9 - - - 7 - - - 5 - - - ' +
        '8 - - - 9 - - - 8 - - - 6 - - - ' +
        '8 - 7 - 6 - 8 - 6 - - - 4 - - -',
      leadVoice: 'guitar',
      harmony: 2,
      drums: 'rockDrive',
      fill: 'fillSnare',
      energy: 1,
    },
    chorus,
    // Hook #2: marimba (pluck) plays the HOOK over the verse groove instead of the old bell.
    verse2: {
      chords: '0 0 4 0 0 0 4 0',
      riff: verse.riff,
      bass: verse.bass,
      counter: HOOK,
      counterVoice: 'pluck',
      drums: 'rock',
      fill: 'fillFlam',
      energy: 0.95,
    },
    chorus2: {
      chords: '0 0 4 0',
      riff: chorus.riff,
      bass: chorus.bass,
      lead: HOOK,
      leadVoice: 'guitar',
      harmony: 2,
      drums: 'chorusOpen',
      fill: 'fillFlam',
      pad: 'strings',
      energy: 1.12,
    },
    breakdown: {
      chords: '0 0 6 0',
      riff: 'o-----x--x--x-x-',
      bass: 'r-----r-r-r-r-r-',
      drums: 'halftime',
      fill: 'fillTomGallop',
      pad: 'doom',
      energy: 0.62,
    },
    solo: {
      chords: '0 2 3 0',
      riff: 'xxxoxxxoxxxoxxxo',
      lead:
        '0 2 4 0 2 4 7 4 2 4 7 9 7 4 2 0 ' +
        '2 4 6 4 2 4 7 4 6 4 2 4 6 7 6 4 ' +
        '3 5 7 5 3 5 9 5 7 5 3 5 7 9 7 5 ' +
        '7 - 6 - 4 - 2 - 0 - 2 - 4 - 0 - ',
      leadVoice: 'guitar',
      drums: 'gallop',
      fill: 'fillKickRun',
      energy: 1.05,
    },
    // Final chorus: the HOOK as a brass fanfare with a marimba tag answering in the gaps (no harmony -> 2 lines).
    chorusFinal: {
      chords: '0 0 4 0',
      riff: chorus.riff,
      bass: chorus.bass,
      lead: HOOK,
      leadVoice: 'brass',
      counter: CHORUS_TAG,
      counterVoice: 'pluck',
      drums: 'chorusOpen',
      fill: 'fillRoll',
      pad: 'strings',
      energy: 1.16,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'chorus2', 'breakdown', 'solo', 'chorusFinal'],
  loopFrom: 1,
};
