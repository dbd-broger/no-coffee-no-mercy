// Temporary placeholder generator — replaced by real compositions. Do not use in finished songs.
import type { Mode, SongDef } from '../types';

export function placeholderSong(bpm: number, key: string, mode: Mode): SongDef {
  return {
    bpm,
    key,
    mode,
    sections: {
      a: {
        chords: '0 0 5 6',
        riff: 'xxo.xxo.xxa.xxo.',
        lead: '0 . 2 . 3 . 4 - 3 . 2 . 0 - - - ' + '. . . . . . . . . . . . . . . .',
        leadVoice: 'chip',
        drums: 'thrash',
        fill: 'fillSnare',
      },
    },
    form: ['a'],
  };
}
