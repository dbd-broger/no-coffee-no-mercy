// Shared drum groove library. Songs reference these by name (`drums: 'thrash'`) or define inline grooves.
// Lanes are 16 (1 bar) or 32 (2 bars) steps, one char per 16th. '|' and spaces are ignored (readability only).
// kick: x X .   snare: x X g f .   hat: x X o r b c h .   tom: h m l .
import type { Groove } from './types';

export const GROOVES: Record<string, Groove> = {
  // --- silence / sparse ---
  none: { kick: '................', snare: '................', hat: '................' },
  hatsOnly: { kick: '................', snare: '................', hat: 'x.x.x.x.x.x.x.x.' },
  pulse: { kick: 'x...x...x...x...', snare: '................', hat: '................' },
  build: { kick: 'x...x...x...x...', snare: '........x...x.x.', hat: 'x.x.x.x.x.x.x.x.' },

  // --- rock / metal basics ---
  rock: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  rockDrive: { kick: 'x.x...x.x.x.....', snare: '....x.......x...', hat: 'X.x.X.x.X.x.X.x.' },
  thrash: { kick: 'x.x...x.x.x...x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  skank: { kick: 'x...x...x...x...', snare: '..x...x...x...x.', hat: 'x.x.x.x.x.x.x.x.' }, // polka thrash beat
  dbeat: { kick: 'x.x...x.x.xx....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  gallop: { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, // bouncy (was a metal gallop)
  doubleKick: { kick: 'x.x...x.xx....x.', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.' }, // driving rock (was 16th double kick)
  blast: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'xxoxxxoxxxoxxxox' }, // four-on-the-floor dance rock (was blast beat)
  halftime: { kick: 'x.....x...x.....', snare: '........x.......', hat: 'x...x...x...x...' },
  doom: { kick: 'x.....x.x.x.....', snare: '....x.......x...', hat: 'r...r...r...r...' },
  sludge: { kick: 'x..x..x...x.....', snare: '........x.......', hat: 'r.......r.......', tom: '..............ml' },
  groove: { kick: 'xx....x.x.xx....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  stomp: { kick: 'X..x..x.X..x....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
  rideDrive: { kick: 'x.x...x.x.x...x.', snare: '....x.......x...', hat: 'b.r.r.r.b.r.r.r.' },
  industrial: { kick: 'x...x...x.x.x...', snare: '....x.......x...', hat: 'xxXxxxXxxxXxxxXx' },
  cyber: { kick: 'x..x..x.x.x...x.', snare: '....x.......x...', hat: 'x.X.x.X.x.X.x.X.' },
  tribal: { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x...x...x...x...', tom: '..l..m.h..l..m.h' },
  grind: { kick: 'x.x...x.x.x...x.', snare: '....x..g....x..g', hat: 'x.x.x.x.x.x.x.x.' },
  symphonic: { kick: 'x.....x.x.x...x.', snare: '....x.......x...', hat: 'r.r.r.r.r.r.r.r.' },
  shuffle: { kick: 'x.....x.x.......', snare: '....x..g....x...', hat: 'x..xx..xx..xx..x' },
  biker: { kick: 'x..x..x.x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  chorusOpen: { kick: 'x.x...x.x.x...x.', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.' },

  // --- fills (use as `fill:` on the last bar of a section) ---
  fillSnare: { kick: 'x.......x.......', snare: '....x.....xxxxxx', hat: 'x.x.x.x.........' },
  fillToms: { kick: 'x.......x.......', snare: '....x...........', hat: 'x.x.x.x.........', tom: '........hhmmllll' },
  fillRoll: { kick: 'x...x...x...x...', snare: 'xxxxxxxxXxXxXXXX', hat: 'c...............' },
  fillStop: { kick: 'x.......x.....x.', snare: '....x.......X...', hat: 'x.x.x.x.c.......' },
  fillFlam: { kick: 'x.x.x.x.x.x.x.x.', snare: '....f.......f.ff', hat: 'x.x.x.x.x.x.....' },
  fillTomGallop: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.........', tom: '........h.hm.ml.' },
  fillKickRun: { kick: 'x.x.x.x.x.x.x.xx', snare: '....x.......X..X', hat: 'x.x.x.x.x.x.x.x.' },
};
