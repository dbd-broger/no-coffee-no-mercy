// Registry of all v2 songs, keyed by MusicTrack name.
import type { SongDef } from '../types';
import { map } from './map';
import { lvl1 } from './lvl1';
import { lvl2 } from './lvl2';
import { lvl3 } from './lvl3';
import { lvl4 } from './lvl4';
import { lvl5 } from './lvl5';
import { boss } from './boss';
import { map2 } from './map2';
import { lvl7 } from './lvl7';
import { lvl8 } from './lvl8';
import { lvl9 } from './lvl9';
import { lvl10 } from './lvl10';
import { lvl11 } from './lvl11';
import { boss2 } from './boss2';

export const SONGS: Record<string, SongDef> = {
  map, lvl1, lvl2, lvl3, lvl4, lvl5, boss, map2, lvl7, lvl8, lvl9, lvl10, lvl11, boss2,
};
