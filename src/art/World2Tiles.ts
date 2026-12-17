import Phaser from 'phaser';
import { PAL } from './palette';

// =====================================================================
// WORLD 2 TILES, BACKGROUNDS, FOREGROUNDS + PROPS.
// Every texture key + size is defined in docs/world2-spec.md §5.
// Tiles are 16x16. Backgrounds are 480x270; far/mid/fg layers are
// horizontally tileable (nothing is drawn across the left/right edge).
// =====================================================================

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function makeTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  scene.textures.addCanvas(key, canvas);
}

function ell(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  for (let dy = -ry; dy <= ry; dy += 2) {
    const t = dy / Math.max(1, ry);
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
    if (half > 0) px(ctx, cx - half, cy + dy, half * 2, 2, color);
  }
}

export function generateWorld2TilesAndBackgrounds(scene: Phaser.Scene): void {
  // =================================================================
  // 1. TILES — JUNGLE (toxic plantation)
  // =================================================================
  makeTexture(scene, 'tile-jungle-top', 16, 16, (ctx) => {
    // Mossy jungle soil
    px(ctx, 0, 0, 16, 16, PAL.bean);
    px(ctx, 0, 5, 16, 2, PAL.beanDark);
    // Lush mossy grass cap
    px(ctx, 0, 0, 16, 5, PAL.leafDark);
    px(ctx, 0, 0, 16, 2, PAL.jungleLight);
    px(ctx, 0, 2, 16, 1, PAL.leafBright);
    // Grass tufts poking out
    px(ctx, 2, 0, 1, 5, PAL.leafBright);
    px(ctx, 5, 1, 1, 5, PAL.jungleLight);
    px(ctx, 10, 0, 2, 6, PAL.leafBright);
    px(ctx, 14, 2, 1, 4, PAL.leafDark);
    // Roots & clods
    px(ctx, 3, 9, 6, 2, PAL.beanDark);
    px(ctx, 10, 11, 4, 2, PAL.beanMid);
    px(ctx, 1, 13, 3, 2, PAL.beanDark);
    px(ctx, 12, 14, 3, 2, PAL.beanDark);
    px(ctx, 8, 8, 2, 2, PAL.jungleTeal);
  });

  makeTexture(scene, 'tile-jungle-fill', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, PAL.beanDark);
    px(ctx, 0, 0, 16, 2, PAL.ink);
    // Packed earth chunks
    px(ctx, 2, 3, 5, 3, PAL.bean);
    px(ctx, 9, 6, 5, 2, PAL.bean);
    px(ctx, 4, 10, 4, 3, PAL.bean);
    px(ctx, 11, 12, 4, 2, PAL.bean);
    px(ctx, 1, 14, 3, 1, PAL.beanMid);
    // Deep cracks / roots
    px(ctx, 7, 2, 1, 5, PAL.ink);
    px(ctx, 3, 8, 4, 1, PAL.ink);
    px(ctx, 8, 9, 1, 5, PAL.ink);
    px(ctx, 12, 8, 3, 1, PAL.beanMid);
    px(ctx, 13, 3, 1, 3, PAL.beanMid);
  });

  makeTexture(scene, 'tile-jungle-crate', 16, 16, (ctx) => {
    // Wooden coffee-plantation crate
    px(ctx, 0, 0, 16, 16, PAL.ink);
    px(ctx, 1, 1, 14, 14, PAL.beanMid);
    px(ctx, 2, 2, 12, 12, PAL.bean);
    // Planks
    px(ctx, 2, 6, 12, 1, PAL.beanDark);
    px(ctx, 2, 11, 12, 1, PAL.beanDark);
    px(ctx, 2, 2, 12, 1, PAL.beanLight);
    // Metal corner brackets
    px(ctx, 1, 1, 3, 3, PAL.gunMetal);
    px(ctx, 12, 1, 3, 3, PAL.gunMetal);
    px(ctx, 1, 12, 3, 3, PAL.gunMetal);
    px(ctx, 12, 12, 3, 3, PAL.gunMetal);
    px(ctx, 2, 2, 1, 1, PAL.gold);
    px(ctx, 13, 2, 1, 1, PAL.gold);
    // Teal VitaBean label band + bean mark
    px(ctx, 4, 3, 8, 2, PAL.vbTealDark);
    px(ctx, 6, 3, 4, 2, PAL.vbTealBright);
    px(ctx, 7, 4, 2, 2, PAL.leafBright);
    px(ctx, 5, 8, 6, 2, PAL.beanLight);
    px(ctx, 6, 8, 4, 1, PAL.beanRoast);
  });

  makeTexture(scene, 'tile-jungle-platform', 16, 16, (ctx) => {
    // One-way vine-wrapped branch
    px(ctx, 0, 2, 16, 6, PAL.ink);
    px(ctx, 0, 3, 16, 4, PAL.bean);
    px(ctx, 0, 3, 16, 1, PAL.beanLight);
    px(ctx, 0, 6, 16, 1, PAL.beanDark);
    // Leaf clusters on top
    px(ctx, 1, 0, 4, 4, PAL.ink);
    px(ctx, 2, 1, 3, 3, PAL.leafBright);
    px(ctx, 7, 1, 5, 3, PAL.ink);
    px(ctx, 8, 1, 3, 3, PAL.jungleLight);
    px(ctx, 12, 0, 3, 4, PAL.ink);
    px(ctx, 12, 1, 2, 3, PAL.leafDark);
    // Vine tendrils hanging below
    px(ctx, 3, 8, 2, 4, PAL.leafDark);
    px(ctx, 3, 11, 1, 2, PAL.jungleLight);
    px(ctx, 10, 8, 2, 5, PAL.leafDark);
    px(ctx, 10, 12, 1, 2, PAL.jungleMid);
    px(ctx, 14, 8, 1, 3, PAL.leafDark);
  });

  makeTexture(scene, 'tile-jungle-hazard', 16, 16, (ctx) => {
    // Toxic slime pool — bright, bubbling, deadly
    px(ctx, 0, 0, 16, 16, PAL.toxDark);
    // Wavy bright surface
    px(ctx, 0, 0, 16, 5, PAL.toxic);
    px(ctx, 0, 4, 16, 3, PAL.toxMid);
    px(ctx, 0, 7, 16, 5, PAL.toxDark);
    px(ctx, 0, 12, 16, 4, '#173a1a');
    // Wave crest foam
    px(ctx, 1, 0, 4, 2, PAL.toxBright);
    px(ctx, 8, 1, 3, 2, PAL.toxBright);
    px(ctx, 13, 0, 2, 2, PAL.acidBright);
    px(ctx, 5, 3, 2, 1, PAL.acidBright);
    // Bubbles
    px(ctx, 4, 7, 3, 3, PAL.toxMid);
    px(ctx, 5, 7, 2, 2, PAL.acidBright);
    px(ctx, 11, 9, 2, 2, PAL.toxic);
    px(ctx, 13, 12, 2, 2, PAL.toxMid);
    // Skull floating in the muck
    px(ctx, 8, 9, 6, 5, PAL.boneShade);
    px(ctx, 9, 9, 4, 4, PAL.bone);
    px(ctx, 9, 11, 1, 1, PAL.ink);
    px(ctx, 12, 11, 1, 1, PAL.ink);
    px(ctx, 10, 13, 2, 1, PAL.ink);
  });

  // =================================================================
  // 2. TILES — FACTORY (the roastery)
  // =================================================================
  makeTexture(scene, 'tile-factory-top', 16, 16, (ctx) => {
    // Industrial steel diamond plate with molten edge glow
    px(ctx, 0, 0, 16, 16, PAL.darkSlate);
    px(ctx, 0, 0, 16, 3, PAL.gunMetal);
    px(ctx, 0, 0, 16, 1, PAL.gunLight);
    px(ctx, 0, 14, 16, 2, PAL.moltenDark);
    px(ctx, 2, 14, 4, 2, PAL.molten);
    px(ctx, 9, 14, 5, 2, PAL.molten);
    px(ctx, 4, 15, 2, 1, PAL.moltenBright);
    px(ctx, 11, 15, 2, 1, PAL.moltenBright);
    // Tread marks
    px(ctx, 2, 5, 3, 2, PAL.slate);
    px(ctx, 7, 5, 3, 2, PAL.slate);
    px(ctx, 12, 5, 2, 2, PAL.slate);
    px(ctx, 4, 9, 3, 2, PAL.slate);
    px(ctx, 10, 9, 3, 2, PAL.slate);
    px(ctx, 1, 11, 2, 2, PAL.slate);
    // Rivets
    px(ctx, 1, 3, 1, 1, PAL.gunLight);
    px(ctx, 14, 3, 1, 1, PAL.gunLight);
  });

  makeTexture(scene, 'tile-factory-fill', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, PAL.darkSlate);
    // Panel seams
    px(ctx, 0, 0, 16, 2, PAL.ink);
    px(ctx, 0, 7, 16, 1, PAL.ink);
    px(ctx, 7, 2, 1, 5, PAL.ink);
    px(ctx, 4, 9, 1, 6, PAL.ink);
    px(ctx, 12, 8, 1, 7, PAL.ink);
    // Cold steel plates
    px(ctx, 1, 2, 5, 4, PAL.slate);
    px(ctx, 9, 3, 5, 3, PAL.slate);
    px(ctx, 5, 10, 6, 4, PAL.slate);
    px(ctx, 13, 10, 2, 4, PAL.slate);
    // Rivets & rust
    px(ctx, 2, 3, 1, 1, PAL.midGray);
    px(ctx, 12, 4, 1, 1, PAL.midGray);
    px(ctx, 6, 11, 1, 1, PAL.midGray);
    px(ctx, 9, 12, 2, 1, PAL.moltenDark);
    px(ctx, 10, 11, 1, 1, PAL.molten);
  });

  makeTexture(scene, 'tile-factory-crate', 16, 16, (ctx) => {
    // Hazard-striped steel crate
    px(ctx, 0, 0, 16, 16, PAL.ink);
    px(ctx, 1, 1, 14, 14, PAL.gunMetal);
    px(ctx, 2, 2, 12, 12, PAL.darkSlate);
    // Hazard stripes (top & bottom bands)
    px(ctx, 2, 2, 12, 4, PAL.hazardY);
    for (let i = 0; i < 4; i++) {
      px(ctx, 2 + i * 4, 2, 2, 4, PAL.hazardInk);
      px(ctx, 4 + i * 3, 2, 1, 4, PAL.hazardInk);
    }
    px(ctx, 2, 10, 12, 4, PAL.hazardY);
    for (let i = 0; i < 4; i++) {
      px(ctx, 2 + i * 4, 10, 2, 4, PAL.hazardInk);
      px(ctx, 4 + i * 3, 10, 1, 4, PAL.hazardInk);
    }
    // Center steel band + bolts
    px(ctx, 2, 6, 12, 4, PAL.gunMetal);
    px(ctx, 2, 6, 12, 1, PAL.gunLight);
    px(ctx, 7, 7, 2, 2, PAL.molten);
    px(ctx, 3, 7, 1, 1, PAL.gunLight);
    px(ctx, 12, 7, 1, 1, PAL.gunLight);
  });

  makeTexture(scene, 'tile-factory-platform', 16, 16, (ctx) => {
    // One-way steel grate catwalk
    px(ctx, 0, 1, 16, 7, PAL.ink);
    px(ctx, 0, 2, 16, 2, PAL.gunLight);
    px(ctx, 0, 4, 16, 3, PAL.gunMetal);
    // Grate holes
    px(ctx, 2, 4, 2, 3, PAL.ink);
    px(ctx, 6, 4, 2, 3, PAL.ink);
    px(ctx, 10, 4, 2, 3, PAL.ink);
    px(ctx, 14, 4, 1, 3, PAL.ink);
    // Molten drip under
    px(ctx, 4, 8, 1, 2, PAL.moltenDark);
    px(ctx, 11, 8, 1, 3, PAL.molten);
  });

  makeTexture(scene, 'tile-factory-hazard', 16, 16, (ctx) => {
    // Molten roasting coffee — glowing orange death
    px(ctx, 0, 0, 16, 16, PAL.moltenDark);
    px(ctx, 0, 0, 16, 5, PAL.molten);
    px(ctx, 0, 0, 16, 2, PAL.beanRoast);
    px(ctx, 0, 5, 16, 6, '#c23a10');
    px(ctx, 0, 11, 16, 5, '#5e1608');
    // Bright rolling surface & bubbles
    px(ctx, 1, 0, 4, 2, PAL.moltenBright);
    px(ctx, 8, 1, 3, 2, PAL.moltenBright);
    px(ctx, 13, 0, 2, 2, PAL.goldBright);
    px(ctx, 5, 6, 4, 4, PAL.molten);
    px(ctx, 6, 6, 2, 2, PAL.moltenBright);
    px(ctx, 11, 8, 3, 3, PAL.goldBright);
    px(ctx, 12, 9, 1, 1, PAL.white);
    px(ctx, 3, 11, 2, 2, PAL.molten);
    // Roasted coffee bean floating in the lava
    px(ctx, 5, 11, 4, 3, PAL.beanDark);
    px(ctx, 6, 11, 1, 3, PAL.ink);
    px(ctx, 7, 11, 1, 3, PAL.beanMid);
  });

  // =================================================================
  // 3. TILES — LAB (secret VitaBean lab)
  // =================================================================
  makeTexture(scene, 'tile-lab-top', 16, 16, (ctx) => {
    // Clean VitaBean lab floor
    px(ctx, 0, 0, 16, 16, PAL.labPanel);
    px(ctx, 0, 0, 16, 4, PAL.vbWhite);
    px(ctx, 0, 4, 16, 2, PAL.vbTeal);
    px(ctx, 0, 6, 16, 2, PAL.labPanel);
    px(ctx, 0, 4, 16, 1, PAL.vbTealBright);
    px(ctx, 0, 0, 16, 1, PAL.white);
    // Panel seams
    px(ctx, 7, 8, 2, 8, PAL.labWallDark);
    px(ctx, 0, 14, 16, 2, PAL.labWallDark);
    px(ctx, 1, 14, 14, 1, PAL.labLight);
    // Small teal status light + scuffs
    px(ctx, 2, 9, 3, 2, PAL.vbMint);
    px(ctx, 12, 10, 2, 2, PAL.vbTealDark);
    px(ctx, 11, 9, 4, 1, PAL.labLight);
  });

  makeTexture(scene, 'tile-lab-fill', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, PAL.labWallDark);
    px(ctx, 0, 0, 16, 2, PAL.ink);
    // Recessed panels
    px(ctx, 2, 3, 5, 5, PAL.labWall);
    px(ctx, 9, 3, 5, 4, PAL.labWall);
    px(ctx, 2, 10, 5, 4, PAL.labWall);
    px(ctx, 9, 9, 5, 5, PAL.labWall);
    px(ctx, 2, 3, 5, 1, PAL.labPanel);
    px(ctx, 9, 3, 5, 1, PAL.labPanel);
    // Cyan conduit
    px(ctx, 8, 8, 1, 8, PAL.vbTealDark);
    px(ctx, 8, 12, 1, 1, PAL.vbTeal);
    px(ctx, 13, 5, 1, 1, PAL.labLight);
    px(ctx, 4, 11, 1, 1, PAL.labLight);
    px(ctx, 1, 14, 2, 1, PAL.ink);
  });

  makeTexture(scene, 'tile-lab-crate', 16, 16, (ctx) => {
    // VitaBean specimen crate: white/teal + hazard base
    px(ctx, 0, 0, 16, 16, PAL.ink);
    px(ctx, 1, 1, 14, 14, PAL.vbWhite);
    px(ctx, 2, 2, 12, 12, PAL.vbMint);
    // Teal lid band
    px(ctx, 1, 1, 14, 4, PAL.vbTeal);
    px(ctx, 2, 2, 12, 1, PAL.vbTealBright);
    px(ctx, 5, 3, 6, 2, PAL.vbWhite);
    // Hazard bottom band
    px(ctx, 2, 11, 12, 3, PAL.hazardY);
    for (let i = 0; i < 4; i++) {
      px(ctx, 2 + i * 4, 11, 2, 3, PAL.hazardInk);
      px(ctx, 4 + i * 3, 11, 1, 3, PAL.hazardInk);
    }
    // Specimen window with toxic green glow
    px(ctx, 5, 5, 6, 6, PAL.ink);
    px(ctx, 6, 6, 4, 4, PAL.toxMid);
    px(ctx, 6, 6, 2, 2, PAL.acidBright);
    px(ctx, 8, 8, 2, 2, PAL.toxDark);
  });

  makeTexture(scene, 'tile-lab-platform', 16, 16, (ctx) => {
    // One-way lab catwalk with teal glow strip
    px(ctx, 0, 1, 16, 7, PAL.ink);
    px(ctx, 0, 2, 16, 2, PAL.labLight);
    px(ctx, 0, 2, 16, 1, PAL.vbTealBright);
    px(ctx, 0, 4, 16, 3, PAL.gunMetal);
    px(ctx, 2, 4, 2, 3, PAL.ink);
    px(ctx, 6, 4, 2, 3, PAL.ink);
    px(ctx, 10, 4, 2, 3, PAL.ink);
    px(ctx, 14, 4, 1, 3, PAL.ink);
    // Glow drips
    px(ctx, 5, 8, 1, 2, PAL.vbTeal);
    px(ctx, 12, 8, 1, 2, PAL.labCyan);
  });

  makeTexture(scene, 'tile-lab-hazard', 16, 16, (ctx) => {
    // Acid vat — neon green with white-hot highlights, bubbles, skull
    px(ctx, 0, 0, 16, 16, '#0f2a1e');
    px(ctx, 0, 0, 16, 4, PAL.acidBright);
    px(ctx, 0, 4, 16, 5, PAL.acidMid);
    px(ctx, 0, 9, 16, 4, PAL.toxMid);
    px(ctx, 0, 13, 16, 3, '#1c4a20');
    // Hot surface line & foam
    px(ctx, 1, 0, 5, 1, PAL.white);
    px(ctx, 9, 0, 4, 1, PAL.white);
    px(ctx, 4, 3, 3, 2, PAL.white);
    px(ctx, 12, 2, 2, 2, PAL.acidBright);
    // Bubbles
    px(ctx, 3, 7, 3, 3, PAL.acidBright);
    px(ctx, 4, 8, 1, 1, PAL.white);
    px(ctx, 10, 10, 2, 2, PAL.acidBright);
    px(ctx, 12, 5, 2, 2, PAL.acidMid);
    // Skeletal hand reaching out
    px(ctx, 7, 8, 1, 5, PAL.bone);
    px(ctx, 9, 7, 1, 5, PAL.bone);
    px(ctx, 6, 7, 1, 2, PAL.bone);
    px(ctx, 10, 6, 1, 2, PAL.boneShade);
    px(ctx, 8, 12, 3, 2, PAL.boneShade);
  });

  // =================================================================
  // 4. SKIES (480x270)
  // =================================================================

  // Jungle toxic dawn sky
  makeTexture(scene, 'bg-sky-jungle', 480, 270, (ctx) => {
    const bands = [
      '#061318', '#0a2026', '#0f3136', '#164a3e', '#256848', '#3f8850',
      '#7cae5a',
    ];
    bands.forEach((c, i) => px(ctx, 0, i * 36, 480, 38, c));
    // Stars through the haze
    [[26, 12], [84, 24], [150, 10], [232, 18], [318, 8], [396, 22], [452, 12]].forEach(
      ([sx, sy]) => px(ctx, sx, sy, 2, 2, PAL.vbMint),
    );
    // Sickly green sun behind canopy mist
    const sx = 348;
    const sy = 132;
    for (let dy = -36; dy <= 36; dy += 2) {
      const half = Math.floor(Math.sqrt(36 * 36 - dy * dy));
      if (dy > 6 && dy % 8 === 0) continue;
      px(ctx, sx - half, sy + dy, half * 2, 2, dy < 0 ? PAL.toxBright : PAL.leafBright);
    }
    ell(ctx, sx, sy, 24, 24, 'rgba(212,255,94,0.25)');
    // God-ray hints slanting down
    for (let i = 0; i < 6; i++) {
      px(ctx, 220 + i * 46, 96, 6, 110, 'rgba(212,255,94,0.05)');
      px(ctx, 240 + i * 46, 132, 4, 90, 'rgba(212,255,94,0.04)');
    }
    // Cloud banks
    const cloud = (cx: number, cy: number, w: number, c: string) => {
      ell(ctx, cx, cy, w / 2, 8, c);
      ell(ctx, cx - w * 0.18, cy - 5, w * 0.28, 7, c);
      ell(ctx, cx + w * 0.2, cy - 3, w * 0.24, 6, c);
    };
    cloud(70, 92, 96, '#143c3a');
    cloud(240, 70, 120, '#123436');
    cloud(416, 100, 88, '#164240');
    cloud(150, 150, 150, '#1d5344');
    cloud(360, 176, 170, '#1f5a46');
    px(ctx, 0, 214, 480, 10, 'rgba(168,255,62,0.12)');
    px(ctx, 0, 240, 480, 30, '#1f5a40');
  });

  // Swamp night sky
  makeTexture(scene, 'bg-sky-swamp', 480, 270, (ctx) => {
    const bands = ['#070912', '#101126', '#1a1736', '#282045', '#37304b', '#4b5748'];
    bands.forEach((c, i) => px(ctx, 0, i * 40, 480, 42, c));
    // Stars
    [[18, 18], [70, 34], [132, 12], [190, 28], [262, 14], [322, 32], [390, 16], [456, 30]].forEach(
      ([sx, sy]) => px(ctx, sx, sy, 2, 2, PAL.sporePale),
    );
    // Pale sick moon with craters
    const mx = 126;
    const my = 74;
    for (let dy = -26; dy <= 26; dy += 2) {
      const half = Math.floor(Math.sqrt(26 * 26 - dy * dy));
      px(ctx, mx - half, my + dy, half * 2, 2, dy < 0 ? PAL.vbWhite : PAL.sporePale);
    }
    px(ctx, mx - 10, my - 8, 8, 5, PAL.sporeBright);
    px(ctx, mx + 4, my + 2, 6, 4, PAL.sporeBright);
    px(ctx, mx - 4, my + 10, 5, 3, PAL.sporeBright);
    ell(ctx, mx, my, 34, 34, 'rgba(240,184,255,0.10)');
    // Purple fog banks
    ell(ctx, 90, 128, 90, 10, '#2c2648');
    ell(ctx, 300, 114, 110, 9, '#30284e');
    ell(ctx, 430, 136, 70, 8, '#2a2444');
    ell(ctx, 180, 170, 160, 14, '#33405a');
    ell(ctx, 400, 196, 150, 16, '#364a52');
    // Distant lightning glow
    px(ctx, 380, 40, 2, 30, PAL.sporePale);
    px(ctx, 372, 62, 10, 2, PAL.sporePale);
    px(ctx, 376, 64, 2, 12, PAL.sporePale);
    px(ctx, 0, 226, 480, 44, '#19261f');
    px(ctx, 0, 226, 480, 4, 'rgba(168,255,62,0.10)');
  });

  // Factory furnace sky
  makeTexture(scene, 'bg-sky-factory', 480, 270, (ctx) => {
    const bands = ['#0b0807', '#170e0b', '#26140f', '#381d12', '#552914', '#7d3a16', '#b85a1c'];
    bands.forEach((c, i) => px(ctx, 0, i * 34, 480, 36, c));
    // Smoke plumes
    ell(ctx, 80, 60, 60, 12, '#1a100d');
    ell(ctx, 260, 44, 80, 12, '#1c120e');
    ell(ctx, 420, 70, 64, 10, '#19100d');
    ell(ctx, 180, 104, 120, 10, '#31170f');
    ell(ctx, 380, 120, 100, 9, '#34180f');
    // Furnace glow on horizon
    ell(ctx, 240, 220, 200, 26, 'rgba(255,106,26,0.22)');
    px(ctx, 0, 204, 480, 8, 'rgba(255,210,59,0.18)');
    // Embers
    [[40, 70], [120, 112], [210, 88], [300, 130], [368, 60], [440, 118], [470, 84]].forEach(
      ([ex, ey], i) => px(ctx, ex, ey, 2, 2, i % 2 === 0 ? PAL.moltenBright : PAL.molten),
    );
    // Gantry silhouettes high in the smoke
    px(ctx, 120, 140, 140, 5, '#120b09');
    px(ctx, 150, 140, 4, 40, '#120b09');
    px(ctx, 230, 140, 4, 40, '#120b09');
    px(ctx, 352, 150, 90, 4, '#140c0a');
    px(ctx, 380, 150, 3, 30, '#140c0a');
    px(ctx, 0, 232, 480, 38, '#22120c');
  });

  // Lab sky (interior-feel deep teal tech)
  makeTexture(scene, 'bg-sky-lab', 480, 270, (ctx) => {
    const bands = ['#040b12', '#071620', '#0b222d', '#0f2f3c', '#133d4b', '#194c5a'];
    bands.forEach((c, i) => px(ctx, 0, i * 40, 480, 42, c));
    // Faint tech grid
    for (let gx = 0; gx < 480; gx += 40) px(ctx, gx, 0, 1, 270, 'rgba(44,224,255,0.05)');
    for (let gy = 0; gy < 270; gy += 30) px(ctx, 0, gy, 480, 1, 'rgba(44,224,255,0.05)');
    // Ceiling light strips
    for (let lx = 24; lx < 480; lx += 96) {
      px(ctx, lx, 18, 56, 4, '#155866');
      px(ctx, lx + 4, 20, 48, 2, PAL.vbTeal);
    }
    // Central cyan reactor glow behind everything
    ell(ctx, 240, 190, 150, 60, 'rgba(44,224,255,0.07)');
    ell(ctx, 240, 200, 90, 34, 'rgba(95,245,224,0.09)');
    // Red alarm glows at corners
    ell(ctx, 40, 60, 26, 14, 'rgba(255,42,60,0.12)');
    ell(ctx, 440, 60, 26, 14, 'rgba(255,42,60,0.12)');
    // Scanline bands
    for (let sy = 0; sy < 270; sy += 6) px(ctx, 0, sy, 480, 1, 'rgba(0,0,0,0.10)');
    px(ctx, 0, 236, 480, 34, '#0a1c26');
  });

  // Mutagen reactor sky
  makeTexture(scene, 'bg-sky-reactor', 480, 270, (ctx) => {
    const bands = ['#05040c', '#0f0a1e', '#191033', '#241842', '#1d2f38', '#1f4a3a'];
    bands.forEach((c, i) => px(ctx, 0, i * 40, 480, 42, c));
    // Core of green plasma low on horizon
    ell(ctx, 240, 214, 170, 42, 'rgba(168,255,62,0.12)');
    ell(ctx, 240, 214, 100, 26, 'rgba(168,255,62,0.18)');
    ell(ctx, 240, 214, 50, 14, 'rgba(212,255,94,0.28)');
    // Energy arcs
    px(ctx, 120, 176, 24, 2, PAL.toxMid);
    px(ctx, 142, 168, 2, 10, PAL.toxMid);
    px(ctx, 144, 168, 18, 2, PAL.toxic);
    px(ctx, 340, 180, 20, 2, PAL.toxMid);
    px(ctx, 336, 172, 2, 10, PAL.toxMid);
    px(ctx, 310, 162, 28, 2, PAL.toxic);
    // Lightning bolts
    const bolt = (bx: number, by: number, len: number, c: string) => {
      let x = bx;
      let y = by;
      for (let i = 0; i < len; i += 6) {
        px(ctx, x, y, 2, 7, c);
        x += i % 12 === 0 ? 3 : -3;
        y += 6;
      }
    };
    bolt(80, 20, 54, PAL.sporePale);
    bolt(394, 34, 48, PAL.toxBright);
    // Purple toxic haze
    ell(ctx, 140, 120, 100, 12, 'rgba(123,47,191,0.16)');
    ell(ctx, 360, 132, 110, 12, 'rgba(123,47,191,0.14)');
    px(ctx, 0, 232, 480, 38, '#152a22');
  });

  // Hydra final arena storm sky
  makeTexture(scene, 'bg-sky-hydra', 480, 270, (ctx) => {
    const bands = ['#090614', '#15102a', '#22193e', '#272a48', '#1f3d3e', '#285a42'];
    bands.forEach((c, i) => px(ctx, 0, i * 40, 480, 42, c));
    // Swirling storm vortex glow upper-right
    ell(ctx, 380, 96, 120, 44, 'rgba(123,47,191,0.14)');
    ell(ctx, 380, 96, 74, 26, 'rgba(123,47,191,0.20)');
    ell(ctx, 380, 96, 36, 14, 'rgba(192,103,245,0.24)');
    // Green mutagen lightning
    const bolt = (bx: number, by: number, len: number, c: string) => {
      let x = bx;
      let y = by;
      for (let i = 0; i < len; i += 6) {
        px(ctx, x, y, 2, 7, c);
        x += i % 12 === 0 ? 4 : -4;
        y += 6;
      }
    };
    bolt(70, 16, 60, PAL.toxBright);
    bolt(180, 40, 42, PAL.sporePale);
    bolt(300, 12, 54, PAL.toxBright);
    bolt(450, 30, 36, PAL.sporePale);
    // Storm cloud banks
    ell(ctx, 60, 84, 74, 12, '#251c40');
    ell(ctx, 210, 66, 96, 12, '#2a2048');
    ell(ctx, 440, 80, 70, 10, '#241a3c');
    ell(ctx, 150, 132, 140, 12, '#243e48');
    ell(ctx, 380, 150, 130, 12, '#1f4648');
    // Spore motes
    [[30, 120], [96, 150], [160, 108], [250, 140], [330, 110], [420, 160], [462, 132]].forEach(
      ([sx, sy], i) => px(ctx, sx, sy, 2, 2, i % 2 === 0 ? PAL.toxMid : PAL.sporeBright),
    );
    px(ctx, 0, 226, 480, 44, '#12261e');
    px(ctx, 0, 226, 480, 4, 'rgba(168,255,62,0.12)');
  });

  // =================================================================
  // 5. FAR LAYERS (480x270, tileable, silhouettes)
  // =================================================================

  // Distant jungle canopy & giant beanstalks
  makeTexture(scene, 'bg-far-jungle', 480, 270, (ctx) => {
    // Far haze canopy mounds
    ell(ctx, 54, 196, 48, 30, '#0d2b30');
    ell(ctx, 150, 188, 70, 34, '#0d2b30');
    ell(ctx, 250, 196, 66, 28, '#0d2b30');
    ell(ctx, 350, 186, 74, 34, '#0d2b30');
    ell(ctx, 430, 196, 44, 28, '#0d2b30');
    // Giant beanstalks / palms
    const stalk = (x: number, top: number, lean: number) => {
      px(ctx, x, top, 4, 230 - top, '#0a2226');
      px(ctx, x + 1, top, 2, 230 - top, '#103034');
      // crown fronds
      ell(ctx, x + 2 - lean, top - 2, 22, 6, '#0e3032');
      ell(ctx, x + 2 + lean, top + 2, 20, 5, '#0c2a2e');
      ell(ctx, x + 2, top - 8, 12, 7, '#123a3a');
      px(ctx, x - 10 - lean, top + 4, 12, 3, '#0c2a2e');
      px(ctx, x + 4 + lean, top + 4, 12, 3, '#0c2a2e');
    };
    stalk(36, 96, 6);
    stalk(122, 70, -8);
    stalk(214, 104, 5);
    stalk(302, 64, -6);
    stalk(392, 92, 7);
    stalk(446, 112, -4);
    // Closer canopy band
    ell(ctx, 80, 214, 60, 22, '#103336');
    ell(ctx, 200, 218, 70, 20, '#103336');
    ell(ctx, 330, 212, 66, 24, '#103336');
    ell(ctx, 430, 218, 44, 20, '#103336');
    // Mist
    px(ctx, 0, 210, 480, 6, 'rgba(127,214,107,0.10)');
    px(ctx, 0, 226, 480, 6, 'rgba(127,214,107,0.07)');
    px(ctx, 0, 232, 480, 38, '#0b2426');
  });

  // Distant swamp — gnarled dead trees and bog mist
  makeTexture(scene, 'bg-far-swamp', 480, 270, (ctx) => {
    // Low fog hills
    ell(ctx, 78, 206, 68, 22, '#161c30');
    ell(ctx, 210, 200, 90, 26, '#161c30');
    ell(ctx, 360, 206, 86, 22, '#161c30');
    // Dead trees
    const deadTree = (x: number, top: number, flip: number, col: string) => {
      px(ctx, x, top, 5, 230 - top, col);
      px(ctx, x + 5, top + 26, 18 * flip, 3, col);
      px(ctx, x + 16 * flip - 2, top + 16, 3, 14, col);
      px(ctx, x - 14 * flip, top + 44, 18 * flip, 3, col);
      px(ctx, x - 10 * flip, top + 34, 3, 12, col);
      // drooping branches
      px(ctx, x + 18 * flip, top + 14, 3, 18, col);
      px(ctx, x - 14 * flip, top + 30, 3, 16, col);
    };
    deadTree(44, 108, 1, '#1b1f34');
    deadTree(140, 92, -1, '#181c30');
    deadTree(236, 118, 1, '#1b1f34');
    deadTree(332, 88, -1, '#181c30');
    deadTree(430, 112, 1, '#1b1f34');
    // Hanging moss blobs
    px(ctx, 60, 132, 3, 16, '#242942');
    px(ctx, 152, 120, 3, 14, '#20243c');
    px(ctx, 250, 142, 3, 18, '#242942');
    px(ctx, 446, 136, 3, 16, '#20243c');
    // Murky water line & fog
    px(ctx, 0, 214, 480, 4, 'rgba(168,255,62,0.12)');
    ell(ctx, 110, 216, 90, 8, 'rgba(192,103,245,0.10)');
    ell(ctx, 340, 220, 110, 9, 'rgba(168,255,62,0.10)');
    px(ctx, 0, 224, 480, 46, '#151c26');
    px(ctx, 0, 232, 480, 3, 'rgba(192,103,245,0.12)');
  });

  // Factory skyline — stacks, drums, furnace lit windows
  makeTexture(scene, 'bg-far-factory', 480, 270, (ctx) => {
    const body = '#241610';
    const bodyLit = '#2f1c14';
    // Buildings
    px(ctx, 8, 150, 66, 82, body);
    px(ctx, 82, 128, 54, 104, bodyLit);
    px(ctx, 150, 162, 70, 70, body);
    px(ctx, 236, 118, 60, 114, bodyLit);
    px(ctx, 310, 148, 74, 84, body);
    px(ctx, 398, 132, 62, 100, bodyLit);
    // Sawtooth roofs
    for (let i = 0; i < 4; i++) {
      px(ctx, 12 + i * 15, 142, 13, 10, body);
      px(ctx, 12 + i * 15, 142, 13, 2, '#3a2218');
    }
    // Smokestacks
    const stack = (x: number, top: number, w: number) => {
      px(ctx, x, top, w, 236 - top, body);
      px(ctx, x - 2, top, w + 4, 5, '#33201a');
      px(ctx, x - 2, top + 12, w + 4, 3, '#33201a');
      // smoke
      ell(ctx, x + w / 2 + 4, top - 10, 14, 6, 'rgba(60,40,34,0.55)');
      ell(ctx, x + w / 2 + 12, top - 22, 18, 7, 'rgba(60,40,34,0.40)');
      ell(ctx, x + w / 2 + 6, top - 34, 22, 8, 'rgba(60,40,34,0.28)');
    };
    stack(28, 86, 12);
    stack(106, 62, 14);
    stack(262, 44, 16);
    stack(342, 80, 12);
    stack(422, 66, 14);
    // Hot furnace windows
    const windows = [
      [16, 168], [32, 168], [48, 168], [20, 188], [40, 188],
      [92, 144], [112, 144], [100, 166], [120, 166],
      [162, 178], [182, 178], [200, 178], [170, 198],
      [246, 136], [268, 136], [256, 160], [280, 160],
      [322, 164], [342, 164], [360, 164], [330, 186],
      [410, 148], [432, 148], [446, 148], [420, 172],
    ];
    windows.forEach(([wx, wy], i) => {
      px(ctx, wx - 1, wy - 1, 11, 11, '#160d0a');
      px(ctx, wx, wy, 9, 9, i % 4 === 0 ? PAL.moltenBright : i % 3 === 0 ? PAL.gold : PAL.molten);
    });
    // Base glow + pipes
    px(ctx, 0, 222, 480, 8, 'rgba(255,106,26,0.18)');
    px(ctx, 0, 230, 480, 40, '#1b100c');
    px(ctx, 70, 200, 90, 4, '#120b09');
    px(ctx, 300, 206, 120, 4, '#120b09');
  });

  // Lab corporate complex — teal lit towers, domes, antennae
  makeTexture(scene, 'bg-far-lab', 480, 270, (ctx) => {
    const body = '#0a1a24';
    const bodyLit = '#0d2430';
    // Towers
    px(ctx, 14, 128, 54, 106, body);
    px(ctx, 74, 96, 44, 138, bodyLit);
    px(ctx, 126, 146, 58, 88, body);
    px(ctx, 196, 78, 52, 156, bodyLit);
    px(ctx, 256, 132, 64, 102, body);
    px(ctx, 330, 104, 48, 130, bodyLit);
    px(ctx, 388, 142, 76, 92, body);
    // Rooftop details / antennae
    px(ctx, 92, 74, 3, 24, bodyLit);
    px(ctx, 90, 70, 7, 3, PAL.vbTealDark);
    px(ctx, 216, 54, 3, 26, bodyLit);
    px(ctx, 214, 50, 7, 3, PAL.vbTealDark);
    px(ctx, 350, 82, 3, 24, bodyLit);
    px(ctx, 348, 78, 7, 3, PAL.vbTealDark);
    // Dome
    ell(ctx, 280, 134, 34, 22, body);
    ell(ctx, 280, 134, 24, 14, '#123542');
    // Lit windows (teal / cyan)
    for (let i = 0; i < 5; i++) px(ctx, 20, 142 + i * 16, 8, 7, '#124858');
    for (let i = 0; i < 7; i++) px(ctx, 82, 112 + i * 16, 6, 7, i === 3 ? PAL.vbTealBright : '#0e5a66');
    for (let i = 0; i < 5; i++) px(ctx, 134, 156 + i * 15, 8, 6, '#0f4654');
    for (let i = 0; i < 9; i++) px(ctx, 206, 94 + i * 15, 8, 6, i === 2 || i === 6 ? PAL.vbTealBright : '#0e5a66');
    for (let i = 0; i < 6; i++) px(ctx, 266, 146 + i * 14, 8, 6, '#124858');
    for (let i = 0; i < 8; i++) px(ctx, 340, 120 + i * 14, 6, 6, i === 4 ? PAL.vbTealBright : '#0e5a66');
    for (let i = 0; i < 5; i++) px(ctx, 402, 154 + i * 14, 8, 6, '#0f4654');
    // Connecting sky-bridges
    px(ctx, 64, 160, 14, 4, '#123542');
    px(ctx, 184, 170, 14, 4, '#123542');
    px(ctx, 314, 162, 18, 4, '#123542');
    // Teal haze base
    px(ctx, 0, 224, 480, 8, 'rgba(44,224,255,0.10)');
    px(ctx, 0, 232, 480, 38, '#081720');
  });

  // =================================================================
  // 6. MID LAYERS (480x270, tileable, closer detail)
  // =================================================================

  // Jungle mid — big trunks, giant leaves, vines
  makeTexture(scene, 'bg-mid-jungle', 480, 270, (ctx) => {
    const trunkCol = '#123832';
    const trunkHi = '#1d5448';
    const leafCol = '#1c5246';
    const leafHi = '#2f7a5c';
    const tree = (x: number, ground: number, h: number) => {
      // trunk
      px(ctx, x, ground - h, 12, h, PAL.ink);
      px(ctx, x + 1, ground - h, 10, h, trunkCol);
      px(ctx, x + 2, ground - h, 3, h, trunkHi);
      // roots
      px(ctx, x - 6, ground - 8, 10, 8, trunkCol);
      px(ctx, x + 8, ground - 8, 10, 8, trunkCol);
      px(ctx, x - 8, ground - 4, 6, 4, '#0d2a28');
      px(ctx, x + 12, ground - 4, 6, 4, '#0d2a28');
      // canopy blobs
      ell(ctx, x + 6, ground - h - 12, 34, 16, leafCol);
      ell(ctx, x - 10, ground - h - 2, 24, 12, leafCol);
      ell(ctx, x + 22, ground - h + 2, 22, 12, leafCol);
      ell(ctx, x + 4, ground - h - 16, 22, 9, leafHi);
      ell(ctx, x - 8, ground - h - 4, 14, 6, leafHi);
      // hanging vines
      px(ctx, x - 18, ground - h + 8, 2, 26, '#0f302c');
      px(ctx, x + 26, ground - h + 10, 2, 34, '#0f302c');
      px(ctx, x + 10, ground - h + 6, 2, 20, '#0f302c');
    };
    tree(46, 236, 96);
    tree(170, 236, 120);
    tree(304, 236, 90);
    tree(420, 236, 112);

    // Giant coffee plant leaves in foreground of the layer
    const bigLeaf = (lx: number, ly: number, w: number, h: number, dir: number) => {
      ell(ctx, lx, ly, w / 2, h / 2, leafCol);
      px(ctx, lx - w / 2 + 4, ly - 2, w - 8, 2, leafHi);
      px(ctx, lx, ly - h / 2, 2, h, '#0f302c');
      px(ctx, lx - 2, ly - h / 2 - 4, 4, 6, '#0f302c');
      if (dir > 0) px(ctx, lx + w / 2 - 2, ly - 1, 6, 2, leafCol);
      else px(ctx, lx - w / 2 - 4, ly - 1, 6, 2, leafCol);
    };
    bigLeaf(108, 208, 54, 18, 1);
    bigLeaf(244, 214, 48, 16, -1);
    bigLeaf(370, 204, 56, 18, 1);
    bigLeaf(26, 216, 40, 14, -1);
    bigLeaf(454, 214, 40, 14, -1);
    // Ground mist band
    px(ctx, 0, 222, 480, 6, 'rgba(127,214,107,0.10)');
    px(ctx, 0, 232, 480, 38, '#0d2a26');
  });

  // Swamp mid — gnarled trees, glowing mushrooms, reeds
  makeTexture(scene, 'bg-mid-swamp', 480, 270, (ctx) => {
    const bark = '#1a1c30';
    const barkHi = '#282c46';
    const tree = (x: number) => {
      px(ctx, x, 96, 14, 140, PAL.ink);
      px(ctx, x + 1, 96, 12, 140, bark);
      px(ctx, x + 2, 96, 4, 140, barkHi);
      // twisted branches
      px(ctx, x + 10, 112, 34, 5, bark);
      px(ctx, x + 40, 112, 5, 26, bark);
      px(ctx, x + 38, 136, 14, 4, bark);
      px(ctx, x - 22, 140, 26, 5, bark);
      px(ctx, x - 24, 140, 5, 20, bark);
      px(ctx, x - 30, 158, 12, 4, bark);
      px(ctx, x - 10, 82, 26, 5, bark);
      px(ctx, x - 12, 82, 4, 16, bark);
      // hanging moss
      px(ctx, x + 30, 118, 3, 26, '#2a2e44');
      px(ctx, x - 20, 146, 3, 22, '#272b40');
      px(ctx, x + 6, 86, 3, 18, '#2a2e44');
    };
    tree(62);
    tree(214);
    tree(366);
    // Stumps / roots
    px(ctx, 130, 200, 30, 14, bark);
    px(ctx, 126, 194, 10, 22, bark);
    px(ctx, 300, 206, 36, 10, bark);
    px(ctx, 432, 198, 26, 16, bark);
    // Glowing mushrooms clusters
    const shroom = (mx: number, my: number, s: number) => {
      const c = s > 1 ? PAL.spore : PAL.sporeDark;
      const glow = s > 1 ? PAL.sporeBright : PAL.spore;
      px(ctx, mx, my, 2, 6 * s, '#3a4a52');
      ell(ctx, mx + 1, my - 2, 5 * s, 3 * s, c);
      ell(ctx, mx + 1, my - 3, 3 * s, 2 * s, glow);
      if (s > 1) px(ctx, mx, my - 3, 2, 2, PAL.sporeGlow);
    };
    shroom(96, 214, 1);
    shroom(150, 208, 2);
    shroom(280, 214, 1);
    shroom(328, 206, 2);
    shroom(404, 216, 1);
    // Reeds at the water line
    for (let rx = 16; rx < 470; rx += 26) {
      if (rx % 52 === 0) continue;
      px(ctx, rx, 214, 2, 14, '#243a2e');
      px(ctx, rx + 6, 218, 2, 10, '#1e3228');
    }
    // Mist & bog glow
    ell(ctx, 120, 204, 90, 10, 'rgba(192,103,245,0.10)');
    ell(ctx, 360, 210, 100, 10, 'rgba(168,255,62,0.10)');
    px(ctx, 0, 222, 480, 5, 'rgba(168,255,62,0.10)');
    px(ctx, 0, 230, 480, 40, '#151a24');
  });

  // Factory mid — roasting drums, pipes, tanks, furnace grates
  makeTexture(scene, 'bg-mid-factory', 480, 270, (ctx) => {
    const steel = '#2a1c18';
    const steelHi = '#402a20';
    const dark = '#170f0d';
    // Big horizontal roaster drum
    px(ctx, 40, 150, 130, 56, PAL.ink);
    px(ctx, 42, 152, 126, 52, steel);
    px(ctx, 42, 156, 126, 6, steelHi);
    px(ctx, 42, 192, 126, 12, dark);
    px(ctx, 36, 164, 10, 28, '#3a2620');
    px(ctx, 164, 164, 10, 28, '#3a2620');
    // Drum bands & molten window
    px(ctx, 74, 152, 6, 52, '#3a2620');
    px(ctx, 130, 152, 6, 52, '#3a2620');
    px(ctx, 92, 170, 30, 16, PAL.ink);
    px(ctx, 95, 173, 24, 10, PAL.molten);
    px(ctx, 99, 175, 16, 4, PAL.moltenBright);
    // Support legs
    px(ctx, 60, 206, 10, 26, dark);
    px(ctx, 146, 206, 10, 26, dark);
    // Second smaller drum / tank
    px(ctx, 330, 136, 96, 70, PAL.ink);
    px(ctx, 332, 138, 92, 66, steel);
    px(ctx, 332, 142, 92, 6, steelHi);
    px(ctx, 332, 190, 92, 14, dark);
    px(ctx, 370, 138, 4, 66, '#3a2620');
    px(ctx, 356, 156, 8, 22, PAL.ink);
    px(ctx, 357, 158, 6, 18, PAL.hazardY);
    px(ctx, 358, 162, 4, 4, PAL.hazardInk);
    px(ctx, 358, 169, 4, 4, PAL.hazardInk);
    px(ctx, 346, 206, 10, 22, dark);
    px(ctx, 400, 206, 10, 22, dark);
    // Pipes along the wall
    px(ctx, 0, 106, 480, 12, PAL.ink);
    px(ctx, 0, 108, 480, 8, steel);
    px(ctx, 0, 109, 480, 2, steelHi);
    for (let fx = 16; fx < 480; fx += 56) px(ctx, fx, 104, 8, 16, '#3a2620');
    px(ctx, 200, 118, 8, 40, steel);
    px(ctx, 202, 118, 2, 40, steelHi);
    // Vertical pipes
    px(ctx, 296, 130, 10, 100, PAL.ink);
    px(ctx, 297, 130, 8, 100, steel);
    px(ctx, 298, 130, 2, 100, steelHi);
    px(ctx, 250, 156, 12, 84, PAL.ink);
    px(ctx, 251, 156, 10, 84, steel);
    px(ctx, 252, 156, 2, 84, steelHi);
    // Round valve wheel
    ell(ctx, 256, 160, 11, 11, PAL.ink);
    ell(ctx, 256, 160, 9, 9, PAL.redDark);
    ell(ctx, 256, 160, 7, 7, '#5a1018');
    px(ctx, 247, 159, 18, 2, PAL.red);
    px(ctx, 255, 151, 2, 18, PAL.red);
    px(ctx, 254, 158, 4, 4, PAL.gold);
    // Furnace grate low
    px(ctx, 200, 214, 62, 22, PAL.ink);
    px(ctx, 202, 216, 58, 18, '#3a2620');
    for (let i = 0; i < 5; i++) px(ctx, 206 + i * 11, 218, 6, 10, i % 2 === 0 ? PAL.molten : PAL.moltenDark);
    px(ctx, 0, 236, 480, 34, '#1a100c');
    px(ctx, 0, 232, 480, 4, 'rgba(255,106,26,0.16)');
    // Hazard stripes on base beam (24px period divides 480 -> seamless)
    px(ctx, 0, 242, 480, 8, '#2b1b15');
    for (let i = 0; i < 20; i++) px(ctx, i * 24, 242, 12, 8, i % 2 === 0 ? PAL.hazardY : PAL.hazardInk);
    px(ctx, 0, 250, 480, 20, '#1a100c');
  });

  // Lab mid — tanks, consoles, wall panels, conduits
  makeTexture(scene, 'bg-mid-lab', 480, 270, (ctx) => {
    const wall = '#112836';
    const panel = '#183848';
    const edge = '#215062';
    // Wall panel grid
    for (let i = 0; i < 6; i++) {
      px(ctx, i * 80, 92, 76, 144, wall);
      px(ctx, i * 80 + 1, 93, 74, 2, edge);
      px(ctx, i * 80 + 1, 93, 2, 142, edge);
      px(ctx, i * 80 + 28, 122, 22, 40, panel);
      px(ctx, i * 80 + 32, 126, 14, 6, PAL.vbTealDark);
      px(ctx, i * 80 + 32, 136, 14, 3, '#1c5a66');
    }
    // Specimen tanks (glowing) — three along the wall
    const tank = (tx: number, ty: number, h: number, liquid: string, liquidHi: string, glow: string) => {
      px(ctx, tx - 2, ty - 8, 38, 10, PAL.ink);
      px(ctx, tx - 1, ty - 7, 36, 8, '#2a4a58');
      px(ctx, tx - 1, ty - 5, 36, 2, '#3f7f8c');
      px(ctx, tx - 2, ty, 38, h + 10, PAL.ink);
      px(ctx, tx, ty + 2, 34, h, liquid);
      px(ctx, tx + 2, ty + 2, 30, 4, liquidHi);
      px(ctx, tx + 4, ty + 8, 4, h - 14, 'rgba(255,255,255,0.20)');
      // specimen silhouette floating inside
      ell(ctx, tx + 17, ty + h * 0.55, 8, 12, glow);
      px(ctx, tx + 13, ty + h * 0.42, 3, 3, glow);
      px(ctx, tx + 19, ty + h * 0.46, 3, 3, glow);
      ell(ctx, tx + 12, ty + h * 0.3, 4, 4, 'rgba(255,255,255,0.25)');
      ell(ctx, tx + 22, ty + h * 0.2, 3, 3, 'rgba(255,255,255,0.25)');
      // base
      px(ctx, tx - 2, ty + h + 10, 38, 10, PAL.ink);
      px(ctx, tx - 1, ty + h + 11, 36, 8, '#2a4a58');
      px(ctx, tx + 8, ty + h + 13, 18, 3, PAL.hazardY);
    };
    tank(58, 150, 58, PAL.toxDark, PAL.toxMid, PAL.sporeBright);
    tank(226, 142, 66, PAL.toxDark, PAL.toxMid, PAL.leafBright);
    tank(392, 150, 58, PAL.vbTealDark, PAL.vbTeal, PAL.labCyan);
    // Consoles between tanks
    const consoleAt = (cx: number, alarm: boolean) => {
      px(ctx, cx, 196, 46, 40, PAL.ink);
      px(ctx, cx + 1, 197, 44, 38, '#1c3c4c');
      px(ctx, cx + 4, 200, 22, 14, '#08303a');
      px(ctx, cx + 6, 202, 18, 2, PAL.vbTealBright);
      px(ctx, cx + 6, 206, 12, 2, PAL.vbTeal);
      px(ctx, cx + 6, 210, 8, 2, PAL.labCyan);
      px(ctx, cx + 30, 202, 8, 8, PAL.ink);
      px(ctx, cx + 31, 203, 6, 2, PAL.hazardY);
      px(ctx, cx + 31, 206, 6, 2, alarm ? PAL.labRed : PAL.hazardY);
      px(ctx, cx + 6, 222, 30, 4, '#0f2834');
    };
    consoleAt(136, true);
    consoleAt(310, false);
    // Cables sagging along the top
    const cable = (x1: number, y1: number, x2: number, y2: number, sag: number, c: string) => {
      for (let t = 0; t <= 1; t += 0.02) {
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;
        px(ctx, x, y, 2, 2, c);
      }
    };
    cable(10, 128, 200, 128, 14, '#0c2028');
    cable(210, 128, 470, 128, 16, '#0c2028');
    cable(120, 134, 330, 134, 10, '#164a58');
    // Hazard floor beam (24px period divides 480 -> seamless)
    px(ctx, 0, 240, 480, 8, '#1c3644');
    for (let i = 0; i < 20; i++) px(ctx, i * 24, 240, 12, 8, i % 2 === 0 ? PAL.hazardY : PAL.hazardInk);
    px(ctx, 0, 248, 480, 22, '#0a1a24');
  });

  // =================================================================
  // 7. FOREGROUND LAYERS (480x270, mostly transparent!)
  // Only top ~40px and bottom ~30px dark silhouettes.
  // =================================================================

  // Jungle fg: hanging vines/leaves on top, fern silhouettes on bottom
  makeTexture(scene, 'fg-jungle', 480, 270, (ctx) => {
    const c = '#04100e';
    const c2 = '#071a16';
    // hanging vines from top
    const vine = (x: number, len: number) => {
      px(ctx, x, 0, 4, len, c);
      px(ctx, x + 1, 0, 2, len - 6, c2);
      // leaves along the vine
      for (let y = 10; y < len - 4; y += 14) {
        px(ctx, x - 8, y, 10, 4, c);
        px(ctx, x + 4, y + 4, 10, 4, c);
      }
      px(ctx, x - 4, len - 6, 12, 6, c);
    };
    vine(44, 36);
    vine(148, 28);
    vine(268, 40);
    vine(376, 30);
    vine(452, 36);
    // top-left / top-right leaf canopies
    ell(ctx, 26, 4, 26, 10, c);
    ell(ctx, 214, 2, 26, 9, c);
    ell(ctx, 326, 2, 30, 10, c);
    ell(ctx, 456, 4, 22, 10, c);
    // bottom ferns / broad leaves silhouette
    const fern = (x: number) => {
      px(ctx, x, 246, 4, 24, c);
      for (let i = 0; i < 4; i++) {
        px(ctx, x - 10 - i * 5, 246 + i * 4, 12, 3, c);
        px(ctx, x + 4, 248 + i * 4, 12 + i * 5, 3, c);
      }
      px(ctx, x - 2, 240, 8, 8, c);
    };
    fern(34);
    fern(118);
    fern(206);
    fern(298);
    fern(392);
    fern(448);
    ell(ctx, 70, 270, 44, 12, c);
    ell(ctx, 254, 272, 40, 11, c);
    ell(ctx, 350, 272, 36, 10, c);
    ell(ctx, 436, 270, 34, 12, c);
  });

  // Swamp fg: gnarled hanging moss / branches top, reeds bottom
  makeTexture(scene, 'fg-swamp', 480, 270, (ctx) => {
    const c = '#080611';
    const c2 = '#0e0c1c';
    // top branches
    px(ctx, 0, 0, 480, 6, c);
    const branch = (x: number, w: number) => {
      px(ctx, x, 4, w, 5, c);
      for (let y = 9; y < 34; y += 7) {
        px(ctx, x + 4, y, 2, 8, c);
        px(ctx, x + Math.floor(w / 2), y + 2, 2, 8, c);
        px(ctx, x + w - 6, y, 2, 7, c);
      }
    };
    branch(56, 46);
    branch(196, 38);
    branch(330, 44);
    branch(432, 34);
    ell(ctx, 24, 6, 30, 12, c);
    ell(ctx, 156, 4, 24, 9, c);
    ell(ctx, 286, 4, 26, 10, c);
    ell(ctx, 404, 6, 28, 11, c);
    ell(ctx, 470, 4, 22, 10, c);
    // bottom reeds & twisted roots
    const reed = (x: number, h: number) => {
      px(ctx, x, 270 - h, 3, h, c);
      px(ctx, x + 5, 270 - h + 6, 2, h - 6, c);
      px(ctx, x - 4, 270 - h + 10, 2, h - 10, c2);
    };
    reed(28, 26);
    reed(60, 20);
    reed(140, 28);
    reed(232, 22);
    reed(318, 28);
    reed(402, 24);
    reed(456, 20);
    ell(ctx, 90, 272, 44, 12, c);
    ell(ctx, 190, 273, 36, 10, c);
    ell(ctx, 366, 272, 42, 12, c);
    ell(ctx, 440, 272, 36, 11, c);
  });

  // Factory fg: hanging pipes/chains/cables top, railing/grate bottom
  makeTexture(scene, 'fg-factory', 480, 270, (ctx) => {
    const c = '#080504';
    const c2 = '#120b08';
    // top pipe run
    px(ctx, 0, 6, 480, 10, c);
    px(ctx, 0, 8, 480, 2, c2);
    for (let x = 40; x < 480; x += 80) {
      px(ctx, x, 2, 14, 18, c);
      px(ctx, x + 2, 4, 10, 4, c2);
    }
    // hanging chains / cables
    const chain = (x: number, len: number) => {
      for (let y = 14; y < len; y += 7) px(ctx, x + (y % 14 === 0 ? 1 : 0), y, 3, 7, c);
      px(ctx, x - 2, len, 7, 5, c);
    };
    chain(90, 38);
    chain(214, 32);
    chain(342, 40);
    chain(452, 30);
    // hanging vents
    px(ctx, 150, 14, 22, 22, c);
    px(ctx, 154, 20, 14, 8, c2);
    px(ctx, 408, 14, 20, 20, c);
    px(ctx, 412, 20, 12, 6, c2);
    // bottom railing silhouette
    px(ctx, 0, 252, 480, 5, c);
    px(ctx, 0, 262, 480, 8, c);
    for (let x = 12; x < 480; x += 36) {
      px(ctx, x, 244, 5, 26, c);
      px(ctx, x - 4, 244, 13, 4, c);
    }
    // low grating blocks
    ell(ctx, 130, 272, 36, 12, c);
    ell(ctx, 330, 272, 42, 12, c);
  });

  // Lab fg: hanging conduits/cables top, glass railing bottom
  makeTexture(scene, 'fg-lab', 480, 270, (ctx) => {
    const c = '#040a10';
    const c2 = '#0a1a24';
    // top conduit
    px(ctx, 0, 4, 480, 7, c);
    for (let x = 30; x < 465; x += 72) px(ctx, x, 0, 16, 14, c);
    // hanging cables with loops
    const cable = (x: number, len: number) => {
      px(ctx, x, 11, 3, len - 11, c);
      px(ctx, x - 4, len, 11, 4, c);
      px(ctx, x - 2, 15, 7, 3, c2);
    };
    cable(72, 36);
    cable(176, 28);
    cable(286, 38);
    cable(398, 30);
    cable(460, 24);
    // hanging light fixtures (dark silhouettes)
    px(ctx, 124, 11, 18, 24, c);
    px(ctx, 128, 20, 10, 10, c2);
    px(ctx, 340, 11, 16, 22, c);
    px(ctx, 344, 19, 8, 9, c2);
    // bottom railing / glass barrier
    px(ctx, 0, 248, 480, 4, c);
    px(ctx, 0, 264, 480, 6, c);
    for (let x = 10; x < 480; x += 40) {
      px(ctx, x, 252, 4, 18, c);
      px(ctx, x - 3, 250, 10, 3, c);
    }
    // low console bumps
    px(ctx, 118, 256, 40, 14, c);
    px(ctx, 300, 258, 52, 12, c);
    px(ctx, 424, 256, 34, 14, c);
  });

  // =================================================================
  // 8. PROPS (bottom-anchored)
  // =================================================================

  // Jungle palm / coffee-tree
  makeTexture(scene, 'prop-palm', 32, 64, (ctx) => {
    // trunk (curved, segmented)
    for (let i = 0; i < 42; i += 2) {
      const t = i / 42;
      const x = 15 - Math.round(Math.sin(t * 1.6) * 4);
      px(ctx, x - 1, 62 - i - 2, 8, 7, PAL.ink);
      px(ctx, x, 62 - i, 6, 4, i % 8 < 4 ? PAL.beanMid : PAL.bean);
      px(ctx, x, 62 - i, 2, 3, PAL.beanLight);
      if (i % 8 === 0) px(ctx, x + 4, 62 - i, 2, 3, PAL.beanDark);
    }
    // roots
    px(ctx, 6, 58, 8, 6, PAL.ink);
    px(ctx, 18, 58, 8, 6, PAL.ink);
    px(ctx, 7, 59, 6, 4, PAL.beanDark);
    px(ctx, 19, 59, 6, 4, PAL.beanDark);
    // crown fronds
    const frond = (dx: number, dy: number, w: number, h: number, c: string, hi: string) => {
      ell(ctx, 14 + dx, 22 + dy, w, h, PAL.ink);
      ell(ctx, 14 + dx, 22 + dy, w - 2, h - 1, c);
      px(ctx, 14 + dx - w + 6, 21 + dy, w, 2, hi);
      px(ctx, 14 + dx - 2, 20 + dy - h + 2, 4, h, hi);
    };
    frond(-9, 2, 10, 5, PAL.jungleMid, PAL.leafBright);
    frond(9, 2, 10, 5, PAL.jungleMid, PAL.leafBright);
    frond(-6, -7, 10, 5, PAL.leafDark, PAL.jungleLight);
    frond(7, -7, 10, 5, PAL.leafDark, PAL.jungleLight);
    frond(0, -12, 7, 6, PAL.jungleMid, PAL.leafBright);
    frond(-1, 8, 9, 4, PAL.leafDark, PAL.jungleLight);
    frond(1, 8, 9, 4, PAL.leafDark, PAL.jungleLight);
    // coffee cherries
    px(ctx, 10, 26, 3, 3, PAL.bloodBright);
    px(ctx, 16, 29, 3, 3, PAL.blood);
    px(ctx, 20, 25, 3, 3, PAL.bloodBright);
    px(ctx, 18, 31, 2, 2, PAL.bloodDark);
  });

  // Glowing toxic mushroom cluster
  makeTexture(scene, 'prop-mushroom', 24, 32, (ctx) => {
    // glow halo
    ell(ctx, 12, 20, 11, 9, 'rgba(192,103,245,0.16)');
    // base grass
    px(ctx, 3, 29, 18, 3, PAL.ink);
    px(ctx, 4, 29, 16, 2, PAL.leafDark);
    px(ctx, 6, 28, 2, 3, PAL.leafBright);
    px(ctx, 16, 28, 2, 3, PAL.jungleLight);
    // stems
    px(ctx, 10, 14, 4, 15, PAL.ink);
    px(ctx, 11, 15, 2, 14, PAL.vbMint);
    px(ctx, 4, 20, 3, 9, PAL.ink);
    px(ctx, 5, 21, 1, 8, PAL.vbMint);
    px(ctx, 17, 19, 3, 10, PAL.ink);
    px(ctx, 18, 20, 1, 9, PAL.vbMint);
    // caps
    const cap = (cx: number, by: number, w: number, h: number) => {
      for (let i = 0; i < h; i += 2) {
        const t = (h - i) / h;
        const half = Math.max(1, Math.round((w / 2) * Math.sqrt(Math.max(0, 1 - t * t))));
        px(ctx, cx - half - 1, by - h + i, half * 2 + 2, 2, PAL.ink);
      }
      for (let i = 2; i < h; i += 2) {
        const t = (h - i) / h;
        const half = Math.max(1, Math.round((w / 2 - 1) * Math.sqrt(Math.max(0, 1 - t * t))));
        px(ctx, cx - half, by - h + i, half * 2, 2, i < h * 0.5 ? PAL.sporeBright : PAL.spore);
      }
      px(ctx, cx - Math.round(w / 2 - 2), by - 2, w - 4, 2, PAL.sporeDark);
    };
    cap(12, 16, 20, 13);
    cap(5, 22, 11, 8);
    cap(18, 21, 11, 9);
    // glowing spots
    px(ctx, 8, 8, 3, 2, PAL.sporeGlow);
    px(ctx, 14, 10, 2, 2, PAL.sporeGlow);
    px(ctx, 16, 6, 2, 2, PAL.sporeGlow);
    px(ctx, 4, 18, 2, 2, PAL.sporeGlow);
    px(ctx, 18, 17, 2, 2, PAL.sporeGlow);
    // floating spores
    px(ctx, 3, 6, 1, 1, PAL.sporeGlow);
    px(ctx, 21, 3, 1, 1, PAL.sporeBright);
  });

  // Glowing specimen tank
  makeTexture(scene, 'prop-tank', 24, 48, (ctx) => {
    // base
    px(ctx, 2, 40, 20, 8, PAL.ink);
    px(ctx, 3, 41, 18, 6, PAL.gunMetal);
    px(ctx, 3, 41, 18, 2, PAL.gunLight);
    px(ctx, 5, 43, 6, 3, PAL.hazardY);
    px(ctx, 7, 44, 2, 1, PAL.hazardInk);
    px(ctx, 10, 44, 2, 1, PAL.hazardInk);
    // tank glass
    px(ctx, 3, 6, 18, 35, PAL.ink);
    px(ctx, 4, 7, 16, 33, PAL.vbTealDark);
    px(ctx, 5, 9, 14, 30, PAL.vbTeal);
    // glowing liquid
    px(ctx, 5, 16, 14, 23, PAL.toxDark);
    px(ctx, 5, 16, 14, 5, PAL.toxMid);
    px(ctx, 5, 16, 14, 2, PAL.toxBright);
    // specimen inside (mutant bean/tentacle blob)
    ell(ctx, 12, 28, 5, 7, PAL.sporeDark);
    px(ctx, 9, 23, 6, 6, PAL.sporeDark);
    px(ctx, 8, 26, 3, 3, PAL.sporeBright);
    px(ctx, 13, 26, 3, 3, PAL.sporeBright);
    px(ctx, 11, 30, 2, 6, PAL.spore);
    px(ctx, 7, 32, 4, 2, PAL.spore);
    px(ctx, 13, 34, 4, 2, PAL.spore);
    // bubbles
    px(ctx, 7, 12, 2, 2, PAL.acidBright);
    px(ctx, 15, 15, 2, 2, PAL.vbTealBright);
    px(ctx, 9, 20, 1, 1, PAL.white);
    px(ctx, 16, 36, 2, 2, PAL.toxBright);
    // glass highlights
    px(ctx, 5, 9, 2, 20, 'rgba(255,255,255,0.35)');
    px(ctx, 17, 12, 1, 10, 'rgba(255,255,255,0.22)');
    // top cap
    px(ctx, 2, 2, 20, 6, PAL.ink);
    px(ctx, 3, 3, 18, 4, PAL.gunMetal);
    px(ctx, 3, 3, 18, 1, PAL.gunLight);
    px(ctx, 10, 0, 4, 3, PAL.ink);
    px(ctx, 11, 0, 2, 2, PAL.gunLight);
    // warning stripe + glow halo
    px(ctx, 4, 12, 16, 2, 'rgba(168,255,62,0.25)');
  });

  // VitaBean corporate sign
  makeTexture(scene, 'prop-vitabean-sign', 48, 32, (ctx) => {
    // posts
    px(ctx, 9, 18, 4, 14, PAL.ink);
    px(ctx, 10, 18, 2, 14, PAL.gunMetal);
    px(ctx, 35, 18, 4, 14, PAL.ink);
    px(ctx, 36, 18, 2, 14, PAL.gunMetal);
    // board
    px(ctx, 2, 2, 44, 19, PAL.ink);
    px(ctx, 3, 3, 42, 17, PAL.vbWhite);
    px(ctx, 3, 3, 42, 3, PAL.vbTeal);
    px(ctx, 3, 17, 42, 3, PAL.vbMint);
    // hazard base strip
    for (let i = 0; i < 6; i++) {
      px(ctx, 4 + i * 7, 16, 4, 2, i % 2 === 0 ? PAL.hazardY : PAL.hazardInk);
    }
    // bean logo (green coffee bean with leaf)
    ell(ctx, 15, 11, 6, 4, PAL.vbTeal);
    ell(ctx, 15, 11, 5, 3, PAL.leafBright);
    px(ctx, 14, 8, 2, 6, PAL.jungleMid);
    px(ctx, 15, 9, 2, 4, PAL.jungleMid);
    // wordmark blocks (no real letters, corporate glyph bars)
    px(ctx, 24, 7, 16, 3, PAL.vbTealDark);
    px(ctx, 24, 11, 13, 2, PAL.vbNavy);
    px(ctx, 24, 14, 9, 2, PAL.vbTeal);
    // grime / blood splat
    px(ctx, 39, 12, 4, 3, PAL.blood);
    px(ctx, 40, 15, 2, 2, PAL.bloodDark);
  });

  // Industrial pipe with valve and toxic leak
  makeTexture(scene, 'prop-pipe', 16, 48, (ctx) => {
    // vertical pipe
    px(ctx, 4, 4, 8, 44, PAL.ink);
    px(ctx, 5, 5, 6, 42, PAL.gunMetal);
    px(ctx, 6, 5, 2, 42, PAL.gunLight);
    px(ctx, 9, 5, 2, 42, PAL.darkSlate);
    // flanges
    px(ctx, 2, 8, 12, 5, PAL.ink);
    px(ctx, 3, 9, 10, 3, PAL.midGray);
    px(ctx, 3, 9, 10, 1, PAL.lightGray);
    px(ctx, 2, 38, 12, 5, PAL.ink);
    px(ctx, 3, 39, 10, 3, PAL.midGray);
    px(ctx, 3, 39, 10, 1, PAL.lightGray);
    // valve wheel
    px(ctx, 1, 20, 14, 3, PAL.ink);
    px(ctx, 6, 15, 4, 12, PAL.ink);
    px(ctx, 2, 21, 12, 1, PAL.red);
    px(ctx, 7, 16, 2, 10, PAL.redDark);
    px(ctx, 7, 20, 4, 4, PAL.red);
    // bolts
    px(ctx, 4, 9, 1, 1, PAL.white);
    px(ctx, 11, 9, 1, 1, PAL.white);
    px(ctx, 4, 39, 1, 1, PAL.white);
    px(ctx, 11, 39, 1, 1, PAL.white);
    // toxic leak drip
    px(ctx, 10, 28, 3, 8, PAL.toxMid);
    px(ctx, 11, 30, 1, 5, PAL.toxBright);
    px(ctx, 9, 36, 4, 2, PAL.toxDark);
  });

  // Burlap coffee sack
  makeTexture(scene, 'prop-sack', 16, 16, (ctx) => {
    px(ctx, 1, 3, 14, 13, PAL.ink);
    px(ctx, 2, 4, 12, 11, PAL.beanLight);
    px(ctx, 2, 4, 12, 2, PAL.beanRoast);
    px(ctx, 2, 12, 12, 3, PAL.beanMid);
    // folded top
    px(ctx, 3, 1, 10, 4, PAL.ink);
    px(ctx, 4, 2, 8, 3, PAL.beanMid);
    px(ctx, 4, 2, 8, 1, PAL.beanLight);
    // stitching
    px(ctx, 4, 7, 8, 1, PAL.beanDark);
    px(ctx, 5, 6, 1, 3, PAL.beanDark);
    px(ctx, 10, 6, 1, 3, PAL.beanDark);
    // coffee bean emblem
    ell(ctx, 8, 10, 3, 2, PAL.beanDark);
    px(ctx, 8, 9, 1, 3, PAL.beanRoast);
    // corner wear
    px(ctx, 2, 13, 2, 2, PAL.beanDark);
    px(ctx, 12, 4, 2, 2, PAL.beanMid);
  });

  // Rotating hazard warning beacon
  makeTexture(scene, 'prop-warning-light', 12, 16, (ctx) => {
    // post
    px(ctx, 5, 9, 2, 7, PAL.ink);
    px(ctx, 5, 10, 1, 6, PAL.gunMetal);
    // striped base
    px(ctx, 2, 8, 8, 3, PAL.ink);
    px(ctx, 3, 9, 2, 2, PAL.hazardY);
    px(ctx, 7, 9, 2, 2, PAL.hazardY);
    // glowing beacon dome
    ell(ctx, 6, 12, 7, 6, 'rgba(255,42,60,0.22)');
    px(ctx, 2, 3, 8, 6, PAL.ink);
    px(ctx, 3, 3, 6, 5, PAL.red);
    px(ctx, 4, 3, 3, 3, PAL.moltenBright);
    px(ctx, 4, 4, 2, 2, PAL.white);
    px(ctx, 2, 2, 8, 2, PAL.gunMetal);
    px(ctx, 3, 2, 6, 1, PAL.gunLight);
    // light rays
    px(ctx, 0, 5, 2, 2, 'rgba(255,214,90,0.55)');
    px(ctx, 10, 5, 2, 2, 'rgba(255,214,90,0.55)');
    px(ctx, 5, 0, 2, 2, 'rgba(255,214,90,0.40)');
  });
}
