import Phaser from 'phaser';

// =====================================================================
// COLLECTIBLES + HUD ICONS (procedural pixel art).
// Keys / sizes / frame counts / anim keys are a contract — see
// docs/lives-collectibles-spec.md.
//   bean-coin   10x10, 4 frames spin   (anim 'bean-coin', 10 fps loop)
//   golden-mug  16x16, 4 frames shine  (anim 'golden-mug', 8 fps loop)
//   oneup       16x16, 4 frames pulse  (anim 'oneup', 8 fps loop)
//   icon-life   12x12 static (grumpy Dave head)
//   icon-bean   10x10 static
//   icon-mug    14x14, 2 frames (0 = empty slot silhouette, 1 = collected gold)
// =====================================================================

function sheet(
  scene: Phaser.Scene,
  key: string,
  fw: number,
  fh: number,
  count: number,
  draw: (ctx: CanvasRenderingContext2D, f: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = fw * count;
  canvas.height = fh;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.translate(i * fw, 0);
    draw(ctx, i);
    ctx.restore();
  }
  const tex = scene.textures.addCanvas(key, canvas);
  if (tex) for (let i = 0; i < count; i++) tex.add(i, 0, i * fw, 0, fw, fh);
}

function anim(scene: Phaser.Scene, key: string, end: number, fps: number): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key, { start: 0, end }), frameRate: fps, repeat: -1 });
}

/** Draw an ASCII pixel grid. Characters missing from `map` are transparent. */
function pixels(ctx: CanvasRenderingContext2D, rows: string[], map: Record<string, string>): void {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const col = map[row[x]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

const INK = '#0d0914';
const WHITE = '#fff7e8';

// --- Palette: coffee bean ---
const BEAN = {
  ink: INK,
  deep: '#2a1408',
  mid: '#7a3f1d',
  light: '#b06a33',
  roast: '#e0943f',
  hi: '#ffd36b',
  glint: '#fff3c4',
};

/** Glossy roasted coffee bean with the classic wavy centre crease, spinning like a coin. */
function drawBean(ctx: CanvasRenderingContext2D, f: number): void {
  const cx = 5;
  const cy = 5;

  if (f === 2) {
    // Edge-on: thin bright sliver.
    ctx.fillStyle = BEAN.ink;
    ctx.fillRect(4, 1, 3, 8);
    ctx.fillStyle = BEAN.light;
    ctx.fillRect(5, 2, 1, 6);
    ctx.fillStyle = BEAN.roast;
    ctx.fillRect(5, 2, 1, 2);
    ctx.fillStyle = BEAN.glint;
    ctx.fillRect(5, 2, 1, 1);
    ctx.fillStyle = BEAN.mid;
    ctx.fillRect(5, 6, 1, 2);
    return;
  }

  const half = f === 0 ? 4 : 3;
  const outlineRows: number[] = [];
  for (let dy = -4; dy <= 4; dy++) {
    const k = Math.max(0, 1 - (dy / 4.75) * (dy / 4.75));
    const hw = Math.max(1, Math.round(half * Math.sqrt(k)));
    const y = cy + dy;
    // Ink outline
    ctx.fillStyle = BEAN.ink;
    ctx.fillRect(cx - hw - 1, y, hw * 2 + 2, 1);
    outlineRows.push(hw);
  }

  for (let dy = -3; dy <= 3; dy++) {
    const k = Math.max(0, 1 - (dy / 4.2) * (dy / 4.2));
    const hw = Math.min(outlineRows[dy + 4], Math.max(1, Math.round(half * Math.sqrt(k))));
    const y = cy + dy;
    const x0 = cx - hw;
    // Base roast fill: warm at the top, deeper at the bottom.
    ctx.fillStyle = dy <= -2 ? BEAN.roast : dy >= 2 ? BEAN.mid : BEAN.light;
    ctx.fillRect(x0, y, hw * 2, 1);
    // Right-side volume shadow
    ctx.fillStyle = dy <= -2 ? BEAN.light : BEAN.mid;
    ctx.fillRect(x0 + hw * 2 - 1, y, 1, 1);
    // Glossy top hull
    if (dy === -2 || dy === -1) {
      ctx.fillStyle = f === 3 ? BEAN.hi : BEAN.glint;
      ctx.fillRect(x0 + (f === 0 ? 1 : 1), y, f === 0 ? 2 : 1, 1);
    }
    if (dy === -3) {
      ctx.fillStyle = BEAN.hi;
      ctx.fillRect(x0 + 1, y, Math.max(1, hw), 1);
    }
  }

  // Wavy centre crease
  ctx.fillStyle = BEAN.deep;
  ctx.fillRect(cx, cy - 3, 1, 1);
  ctx.fillRect(cx - 1, cy - 2, 1, 1);
  ctx.fillRect(cx - 1, cy - 1, 1, 1);
  ctx.fillRect(cx - 1, cy, 1, 1);
  ctx.fillRect(cx - 1, cy + 1, 1, 1);
  ctx.fillRect(cx, cy + 2, 1, 1);
  ctx.fillRect(cx, cy + 3, 1, 1);
  // Little crease highlight on the opposite lip (glossy roast look)
  ctx.fillStyle = BEAN.hi;
  ctx.fillRect(cx + 1, cy - 1, 1, 1);
  ctx.fillRect(cx + 1, cy, 1, 1);
  ctx.fillRect(cx, cy + 1, 1, 1);
}

// --- Golden Mug ---
const MUG = {
  k: INK,
  g: '#ffbe3b', // gold body
  d: '#b07418', // gold shadow
  l: '#fff08a', // gold bright
  w: WHITE,
  c: '#4a2512', // coffee
  C: '#8c4c23', // crema
  s: '#bfe6d8', // steam
  S: '#eef7f2', // steam bright
  n: '#c9861f', // deep gold
};

/** Shiny golden coffee mug with handle, coffee crema, steam and a moving 4-point sparkle. */
function drawMug(ctx: CanvasRenderingContext2D, f: number): void {
  const shineX = [2, 3, 5, 4][f];
  const s1 = f === 0 ? '....s...s.......' : f === 1 ? '.....s...s......' : f === 2 ? '....s....s......' : '.....s...s......';
  const s2 = f === 0 ? '...s...s........' : f === 1 ? '....s...s.......' : f === 2 ? '.....s...s......' : '....s...s.......';
  const s3 = f === 0 ? '....s...s.......' : f === 1 ? '.....s...s......' : f === 2 ? '....s....s......' : '.....s...s......';

  const grid = [
    '................',
    s1,
    s2,
    s3,
    '................',
    '.kkkkkkkkkkkkk..',
    '.kccccccccccdk..',
    '.kCccCccCccgdk..',
    '.kllwgggggggdk..',
    '.kllwgggggggdk' + 'kk',
    '.kllwgggggggdk.k',
    '.kllwgggggggdk.k',
    '.kllwgggggggdk.k',
    '.kllwgggggggdk' + 'kk',
    '..kddddddddddk..',
    '...kkkkkkkkkk...',
  ];
  pixels(ctx, grid, MUG);

  // Moving vertical shine band sweeping across the gold body
  for (let y = 8; y <= 13; y++) {
    const x = shineX + (y >= 12 ? 1 : 0);
    ctx.fillStyle = f === 0 || f === 2 ? MUG.w : MUG.l;
    ctx.fillRect(x, y, 1, 1);
  }
  // Bright rim highlight
  ctx.fillStyle = MUG.l;
  ctx.fillRect(2, 5, 4, 1);
  ctx.fillStyle = MUG.w;
  ctx.fillRect(3, 5, 2, 1);
  // Handle shine
  ctx.fillStyle = MUG.l;
  ctx.fillRect(15, 10, 1, 1);
  ctx.fillRect(15, 11, 1, 1);

  // 4-point sparkle orbiting the mug
  const spark: Array<[number, number, boolean]> = [
    [13, 2, false],
    [2, 2, true],
    [12, 13, false],
    [3, 12, true],
  ];
  const [sx, sy, big] = spark[f];
  ctx.fillStyle = MUG.w;
  ctx.fillRect(sx, sy, 1, 1);
  ctx.fillStyle = MUG.l;
  ctx.fillRect(sx - 1, sy, 1, 1);
  ctx.fillRect(sx + 1, sy, 1, 1);
  ctx.fillRect(sx, sy - 1, 1, 1);
  ctx.fillRect(sx, sy + 1, 1, 1);
  if (big) {
    ctx.fillStyle = MUG.w;
    ctx.fillRect(sx - 2, sy, 1, 1);
    ctx.fillRect(sx + 2, sy, 1, 1);
    ctx.fillRect(sx, sy - 2, 1, 1);
    ctx.fillRect(sx, sy + 2, 1, 1);
  }
}

// --- 1-UP Triple Espresso can ---
const ONEUP = {
  k: INK,
  A: '#a8ff3e', // energy green
  B: '#d4ff5e', // bright green
  d: '#3a7d24', // deep green
  D: '#1d4a22', // deepest green
  l: '#eaffb0', // pale green highlight
  E: '#38e8ff', // cyan
  W: WHITE,
  w: '#bfe6d8', // can lid silver
  g: '#8fa6a0', // lid shade
  s: '#5ff5e0', // electric spark
  y: '#fff08a', // gold spark
};

/** Bright Triple-Espresso energy can: silver pull-tab lid, pulsing green body, lightning bolt + sparks. */
function drawOneUp(ctx: CanvasRenderingContext2D, f: number): void {
  const hot = f % 2 === 1;
  const A = hot ? ONEUP.B : ONEUP.A;
  const boltGlow = hot ? ONEUP.E : ONEUP.l;

  // Floating sparks above the can (shift with the frame)
  const sparks = hot
    ? [
        [5, 0],
        [10, 1],
        [7, 2],
      ]
    : [
        [4, 1],
        [9, 0],
        [11, 2],
      ];
  for (const [sx, sy] of sparks) {
    ctx.fillStyle = ONEUP.s;
    ctx.fillRect(sx, sy, 1, 1);
  }
  ctx.fillStyle = ONEUP.y;
  ctx.fillRect(hot ? 3 : 12, hot ? 3 : 3, 1, 1);

  const grid = [
    '......s.........',
    '...s.....s......',
    '....s..s...s....',
    '...kkkkkkkkkk...',
    '...kwwwwwwwwk...',
    '...kwgkkkkkwk...',
    '...kkkkkkkkkk...',
    '...kdAAAAAAdk...',
    '...kdAAAAAAdk...',
    '...kdAAAAAAdk...',
    '...kdAAAAAAdk...',
    '...kdAAAAAAdk...',
    '...kdAAAAAAdk...',
    '...kdDDDDDDdk...',
    '...kkkkkkkkkk...',
    '................',
  ];
  const map = { ...ONEUP, A };
  pixels(ctx, grid, map);

  // Can body bright/dark columns for cylindrical volume (inner cols 4..11, rows 7..12)
  for (let y = 7; y <= 12; y++) {
    ctx.fillStyle = ONEUP.l;
    ctx.fillRect(4, y, 1, 1);
    ctx.fillStyle = ONEUP.d;
    ctx.fillRect(11, y, 1, 1);
    ctx.fillStyle = hot ? ONEUP.B : ONEUP.A;
    ctx.fillRect(5, y, 5, 1);
  }

  // Lightning bolt (shifts / pulses per frame)
  ctx.fillStyle = hot ? ONEUP.E : ONEUP.W;
  const bolt: Array<[number, number]> = hot
    ? [
        [8, 7],
        [8, 8],
        [7, 8],
        [7, 9],
        [6, 9],
        [6, 10],
        [5, 10],
        [6, 11],
        [7, 11],
        [7, 12],
        [8, 12],
      ]
    : [
        [9, 7],
        [8, 7],
        [8, 8],
        [7, 8],
        [7, 9],
        [6, 9],
        [7, 10],
        [8, 10],
        [8, 11],
        [9, 11],
        [7, 12],
      ];
  for (const [bx, by] of bolt) ctx.fillRect(bx, by, 1, 1);
  // White-hot core
  ctx.fillStyle = ONEUP.W;
  ctx.fillRect(7, 9, 1, 1);
  ctx.fillRect(8, 8, 1, 1);
  // Cyan edge glow on the bolt
  ctx.fillStyle = boltGlow;
  ctx.fillRect(6, 8, 1, 1);
  ctx.fillRect(6, 11, 1, 1);
  ctx.fillRect(9, 10, 1, 1);

  // Silver lid details: pull tab + shine
  ctx.fillStyle = ONEUP.g;
  ctx.fillRect(5, 5, 2, 1);
  ctx.fillStyle = ONEUP.W;
  ctx.fillRect(8, 4, 2, 1);
  ctx.fillStyle = ONEUP.s;
  ctx.fillRect(4, 4, 1, 1);
}

// --- HUD icons ---
const ICON = {
  k: INK,
  h: '#4a2f24', // Dave hair
  H: '#6b4634', // hair highlight
  s: '#f4c095', // Dave skin
  d: '#d5936a', // skin shade
  w: WHITE,
  W: '#b7c4d6', // shirt shade
  t: '#d91e36', // red tie
  T: '#8c0f22', // tie dark
  e: '#3a2216', // eye
  g: '#8e8ca8', // under-eye bag
};

/** Tiny grumpy Dave head: messy hair, tired eyes, frown, white collar + red tie. */
const ICON_LIFE_ROWS = [
  '............',
  '...kkkkkk...',
  '..khHhhhhk..',
  '.khhhhhhhhk.',
  '.khsssssshk.',
  '.khkksskkhk.',
  '.khswsswshk.',
  '.khsesseshk.',
  '.khsssssshk.',
  '.khsskksshk.',
  '..kwwttwwk..',
  '...kWttTk...',
];

export function generateCollectibleSprites(scene: Phaser.Scene): void {
  // Coffee bean coin 10x10, 4 frames spin
  sheet(scene, 'bean-coin', 10, 10, 4, (ctx, f) => drawBean(ctx, f));
  anim(scene, 'bean-coin', 3, 10);

  // Golden Mug 16x16, 4 frames shine
  sheet(scene, 'golden-mug', 16, 16, 4, (ctx, f) => drawMug(ctx, f));
  anim(scene, 'golden-mug', 3, 8);

  // 1-UP Triple Espresso 16x16, 4 frames
  sheet(scene, 'oneup', 16, 16, 4, (ctx, f) => drawOneUp(ctx, f));
  anim(scene, 'oneup', 3, 8);

  // HUD icons (static): life (Dave head) 12x12
  sheet(scene, 'icon-life', 12, 12, 1, (ctx) => {
    pixels(ctx, ICON_LIFE_ROWS, ICON);
  });

  // HUD bean 10x10 (static full-face bean)
  sheet(scene, 'icon-bean', 10, 10, 1, (ctx) => {
    drawBean(ctx, 0);
  });

  // HUD mug 14x14, 2 frames (0 = empty silhouette, 1 = collected gold)
  sheet(scene, 'icon-mug', 14, 14, 2, (ctx, f) => {
    const fill = f ? '#ffbe3b' : '#2c2640';
    const shade = f ? '#b07418' : '#1b1730';
    const hi = f ? '#fff08a' : '#453d5e';
    const rows = [
      '..............',
      '..............',
      '..kkkkkkkkk...',
      '.kfffffffffk..',
      '.kfllffffffk..',
      '.kflWffffffk.k',
      '.kflWffffffkkk',
      '.kfllffffffk.k',
      '.kfffffffddk..',
      '..kdddddddk...',
      '...kkkkkkk....',
      '..............',
      '..............',
      '..............',
    ];
    pixels(ctx, rows, { k: INK, f: fill, d: shade, l: hi, W: f ? WHITE : hi });
  });
}
