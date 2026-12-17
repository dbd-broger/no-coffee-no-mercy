// FINAL BOSS WORLD 2 — HYDRA. C minor, 160 BPM (locked). Epic symphonic boss metal, choir + timpani.
// Hook idea: 4-bar A A' A B over Cm-Ab-Eb-Cm — broad heroic sustained rhythm (long held notes with a rising fifth leap),
// repeated, answered on the Eb chord (third bar), then a high answer descending to the tonic. Bell intro, guitar chorus, choir bridge.
// Form: intro / verse / pre / chorus / verse2 / pre / chorus / breakdown / solo / bridge / chorus2 / chorus2.
// Grooves: pulse, rockDrive, groove, symphonic, halftime, thrash, rock; timp + choir pad; voices bell/guitar/choir.
import type { Section, SongDef } from '../types';

const HOOK =
  '0 - - 4 - - 4 - 4 - 2 - 0 - - - ' +
  '0 - - 4 - - 4 - 7 - 5 - 4 - 2 - ' +
  '2 - - 6 - - 6 - 6 - 4 - 2 - 4 - ' +
  '7 - 4 - 7 - - - 7 - 2 - 0 - - -';

const verse: Section = {
  chords: '0 0 2 0',
  riff: 'x.xxo.xxx.xxo.xx',
  lead:
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 4 . 5 . 4 . 2 . ' +
    '. . . . . . . . . . . . . . . . ' +
    '. . . . . . . . 2 . 4 . 5 . 4 .',
  leadVoice: 'guitar',
  drums: 'rockDrive',
  fill: 'fillSnare',
  pad: 'strings',
  energy: 0.98,
};

const pre: Section = {
  chords: '5 5 6 6',
  riff: 'o---o---o---o-x.',
  bass: 'r---r---r---r---',
  lead:
    '5 - - - 7 - 9 - 5 - - - 9 - 7 - ' +
    '5 - - - 7 - 9 - 9 - 8 - 7 - - - ' +
    '6 - - - 8 - 10 - 6 - - - 8 - 10 - ' +
    '6 - - - 8 - 10 - 8 - 6 - 6 - - -',
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'groove',
  fill: 'fillRoll',
  pad: 'choir',
  perc: 'timp',
  energy: 1.02,
};

const chorus: Section = {
  chords: '0 5 2 0',
  riff: 'o--xo--xo--xo--x',
  lead: HOOK,
  leadVoice: 'guitar',
  harmony: 2,
  drums: 'symphonic',
  fill: 'fillToms',
  pad: 'choir',
  perc: 'timp',
  energy: 1.12,
};

export const boss2: SongDef = {
  bpm: 160,
  key: 'C',
  mode: 'minor',
  sections: {
    intro: {
      chords: '0 5 2 0',
      riff: 'o-------x---x---',
      lead: HOOK,
      leadVoice: 'bell',
      drums: 'hatsOnly',
      crash: false,
      fill: 'fillRoll',
      pad: 'choir',
      perc: 'timp',
      energy: 0.6,
    },
    verse,
    verse2: { ...verse, counter: HOOK, counterVoice: 'choir' },
    pre,
    chorus,
    chorus2: { ...chorus, leadOctave: 1, energy: 1.15 },
    breakdown: {
      chords: '0 0 1b 0',
      riff: 'o-----x.x.x.x.x.',
      bass: 'r-----r.r.r.r.r.',
      drums: 'halftime',
      fill: 'fillTomGallop',
      pad: 'choir',
      perc: 'timp',
      energy: 0.72,
    },
    solo: {
      chords: '0 2 5 0',
      riff: 'o.xxo.xxo.xxo.xx',
      lead:
        '0 2 4 7 4 2 0 2 4 7 4 2 0 2 4 2 ' +
        '2 4 6 9 6 4 2 4 6 9 6 4 2 4 6 4 ' +
        '5 7 9 12 9 7 5 7 9 12 9 7 5 7 9 7 ' +
        '0 4 7 9 7 4 2 4 0 - - - - - - -',
      leadVoice: 'guitar',
      drums: 'thrash',
      fill: 'fillKickRun',
      pad: 'choir',
      perc: 'timp',
      energy: 1.05,
    },
    bridge: {
      chords: '5 2 6 0',
      riff: 'o---x---o---x---',
      lead:
        '7 - - - 9 - 7 - 7 - - - 5 - 7 - ' +
        '6 - - - 4 - 6 - 6 - - - 4 - 2 - ' +
        '8 - - - 10 - 8 - 8 - - - 6 - 8 - ' +
        '7 - - - 4 - 2 - 0 - - - 0 - - -',
      leadVoice: 'choir',
      harmony: 2,
      drums: 'rock',
      fill: 'fillToms',
      pad: 'choir',
      perc: 'timp',
      energy: 0.92,
    },
  },
  form: ['intro', 'verse', 'pre', 'chorus', 'verse2', 'pre', 'chorus', 'breakdown', 'solo', 'bridge', 'chorus2', 'chorus2'],
  loopFrom: 1,
};
