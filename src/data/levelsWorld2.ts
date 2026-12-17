import type { LevelConfig } from './levels';

// =====================================================================
// WORLD 2: THE VITABEAN PLANTATION (levels 7-12)
// Toxic coffee plantation jungle + VitaBean Corp secret lab.
// Spec: docs/world2-spec.md
//
// NOTE: These are PLACEHOLDER layouts so the game compiles and runs.
// The level-design agent replaces them with full-length levels.
// =====================================================================

const LEVEL_7: LevelConfig = {
  id: 7,
  world: 2,
  nameEn: 'Plantation of Plague',
  nameDe: 'Plantage der Pest',
  shortEn: 'PLANTATION',
  shortDe: 'PLANTAGE',
  mapX: 120,
  mapY: 360,
  skyKey: 'bg-sky-jungle',
  bgFarKey: 'bg-far-jungle',
  bgMidKey: 'bg-mid-jungle',
  fgKey: 'fg-jungle',
  tileSet: 'jungle',
  ambient: ['rain', 'fireflies', 'godrays'],
  music: 'lvl7',
  isBossLevel: false,
  widthTiles: 60,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 56,
  miniBoss: { variant: 6, nameEn: 'OVERSEER REX', nameDe: 'AUFSEHER REX', hp: 44, x: 48, y: 12.5 },
  platforms: [{ x: 0, y: 14, w: 60, h: 3, kind: 'solid-grass' }],
  enemies: [
    { x: 16, y: 13, kind: 'sporeling', patrolRadius: 40 },
    { x: 24, y: 13, kind: 'vinelasher', patrolRadius: 8 },
    { x: 32, y: 13, kind: 'slimer', patrolRadius: 40 },
    { x: 38, y: 13, kind: 'beanhulk', patrolRadius: 40 },
  ],
  barrels: [{ x: 20, y: 14 }],
  pickups: [{ x: 10, y: 12.5, kind: 'flame' }],
  checkpoints: [],
  quips: [],
  props: [{ x: 8, y: 14, texture: 'prop-palm' }],
};

const LEVEL_8: LevelConfig = {
  ...LEVEL_7,
  id: 8,
  nameEn: 'Toxic Bog',
  nameDe: 'Giftsumpf',
  shortEn: 'TOXIC BOG',
  shortDe: 'GIFTSUMPF',
  mapX: 270,
  mapY: 250,
  skyKey: 'bg-sky-swamp',
  bgFarKey: 'bg-far-swamp',
  bgMidKey: 'bg-mid-swamp',
  fgKey: 'fg-swamp',
  ambient: ['fog', 'spores', 'bubbles'],
  music: 'lvl8',
  miniBoss: { variant: 7, nameEn: 'BOG MOTHER', nameDe: 'SUMPFMUTTER', hp: 50, x: 48, y: 12.5 },
  pickups: [{ x: 10, y: 12.5, kind: 'grenade' }],
};

const LEVEL_9: LevelConfig = {
  ...LEVEL_7,
  id: 9,
  nameEn: 'The Roastery',
  nameDe: 'Die Rösterei',
  shortEn: 'ROASTERY',
  shortDe: 'RÖSTEREI',
  mapX: 420,
  mapY: 340,
  skyKey: 'bg-sky-factory',
  bgFarKey: 'bg-far-factory',
  bgMidKey: 'bg-mid-factory',
  fgKey: 'fg-factory',
  tileSet: 'factory',
  ambient: ['embers', 'steam', 'sparks'],
  music: 'lvl9',
  miniBoss: { variant: 8, nameEn: 'ROASTMASTER BRUTUS', nameDe: 'RÖSTMEISTER BRUTUS', hp: 54, x: 48, y: 12.5 },
  pickups: [{ x: 10, y: 12.5, kind: 'rail' }],
};

const LEVEL_10: LevelConfig = {
  ...LEVEL_7,
  id: 10,
  nameEn: 'Secret Lab: Sector B',
  nameDe: 'Geheimlabor: Sektor B',
  shortEn: 'SECRET LAB',
  shortDe: 'GEHEIMLABOR',
  mapX: 580,
  mapY: 200,
  skyKey: 'bg-sky-lab',
  bgFarKey: 'bg-far-lab',
  bgMidKey: 'bg-mid-lab',
  fgKey: 'fg-lab',
  tileSet: 'lab',
  ambient: ['alarm', 'sparks', 'steam'],
  music: 'lvl10',
  miniBoss: { variant: 9, nameEn: 'DR. SPRITZ', nameDe: 'DR. SPRITZ', hp: 56, x: 48, y: 12.5 },
  enemies: [
    { x: 16, y: 13, kind: 'labtrooper', patrolRadius: 40 },
    { x: 30, y: 13, kind: 'slimer', patrolRadius: 40 },
  ],
};

const LEVEL_11: LevelConfig = {
  ...LEVEL_10,
  id: 11,
  nameEn: 'Mutagen Reactor',
  nameDe: 'Mutagen-Reaktor',
  shortEn: 'REACTOR',
  shortDe: 'REAKTOR',
  mapX: 720,
  mapY: 320,
  skyKey: 'bg-sky-reactor',
  ambient: ['sparks', 'spores', 'lightning'],
  lightning: true,
  music: 'lvl11',
  miniBoss: { variant: 10, nameEn: 'SECURITY CHIEF MORTIMER', nameDe: 'SICHERHEITSCHEF MORTIMER', hp: 62, x: 48, y: 12.5 },
};

// === LEVEL 12: WORLD 2 FINAL BOSS ARENA — THE VITABEAN HYDRA ===
const LEVEL_12_BOSS: LevelConfig = {
  id: 12,
  world: 2,
  nameEn: 'FINAL BOSS: VitaBean Hydra',
  nameDe: 'ENDBOSS: VitaBean-Hydra',
  shortEn: 'FINAL BOSS',
  shortDe: 'ENDBOSS',
  mapX: 860,
  mapY: 210,
  skyKey: 'bg-sky-hydra',
  bgFarKey: 'bg-far-jungle',
  bgMidKey: 'bg-mid-lab',
  tileSet: 'lab',
  ambient: ['spores', 'lightning', 'godrays'],
  music: 'boss2',
  isBossLevel: true,
  lightning: true,
  widthTiles: 30,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  bossSpawn: { x: 24, y: 11 },
  platforms: [
    { x: 0, y: 14, w: 30, h: 3, kind: 'solid-road' },
    { x: 3, y: 10, w: 6, kind: 'oneway' },
    { x: 21, y: 10, w: 6, kind: 'oneway' },
    { x: 11, y: 7, w: 8, kind: 'oneway' },
  ],
  enemies: [],
  barrels: [{ x: 15, y: 14 }],
  pickups: [
    { x: 6, y: 8.5, kind: 'flame' },
    { x: 24, y: 8.5, kind: 'rail' },
  ],
  checkpoints: [],
  quips: [],
  props: [
    { x: 2, y: 14, texture: 'prop-tank' },
    { x: 28, y: 14, texture: 'prop-tank' },
  ],
};

export const WORLD2_LEVELS: LevelConfig[] = [
  LEVEL_7,
  LEVEL_8,
  LEVEL_9,
  LEVEL_10,
  LEVEL_11,
  LEVEL_12_BOSS,
];
