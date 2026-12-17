import { Lang } from '../i18n/translations';
import { MusicTrack } from '../audio/SoundEngine';
import { WORLD2_LEVELS } from './levelsWorld2';

export type WorldId = 1 | 2;

// World 1 zombies + World 2 VitaBean mutants (see docs/world2-spec.md)
export type World1ZombieKind = 'shambler' | 'jogger' | 'spitter' | 'brute';
export type World2ZombieKind =
  | 'sporeling'
  | 'vinelasher'
  | 'slimer'
  | 'slimelet'
  | 'labtrooper'
  | 'beanhulk';
export type ZombieKind = World1ZombieKind | World2ZombieKind;

export type WeaponPickupKind = 'spread' | 'rapid' | 'laser' | 'flame' | 'rail' | 'grenade';
export type PickupKind = 'coffee' | WeaponPickupKind;

/** Weapon drops per world (brute/beanhulk drops, random loot, boss supply drops). */
export const WORLD_WEAPON_DROPS: Record<WorldId, WeaponPickupKind[]> = {
  1: ['spread', 'rapid', 'laser'],
  2: ['flame', 'rail', 'grenade', 'spread'],
};

/** Tile set used to skin platforms. 'city' = original World 1 tiles. */
export type TileSetId = 'city' | 'jungle' | 'factory' | 'lab';

/** Ambient / weather effects rendered by src/fx/Fx.ts. */
export type AmbientKind =
  | 'dust'
  | 'leaves'
  | 'embers'
  | 'ash'
  | 'rain'
  | 'bloodrain'
  | 'lightning'
  | 'neon'
  | 'sparks'
  | 'alarm'
  | 'fireflies'
  | 'spores'
  | 'fog'
  | 'bubbles'
  | 'steam'
  | 'godrays';

export interface PlatformRect {
  x: number;
  y: number;
  w: number;
  h?: number;
  kind: 'solid-road' | 'solid-grass' | 'crate' | 'oneway' | 'hazard';
}

export interface EnemySpawn {
  x: number;
  y: number;
  kind: ZombieKind;
  patrolRadius?: number;
}

export interface BarrelSpawn {
  x: number;
  y: number;
}

export interface PickupSpawn {
  x: number;
  y: number;
  kind: PickupKind;
}

export interface CheckpointDef {
  id: number;
  x: number;
  y: number;
  labelEn: string;
  labelDe: string;
}

/** Position (tile units, like pickups) of a collectible: coffee bean, Golden Mug or 1-UP. */
export interface CollectibleSpawn {
  x: number;
  y: number;
}

/** Helper for level data: a horizontal row of `count` beans starting at (x, y), `dx` tiles apart. */
export function beanRow(x: number, y: number, count: number, dx = 1): CollectibleSpawn[] {
  return Array.from({ length: count }, (_, i) => ({ x: x + i * dx, y }));
}

/** Helper for level data: an arc of `count` beans from x to x + width, peaking `height` tiles above y. */
export function beanArc(x: number, y: number, width: number, height: number, count: number): CollectibleSpawn[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    return { x: x + t * width, y: y - Math.sin(t * Math.PI) * height };
  });
}

export interface QuipTrigger {
  x: number;
  en: string;
  de: string;
}

export type PropTexture =
  // World 1
  | 'prop-lamp'
  | 'prop-busstop'
  | 'prop-mailbox'
  | 'prop-coffee-sign'
  // World 2 (src/art/World2Tiles.ts)
  | 'prop-palm'
  | 'prop-mushroom'
  | 'prop-tank'
  | 'prop-vitabean-sign'
  | 'prop-pipe'
  | 'prop-sack'
  | 'prop-warning-light';

export interface PropDef {
  x: number;
  y: number;
  texture: PropTexture;
}

export type MiniBossVariantId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface MiniBossDef {
  variant: MiniBossVariantId;
  nameEn: string;
  nameDe: string;
  hp: number;
  x: number;
  y: number;
}

export interface LevelConfig {
  id: number;
  /** 1 = Commute (levels 1-6), 2 = VitaBean Plantation (levels 7-12). */
  world: WorldId;
  nameEn: string;
  nameDe: string;
  shortEn: string;
  shortDe: string;
  /** Node position on that world's overworld map (960x540 screen space). */
  mapX: number;
  mapY: number;
  skyKey: string;
  /** Parallax layers. Default 'bg-far' / 'bg-mid' (World 1 skyline + suburbs). */
  bgFarKey?: string;
  bgMidKey?: string;
  /** Optional foreground silhouette layer drawn in FRONT of gameplay (480x270, tileable). */
  fgKey?: string;
  /** Platform tile skin. Default 'city'. */
  tileSet?: TileSetId;
  /** Weather / ambient particle effects (src/fx/Fx.ts). */
  ambient?: AmbientKind[];
  music: MusicTrack;
  isBossLevel: boolean;
  lightning?: boolean;
  widthTiles: number;
  heightTiles: number;
  tileSize: number;
  playerStart: { x: number; y: number };
  exitX?: number;
  miniBoss?: MiniBossDef;
  bossSpawn?: { x: number; y: number };
  platforms: PlatformRect[];
  enemies: EnemySpawn[];
  barrels: BarrelSpawn[];
  pickups: PickupSpawn[];
  /** Exactly ONE checkpoint per normal level (id 1), none in boss arenas. */
  checkpoints: CheckpointDef[];
  /** Coffee beans (extra-life currency, 100 = +1 life). Typically 50-80 per level. */
  beans?: CollectibleSpawn[];
  /** Exactly 3 Golden Mugs per level (Mario-star style achievements), some hidden/hard to reach. */
  mugs?: CollectibleSpawn[];
  /** Rare 1-UP items (Triple Espresso): +1 life. 0-1 per level, well hidden. */
  extraLives?: CollectibleSpawn[];
  quips: QuipTrigger[];
  props: PropDef[];
}

// === LEVEL 1: SUBURBAN APOCALYPSE ===
const LEVEL_1: LevelConfig = {
  id: 1,
  world: 1,
  nameEn: 'Suburban Bloodbath',
  nameDe: 'Vorstadt-Blutbad',
  shortEn: 'SUBURBS',
  shortDe: 'VORSTADT',
  mapX: 112,
  mapY: 332,
  skyKey: 'bg-sky',
  music: 'lvl1',
  ambient: ['leaves', 'dust'],
  isBossLevel: false,
  widthTiles: 185,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 180,
  miniBoss: {
    variant: 1,
    nameEn: 'BUTCHER BOB',
    nameDe: 'METZGER BOB',
    hp: 36,
    x: 171,
    y: 12.5,
  },
  platforms: [
    { x: 0, y: 14, w: 22, h: 3, kind: 'solid-grass' },
    { x: 22, y: 15, w: 3, h: 1, kind: 'hazard' },
    { x: 22, y: 16, w: 3, h: 1, kind: 'solid-road' },
    { x: 25, y: 14, w: 22, h: 3, kind: 'solid-road' },
    { x: 47, y: 15, w: 4, h: 1, kind: 'hazard' },
    { x: 47, y: 16, w: 4, h: 1, kind: 'solid-road' },
    { x: 51, y: 14, w: 24, h: 3, kind: 'solid-road' },
    { x: 75, y: 15, w: 4, h: 1, kind: 'hazard' },
    { x: 75, y: 16, w: 4, h: 1, kind: 'solid-road' },
    { x: 79, y: 14, w: 28, h: 3, kind: 'solid-grass' },
    { x: 107, y: 15, w: 4, h: 1, kind: 'hazard' },
    { x: 107, y: 16, w: 4, h: 1, kind: 'solid-road' },
    { x: 111, y: 14, w: 28, h: 3, kind: 'solid-road' },
    { x: 139, y: 15, w: 4, h: 1, kind: 'hazard' },
    { x: 139, y: 16, w: 4, h: 1, kind: 'solid-road' },
    { x: 143, y: 14, w: 42, h: 3, kind: 'solid-grass' },

    // Elevated awnings & crates
    { x: 11, y: 13, w: 2, h: 1, kind: 'crate' },
    { x: 15, y: 11, w: 5, kind: 'oneway' },
    { x: 29, y: 11, w: 6, kind: 'oneway' },
    { x: 37, y: 9, w: 5, kind: 'oneway' },
    { x: 55, y: 13, w: 2, h: 1, kind: 'crate' },
    { x: 60, y: 11, w: 6, kind: 'oneway' },
    { x: 68, y: 9, w: 5, kind: 'oneway' },
    { x: 86, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 91, y: 10, w: 7, kind: 'oneway' },
    { x: 115, y: 11, w: 6, kind: 'oneway' },
    { x: 124, y: 9, w: 6, kind: 'oneway' },
    { x: 149, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 155, y: 10, w: 7, kind: 'oneway' },
    // Secret high chain above the laser awning (Golden Mug #3)
    { x: 99, y: 7, w: 4, kind: 'oneway' },
    { x: 104, y: 4, w: 4, kind: 'oneway' },
  ],
  enemies: [
    { x: 15, y: 13, kind: 'shambler', patrolRadius: 40 },
    { x: 19, y: 13, kind: 'shambler', patrolRadius: 36 },
    { x: 30, y: 13, kind: 'shambler', patrolRadius: 48 },
    { x: 32, y: 10, kind: 'spitter', patrolRadius: 16 },
    { x: 36, y: 13, kind: 'jogger', patrolRadius: 56 },
    { x: 39, y: 8, kind: 'spitter', patrolRadius: 16 },
    { x: 56, y: 13, kind: 'jogger', patrolRadius: 68 },
    { x: 61, y: 13, kind: 'shambler', patrolRadius: 48 },
    { x: 64, y: 13, kind: 'shambler', patrolRadius: 44 },
    { x: 70, y: 8, kind: 'spitter', patrolRadius: 16 },
    { x: 88, y: 13, kind: 'jogger', patrolRadius: 64 },
    { x: 94, y: 13, kind: 'brute', patrolRadius: 48 },
    { x: 100, y: 13, kind: 'shambler', patrolRadius: 40 },
    { x: 117, y: 10, kind: 'spitter', patrolRadius: 20 },
    { x: 120, y: 13, kind: 'jogger', patrolRadius: 72 },
    { x: 127, y: 13, kind: 'shambler', patrolRadius: 54 },
    { x: 132, y: 13, kind: 'brute', patrolRadius: 48 },
    { x: 152, y: 13, kind: 'jogger', patrolRadius: 66 },
    { x: 158, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 163, y: 13, kind: 'brute', patrolRadius: 48 },
    { x: 169, y: 13, kind: 'shambler', patrolRadius: 44 },
  ],
  barrels: [
    { x: 17, y: 14 },
    { x: 34, y: 14 },
    { x: 62, y: 14 },
    { x: 92, y: 14 },
    { x: 125, y: 14 },
    { x: 156, y: 14 },
    { x: 166, y: 14 },
  ],
  pickups: [
    { x: 17, y: 9.5, kind: 'rapid' },
    { x: 39, y: 7.5, kind: 'spread' },
    { x: 70, y: 7.5, kind: 'coffee' },
    { x: 94, y: 8.5, kind: 'laser' },
    { x: 127, y: 7.5, kind: 'spread' },
    { x: 158, y: 8.5, kind: 'coffee' },
  ],
  checkpoints: [
    { id: 1, x: 81, y: 14, labelEn: 'BUS STOP', labelDe: 'BUSHALTESTELLE' },
  ],
  mugs: [
    { x: 62.5, y: 9.5 }, // #0: café awning past the crate
    { x: 41, y: 7.5 }, // #1: high awning chain over the first blocks
    { x: 105.5, y: 2.5 }, // #2: secret sky chain above the laser awning
  ],
  beans: [
    // ground rows & pit arcs
    ...beanRow(5, 12.5, 4),
    ...beanArc(21.6, 12.8, 3.8, 2.0, 5),
    ...beanArc(46.7, 12.8, 4.6, 2.2, 5),
    ...beanRow(52, 12.5, 4),
    ...beanArc(74.7, 12.8, 4.6, 2.2, 5),
    ...beanRow(83, 12.5, 2),
    ...beanRow(89, 12.5, 2),
    ...beanArc(106.7, 12.8, 4.6, 2.2, 5),
    ...beanRow(134, 12.5, 3),
    ...beanArc(138.7, 12.8, 4.6, 2.2, 5),
    ...beanRow(144, 12.5, 3),
    ...beanRow(162, 12.5, 3),
    // platform rows
    ...beanRow(11, 11.5, 2),
    ...beanRow(15.5, 9.5, 1),
    ...beanRow(18.5, 9.5, 2),
    ...beanRow(29.5, 9.5, 3),
    { x: 37.5, y: 7.5 },
    ...beanRow(55, 11.5, 2),
    ...beanRow(60.5, 9.5, 2),
    { x: 68.5, y: 7.5 },
    { x: 86, y: 10.5 },
    ...beanRow(91.5, 8.5, 2),
    { x: 96.5, y: 8.5 },
    ...beanRow(99.5, 5.5, 2),
    { x: 104.5, y: 2.5 },
    { x: 107.5, y: 2.5 },
    ...beanRow(115.5, 9.5, 2),
    ...beanRow(124.5, 7.5, 2),
    { x: 149, y: 10.5 },
    ...beanRow(155.5, 8.5, 2),
  ],
  quips: [
    { x: 8, en: 'Shoot red barrels to shred whole packs!', de: 'Schieß auf rote Fässer für fette Explosionen!' },
    { x: 84, en: 'Middle-Management Brute ahead. Aim for the tie!', de: 'Zombie-Abteilungsleiter voraus! Volle Breitseite!' },
    { x: 164, en: 'Suburbs cleared — onto the highway!', de: 'Vorstadt gesäubert — ab auf die Autobahn!' },
  ],
  props: [
    { x: 6, y: 14, texture: 'prop-mailbox' },
    { x: 20, y: 14, texture: 'prop-lamp' },
    { x: 42, y: 14, texture: 'prop-lamp' },
    { x: 80, y: 14, texture: 'prop-busstop' },
    { x: 114, y: 14, texture: 'prop-lamp' },
    { x: 146, y: 14, texture: 'prop-coffee-sign' },
    { x: 172, y: 14, texture: 'prop-lamp' },
  ],
};

// === LEVEL 2: HIGHWAY OF THE DAMNED ===
const LEVEL_2: LevelConfig = {
  id: 2,
  world: 1,
  nameEn: 'Highway of the Damned',
  nameDe: 'Todes-Autobahn',
  shortEn: 'HIGHWAY',
  shortDe: 'AUTOBAHN',
  mapX: 256,
  mapY: 238,
  skyKey: 'bg-sky-highway',
  music: 'lvl2',
  ambient: ['embers', 'ash', 'dust'],
  isBossLevel: false,
  widthTiles: 195,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 190,
  miniBoss: {
    variant: 2,
    nameEn: 'TRUCKER HANK',
    nameDe: 'BRUMMI-HANK',
    hp: 42,
    x: 181,
    y: 12.5,
  },
  platforms: [
    { x: 0, y: 14, w: 18, h: 3, kind: 'solid-road' },
    { x: 18, y: 15, w: 5, h: 1, kind: 'hazard' },
    { x: 18, y: 16, w: 5, h: 1, kind: 'solid-road' },
    { x: 23, y: 14, w: 20, h: 3, kind: 'solid-road' },
    { x: 43, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 43, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 49, y: 14, w: 24, h: 3, kind: 'solid-road' },
    { x: 73, y: 15, w: 5, h: 1, kind: 'hazard' },
    { x: 73, y: 16, w: 5, h: 1, kind: 'solid-road' },
    { x: 78, y: 14, w: 28, h: 3, kind: 'solid-road' },
    { x: 106, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 106, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 112, y: 14, w: 26, h: 3, kind: 'solid-road' },
    { x: 138, y: 15, w: 5, h: 1, kind: 'hazard' },
    { x: 138, y: 16, w: 5, h: 1, kind: 'solid-road' },
    { x: 143, y: 14, w: 52, h: 3, kind: 'solid-road' },

    // Highway overpass bridges & wrecked cargo crate stacks!
    { x: 17, y: 11, w: 6, kind: 'oneway' },
    { x: 27, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 32, y: 10, w: 7, kind: 'oneway' },
    { x: 42, y: 11, w: 7, kind: 'oneway' },
    { x: 53, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 58, y: 10, w: 8, kind: 'oneway' },
    { x: 67, y: 8, w: 5, kind: 'oneway' },
    { x: 84, y: 12, w: 3, h: 2, kind: 'crate' },
    { x: 90, y: 9, w: 8, kind: 'oneway' },
    { x: 105, y: 11, w: 7, kind: 'oneway' },
    { x: 116, y: 10, w: 7, kind: 'oneway' },
    { x: 126, y: 8, w: 6, kind: 'oneway' },
    { x: 137, y: 11, w: 6, kind: 'oneway' },
    { x: 150, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 156, y: 10, w: 8, kind: 'oneway' },
    { x: 168, y: 10, w: 8, kind: 'oneway' },
    // Secret high chain (Golden Mug #3) + hidden 1-UP ledge
    { x: 133, y: 6, w: 4, kind: 'oneway' },
    { x: 128, y: 4, w: 4, kind: 'oneway' },
    { x: 164, y: 7, w: 4, kind: 'oneway' },
  ],
  enemies: [
    { x: 13, y: 13, kind: 'jogger', patrolRadius: 50 },
    { x: 28, y: 13, kind: 'shambler', patrolRadius: 48 },
    { x: 34, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 38, y: 13, kind: 'jogger', patrolRadius: 60 },
    { x: 52, y: 13, kind: 'shambler', patrolRadius: 50 },
    { x: 57, y: 13, kind: 'jogger', patrolRadius: 66 },
    { x: 61, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 65, y: 13, kind: 'brute', patrolRadius: 44 },
    { x: 81, y: 13, kind: 'jogger', patrolRadius: 65 },
    { x: 88, y: 13, kind: 'shambler', patrolRadius: 50 },
    { x: 93, y: 8, kind: 'spitter', patrolRadius: 20 },
    { x: 96, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 101, y: 13, kind: 'jogger', patrolRadius: 54 },
    { x: 117, y: 13, kind: 'shambler', patrolRadius: 52 },
    { x: 120, y: 9, kind: 'spitter', patrolRadius: 18 },
    { x: 125, y: 13, kind: 'jogger', patrolRadius: 68 },
    { x: 129, y: 7, kind: 'spitter', patrolRadius: 16 },
    { x: 133, y: 13, kind: 'brute', patrolRadius: 50 },
    { x: 154, y: 13, kind: 'jogger', patrolRadius: 64 },
    { x: 159, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 163, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 171, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 174, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 180, y: 13, kind: 'jogger', patrolRadius: 50 },
  ],
  barrels: [
    { x: 15, y: 14 },
    { x: 35, y: 14 },
    { x: 60, y: 14 },
    { x: 64, y: 14 },
    { x: 92, y: 14 },
    { x: 123, y: 14 },
    { x: 131, y: 14 },
    { x: 161, y: 14 },
    { x: 172, y: 14 },
  ],
  pickups: [
    { x: 20, y: 9.5, kind: 'spread' },
    { x: 69, y: 6.5, kind: 'laser' },
    { x: 85, y: 10.5, kind: 'coffee' },
    { x: 94, y: 7.5, kind: 'rapid' },
    { x: 129, y: 6.5, kind: 'laser' },
    { x: 158, y: 8.5, kind: 'coffee' },
    { x: 172, y: 8.5, kind: 'spread' },
  ],
  checkpoints: [
    { id: 1, x: 82, y: 14, labelEn: 'TOLL BOOTH', labelDe: 'MAUTSTELLE' },
  ],
  mugs: [
    { x: 35, y: 8.5 }, // #0: overpass left of the crate tower
    { x: 71, y: 6.5 }, // #1: top of the cargo catwalk chain
    { x: 130, y: 2.5 }, // #2: secret sky chain past the laser pickup
  ],
  beans: [
    // ground rows & pit arcs
    ...beanRow(5, 12.5, 4),
    ...beanArc(17.6, 12.8, 4.8, 2.4, 5),
    ...beanRow(24, 12.5, 3),
    ...beanRow(35, 12.5, 3),
    ...beanRow(50, 12.5, 3),
    ...beanRow(66, 12.5, 4),
    ...beanArc(72.6, 12.8, 5.8, 2.6, 5),
    ...beanRow(79, 12.5, 3),
    ...beanRow(87.5, 12.5, 2),
    ...beanRow(99, 12.5, 3),
    ...beanRow(113, 12.5, 2),
    ...beanRow(123, 12.5, 2),
    ...beanRow(132, 12.5, 3),
    ...beanRow(143, 12.5, 2),
    ...beanRow(152.5, 12.5, 2),
    ...beanRow(164, 12.5, 2),
    ...beanRow(176, 12.5, 3),
    // platform rows
    { x: 17.5, y: 9.5 },
    { x: 21.5, y: 9.5 },
    { x: 27.5, y: 10.5 },
    { x: 32.5, y: 8.5 },
    { x: 43, y: 9.5 },
    { x: 45, y: 9.5 },
    { x: 53.5, y: 10.5 },
    { x: 59.5, y: 8.5 },
    { x: 67.5, y: 6.5 },
    { x: 86.5, y: 10.5 },
    { x: 90.5, y: 7.5 },
    { x: 96.5, y: 7.5 },
    { x: 106, y: 9.5 },
    { x: 110, y: 9.5 },
    { x: 117, y: 8.5 },
    { x: 126.5, y: 6.5 },
    { x: 133.5, y: 4.5 },
    { x: 131.5, y: 2.5 },
    { x: 138, y: 9.5 },
    { x: 150.5, y: 10.5 },
    { x: 160.5, y: 8.5 },
    { x: 169, y: 8.5 },
    { x: 164.5, y: 5.5 },
  ],
  extraLives: [
    { x: 166, y: 5.5 }, // hidden ledge above the exit-side overpass
  ],
  quips: [
    { x: 7, en: 'Rush hour traffic has never been this bloody.', de: 'Berufsverkehr war noch nie so blutig.' },
    { x: 82, en: 'Twin barrel traps! Light \'em up!', de: 'Doppel-Sprengfässer! Alles in die Luft jagen!' },
  ],
  props: [
    { x: 10, y: 14, texture: 'prop-lamp' },
    { x: 38, y: 14, texture: 'prop-lamp' },
    { x: 79, y: 14, texture: 'prop-busstop' },
    { x: 118, y: 14, texture: 'prop-lamp' },
    { x: 148, y: 14, texture: 'prop-coffee-sign' },
    { x: 182, y: 14, texture: 'prop-lamp' },
  ],
};

// === LEVEL 3: THE CURSED COFFEE DISTRICT ===
const LEVEL_3: LevelConfig = {
  id: 3,
  world: 1,
  nameEn: 'Cursed Coffee District',
  nameDe: 'Das verfluchte Café-Viertel',
  shortEn: 'CAFÉ DISTRICT',
  shortDe: 'CAFÉ-VIERTEL',
  mapX: 416,
  mapY: 326,
  skyKey: 'bg-sky-neon',
  music: 'lvl3',
  ambient: ['rain', 'neon'],
  isBossLevel: false,
  widthTiles: 200,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 195,
  miniBoss: {
    variant: 3,
    nameEn: 'BARISTA CHAD',
    nameDe: 'DECAF-DÄMON CHAD',
    hp: 46,
    x: 186,
    y: 12.5,
  },
  platforms: [
    { x: 0, y: 14, w: 26, h: 3, kind: 'solid-road' },
    { x: 26, y: 15, w: 5, h: 1, kind: 'hazard' },
    { x: 26, y: 16, w: 5, h: 1, kind: 'solid-road' },
    { x: 31, y: 14, w: 26, h: 3, kind: 'solid-road' },
    { x: 57, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 57, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 63, y: 14, w: 30, h: 3, kind: 'solid-grass' },
    { x: 93, y: 15, w: 5, h: 1, kind: 'hazard' },
    { x: 93, y: 16, w: 5, h: 1, kind: 'solid-road' },
    { x: 98, y: 14, w: 32, h: 3, kind: 'solid-road' },
    { x: 130, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 130, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 136, y: 14, w: 64, h: 3, kind: 'solid-road' },

    // Multi-level café balconies & neon awnings!
    { x: 12, y: 11, w: 6, kind: 'oneway' },
    { x: 20, y: 9, w: 6, kind: 'oneway' },
    { x: 34, y: 11, w: 8, kind: 'oneway' },
    { x: 45, y: 9, w: 7, kind: 'oneway' },
    { x: 56, y: 11, w: 7, kind: 'oneway' },
    { x: 68, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 74, y: 10, w: 8, kind: 'oneway' },
    { x: 84, y: 8, w: 7, kind: 'oneway' },
    { x: 102, y: 11, w: 7, kind: 'oneway' },
    { x: 112, y: 9, w: 8, kind: 'oneway' },
    { x: 122, y: 11, w: 6, kind: 'oneway' },
    { x: 130, y: 10, w: 6, kind: 'oneway' },
    { x: 144, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 150, y: 10, w: 8, kind: 'oneway' },
    { x: 162, y: 8, w: 8, kind: 'oneway' },
    { x: 174, y: 10, w: 8, kind: 'oneway' },
    // Secret balcony chain above the laser balcony (Golden Mug #3)
    { x: 122, y: 6, w: 4, kind: 'oneway' },
    { x: 127, y: 4, w: 4, kind: 'oneway' },
  ],
  enemies: [
    { x: 15, y: 10, kind: 'spitter', patrolRadius: 18 },
    { x: 18, y: 13, kind: 'shambler', patrolRadius: 48 },
    { x: 23, y: 8, kind: 'spitter', patrolRadius: 16 },
    { x: 35, y: 13, kind: 'jogger', patrolRadius: 60 },
    { x: 40, y: 13, kind: 'brute', patrolRadius: 48 },
    { x: 48, y: 8, kind: 'spitter', patrolRadius: 20 },
    { x: 51, y: 13, kind: 'shambler', patrolRadius: 48 },
    { x: 67, y: 13, kind: 'jogger', patrolRadius: 68 },
    { x: 76, y: 9, kind: 'spitter', patrolRadius: 22 },
    { x: 79, y: 13, kind: 'brute', patrolRadius: 50 },
    { x: 87, y: 7, kind: 'spitter', patrolRadius: 18 },
    { x: 89, y: 13, kind: 'jogger', patrolRadius: 62 },
    { x: 104, y: 10, kind: 'spitter', patrolRadius: 18 },
    { x: 108, y: 13, kind: 'shambler', patrolRadius: 52 },
    { x: 115, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 116, y: 8, kind: 'spitter', patrolRadius: 20 },
    { x: 124, y: 13, kind: 'jogger', patrolRadius: 64 },
    { x: 147, y: 13, kind: 'shambler', patrolRadius: 48 },
    { x: 153, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 157, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 165, y: 7, kind: 'spitter', patrolRadius: 20 },
    { x: 169, y: 13, kind: 'jogger', patrolRadius: 68 },
    { x: 177, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 183, y: 13, kind: 'jogger', patrolRadius: 54 },
  ],
  barrels: [
    { x: 19, y: 14 },
    { x: 38, y: 14 },
    { x: 49, y: 14 },
    { x: 78, y: 14 },
    { x: 88, y: 14 },
    { x: 113, y: 14 },
    { x: 121, y: 14 },
    { x: 155, y: 14 },
    { x: 175, y: 14 },
  ],
  pickups: [
    { x: 22, y: 7.5, kind: 'laser' },
    { x: 48, y: 7.5, kind: 'rapid' },
    { x: 77, y: 8.5, kind: 'coffee' },
    { x: 88, y: 6.5, kind: 'spread' },
    { x: 116, y: 7.5, kind: 'laser' },
    { x: 153, y: 8.5, kind: 'coffee' },
    { x: 166, y: 6.5, kind: 'rapid' },
  ],
  checkpoints: [
    { id: 1, x: 86, y: 14, labelEn: 'LATTE ALLEY', labelDe: 'LATTE-GASSE' },
  ],
  mugs: [
    { x: 24.5, y: 7.5 }, // #0: top neon balcony off the first awnings
    { x: 86, y: 6.5 }, // #1: high balcony above the coffee pickup
    { x: 129, y: 2.5 }, // #2: secret sky balconies past the laser pickup
  ],
  beans: [
    // ground rows & pit arcs
    ...beanRow(6, 12.5, 5),
    ...beanArc(25.6, 12.8, 5.8, 2.6, 6),
    ...beanRow(42, 12.5, 3),
    ...beanRow(52, 12.5, 4),
    ...beanRow(63, 12.5, 2),
    ...beanRow(82, 12.5, 2),
    ...beanRow(91, 12.5, 2),
    ...beanArc(92.6, 12.8, 5.8, 2.6, 6),
    ...beanRow(109, 12.5, 2),
    { x: 120, y: 12.5 },
    ...beanRow(128, 12.5, 2),
    ...beanArc(129.6, 12.8, 6.8, 1.4, 6),
    ...beanRow(137, 12.5, 4),
    ...beanRow(146.5, 12.5, 3),
    { x: 158, y: 12.5 },
    { x: 170, y: 12.5 },
    ...beanRow(182, 12.5, 4),
    // platform rows
    { x: 12.5, y: 9.5 },
    { x: 20.5, y: 7.5 },
    { x: 46, y: 7.5 },
    { x: 57, y: 9.5 },
    { x: 61, y: 9.5 },
    { x: 68.5, y: 10.5 },
    { x: 75, y: 8.5 },
    { x: 79, y: 8.5 },
    { x: 90, y: 6.5 },
    { x: 103, y: 9.5 },
    { x: 112.5, y: 7.5 },
    { x: 113.5, y: 7.5 },
    { x: 123, y: 9.5 },
    { x: 123, y: 4.5 },
    { x: 127.5, y: 2.5 },
    { x: 131, y: 8.5 },
    { x: 134, y: 8.5 },
    { x: 144.5, y: 10.5 },
    { x: 150.5, y: 8.5 },
    { x: 156, y: 8.5 },
    { x: 163, y: 6.5 },
    { x: 175, y: 8.5 },
  ],
  quips: [
    { x: 7, en: 'They only serve DECAF now?! Burn it all down!', de: 'Die servieren nur noch KOFFEINFREI?! Alles niederbrennen!' },
    { x: 140, en: 'Watch the balconies — acid spitters everywhere!', de: 'Vorsicht auf den Balkonen — Säure-Spucker überall!' },
  ],
  props: [
    { x: 8, y: 14, texture: 'prop-coffee-sign' },
    { x: 33, y: 14, texture: 'prop-lamp' },
    { x: 64, y: 14, texture: 'prop-coffee-sign' },
    { x: 100, y: 14, texture: 'prop-lamp' },
    { x: 139, y: 14, texture: 'prop-coffee-sign' },
    { x: 186, y: 14, texture: 'prop-lamp' },
  ],
};

// === LEVEL 4: OFFICE PARK MASSACRE ===
const LEVEL_4: LevelConfig = {
  id: 4,
  world: 1,
  nameEn: 'Office Park Massacre',
  nameDe: 'Büro-Massaker',
  shortEn: 'OFFICE PARK',
  shortDe: 'BÜROPARK',
  mapX: 572,
  mapY: 224,
  skyKey: 'bg-sky-office',
  music: 'lvl4',
  ambient: ['sparks', 'alarm', 'dust'],
  isBossLevel: false,
  widthTiles: 205,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 200,
  miniBoss: {
    variant: 4,
    nameEn: 'HR DIRECTOR KAREN',
    nameDe: 'PERSONALCHEFIN KAREN',
    hp: 52,
    x: 191,
    y: 12.5,
  },
  platforms: [
    { x: 0, y: 14, w: 24, h: 3, kind: 'solid-road' },
    { x: 24, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 24, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 30, y: 14, w: 28, h: 3, kind: 'solid-road' },
    { x: 58, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 58, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 64, y: 14, w: 30, h: 3, kind: 'solid-road' },
    { x: 94, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 94, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 100, y: 14, w: 34, h: 3, kind: 'solid-road' },
    { x: 134, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 134, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 140, y: 14, w: 65, h: 3, kind: 'solid-road' },

    // Cubicle crates & corporate catwalks!
    { x: 12, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 23, y: 11, w: 7, kind: 'oneway' },
    { x: 36, y: 11, w: 7, kind: 'oneway' },
    { x: 46, y: 9, w: 8, kind: 'oneway' },
    { x: 57, y: 11, w: 7, kind: 'oneway' },
    { x: 70, y: 12, w: 3, h: 2, kind: 'crate' },
    { x: 77, y: 10, w: 8, kind: 'oneway' },
    { x: 87, y: 8, w: 6, kind: 'oneway' },
    { x: 94, y: 11, w: 6, kind: 'oneway' },
    { x: 106, y: 10, w: 8, kind: 'oneway' },
    { x: 117, y: 8, w: 8, kind: 'oneway' },
    { x: 127, y: 11, w: 7, kind: 'oneway' },
    { x: 134, y: 10, w: 6, kind: 'oneway' },
    { x: 148, y: 12, w: 3, h: 2, kind: 'crate' },
    { x: 155, y: 10, w: 8, kind: 'oneway' },
    { x: 166, y: 8, w: 8, kind: 'oneway' },
    { x: 177, y: 10, w: 8, kind: 'oneway' },
    // Secret executive sky chain (Golden Mug #3) + hidden 1-UP ledge
    { x: 126, y: 6, w: 4, kind: 'oneway' },
    { x: 131, y: 4, w: 4, kind: 'oneway' },
    { x: 161, y: 5, w: 3, kind: 'oneway' },
  ],
  enemies: [
    { x: 17, y: 13, kind: 'brute', patrolRadius: 48 },
    { x: 20, y: 13, kind: 'shambler', patrolRadius: 42 },
    { x: 34, y: 13, kind: 'jogger', patrolRadius: 65 },
    { x: 39, y: 10, kind: 'spitter', patrolRadius: 20 },
    { x: 44, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 49, y: 8, kind: 'spitter', patrolRadius: 20 },
    { x: 53, y: 13, kind: 'jogger', patrolRadius: 58 },
    { x: 68, y: 13, kind: 'shambler', patrolRadius: 50 },
    { x: 75, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 80, y: 9, kind: 'spitter', patrolRadius: 22 },
    { x: 85, y: 13, kind: 'jogger', patrolRadius: 68 },
    { x: 90, y: 7, kind: 'spitter', patrolRadius: 16 },
    { x: 105, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 110, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 115, y: 13, kind: 'jogger', patrolRadius: 68 },
    { x: 120, y: 7, kind: 'spitter', patrolRadius: 20 },
    { x: 124, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 130, y: 13, kind: 'shambler', patrolRadius: 46 },
    { x: 146, y: 13, kind: 'jogger', patrolRadius: 64 },
    { x: 154, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 159, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 164, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 170, y: 7, kind: 'spitter', patrolRadius: 20 },
    { x: 175, y: 13, kind: 'jogger', patrolRadius: 66 },
    { x: 183, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 188, y: 13, kind: 'jogger', patrolRadius: 52 },
  ],
  barrels: [
    { x: 19, y: 14 },
    { x: 42, y: 14 },
    { x: 51, y: 14 },
    { x: 74, y: 14 },
    { x: 83, y: 14 },
    { x: 108, y: 14 },
    { x: 122, y: 14 },
    { x: 152, y: 14 },
    { x: 162, y: 14 },
    { x: 181, y: 14 },
  ],
  pickups: [
    { x: 26, y: 9.5, kind: 'laser' },
    { x: 50, y: 7.5, kind: 'spread' },
    { x: 79, y: 8.5, kind: 'coffee' },
    { x: 89, y: 6.5, kind: 'rapid' },
    { x: 121, y: 6.5, kind: 'laser' },
    { x: 149, y: 10.5, kind: 'coffee' },
    { x: 169, y: 6.5, kind: 'spread' },
    { x: 180, y: 8.5, kind: 'rapid' },
  ],
  checkpoints: [
    { id: 1, x: 112, y: 14, labelEn: 'HR DEPARTMENT', labelDe: 'PERSONALABTEILUNG' },
  ],
  mugs: [
    { x: 12.5, y: 10.5 }, // #0: cubicle crate by the entrance
    { x: 48, y: 7.5 }, // #1: high corporate catwalk above the spread pickup
    { x: 132.5, y: 2.5 }, // #2: secret sky chain above the laser catwalk
  ],
  beans: [
    // ground rows & pit arcs
    ...beanRow(5, 12.5, 4),
    ...beanRow(15, 12.5, 3),
    ...beanRow(31, 12.5, 3),
    ...beanRow(43, 12.5, 3),
    ...beanRow(54, 12.5, 2),
    ...beanRow(65, 12.5, 4),
    ...beanRow(73.5, 12.5, 3),
    ...beanRow(85, 12.5, 2),
    { x: 93, y: 12.5 },
    ...beanRow(101, 12.5, 4),
    ...beanRow(114, 12.5, 2),
    ...beanRow(125, 12.5, 2),
    ...beanArc(133.6, 12.8, 6.8, 1.2, 6),
    ...beanRow(141, 12.5, 3),
    ...beanRow(152, 12.5, 2),
    ...beanRow(163, 12.5, 2),
    ...beanRow(174, 12.5, 2),
    ...beanRow(185, 12.5, 3),
    // platform rows
    { x: 13.5, y: 10.5 },
    { x: 23.5, y: 9.5 },
    { x: 28.5, y: 9.5 },
    { x: 46.5, y: 7.5 },
    { x: 52.5, y: 7.5 },
    { x: 58, y: 9.5 },
    { x: 70.5, y: 10.5 },
    { x: 71.5, y: 10.5 },
    { x: 77.5, y: 8.5 },
    { x: 83, y: 8.5 },
    { x: 87.5, y: 6.5 },
    { x: 95, y: 9.5 },
    { x: 107, y: 8.5 },
    { x: 117.5, y: 6.5 },
    { x: 118.5, y: 6.5 },
    { x: 126.5, y: 4.5 },
    { x: 131.5, y: 2.5 },
    { x: 136, y: 8.5 },
    { x: 150.5, y: 10.5 },
    { x: 157, y: 8.5 },
    { x: 167, y: 6.5 },
    { x: 178, y: 8.5 },
    { x: 163.5, y: 3.5 },
  ],
  extraLives: [
    { x: 162, y: 3.5 }, // hidden ledge above the catwalk before the server room
  ],
  quips: [
    { x: 8, en: 'Heavy Metal mode! Time for an executive layoff!', de: 'Heavy-Metal-Modus! Zeit für Massenentlassungen!' },
    { x: 144, en: 'Brutes everywhere — use the Death-Laser!', de: 'Überall Zombie-Bosse — nutz den Todeslaser!' },
  ],
  props: [
    { x: 8, y: 14, texture: 'prop-lamp' },
    { x: 35, y: 14, texture: 'prop-mailbox' },
    { x: 66, y: 14, texture: 'prop-busstop' },
    { x: 112, y: 14, texture: 'prop-lamp' },
    { x: 144, y: 14, texture: 'prop-coffee-sign' },
    { x: 190, y: 14, texture: 'prop-lamp' },
  ],
};

// === LEVEL 5: BLOOD-RED ROOFTOPS (LIGHTNING STORM GAUNTLET!) ===
const LEVEL_5: LevelConfig = {
  id: 5,
  world: 1,
  nameEn: 'Blood-Red Rooftops',
  nameDe: 'Blutrote Dächer',
  shortEn: 'ROOFTOPS',
  shortDe: 'DÄCHER',
  mapX: 724,
  mapY: 312,
  skyKey: 'bg-sky-bloodmoon',
  music: 'lvl5',
  ambient: ['bloodrain', 'lightning', 'embers'],
  isBossLevel: false,
  lightning: true,
  widthTiles: 210,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 205,
  miniBoss: {
    variant: 5,
    nameEn: 'CYBER-GUARDIAN X9',
    nameDe: 'WACH-CYBORG X9',
    hp: 58,
    x: 196,
    y: 12.5,
  },
  platforms: [
    { x: 0, y: 14, w: 22, h: 3, kind: 'solid-road' },
    { x: 22, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 22, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 28, y: 14, w: 24, h: 3, kind: 'solid-road' },
    { x: 52, y: 15, w: 7, h: 1, kind: 'hazard' },
    { x: 52, y: 16, w: 7, h: 1, kind: 'solid-road' },
    { x: 59, y: 14, w: 28, h: 3, kind: 'solid-road' },
    { x: 87, y: 15, w: 7, h: 1, kind: 'hazard' },
    { x: 87, y: 16, w: 7, h: 1, kind: 'solid-road' },
    { x: 94, y: 14, w: 32, h: 3, kind: 'solid-road' },
    { x: 126, y: 15, w: 7, h: 1, kind: 'hazard' },
    { x: 126, y: 16, w: 7, h: 1, kind: 'solid-road' },
    { x: 133, y: 14, w: 30, h: 3, kind: 'solid-road' },
    { x: 163, y: 15, w: 6, h: 1, kind: 'hazard' },
    { x: 163, y: 16, w: 6, h: 1, kind: 'solid-road' },
    { x: 169, y: 14, w: 41, h: 3, kind: 'solid-road' },

    // High-altitude rooftop jumps & steel catwalks
    { x: 21, y: 11, w: 7, kind: 'oneway' },
    { x: 33, y: 10, w: 7, kind: 'oneway' },
    { x: 43, y: 8, w: 7, kind: 'oneway' },
    { x: 51, y: 11, w: 8, kind: 'oneway' },
    { x: 64, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 70, y: 10, w: 8, kind: 'oneway' },
    { x: 80, y: 8, w: 7, kind: 'oneway' },
    { x: 87, y: 11, w: 7, kind: 'oneway' },
    { x: 100, y: 10, w: 8, kind: 'oneway' },
    { x: 111, y: 8, w: 8, kind: 'oneway' },
    { x: 121, y: 11, w: 6, kind: 'oneway' },
    { x: 126, y: 10, w: 7, kind: 'oneway' },
    { x: 140, y: 12, w: 2, h: 2, kind: 'crate' },
    { x: 146, y: 10, w: 8, kind: 'oneway' },
    { x: 156, y: 8, w: 7, kind: 'oneway' },
    { x: 162, y: 11, w: 7, kind: 'oneway' },
    { x: 175, y: 10, w: 8, kind: 'oneway' },
    { x: 186, y: 8, w: 8, kind: 'oneway' },
    // Secret rooftop sky chain (Golden Mug #3) + hidden 1-UP ledge
    { x: 121, y: 6, w: 4, kind: 'oneway' },
    { x: 126, y: 4, w: 4, kind: 'oneway' },
    { x: 143, y: 9, w: 3, kind: 'oneway' },
  ],
  enemies: [
    { x: 15, y: 13, kind: 'brute', patrolRadius: 48 },
    { x: 19, y: 13, kind: 'jogger', patrolRadius: 50 },
    { x: 32, y: 13, kind: 'shambler', patrolRadius: 48 },
    { x: 36, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 41, y: 13, kind: 'brute', patrolRadius: 52 },
    { x: 46, y: 7, kind: 'spitter', patrolRadius: 20 },
    { x: 48, y: 13, kind: 'jogger', patrolRadius: 62 },
    { x: 63, y: 13, kind: 'jogger', patrolRadius: 65 },
    { x: 69, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 74, y: 9, kind: 'spitter', patrolRadius: 22 },
    { x: 79, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 83, y: 7, kind: 'spitter', patrolRadius: 18 },
    { x: 99, y: 13, kind: 'jogger', patrolRadius: 68 },
    { x: 104, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 109, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 115, y: 7, kind: 'spitter', patrolRadius: 20 },
    { x: 119, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 123, y: 13, kind: 'jogger', patrolRadius: 55 },
    { x: 139, y: 13, kind: 'shambler', patrolRadius: 48 },
    { x: 145, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 150, y: 9, kind: 'spitter', patrolRadius: 20 },
    { x: 155, y: 13, kind: 'jogger', patrolRadius: 66 },
    { x: 159, y: 7, kind: 'spitter', patrolRadius: 20 },
    { x: 174, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 179, y: 9, kind: 'spitter', patrolRadius: 22 },
    { x: 184, y: 13, kind: 'brute', patrolRadius: 54 },
    { x: 189, y: 7, kind: 'spitter', patrolRadius: 20 },
    { x: 194, y: 13, kind: 'jogger', patrolRadius: 60 },
  ],
  barrels: [
    { x: 17, y: 14 },
    { x: 39, y: 14 },
    { x: 67, y: 14 },
    { x: 77, y: 14 },
    { x: 107, y: 14 },
    { x: 117, y: 14 },
    { x: 143, y: 14 },
    { x: 153, y: 14 },
    { x: 177, y: 14 },
    { x: 187, y: 14 },
  ],
  pickups: [
    { x: 24, y: 9.5, kind: 'rapid' },
    { x: 46, y: 6.5, kind: 'laser' },
    { x: 74, y: 8.5, kind: 'coffee' },
    { x: 83, y: 6.5, kind: 'spread' },
    { x: 114, y: 6.5, kind: 'laser' },
    { x: 141, y: 10.5, kind: 'coffee' },
    { x: 159, y: 6.5, kind: 'rapid' },
    { x: 189, y: 6.5, kind: 'coffee' },
    { x: 196, y: 12.5, kind: 'spread' },
  ],
  checkpoints: [
    { id: 1, x: 105, y: 14, labelEn: 'SKYBRIDGE', labelDe: 'HIMMELSBRÜCKE' },
  ],
  mugs: [
    { x: 65, y: 10.5 }, // #0: on the crate by the steel catwalks
    { x: 48, y: 6.5 }, // #1: high rooftop catwalk above the laser pickup
    { x: 127.5, y: 2.5 }, // #2: secret sky chain over the pit catwalk
  ],
  beans: [
    // ground rows
    ...beanRow(5, 12.5, 4),
    ...beanRow(13, 12.5, 4),
    ...beanRow(29, 12.5, 4),
    ...beanRow(40, 12.5, 3),
    ...beanRow(59, 12.5, 4),
    ...beanRow(66.5, 12.5, 4),
    ...beanRow(94, 12.5, 4),
    ...beanRow(108, 12.5, 2),
    ...beanRow(119, 12.5, 2),
    ...beanRow(133, 12.5, 4),
    ...beanRow(142.5, 12.5, 3),
    ...beanRow(154, 12.5, 2),
    ...beanRow(169, 12.5, 4),
    { x: 183, y: 12.5 },
    ...beanRow(194, 12.5, 2),
    ...beanRow(198, 12.5, 3),
    // platform rows
    { x: 21.5, y: 9.5 },
    { x: 27, y: 9.5 },
    { x: 34, y: 8.5 },
    { x: 44, y: 6.5 },
    { x: 52, y: 9.5 },
    { x: 57, y: 9.5 },
    { x: 71, y: 8.5 },
    { x: 77, y: 8.5 },
    { x: 81, y: 6.5 },
    { x: 88, y: 9.5 },
    { x: 92, y: 9.5 },
    { x: 101, y: 8.5 },
    { x: 106, y: 8.5 },
    { x: 112, y: 6.5 },
    { x: 117, y: 6.5 },
    { x: 122, y: 9.5 },
    { x: 122, y: 4.5 },
    { x: 126.5, y: 2.5 },
    { x: 128, y: 8.5 },
    { x: 145.5, y: 7.5 },
    { x: 147, y: 8.5 },
    { x: 157, y: 6.5 },
    { x: 161, y: 6.5 },
    { x: 163, y: 9.5 },
    { x: 176, y: 8.5 },
    { x: 181, y: 8.5 },
    { x: 187, y: 6.5 },
    { x: 192, y: 6.5 },
  ],
  extraLives: [
    { x: 144, y: 7.5 }, // hidden ledge behind the helipad stairs crate
  ],
  quips: [
    { x: 8, en: 'Blood moon rising... the helipad is right ahead!', de: 'Blutmond steigt auf... der Landeplatz liegt direkt vor uns!' },
    { x: 137, en: 'Final stretch before the giant boss mech!', de: 'Letzte Etappe vor dem gigantischen Boss-Mech!' },
  ],
  props: [
    { x: 10, y: 14, texture: 'prop-lamp' },
    { x: 61, y: 14, texture: 'prop-lamp' },
    { x: 102, y: 14, texture: 'prop-lamp' },
    { x: 136, y: 14, texture: 'prop-coffee-sign' },
    { x: 195, y: 14, texture: 'prop-lamp' },
  ],
};

// === LEVEL 6: DEDICATED EPIC FINAL BOSS LEVEL — CORPORATE HELIPAD ARENA! ===
const LEVEL_6_BOSS: LevelConfig = {
  id: 6,
  world: 1,
  nameEn: 'FINAL BOSS: Doom-Harvester Mech',
  nameDe: 'ENDBOSS: Doom-Mäher Mech',
  shortEn: 'FINAL BOSS',
  shortDe: 'ENDBOSS',
  mapX: 858,
  mapY: 206,
  skyKey: 'bg-sky-bloodmoon',
  music: 'boss',
  ambient: ['ash', 'embers', 'lightning', 'bloodrain'],
  isBossLevel: true,
  lightning: true,
  widthTiles: 30, // Exact 480px wide epic enclosed helipad arena!
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  bossSpawn: { x: 24, y: 11 },
  platforms: [
    // Solid steel helipad floor
    { x: 0, y: 14, w: 30, h: 3, kind: 'solid-road' },
    // 3 tactical multi-tier helipad catwalks for dodging chainsaw rushes, shockwaves & lasers!
    { x: 3, y: 10, w: 6, kind: 'oneway' },
    { x: 21, y: 10, w: 6, kind: 'oneway' },
    { x: 11, y: 7, w: 8, kind: 'oneway' },
    // Hidden top catwalk for Golden Mug #3
    { x: 13, y: 4, w: 4, kind: 'oneway' },
  ],
  enemies: [],
  barrels: [{ x: 15, y: 14 }],
  pickups: [
    { x: 6, y: 8.5, kind: 'spread' },
    { x: 24, y: 8.5, kind: 'laser' },
  ],
  checkpoints: [],
  mugs: [
    { x: 4.5, y: 8.5 }, // #0: left catwalk
    { x: 17, y: 5.5 }, // #1: top-center catwalk, right edge
    { x: 14.5, y: 2.5 }, // #2: hidden catwalk above the center
  ],
  beans: [
    ...beanRow(1.5, 12.5, 2),
    ...beanRow(9, 12.5, 2),
    { x: 3.5, y: 8.5 },
    { x: 7.5, y: 8.5 },
    { x: 11.5, y: 5.5 },
    { x: 12.5, y: 5.5 },
    { x: 13.5, y: 5.5 },
    { x: 13.5, y: 2.5 },
    { x: 16.5, y: 2.5 },
    { x: 21.5, y: 8.5 },
    { x: 22.5, y: 8.5 },
    { x: 26, y: 8.5 },
  ],
  quips: [],
  props: [
    { x: 2, y: 14, texture: 'prop-lamp' },
    { x: 28, y: 14, texture: 'prop-lamp' },
  ],
};

export const WORLD1_LEVELS: LevelConfig[] = [
  LEVEL_1,
  LEVEL_2,
  LEVEL_3,
  LEVEL_4,
  LEVEL_5,
  LEVEL_6_BOSS,
];

/** All levels of both worlds in play order: ids 1-6 = World 1, ids 7-12 = World 2. */
export const LEVELS: LevelConfig[] = [...WORLD1_LEVELS, ...WORLD2_LEVELS];

export const MAX_LEVEL = 12;
export const WORLD_FIRST_LEVEL: Record<WorldId, number> = { 1: 1, 2: 7 };
export const WORLD_FINAL_LEVEL: Record<WorldId, number> = { 1: 6, 2: 12 };

export function getLevel(id: number): LevelConfig {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}

export function getWorldLevels(world: WorldId): LevelConfig[] {
  return LEVELS.filter((l) => l.world === world);
}

export function worldOfLevel(id: number): WorldId {
  return id >= WORLD_FIRST_LEVEL[2] ? 2 : 1;
}

/** Level number shown to the player inside its world (1-6). */
export function levelNumberInWorld(id: number): number {
  return id - WORLD_FIRST_LEVEL[worldOfLevel(id)] + 1;
}

export function isWorldFinalLevel(id: number): boolean {
  return id === WORLD_FINAL_LEVEL[1] || id === WORLD_FINAL_LEVEL[2];
}

export function getLevelName(lvl: LevelConfig, lang: Lang): string {
  return lang === 'de' ? lvl.nameDe : lvl.nameEn;
}
