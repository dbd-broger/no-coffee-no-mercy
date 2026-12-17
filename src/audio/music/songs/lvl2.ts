// LVL2 — HIGHWAY. Biker speed-rock in A dorian (the raised 6th, F#, gives the open-road flavour), 146 BPM (locked).
// Mood: throttle wide open, Motörhead energy, no shuffle — straight gallop drive.
// Hook: a 4-bar syncopated 16th drive ("da-da-da-da DA-da" cell twice, varied, then moved to D, then a descending
//   answer that lands on the tonic an octave up): chords A A D A.
// Form: intro (chip tease) -> verse (gallop chug, guitar answers) -> pre -> chorus (guitar hook + harmony a 3rd below)
//   -> verse2 (chip hook over the gallop) -> pre -> chorus2 (chip hook + guitar counter) -> breakdown (half-time)
//   -> solo (double-kick 16ths) -> final chorus (guitar hook + harmony, biggest).
import type { Section, SongDef } from '../types';

// Chords for the hook: '0 0 3 0' (A A D A). A A' A B, answer resolves to degree 7.
const HOOK =
  '0 0 2 0 4 - 2 - 0 0 2 0 4 - 2 - ' +
  '0 0 2 0 4 - 2 - 2 - 4 - 5 - 4 - ' +
  '3 3 5 3 7 - 5 - 3 3 5 3 7 - 5 - ' +
  '4 - 2 - 0 - 5 - 7 - - - . . . . ';

// Counter-melody for the second chorus (chords '0 0 3 0'): long open notes against the fast hook.
const COUNTER =
  '4 - - - 2 - 4 - 0 - - - 4 - 2 - ' +
  '4 - - - 2 - 4 - 7 - - - 4 - 2 - ' +
  '7 - - - 5 - 7 - 3 - - - 7 - 5 - ' +
  '4 - 2 - 0 - 2 - 4 - - - 2 - 0 - ';

const verse: Section = {
  chords: '0 6 3 0 0 6 3 0',
  riff: 'o.xxx.xxx.xxx.xx',
  bass: 'r.rrr.rrr.rrr.rr',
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
  drums: 'gallop',
  fill: 'fillKickRun',
  energy: 0.96,
};

const pre: Section = {
  chords: '6 3 6 4',
  riff: 'o--x--x-o-x-o-x-',
  bass: 'r--r--r-r-r-r-r-',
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
  bass: 'r---r---r---r-r-',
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
    verse2: {
      chords: '0 0 3 0 0 0 3 0',
      riff: verse.riff,
      bass: verse.bass,
      counter: HOOK,
      counterVoice: 'chip',
      drums: 'gallop',
      fill: 'fillFlam',
      energy: 0.98,
    },
    chorus2: {
      chords: '0 0 3 0',
      riff: chorus.riff,
      bass: chorus.bass,
      lead: HOOK,
      leadVoice: 'chip',
      counter: COUNTER,
      counterVoice: 'guitar',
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
