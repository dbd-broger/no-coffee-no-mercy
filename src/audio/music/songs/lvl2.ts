// LVL2 — HIGHWAY. Biker speed-rock in A dorian (the raised 6th, F#, gives the open-road flavour), 146 BPM (locked).
// Mood: throttle wide open, Motörhead energy, no shuffle — straight gallop drive.
// Hook: a 4-bar syncopated 16th drive ("da-da-da-da DA-da" cell twice, varied, then moved to D, then a descending
//   answer that lands on the tonic an octave up): chords A A D A.
// Form: intro (chip tease) -> verse (gallop chug, guitar answers) -> pre -> chorus (guitar hook + harmony a 3rd below)
//   -> verse2 (chip hook over the gallop) -> pre -> chorus2 (chip hook + guitar counter) -> breakdown (half-time)
//   -> solo (double-kick 16ths) -> final chorus (guitar hook + harmony, biggest).
// Round 2: bouncy root/octave/fifth bass with n/c walk-ups in verse, pre and chorus; brass call-&-response stabs in the
//   verse; verse2's hook moved from chip to pluck (chip only in the intro); chorus2 = guitar hook + pluck tag in the
//   hook's gap (raised third 2# -> bright A-major lift) instead of the old guitar counter.
import type { Section, SongDef } from '../types';

// Chords for the hook: '0 0 3 0' (A A D A). A A' A B, answer resolves to degree 7.
const HOOK =
  '0 0 2 0 4 - 2 - 0 0 2 0 4 - 2 - ' +
  '0 0 2 0 4 - 2 - 2 - 4 - 5 - 4 - ' +
  '3 3 5 3 7 - 5 - 3 3 5 3 7 - 5 - ' +
  '4 - 2 - 0 - 5 - 7 - - - . . . . ';

// Round 2: brass answers in the verse gaps (steps 4-7 of bars 1-7; bar 8 is the guitar turnaround). Chords:
// A G D A A G D A.
const VERSE_ANS =
  '. . . . 4 - 5 - . . . . . . . . ' +
  '. . . . 6 - 4 - . . . . . . . . ' +
  '. . . . 3 - 5 - . . . . . . . . ' +
  '. . . . 4 - 0 - . . . . . . . . ' +
  '. . . . 4 - 5 - . . . . . . . . ' +
  '. . . . 6 - 8 - . . . . . . . . ' +
  '. . . . 5 - 3 - . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ';

// Round 2: short pluck tag in the HOOK's only gap (steps 12-15 of bar 4). The raised third 2# (C# over A) gives the
// chorus a bright A-major lift before the breakdown.
const CHORUS_TAG =
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . . . . . ' +
  '. . . . . . . . . . . . 2# . 4 . ';

const verse: Section = {
  chords: '0 6 3 0 0 6 3 0',
  riff: 'o.xxx.xxx.xxx.xx',
  bass: 'r.o.r.o.r.f.r.cn',
  lead:
    '. . . . . . . . 4 - 2 - 0 - . . ' +
    '. . . . . . . . 8 - 6 - 8 - 6 - ' +
    '. . . . . . . . 3 - 5 - 7 - 5 - ' +
    '. . . . . . . . 4 - 2 - 0 - 2 - ' +
    '. . . . . . . . 7 - 4 - 2 - 4 - ' +
    '. . . . . . . . 8 - 6 - 8 - 6 - ' +
    '. . . . . . . . 7 - 5 - 3 - 5 - ' +
    '. . 4 . 5 . 4 . 2 - 4 - 7 - 4 - ',
  leadVoice: 'guitar',
  counter: VERSE_ANS,
  counterVoice: 'brass',
  drums: 'gallop',
  fill: 'fillKickRun',
  energy: 0.96,
};

const pre: Section = {
  chords: '6 3 6 4',
  riff: 'o--x--x-o-x-o-x-',
  // 4-bar bass: s (dorian major 6th) on the G and D bars, t (minor 3rd) on the E bar.
  bass:
    'r.o.s.o.r.f.r.cn' +
    'r.o.s.o.r.f.r.cn' +
    'r.o.s.o.r.f.r.cn' +
    'r.o.t.o.r.f.r.n.',
  lead:
    '6 - 8 - 6 - 8 - 6 - - - 8 - 6 - ' +
    '3 - 5 - 7 - 5 - 3 - - - 5 - 3 - ' +
    '8 - - - 6 - 8 - 6 - - - 4 - 6 - ' +
    '4 - 6 - 8 - 6 - 4 - - - 6 - 5 - ',
  leadVoice: 'guitar',
  harmony: -3,
  drums: 'dbeat',
  fill: 'fillSnare',
  energy: 1,
};

const chorus: Section = {
  chords: '0 0 3 0 0 0 3 0',
  riff: 'o---o---o-x-o-x-',
  bass: 'r.o.r.f.r.o.r.cn',
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: -3,
  drums: 'rideDrive',
  fill: 'fillToms',
  energy: 1.1,
};

export const lvl2: SongDef = {
  bpm: 146,
  key: 'A',
  mode: 'dorian',
  sections: {
    intro: {
      chords: '0 0 3 0',
      riff: 'o.x.o.x.o.x.o.x.',
      bass: 'r.o.r.o.r.o.r.o.',
      lead: HOOK,
      leadVoice: 'chip',
      drums: 'biker',
      fill: 'fillSnare',
      crash: false,
      energy: 0.8,
    },
    verse,
    pre,
    chorus,
    // Hook #2: bouncy pluck/marimba plays the HOOK over the gallop (no guitar lead).
    verse2: {
      chords: '0 0 3 0 0 0 3 0',
      riff: verse.riff,
      bass: verse.bass,
      counter: HOOK,
      counterVoice: 'pluck',
      drums: 'gallop',
      fill: 'fillFlam',
      energy: 0.98,
    },
    // Second chorus: single guitar hook + pluck answer in the gap of bar 4 (no harmony -> 2 lines max).
    chorus2: {
      chords: '0 0 3 0',
      riff: chorus.riff,
      bass: chorus.bass,
      lead: HOOK,
      leadVoice: 'guitar',
      counter: CHORUS_TAG,
      counterVoice: 'pluck',
      drums: 'rideDrive',
      fill: 'fillFlam',
      energy: 1.12,
    },
    breakdown: {
      chords: '0 0 6 1b',
      riff: 'o-----x-xxx-x---',
      bass: 'r-----r-rrr-r---',
      drums: 'halftime',
      fill: 'fillTomGallop',
      pad: 'doom',
      energy: 0.62,
    },
    solo: {
      chords: '0 4 6 3 0 4 6 0',
      riff: 'xxxoxxxoxxxoxxxo',
      lead:
        '0 2 4 2 4 7 4 2 0 2 4 7 9 7 4 2 ' +
        '4 6 8 6 4 6 8 6 4 6 8 10 8 6 4 6 ' +
        '6 8 10 8 6 8 10 8 10 8 6 8 6 8 6 4 ' +
        '3 5 7 5 3 5 7 5 7 5 3 5 7 9 7 5 ' +
        '7 4 2 4 7 4 2 0 2 4 7 9 7 9 7 4 ' +
        '8 6 4 6 8 6 4 6 8 6 4 6 8 10 8 6 ' +
        '10 8 6 8 10 8 6 8 10 8 6 8 10 8 6 8 ' +
        '7 - 5 - 4 - 2 - 0 - 2 - 4 - 0 - ',
      leadVoice: 'guitar',
      drums: 'doubleKick',
      fill: 'fillKickRun',
      energy: 1.08,
    },
    chorusFinal: {
      chords: '0 0 3 0 0 0 3 0',
      riff: chorus.riff,
      bass: chorus.bass,
      lead: HOOK,
      leadVoice: 'guitar',
      harmony: -3,
      drums: 'rideDrive',
      fill: 'fillRoll',
      energy: 1.16,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'pre', 'chorus2', 'breakdown', 'solo', 'chorusFinal'],
  loopFrom: 1,
};
