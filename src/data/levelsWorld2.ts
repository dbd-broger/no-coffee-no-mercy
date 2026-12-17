import { beanArc, beanRow, type LevelConfig, type PlatformRect } from './levels';

// =====================================================================
// WORLD 2: THE VITABEAN PLANTATION (levels 7-12)
// Toxic coffee plantation jungle -> roastery -> secret lab -> mutagen
// reactor -> the VitaBean Hydra. Spec: docs/world2-spec.md §2.
//
// Conventions (same as World 1, see levels.ts):
// - 16 px tiles, height 17, ground surface at row 14 (h 3).
// - Pits = hazard row at y 15 + solid floor at y 16 (3-5 tiles wide,
//   jumpable: Dave clears ~4 tiles up / ~6-7 tiles across).
// - Ground enemies sit at y 13; platform enemies at platformY - 1.
// - Barrels at y 14 on ground; pickups float ~1.5 tiles above a surface.
// - Mini-boss stands at y 12.5, 9 tiles before the exit portal.
// - Level 12 is the fixed 30x17 Hydra arena (no scrolling).
// =====================================================================

type GroundKind = 'solid-grass' | 'solid-road';

/** Ground segment: top at row 14, 3 rows thick. */
const ground = (x: number, w: number, kind: GroundKind = 'solid-grass'): PlatformRect => ({
  x,
  y: 14,
  w,
  h: 3,
  kind,
});

/** Deadly pit: hazard row at y 15 + solid floor at y 16. */
const pit = (x: number, w: number): PlatformRect[] => [
  { x, y: 15, w, h: 1, kind: 'hazard' },
  { x, y: 16, w, h: 1, kind: 'solid-road' },
];

/** One-way platform (branch, catwalk, stepping stone). */
const oneway = (x: number, y: number, w: number): PlatformRect => ({ x, y, w, kind: 'oneway' });

/** Crate block (default 2 tiles tall, standing on the row below). */
const crate = (x: number, y: number, w: number, h = 2): PlatformRect => ({ x, y, w, h, kind: 'crate' });

// =====================================================================
// LEVEL 7 — PLANTATION OF PLAGUE
// Lush jungle, tree-branch platforms, 4 pits. Mix: sporeling,
// vinelasher, slimer, 2 beanhulks. Width 195.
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
  widthTiles: 195,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 190,
  miniBoss: { variant: 6, nameEn: 'OVERSEER REX', nameDe: 'AUFSEHER REX', hp: 50, x: 181, y: 12.5 },
  platforms: [
    // --- Ground + 4 plague pits ---
    ground(0, 24),
    ...pit(24, 4),
    ground(28, 28),
    ...pit(56, 5),
    ground(61, 35),
    ...pit(96, 4),
    ground(100, 32),
    ...pit(132, 5),
    ground(137, 23),
    ...pit(160, 4),
    ground(164, 31),

    // --- Section A: first tree branches (0-24) ---
    crate(9, 12, 2, 2),
    oneway(11, 11, 5),
    oneway(18, 11, 5),

    // --- Section B: canopy climb (28-56) ---
    oneway(43, 11, 6),
    oneway(51, 9, 5),

    // --- Section C: bean-hulk jungle clearing (61-96) ---
    crate(66, 12, 2, 2),
    oneway(70, 11, 6),
    oneway(78, 9, 6),
    oneway(86, 8, 5),
    oneway(91, 7, 5),

    // --- Section D: high canopy run (100-132) ---
    crate(104, 12, 2, 2),
    oneway(109, 11, 6),
    oneway(117, 9, 6),
    oneway(125, 10, 5),

    // --- Section E: overseer's approach (137-160) ---
    crate(147, 12, 2, 2),
    oneway(150, 10, 6),
    oneway(156, 8, 4),

    // --- Secret canopy chain (Golden Mug #3) + hidden 1-UP branch ---
    oneway(98, 4, 4),
    oneway(131, 7, 3),
  ],
  enemies: [
    // A
    { x: 12, y: 13, kind: 'sporeling', patrolRadius: 36 },
    { x: 14.5, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 16, y: 13, kind: 'sporeling', patrolRadius: 36 },
    { x: 20, y: 10, kind: 'sporeling', patrolRadius: 14 },
    { x: 21, y: 13, kind: 'vinelasher', patrolRadius: 8 },
    // B
    { x: 30, y: 13, kind: 'slimer', patrolRadius: 36 },
    { x: 35, y: 13, kind: 'sporeling', patrolRadius: 36 },
    { x: 45, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 48, y: 13, kind: 'slimer', patrolRadius: 40 },
    { x: 53, y: 8, kind: 'vinelasher', patrolRadius: 8 },
    // C
    { x: 64, y: 13, kind: 'sporeling', patrolRadius: 32 },
    { x: 69, y: 13, kind: 'slimer', patrolRadius: 36 },
    { x: 72, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 74, y: 13, kind: 'sporeling', patrolRadius: 30 },
    { x: 78, y: 13, kind: 'beanhulk', patrolRadius: 44 },
    { x: 80, y: 8, kind: 'slimer', patrolRadius: 20 },
    { x: 85, y: 13, kind: 'sporeling', patrolRadius: 32 },
    { x: 88, y: 7, kind: 'sporeling', patrolRadius: 12 },
    { x: 92, y: 13, kind: 'slimer', patrolRadius: 30 },
    // D
    { x: 102, y: 13, kind: 'sporeling', patrolRadius: 32 },
    { x: 107, y: 13, kind: 'slimer', patrolRadius: 36 },
    { x: 111, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 113, y: 13, kind: 'sporeling', patrolRadius: 32 },
    { x: 119, y: 8, kind: 'sporeling', patrolRadius: 18 },
    { x: 121, y: 13, kind: 'beanhulk', patrolRadius: 44 },
    { x: 127, y: 9, kind: 'vinelasher', patrolRadius: 8 },
    { x: 129, y: 13, kind: 'slimer', patrolRadius: 28 },
    // E
    { x: 141, y: 13, kind: 'sporeling', patrolRadius: 32 },
    { x: 144, y: 13, kind: 'slimer', patrolRadius: 36 },
    { x: 151, y: 9, kind: 'vinelasher', patrolRadius: 8 },
    { x: 154, y: 13, kind: 'sporeling', patrolRadius: 28 },
    // F: final stretch guard
    { x: 168, y: 13, kind: 'sporeling', patrolRadius: 28 },
  ],
  barrels: [
    { x: 18, y: 14 },
    { x: 46, y: 14 },
    { x: 68, y: 14 },
    { x: 84, y: 14 },
    { x: 108, y: 14 },
    { x: 129, y: 14 },
    { x: 157, y: 14 },
    { x: 166, y: 14 },
    { x: 185, y: 14 },
  ],
  pickups: [
    { x: 12, y: 9.5, kind: 'flame' },
    { x: 54, y: 7.5, kind: 'spread' },
    { x: 63, y: 12.5, kind: 'coffee' },
    { x: 121, y: 7.5, kind: 'rail' },
    { x: 105, y: 10.5, kind: 'coffee' },
    { x: 153, y: 8.5, kind: 'grenade' },
    { x: 176, y: 12.5, kind: 'coffee' },
  ],
  checkpoints: [
    { id: 1, x: 101, y: 14, labelEn: 'PLANTATION GATE', labelDe: 'PLANTAGEN-TOR' },
  ],
  mugs: [
    { x: 19.5, y: 9.5 }, // #0: second tree branch off the start path
    { x: 52, y: 7.5 }, // #1: top of the canopy climb over the first big pit
    { x: 100, y: 2.5 }, // #2: secret high canopy above the last branch
  ],
  beans: [
    // ground rows & pit arcs
    ...beanRow(6, 12.5, 4),
    ...beanRow(13, 12.5, 2),
    ...beanRow(20, 12.5, 2),
    ...beanArc(23.6, 12.8, 4.8, 2.4, 5),
    ...beanRow(29, 12.5, 2),
    ...beanRow(38, 12.5, 2),
    ...beanArc(55.6, 12.8, 4.8, 2.6, 5),
    ...beanRow(61, 12.5, 2),
    ...beanRow(68.5, 12.5, 2),
    ...beanArc(95.6, 12.8, 3.8, 2.4, 4),
    { x: 100, y: 12.5 },
    { x: 102, y: 12.5 },
    ...beanRow(106.5, 12.5, 2),
    ...beanArc(131.6, 12.8, 4.8, 2.6, 5),
    ...beanRow(137, 12.5, 3),
    ...beanRow(143, 12.5, 3),
    ...beanArc(159.6, 12.8, 3.8, 2.4, 4),
    ...beanRow(164, 12.5, 3),
    ...beanRow(180, 12.5, 3),
    // platform rows
    { x: 9.5, y: 10.5 },
    { x: 13.5, y: 9.5 },
    { x: 14.5, y: 9.5 },
    { x: 18.5, y: 9.5 },
    { x: 21.5, y: 9.5 },
    { x: 44, y: 9.5 },
    { x: 47, y: 9.5 },
    { x: 66.5, y: 10.5 },
    { x: 71, y: 9.5 },
    { x: 79, y: 7.5 },
    { x: 87, y: 6.5 },
    { x: 92, y: 5.5 },
    { x: 110, y: 9.5 },
    { x: 118, y: 7.5 },
    { x: 126, y: 8.5 },
    { x: 99, y: 2.5 },
    { x: 133.5, y: 5.5 },
    { x: 147.5, y: 10.5 },
    { x: 151, y: 8.5 },
    { x: 157, y: 6.5 },
  ],
  extraLives: [
    { x: 132, y: 5.5 }, // hidden branch above the fourth pit
  ],
  quips: [
    {
      x: 6,
      en: 'Tropical island, zombie spores and rain. My travel insurance just fainted.',
      de: 'Tropeninsel, Zombiesporen und Dauerregen. Meine Reiseversicherung ist ohnmächtig.',
    },
    {
      x: 80,
      en: 'That bean-hulk used to work in logistics. Now he IS the package.',
      de: 'Dieser Bohnen-Koloss war mal in der Logistik. Jetzt IST er das Paket.',
    },
    {
      x: 167,
      en: 'Overseer Rex. Time for his final performance review — in lead.',
      de: 'Aufseher Rex. Zeit für sein letztes Mitarbeitergespräch — in Blei.',
    },
  ],
  props: [
    { x: 5, y: 14, texture: 'prop-palm' },
    { x: 8, y: 14, texture: 'prop-mushroom' },
    { x: 14, y: 14, texture: 'prop-sack' },
    { x: 22, y: 14, texture: 'prop-vitabean-sign' },
    { x: 33, y: 14, texture: 'prop-palm' },
    { x: 40, y: 14, texture: 'prop-mushroom' },
    { x: 50, y: 14, texture: 'prop-palm' },
    { x: 61, y: 14, texture: 'prop-sack' },
    { x: 74, y: 14, texture: 'prop-palm' },
    { x: 86, y: 14, texture: 'prop-mushroom' },
    { x: 93, y: 14, texture: 'prop-palm' },
    { x: 102, y: 14, texture: 'prop-vitabean-sign' },
    { x: 114, y: 14, texture: 'prop-mushroom' },
    { x: 124, y: 14, texture: 'prop-sack' },
    { x: 130, y: 14, texture: 'prop-palm' },
    { x: 143, y: 14, texture: 'prop-mushroom' },
    { x: 158, y: 14, texture: 'prop-palm' },
    { x: 165, y: 14, texture: 'prop-mushroom' },
    { x: 172, y: 14, texture: 'prop-palm' },
    { x: 179, y: 14, texture: 'prop-vitabean-sign' },
    { x: 187, y: 14, texture: 'prop-palm' },
  ],
};

// =====================================================================
// LEVEL 8 — TOXIC BOG
// Swamp: 6 hazard zones (3 wide bogs with stepping stones), 5 pits.
// Mix: slimer, sporeling, vinelasher. Width 200. Harder than 7.
// =====================================================================
const LEVEL_8: LevelConfig = {
  id: 8,
  world: 2,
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
  tileSet: 'jungle',
  ambient: ['fog', 'spores', 'bubbles'],
  music: 'lvl8',
  isBossLevel: false,
  widthTiles: 200,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 195,
  miniBoss: { variant: 7, nameEn: 'BOG MOTHER', nameDe: 'SUMPFMUTTER', hp: 56, x: 186, y: 12.5 },
  platforms: [
    // --- Ground + sludge pits + wide bogs ---
    ground(0, 20),
    ...pit(20, 4),
    ground(24, 20),
    ...pit(44, 8), // wide bog #1 (stepping stone at 46-47)
    ground(52, 20),
    ...pit(72, 5),
    ground(77, 23),
    ...pit(100, 9), // wide bog #2 (two stepping stones)
    ground(109, 23),
    ...pit(132, 5),
    ground(137, 19),
    ...pit(156, 8), // wide bog #3
    ground(164, 36),

    // --- Stepping stones over the bogs ---
    oneway(46, 13, 2),
    oneway(102, 13, 2),
    oneway(105, 12, 2),
    oneway(158, 13, 2),

    // --- Section A ---
    oneway(12, 11, 5),

    // --- Section B ---
    crate(30, 12, 2, 2),
    oneway(28, 11, 6),
    oneway(36, 9, 6),

    // --- Section C ---
    oneway(56, 11, 5),
    oneway(63, 10, 6),
    oneway(69, 8, 3),

    // --- Section D ---
    oneway(81, 11, 6),
    oneway(90, 9, 6),
    crate(97, 12, 2, 2),

    // --- Section E ---
    oneway(113, 11, 6),
    oneway(120, 9, 6),
    oneway(127, 11, 4),

    // --- Section F ---
    oneway(143, 11, 5),
    oneway(148, 9, 5),

    // --- Section G: Bog Mother's nest (dodge platforms) ---
    oneway(170, 11, 6),
    oneway(179, 11, 6),

    // --- Secret bog-sky chain (Golden Mug #3) ---
    oneway(74, 6, 4),
    oneway(79, 4, 4),
  ],
  enemies: [
    // A
    { x: 13, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 11, y: 13, kind: 'sporeling', patrolRadius: 30 },
    { x: 16, y: 13, kind: 'slimer', patrolRadius: 34 },
    // B
    { x: 26, y: 13, kind: 'slimer', patrolRadius: 34 },
    { x: 29, y: 13, kind: 'sporeling', patrolRadius: 30 },
    { x: 32, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 40, y: 8, kind: 'vinelasher', patrolRadius: 8 },
    { x: 36, y: 13, kind: 'sporeling', patrolRadius: 30 },
    { x: 41, y: 13, kind: 'slimer', patrolRadius: 24 },
    // C
    { x: 53, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 58, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 58, y: 13, kind: 'sporeling', patrolRadius: 30 },
    { x: 65, y: 9, kind: 'vinelasher', patrolRadius: 8 },
    { x: 66, y: 13, kind: 'slimer', patrolRadius: 32 },
    { x: 67, y: 13, kind: 'sporeling', patrolRadius: 26 },
    // D
    { x: 79, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 83, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 85, y: 13, kind: 'sporeling', patrolRadius: 30 },
    { x: 94, y: 8, kind: 'vinelasher', patrolRadius: 8 },
    { x: 90, y: 13, kind: 'sporeling', patrolRadius: 28 },
    // E
    { x: 111, y: 13, kind: 'sporeling', patrolRadius: 30 },
    { x: 115, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 116, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 123, y: 8, kind: 'vinelasher', patrolRadius: 8 },
    { x: 123, y: 13, kind: 'sporeling', patrolRadius: 28 },
    { x: 128, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 130, y: 13, kind: 'slimer', patrolRadius: 22 },
    // F
    { x: 139, y: 13, kind: 'sporeling', patrolRadius: 28 },
    { x: 145, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 145, y: 13, kind: 'slimer', patrolRadius: 28 },
    { x: 150, y: 8, kind: 'vinelasher', patrolRadius: 8 },
    { x: 151, y: 13, kind: 'sporeling', patrolRadius: 26 },
    // G
    { x: 167, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 170, y: 13, kind: 'sporeling', patrolRadius: 26 },
  ],
  barrels: [
    { x: 9, y: 14 },
    { x: 27, y: 14 },
    { x: 42, y: 14 },
    { x: 53, y: 14 },
    { x: 69, y: 14 },
    { x: 85, y: 14 },
    { x: 93, y: 14 },
    { x: 111, y: 14 },
    { x: 124, y: 14 },
    { x: 139, y: 14 },
    { x: 146, y: 14 },
    { x: 153, y: 14 },
    { x: 166, y: 14 },
    { x: 183, y: 14 },
  ],
  pickups: [
    { x: 15, y: 9.5, kind: 'grenade' },
    { x: 30.5, y: 10.5, kind: 'coffee' },
    { x: 37, y: 7.5, kind: 'spread' },
    { x: 64, y: 8.5, kind: 'coffee' },
    { x: 70, y: 6.5, kind: 'flame' },
    { x: 92, y: 7.5, kind: 'rail' },
    { x: 127.5, y: 12.5, kind: 'coffee' },
    { x: 150, y: 12.5, kind: 'spread' },
    { x: 177, y: 12.5, kind: 'coffee' },
    { x: 192, y: 12.5, kind: 'coffee' },
  ],
  checkpoints: [
    { id: 1, x: 88, y: 14, labelEn: 'ROTWOOD CROSSING', labelDe: 'FAULHOLZ-FURT' },
  ],
  mugs: [
    { x: 13.5, y: 9.5 }, // #0: first canopy branch over the start ground
    { x: 40, y: 7.5 }, // #1: high branch above the spread pickup
    { x: 80.5, y: 2.5 }, // #2: secret sky chain over the second bog
  ],
  beans: [
    // ground rows, stepping stones & pit arcs
    ...beanRow(6, 12.5, 3),
    ...beanArc(19.6, 12.8, 3.8, 2.4, 4),
    ...beanRow(24, 12.5, 2),
    ...beanRow(34, 12.5, 2),
    { x: 46.5, y: 11.5 },
    { x: 47.5, y: 11.5 },
    ...beanArc(48, 12.8, 3, 1.8, 3),
    ...beanRow(52, 12.5, 2),
    ...beanRow(61, 12.5, 2),
    ...beanArc(71.6, 12.8, 4.8, 2.6, 4),
    ...beanRow(77, 12.5, 2),
    ...beanRow(87, 12.5, 2),
    { x: 102.5, y: 11.5 },
    { x: 103.5, y: 11.5 },
    { x: 105.5, y: 10.5 },
    { x: 106.5, y: 10.5 },
    ...beanRow(109, 12.5, 3),
    { x: 119, y: 12.5 },
    { x: 126, y: 12.5 },
    ...beanArc(131.6, 12.8, 4.8, 2.6, 4),
    ...beanRow(137, 12.5, 3),
    ...beanRow(153, 12.5, 2),
    { x: 158.5, y: 11.5 },
    { x: 159.5, y: 11.5 },
    ...beanArc(160, 12.8, 3, 1.8, 3),
    ...beanRow(164, 12.5, 3),
    ...beanRow(186, 12.5, 2),
    // platform rows
    { x: 12.5, y: 9.5 },
    { x: 28.5, y: 9.5 },
    { x: 38.5, y: 7.5 },
    { x: 57, y: 9.5 },
    { x: 66, y: 8.5 },
    { x: 71.5, y: 6.5 },
    { x: 75, y: 4.5 },
    { x: 79.5, y: 2.5 },
    { x: 82, y: 9.5 },
    { x: 91, y: 7.5 },
    { x: 94.5, y: 7.5 },
    { x: 97.5, y: 10.5 },
    { x: 114, y: 9.5 },
    { x: 121, y: 7.5 },
    { x: 128, y: 9.5 },
    { x: 144, y: 9.5 },
    { x: 149, y: 7.5 },
    { x: 171, y: 9.5 },
    { x: 180, y: 9.5 },
  ],
  quips: [
    {
      x: 6,
      en: 'Toxic bog. Great. My boots were the last thing left in my budget.',
      de: 'Giftsumpf. Super. Meine Stiefel waren das letzte, was mein Budget hergab.',
    },
    {
      x: 98,
      en: 'Stepping stones or swim in slime. I forgot my floaties.',
      de: 'Trittsteine oder Schleim-Swimmen. Meine Schwimmflügel liegen im Büro.',
    },
    {
      x: 166,
      en: 'Bog Mother. Of course she has a mother. Everyone has a mother!',
      de: 'Sumpfmutter. Natürlich hat sie eine Mutter. Jeder hat eine Mutter!',
    },
  ],
  props: [
    { x: 5, y: 14, texture: 'prop-mushroom' },
    { x: 7, y: 14, texture: 'prop-palm' },
    { x: 17, y: 14, texture: 'prop-mushroom' },
    { x: 26, y: 14, texture: 'prop-palm' },
    { x: 34, y: 14, texture: 'prop-mushroom' },
    { x: 43, y: 14, texture: 'prop-sack' },
    { x: 54, y: 14, texture: 'prop-palm' },
    { x: 63, y: 14, texture: 'prop-sack' },
    { x: 67, y: 14, texture: 'prop-palm' },
    { x: 78, y: 14, texture: 'prop-mushroom' },
    { x: 88, y: 14, texture: 'prop-palm' },
    { x: 96, y: 14, texture: 'prop-sack' },
    { x: 110, y: 14, texture: 'prop-mushroom' },
    { x: 118, y: 14, texture: 'prop-palm' },
    { x: 126, y: 14, texture: 'prop-vitabean-sign' },
    { x: 131, y: 14, texture: 'prop-mushroom' },
    { x: 138, y: 14, texture: 'prop-palm' },
    { x: 147, y: 14, texture: 'prop-sack' },
    { x: 155, y: 14, texture: 'prop-mushroom' },
    { x: 165, y: 14, texture: 'prop-palm' },
    { x: 176, y: 14, texture: 'prop-vitabean-sign' },
    { x: 193, y: 14, texture: 'prop-palm' },
  ],
};

// =====================================================================
// LEVEL 9 — THE ROASTERY
// Factory: conveyor-like stacked crate towers + steel catwalks, 5
// molten-roast pits. Mix: labtrooper intro, beanhulk, sporeling. Width 205.
// =====================================================================
const LEVEL_9: LevelConfig = {
  id: 9,
  world: 2,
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
  isBossLevel: false,
  widthTiles: 205,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 200,
  miniBoss: { variant: 8, nameEn: 'ROASTMASTER BRUTUS', nameDe: 'RÖSTMEISTER BRUTUS', hp: 62, x: 191, y: 12.5 },
  platforms: [
    // --- Ground + 5 molten-roast pits ---
    ground(0, 24, 'solid-road'),
    ...pit(24, 4),
    ground(28, 26, 'solid-road'),
    ...pit(54, 5),
    ground(59, 31, 'solid-road'),
    ...pit(90, 5),
    ground(95, 31, 'solid-road'),
    ...pit(126, 4),
    ground(130, 28, 'solid-road'),
    ...pit(158, 5),
    ground(163, 42, 'solid-road'),

    // --- Section A: first crate staircase + catwalk (0-24) ---
    crate(7, 13, 2, 1),
    crate(9, 12, 2, 2),
    crate(11, 11, 2, 3),
    oneway(14, 9, 6),

    // --- Section B: conveyor crate towers (28-54) ---
    crate(32, 12, 2, 2),
    oneway(35, 11, 6),
    crate(41, 13, 2, 1),
    crate(43, 12, 2, 2),
    crate(45, 11, 2, 3),
    oneway(47, 9, 5),
    crate(51, 12, 2, 2),

    // --- Section C: big staircase + stacked catwalks (59-90) ---
    crate(63, 13, 2, 1),
    crate(65, 12, 2, 2),
    crate(67, 11, 2, 3),
    oneway(70, 9, 6),
    oneway(80, 11, 6),
    oneway(86, 9, 3),

    // --- Section D: tower gauntlet (95-126) ---
    crate(99, 12, 2, 2),
    oneway(102, 11, 6),
    oneway(109, 9, 6),
    crate(115, 13, 2, 1),
    crate(117, 12, 2, 2),
    crate(119, 11, 2, 3),
    crate(122, 12, 2, 2),

    // --- Section E: roasting floor (130-158) ---
    crate(131, 12, 2, 2),
    oneway(143, 11, 6),
    oneway(150, 9, 5),

    // --- Section F: Brutus's furnace hall (163-205) ---
    oneway(168, 11, 6),
    oneway(178, 11, 6),

    // --- Secret sky chain above the rail catwalk (Golden Mug #3) + hidden 1-UP ---
    oneway(117, 6, 4),
    oneway(122, 4, 4),
    oneway(156, 6, 3),
  ],
  enemies: [
    // A
    { x: 15, y: 13, kind: 'sporeling', patrolRadius: 32 },
    { x: 15, y: 8, kind: 'sporeling', patrolRadius: 14 },
    { x: 19, y: 13, kind: 'labtrooper', patrolRadius: 40 },
    { x: 21, y: 13, kind: 'sporeling', patrolRadius: 22 },
    // B
    { x: 29, y: 13, kind: 'sporeling', patrolRadius: 24 },
    { x: 33, y: 11, kind: 'sporeling', patrolRadius: 10 },
    { x: 36, y: 10, kind: 'sporeling', patrolRadius: 16 },
    { x: 38, y: 13, kind: 'labtrooper', patrolRadius: 40 },
    { x: 48, y: 13, kind: 'sporeling', patrolRadius: 24 },
    // C
    { x: 62, y: 13, kind: 'labtrooper', patrolRadius: 34 },
    { x: 64, y: 12, kind: 'sporeling', patrolRadius: 10 },
    { x: 71, y: 8, kind: 'sporeling', patrolRadius: 18 },
    { x: 75, y: 13, kind: 'beanhulk', patrolRadius: 44 },
    { x: 78, y: 13, kind: 'sporeling', patrolRadius: 24 },
    { x: 83, y: 10, kind: 'sporeling', patrolRadius: 16 },
    { x: 87, y: 13, kind: 'sporeling', patrolRadius: 16 },
    // D
    { x: 96, y: 13, kind: 'sporeling', patrolRadius: 24 },
    { x: 104, y: 13, kind: 'labtrooper', patrolRadius: 40 },
    { x: 107, y: 10, kind: 'sporeling', patrolRadius: 16 },
    { x: 110, y: 8, kind: 'sporeling', patrolRadius: 16 },
    // E
    { x: 134, y: 13, kind: 'sporeling', patrolRadius: 26 },
    { x: 137, y: 13, kind: 'sporeling', patrolRadius: 28 },
    { x: 147, y: 10, kind: 'sporeling', patrolRadius: 14 },
    { x: 148, y: 13, kind: 'beanhulk', patrolRadius: 44 },
    { x: 151, y: 8, kind: 'sporeling', patrolRadius: 12 },
    { x: 155, y: 13, kind: 'sporeling', patrolRadius: 16 },
    // F
    { x: 166, y: 13, kind: 'sporeling', patrolRadius: 28 },
    { x: 170, y: 10, kind: 'sporeling', patrolRadius: 14 },
    { x: 175, y: 13, kind: 'labtrooper', patrolRadius: 40 },
    { x: 180, y: 10, kind: 'sporeling', patrolRadius: 16 },
  ],
  barrels: [
    { x: 22, y: 14 },
    { x: 30, y: 14 },
    { x: 49, y: 14 },
    { x: 69, y: 14 },
    { x: 84, y: 14 },
    { x: 97, y: 14 },
    { x: 108, y: 14 },
    { x: 125, y: 14 },
    { x: 140, y: 14 },
    { x: 155, y: 14 },
    { x: 164, y: 14 },
    { x: 179, y: 14 },
    { x: 186, y: 14 },
    { x: 196, y: 14 },
  ],
  pickups: [
    { x: 17, y: 7.5, kind: 'flame' },
    { x: 39, y: 9.5, kind: 'spread' },
    { x: 73.5, y: 7.5, kind: 'coffee' },
    { x: 112, y: 7.5, kind: 'rail' },
    { x: 130, y: 12.5, kind: 'coffee' },
    { x: 145, y: 9.5, kind: 'grenade' },
    { x: 153, y: 7.5, kind: 'coffee' },
    { x: 188, y: 12.5, kind: 'coffee' },
    { x: 196, y: 12.5, kind: 'spread' },
  ],
  checkpoints: [
    { id: 1, x: 110, y: 14, labelEn: 'CONVEYOR HALL', labelDe: 'FLIESSBAND-HALLE' },
  ],
  mugs: [
    { x: 12, y: 9.5 }, // #0: top of the first crate staircase
    { x: 49, y: 7.5 }, // #1: top of the fourth crate tower
    { x: 124, y: 2.5 }, // #2: secret sky chain above the rail catwalk
  ],
  beans: [
    // ground rows & pit arcs
    ...beanRow(6, 12.5, 2),
    ...beanRow(20, 12.5, 3),
    ...beanArc(23.6, 12.8, 3.8, 2.4, 4),
    ...beanRow(28, 12.5, 2),
    ...beanArc(53.6, 12.8, 4.8, 2.6, 5),
    ...beanRow(59, 12.5, 2),
    ...beanRow(76, 12.5, 2),
    ...beanArc(89.6, 12.8, 4.8, 2.6, 5),
    ...beanRow(95, 12.5, 2),
    ...beanRow(124.5, 12.5, 2),
    ...beanArc(126.2, 12.8, 2.8, 2.2, 4),
    ...beanRow(133.5, 12.5, 4),
    ...beanRow(155, 12.5, 2),
    ...beanArc(157.6, 12.8, 4.8, 2.6, 5),
    ...beanRow(163, 12.5, 3),
    ...beanRow(174, 12.5, 2),
    ...beanRow(184, 12.5, 3),
    ...beanRow(197, 12.5, 3),
    // platform & crate rows
    { x: 7.5, y: 11.5 },
    { x: 18.5, y: 7.5 },
    { x: 32.5, y: 10.5 },
    { x: 36, y: 9.5 },
    { x: 45.5, y: 9.5 },
    { x: 47.5, y: 7.5 },
    { x: 63.5, y: 11.5 },
    { x: 70.5, y: 7.5 },
    { x: 81, y: 9.5 },
    { x: 87, y: 7.5 },
    { x: 99.5, y: 10.5 },
    { x: 103, y: 9.5 },
    { x: 110, y: 7.5 },
    { x: 117.5, y: 10.5 },
    { x: 118, y: 4.5 },
    { x: 122.5, y: 2.5 },
    { x: 131.5, y: 10.5 },
    { x: 151, y: 7.5 },
    { x: 158.5, y: 4.5 },
    { x: 169, y: 9.5 },
    { x: 179, y: 9.5 },
  ],
  extraLives: [
    { x: 157, y: 4.5 }, // hidden ledge above the last molten pit
  ],
  quips: [
    {
      x: 6,
      en: 'The Roastery. They roast beans here. And apparently also people.',
      de: 'Die Rösterei. Hier werden Bohnen geröstet. Und offenbar auch Menschen.',
    },
    {
      x: 100,
      en: 'Hazmat guys with laser sights. Finally, coworkers who hit their targets.',
      de: 'ABC-Schutz-Typen mit Laserzielgerät. Endlich Kollegen, die ihre Ziele treffen.',
    },
    {
      x: 166,
      en: 'Roastmaster Brutus. Extra dark, extra crispy, extra dead.',
      de: 'Röstmeister Brutus. Extra dunkel, extra knusprig, extra tot.',
    },
  ],
  props: [
    { x: 4, y: 14, texture: 'prop-pipe' },
    { x: 20, y: 14, texture: 'prop-tank' },
    { x: 29, y: 14, texture: 'prop-sack' },
    { x: 37, y: 14, texture: 'prop-pipe' },
    { x: 77, y: 14, texture: 'prop-tank' },
    { x: 88, y: 14, texture: 'prop-warning-light' },
    { x: 96, y: 14, texture: 'prop-sack' },
    { x: 105, y: 14, texture: 'prop-pipe' },
    { x: 110, y: 14, texture: 'prop-tank' },
    { x: 113, y: 14, texture: 'prop-warning-light' },
    { x: 134, y: 14, texture: 'prop-pipe' },
    { x: 135, y: 14, texture: 'prop-sack' },
    { x: 139, y: 14, texture: 'prop-tank' },
    { x: 147, y: 14, texture: 'prop-warning-light' },
    { x: 153, y: 14, texture: 'prop-vitabean-sign' },
    { x: 165, y: 14, texture: 'prop-pipe' },
    { x: 172, y: 14, texture: 'prop-tank' },
    { x: 180, y: 14, texture: 'prop-warning-light' },
    { x: 188, y: 14, texture: 'prop-vitabean-sign' },
    { x: 194, y: 14, texture: 'prop-pipe' },
    { x: 201, y: 14, texture: 'prop-tank' },
  ],
};

// =====================================================================
// LEVEL 10 — SECRET LAB: SECTOR B
// Lab corridors with multi-tier catwalks, 5 acid-vat pits.
// Mix: labtrooper (heavy), slimer, sporeling. Width 205.
// =====================================================================
const LEVEL_10: LevelConfig = {
  id: 10,
  world: 2,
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
  isBossLevel: false,
  widthTiles: 205,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 200,
  miniBoss: { variant: 9, nameEn: 'DR. SPRITZ', nameDe: 'DR. SPRITZ', hp: 68, x: 191, y: 12.5 },
  platforms: [
    // --- Ground + 5 acid-vat pits ---
    ground(0, 26, 'solid-road'),
    ...pit(26, 4),
    ground(30, 28, 'solid-road'),
    ...pit(58, 5),
    ground(63, 33, 'solid-road'),
    ...pit(96, 5),
    ground(101, 31, 'solid-road'),
    ...pit(132, 4),
    ground(136, 26, 'solid-road'),
    ...pit(162, 5),
    ground(167, 38, 'solid-road'),

    // --- Section A: corridor 1 (0-26) ---
    oneway(4, 9, 4),
    oneway(8, 11, 6),
    crate(16, 12, 2, 2),
    oneway(19, 10, 6),

    // --- Section B: corridor 2 (30-58) ---
    crate(34, 12, 2, 2),
    oneway(38, 11, 6),
    oneway(45, 9, 6),
    oneway(52, 10, 5),

    // --- Section C: specimen hall (63-96) ---
    crate(70, 12, 2, 2),
    oneway(73, 10, 6),
    oneway(80, 8, 6),
    oneway(87, 10, 5),
    oneway(93, 11, 3),

    // --- Section D: catwalk maze (101-132) ---
    oneway(105, 11, 6),
    oneway(112, 9, 6),
    crate(119, 12, 2, 2),
    oneway(122, 10, 6),
    oneway(128, 11, 4),

    // --- Section E: containment wing (136-162) ---
    oneway(139, 11, 6),
    oneway(148, 10, 5),
    oneway(154, 8, 5),

    // --- Section F: Dr. Spritz's lab (167-205) ---
    oneway(170, 11, 6),
    oneway(179, 11, 6),

    // --- Secret lab-vent chain (Golden Mug #3) + hidden 1-UP ledge ---
    oneway(88, 6, 4),
    oneway(93, 4, 4),
    oneway(159, 6, 3),
  ],
  enemies: [
    // A
    { x: 12, y: 10, kind: 'sporeling', patrolRadius: 14 },
    { x: 14, y: 13, kind: 'slimer', patrolRadius: 34 },
    { x: 19, y: 13, kind: 'labtrooper', patrolRadius: 42 },
    { x: 23, y: 9, kind: 'sporeling', patrolRadius: 14 },
    { x: 24, y: 13, kind: 'sporeling', patrolRadius: 20 },
    // B
    { x: 32, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 37, y: 13, kind: 'labtrooper', patrolRadius: 42 },
    { x: 41, y: 10, kind: 'sporeling', patrolRadius: 16 },
    { x: 48, y: 8, kind: 'sporeling', patrolRadius: 16 },
    { x: 48, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 53, y: 13, kind: 'slimer', patrolRadius: 26 },
    // C
    { x: 68, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 73, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 76, y: 9, kind: 'sporeling', patrolRadius: 16 },
    { x: 81, y: 7, kind: 'sporeling', patrolRadius: 16 },
    { x: 84, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 89, y: 9, kind: 'sporeling', patrolRadius: 14 },
    { x: 92, y: 13, kind: 'slimer', patrolRadius: 26 },
    // D
    { x: 103, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 107, y: 10, kind: 'sporeling', patrolRadius: 16 },
    { x: 110, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 114, y: 8, kind: 'sporeling', patrolRadius: 16 },
    { x: 120, y: 11, kind: 'sporeling', patrolRadius: 8 },
    { x: 124, y: 9, kind: 'sporeling', patrolRadius: 16 },
    { x: 127, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 129, y: 13, kind: 'slimer', patrolRadius: 22 },
    // E
    { x: 141, y: 10, kind: 'sporeling', patrolRadius: 16 },
    { x: 142, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 149, y: 9, kind: 'sporeling', patrolRadius: 14 },
    { x: 153, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 157, y: 7, kind: 'sporeling', patrolRadius: 12 },
    { x: 158, y: 13, kind: 'labtrooper', patrolRadius: 34 },
    // F
    { x: 169, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 172, y: 10, kind: 'sporeling', patrolRadius: 16 },
    { x: 176, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 181, y: 10, kind: 'sporeling', patrolRadius: 16 },
  ],
  barrels: [
    { x: 13, y: 14 },
    { x: 31, y: 14 },
    { x: 44, y: 14 },
    { x: 67, y: 14 },
    { x: 79, y: 14 },
    { x: 90, y: 14 },
    { x: 102, y: 14 },
    { x: 111, y: 14 },
    { x: 126, y: 14 },
    { x: 137, y: 14 },
    { x: 151, y: 14 },
    { x: 159, y: 14 },
    { x: 168, y: 14 },
    { x: 186, y: 14 },
    { x: 193, y: 14 },
  ],
  pickups: [
    { x: 10, y: 9.5, kind: 'flame' },
    { x: 6, y: 7.5, kind: 'spread' },
    { x: 21, y: 8.5, kind: 'coffee' },
    { x: 46.5, y: 7.5, kind: 'rail' },
    { x: 83, y: 6.5, kind: 'grenade' },
    { x: 64, y: 12.5, kind: 'coffee' },
    { x: 115.5, y: 7.5, kind: 'coffee' },
    { x: 155.5, y: 6.5, kind: 'spread' },
    { x: 150, y: 12.5, kind: 'coffee' },
    { x: 188, y: 12.5, kind: 'coffee' },
    { x: 196, y: 12.5, kind: 'rail' },
  ],
  checkpoints: [
    { id: 1, x: 108, y: 14, labelEn: 'SECTOR A AIRLOCK', labelDe: 'SEKTOR-A-SCHLEUSE' },
  ],
  mugs: [
    { x: 16.5, y: 10.5 }, // #0: specimen crate in corridor 1
    { x: 49.5, y: 7.5 }, // #1: high catwalk above the rail pickup
    { x: 95.5, y: 2.5 }, // #2: secret vent chain above the specimen hall
  ],
  beans: [
    // ground rows & pit arcs
    ...beanRow(2, 12.5, 2),
    { x: 14, y: 12.5 },
    ...beanArc(25.6, 12.8, 3.8, 2.4, 4),
    ...beanRow(30, 12.5, 2),
    { x: 36.5, y: 12.5 },
    ...beanArc(58.4, 12.8, 4.4, 2.4, 4),
    ...beanRow(65, 12.5, 2),
    ...beanArc(95.6, 12.8, 4.8, 2.6, 4),
    ...beanRow(101, 12.5, 2),
    { x: 118, y: 12.5 },
    ...beanArc(131.6, 12.8, 3.8, 2.4, 4),
    ...beanRow(136, 12.5, 2),
    { x: 145, y: 12.5 },
    { x: 159, y: 12.5 },
    ...beanArc(161.6, 12.8, 4.8, 2.6, 4),
    ...beanRow(167, 12.5, 2),
    ...beanRow(176, 12.5, 2),
    ...beanRow(185, 12.5, 2),
    ...beanRow(200, 12.5, 2),
    // platform & crate rows
    { x: 4.5, y: 7.5 },
    { x: 12.5, y: 9.5 },
    { x: 17.5, y: 10.5 },
    { x: 23, y: 8.5 },
    { x: 34.5, y: 10.5 },
    { x: 39, y: 9.5 },
    { x: 45.5, y: 7.5 },
    { x: 53, y: 8.5 },
    { x: 70.5, y: 10.5 },
    { x: 74, y: 8.5 },
    { x: 81, y: 6.5 },
    { x: 85, y: 6.5 },
    { x: 88, y: 8.5 },
    { x: 94, y: 9.5 },
    { x: 89, y: 4.5 },
    { x: 93.5, y: 2.5 },
    { x: 106, y: 9.5 },
    { x: 113, y: 7.5 },
    { x: 119.5, y: 10.5 },
    { x: 123, y: 8.5 },
    { x: 129, y: 9.5 },
    { x: 140, y: 9.5 },
    { x: 149, y: 8.5 },
    { x: 157, y: 6.5 },
    { x: 159.5, y: 4.5 },
    { x: 171, y: 9.5 },
    { x: 180, y: 9.5 },
  ],
  extraLives: [
    { x: 160.5, y: 4.5 }, // hidden ledge above the containment wing
  ],
  quips: [
    {
      x: 6,
      en: 'Secret lab. Of course it is hidden behind a gift shop and a juice bar.',
      de: 'Geheimlabor. Natürlich versteckt hinter einem Souvenirladen und einer Saftbar.',
    },
    {
      x: 98,
      en: 'Specimen tanks, catwalks and laser rifles. OSHA would have a heart attack.',
      de: 'Probenbehälter, Laufstege und Lasergewehre. Der Arbeitsschutz kriegt einen Herzinfarkt.',
    },
    {
      x: 170,
      en: 'Dr. Spritz. I hate teleporting coworkers. They never answer emails.',
      de: 'Dr. Spritz. Ich hasse Kollegen, die sich wegteleportieren. Die antworten nie auf Mails.',
    },
  ],
  props: [
    { x: 5, y: 14, texture: 'prop-warning-light' },
    { x: 9, y: 14, texture: 'prop-pipe' },
    { x: 25, y: 14, texture: 'prop-sack' },
    { x: 31, y: 14, texture: 'prop-tank' },
    { x: 40, y: 14, texture: 'prop-pipe' },
    { x: 51, y: 14, texture: 'prop-warning-light' },
    { x: 56, y: 14, texture: 'prop-tank' },
    { x: 69, y: 14, texture: 'prop-sack' },
    { x: 74, y: 14, texture: 'prop-tank' },
    { x: 78, y: 14, texture: 'prop-pipe' },
    { x: 85, y: 14, texture: 'prop-warning-light' },
    { x: 91, y: 14, texture: 'prop-sack' },
    { x: 103, y: 14, texture: 'prop-tank' },
    { x: 109, y: 14, texture: 'prop-pipe' },
    { x: 113, y: 14, texture: 'prop-warning-light' },
    { x: 122, y: 14, texture: 'prop-sack' },
    { x: 138, y: 14, texture: 'prop-pipe' },
    { x: 145, y: 14, texture: 'prop-sack' },
    { x: 155, y: 14, texture: 'prop-tank' },
    { x: 160, y: 14, texture: 'prop-warning-light' },
    { x: 174, y: 14, texture: 'prop-pipe' },
    { x: 184, y: 14, texture: 'prop-tank' },
    { x: 192, y: 14, texture: 'prop-sack' },
    { x: 198, y: 14, texture: 'prop-warning-light' },
  ],
};

// =====================================================================
// LEVEL 11 — MUTAGEN REACTOR
// Reactor gauntlet: 7 pits, tall crate towers, catwalk chains, every
// World 2 enemy kind, densest placement. Width 215, lightning storm.
// =====================================================================
const LEVEL_11: LevelConfig = {
  id: 11,
  world: 2,
  nameEn: 'Mutagen Reactor',
  nameDe: 'Mutagen-Reaktor',
  shortEn: 'REACTOR',
  shortDe: 'REAKTOR',
  mapX: 720,
  mapY: 320,
  skyKey: 'bg-sky-reactor',
  bgFarKey: 'bg-far-lab',
  bgMidKey: 'bg-mid-lab',
  fgKey: 'fg-lab',
  tileSet: 'lab',
  ambient: ['sparks', 'spores', 'lightning'],
  music: 'lvl11',
  isBossLevel: false,
  lightning: true,
  widthTiles: 215,
  heightTiles: 17,
  tileSize: 16,
  playerStart: { x: 4, y: 13 },
  exitX: 210,
  miniBoss: { variant: 10, nameEn: 'SECURITY CHIEF MORTIMER', nameDe: 'SICHERHEITSCHEF MORTIMER', hp: 78, x: 201, y: 12.5 },
  platforms: [
    // --- Ground + 7 reactor pits ---
    ground(0, 22, 'solid-road'),
    ...pit(22, 4),
    ground(26, 22, 'solid-road'),
    ...pit(48, 5),
    ground(53, 25, 'solid-road'),
    ...pit(78, 5),
    ground(83, 25, 'solid-road'),
    ...pit(108, 4),
    ground(112, 26, 'solid-road'),
    ...pit(138, 5),
    ground(143, 25, 'solid-road'),
    ...pit(168, 4),
    ground(172, 43, 'solid-road'),

    // --- Section A: entry coolant gantry (0-22) ---
    oneway(3, 9, 4),
    oneway(7, 11, 5),
    crate(13, 12, 2, 2),
    oneway(16, 10, 6),

    // --- Section B: first tower stack (26-48) ---
    crate(29, 13, 2, 1),
    crate(31, 12, 2, 2),
    crate(33, 11, 2, 3),
    oneway(36, 9, 5),
    oneway(42, 11, 5),

    // --- Section C: pump room (53-78) ---
    crate(60, 12, 2, 2),
    oneway(63, 10, 6),
    oneway(70, 8, 5),
    oneway(75, 11, 3),

    // --- Section D: reactor core walk (83-108) ---
    oneway(86, 11, 6),
    oneway(93, 9, 6),
    crate(100, 12, 2, 2),
    oneway(103, 10, 5),

    // --- Section E: coolant falls (112-138) ---
    oneway(114, 11, 5),
    oneway(120, 9, 6),
    crate(127, 12, 2, 2),
    oneway(130, 10, 6),

    // --- Section F: meltdown corridor (143-168) ---
    oneway(149, 11, 6),
    oneway(156, 9, 6),
    crate(163, 12, 2, 2),
    oneway(165, 10, 3),

    // --- Section G: Mortimer's command deck (172-215) ---
    oneway(175, 11, 6),
    oneway(185, 11, 6),

    // --- Secret reactor-vent chain (Golden Mug #3) + hidden 1-UP ledge ---
    oneway(164, 6, 4),
    oneway(169, 4, 4),
    oneway(76, 5, 3),
  ],
  enemies: [
    // A
    { x: 9, y: 10, kind: 'sporeling', patrolRadius: 14 },
    { x: 9, y: 13, kind: 'sporeling', patrolRadius: 28 },
    { x: 16, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 18, y: 9, kind: 'vinelasher', patrolRadius: 8 },
    { x: 20, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    // B
    { x: 27, y: 13, kind: 'sporeling', patrolRadius: 22 },
    { x: 33.5, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 37, y: 8, kind: 'sporeling', patrolRadius: 12 },
    { x: 41, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 44, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    // C
    { x: 59, y: 13, kind: 'labtrooper', patrolRadius: 34 },
    { x: 64, y: 13, kind: 'slimer', patrolRadius: 26 },
    { x: 66, y: 9, kind: 'vinelasher', patrolRadius: 8 },
    { x: 67, y: 13, kind: 'sporeling', patrolRadius: 24 },
    { x: 72, y: 7, kind: 'vinelasher', patrolRadius: 8 },
    // D
    { x: 85, y: 13, kind: 'slimer', patrolRadius: 30 },
    { x: 88, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 90, y: 13, kind: 'sporeling', patrolRadius: 24 },
    { x: 94, y: 8, kind: 'vinelasher', patrolRadius: 8 },
    { x: 95, y: 13, kind: 'beanhulk', patrolRadius: 42 },
    { x: 99, y: 13, kind: 'labtrooper', patrolRadius: 28 },
    { x: 100.5, y: 11, kind: 'sporeling', patrolRadius: 8 },
    { x: 105, y: 9, kind: 'vinelasher', patrolRadius: 8 },
    // E
    { x: 113, y: 13, kind: 'slimer', patrolRadius: 28 },
    { x: 116, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 119, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 121, y: 8, kind: 'sporeling', patrolRadius: 12 },
    { x: 124, y: 13, kind: 'sporeling', patrolRadius: 24 },
    { x: 127.5, y: 11, kind: 'sporeling', patrolRadius: 8 },
    { x: 132, y: 9, kind: 'vinelasher', patrolRadius: 8 },
    { x: 136, y: 13, kind: 'labtrooper', patrolRadius: 32 },
    // F
    { x: 144, y: 13, kind: 'sporeling', patrolRadius: 24 },
    { x: 148, y: 13, kind: 'labtrooper', patrolRadius: 38 },
    { x: 151, y: 13, kind: 'slimer', patrolRadius: 26 },
    { x: 153, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 155, y: 13, kind: 'labtrooper', patrolRadius: 36 },
    { x: 157, y: 8, kind: 'vinelasher', patrolRadius: 8 },
    { x: 159, y: 13, kind: 'beanhulk', patrolRadius: 42 },
    { x: 163.5, y: 11, kind: 'sporeling', patrolRadius: 8 },
    { x: 166, y: 9, kind: 'sporeling', patrolRadius: 4 },
    // G
    { x: 174, y: 13, kind: 'sporeling', patrolRadius: 24 },
    { x: 177, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 181, y: 13, kind: 'labtrooper', patrolRadius: 36 },
    { x: 187, y: 10, kind: 'vinelasher', patrolRadius: 8 },
    { x: 190, y: 13, kind: 'slimer', patrolRadius: 24 },
  ],
  barrels: [
    { x: 7, y: 14 },
    { x: 19, y: 14 },
    { x: 27, y: 14 },
    { x: 41, y: 14 },
    { x: 47, y: 14 },
    { x: 54, y: 14 },
    { x: 69, y: 14 },
    { x: 76, y: 14 },
    { x: 84, y: 14 },
    { x: 92, y: 14 },
    { x: 104, y: 14 },
    { x: 115, y: 14 },
    { x: 126, y: 14 },
    { x: 137, y: 14 },
    { x: 147, y: 14 },
    { x: 154, y: 14 },
    { x: 162, y: 14 },
    { x: 173, y: 14 },
    { x: 182, y: 14 },
    { x: 189, y: 14 },
    { x: 203, y: 14 },
    { x: 208, y: 14 },
  ],
  pickups: [
    { x: 10.5, y: 9.5, kind: 'flame' },
    { x: 4.5, y: 7.5, kind: 'coffee' },
    { x: 39, y: 7.5, kind: 'spread' },
    { x: 68, y: 12.5, kind: 'coffee' },
    { x: 70.5, y: 6.5, kind: 'rail' },
    { x: 97, y: 7.5, kind: 'grenade' },
    { x: 106, y: 12.5, kind: 'coffee' },
    { x: 123.5, y: 7.5, kind: 'spread' },
    { x: 132, y: 9.5, kind: 'coffee' },
    { x: 151, y: 9.5, kind: 'rail' },
    { x: 159.5, y: 7.5, kind: 'spread' },
    { x: 176, y: 12.5, kind: 'coffee' },
    { x: 196, y: 12.5, kind: 'coffee' },
    { x: 205, y: 12.5, kind: 'rail' },
  ],
  checkpoints: [
    { id: 1, x: 106, y: 14, labelEn: 'COOLANT TRENCH', labelDe: 'KÜHLMITTEL-GRABEN' },
  ],
  mugs: [
    { x: 13.5, y: 10.5 }, // #0: coolant crate by the entry gantry
    { x: 37, y: 7.5 }, // #1: top of the first reactor tower stack
    { x: 171, y: 2.5 }, // #2: secret sky chain above the last tower
  ],
  beans: [
    // ground rows & pit arcs
    ...beanRow(1, 12.5, 2),
    { x: 20, y: 12.5 },
    ...beanArc(21.6, 12.8, 3.8, 2.4, 4),
    ...beanRow(26, 12.5, 2),
    { x: 47, y: 12.5 },
    ...beanArc(47.6, 12.8, 4.8, 2.6, 4),
    ...beanRow(53, 12.5, 4),
    ...beanArc(77.6, 12.8, 4.8, 2.6, 4),
    ...beanRow(83, 12.5, 2),
    ...beanArc(107.6, 12.8, 3.8, 2.4, 4),
    { x: 112, y: 12.5 },
    { x: 126, y: 12.5 },
    { x: 136, y: 12.5 },
    ...beanArc(137.6, 12.8, 4.8, 2.6, 4),
    ...beanRow(143, 12.5, 3),
    { x: 162, y: 12.5 },
    ...beanArc(167.6, 12.8, 3.8, 2.4, 4),
    ...beanRow(172, 12.5, 2),
    { x: 181, y: 12.5 },
    { x: 191, y: 12.5 },
    ...beanRow(198, 12.5, 3),
    ...beanRow(209, 12.5, 2),
    // platform & crate rows
    { x: 3.5, y: 7.5 },
    { x: 8, y: 9.5 },
    { x: 14.5, y: 10.5 },
    { x: 17, y: 8.5 },
    { x: 40.5, y: 7.5 },
    { x: 43, y: 9.5 },
    { x: 60.5, y: 10.5 },
    { x: 64, y: 8.5 },
    { x: 72, y: 6.5 },
    { x: 76, y: 9.5 },
    { x: 78.5, y: 3.5 },
    { x: 87, y: 9.5 },
    { x: 94, y: 7.5 },
    { x: 100.5, y: 10.5 },
    { x: 104, y: 8.5 },
    { x: 115, y: 9.5 },
    { x: 121, y: 7.5 },
    { x: 127.5, y: 10.5 },
    { x: 134, y: 8.5 },
    { x: 153, y: 9.5 },
    { x: 157, y: 7.5 },
    { x: 165, y: 4.5 },
    { x: 169.5, y: 2.5 },
    { x: 176, y: 9.5 },
    { x: 186, y: 9.5 },
  ],
  extraLives: [
    { x: 77, y: 3.5 }, // hidden vent ledge above the third pit
  ],
  quips: [
    {
      x: 6,
      en: 'Mutagen Reactor. Where decaf was born. Time to send it back to the factory.',
      de: 'Mutagen-Reaktor. Hier wurde der Entkoffeinte geboren. Zeit für eine Retoure.',
    },
    {
      x: 110,
      en: 'Slime, shrubs, security — everyone wants me dead. Typical open-plan office.',
      de: 'Schleim, Gestrüpp, Sicherheitsdienst — alle wollen mich tot sehen. Typisches Großraumbüro.',
    },
    {
      x: 174,
      en: 'Mortimer. Exo-suit, plasma cannon, zero people skills. Time to outsource his severance.',
      de: 'Mortimer. Exo-Anzug, Plasmakanone, null Sozialkompetenz. Zeit für seine Abfindung.',
    },
  ],
  props: [
    { x: 5, y: 14, texture: 'prop-warning-light' },
    { x: 17, y: 14, texture: 'prop-pipe' },
    { x: 28, y: 14, texture: 'prop-tank' },
    { x: 40, y: 14, texture: 'prop-pipe' },
    { x: 45, y: 14, texture: 'prop-tank' },
    { x: 70, y: 14, texture: 'prop-pipe' },
    { x: 85, y: 14, texture: 'prop-tank' },
    { x: 96, y: 14, texture: 'prop-warning-light' },
    { x: 113, y: 14, texture: 'prop-pipe' },
    { x: 131, y: 14, texture: 'prop-vitabean-sign' },
    { x: 144, y: 14, texture: 'prop-sack' },
    { x: 152, y: 14, texture: 'prop-pipe' },
    { x: 160, y: 14, texture: 'prop-warning-light' },
    { x: 166, y: 14, texture: 'prop-sack' },
    { x: 178, y: 14, texture: 'prop-tank' },
    { x: 184, y: 14, texture: 'prop-pipe' },
    { x: 191, y: 14, texture: 'prop-warning-light' },
    { x: 197, y: 14, texture: 'prop-vitabean-sign' },
    { x: 206, y: 14, texture: 'prop-tank' },
    { x: 212, y: 14, texture: 'prop-warning-light' },
  ],
};

// =====================================================================
// LEVEL 12 — WORLD 2 FINAL BOSS ARENA: THE VITABEAN HYDRA
// Fixed 30x17 arena. The Hydra is rooted on the right (spawn 24,11).
// Catwalks stay on the left/center (clear of the Hydra hitbox) at the
// heights the Caffeine Beam sweeps: low = lane 146, high = lane 98.
// =====================================================================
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
    // Solid lab floor
    { x: 0, y: 14, w: 30, h: 3, kind: 'solid-road' },
    // Tactical catwalks (all left of the Hydra so they are safe to stand on)
    { x: 3, y: 10, w: 6, kind: 'oneway' },
    { x: 12, y: 10, w: 5, kind: 'oneway' },
    { x: 9, y: 7, w: 7, kind: 'oneway' },
  ],
  enemies: [],
  barrels: [{ x: 15, y: 14 }],
  pickups: [
    { x: 4.5, y: 8.5, kind: 'flame' },
    { x: 14, y: 8.5, kind: 'rail' },
    { x: 12, y: 5.5, kind: 'coffee' },
  ],
  checkpoints: [],
  mugs: [
    { x: 6.5, y: 8.5 }, // #0: left catwalk
    { x: 15.5, y: 8.5 }, // #1: center-right catwalk
    { x: 10.5, y: 5.5 }, // #2: top catwalk, left edge
  ],
  beans: [
    ...beanRow(1, 12.5, 3),
    { x: 17, y: 12.5 },
    { x: 18, y: 12.5 },
    { x: 3.5, y: 8.5 },
    { x: 7.5, y: 8.5 },
    { x: 12.5, y: 8.5 },
    { x: 16.5, y: 8.5 },
    { x: 9.5, y: 5.5 },
    { x: 13.5, y: 5.5 },
    { x: 14.5, y: 5.5 },
  ],
  quips: [],
  props: [
    { x: 2, y: 14, texture: 'prop-tank' },
    { x: 7, y: 14, texture: 'prop-vitabean-sign' },
    { x: 14, y: 14, texture: 'prop-pipe' },
    { x: 22, y: 14, texture: 'prop-warning-light' },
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
