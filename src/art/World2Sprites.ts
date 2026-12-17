import Phaser from 'phaser';
import { PAL } from './palette';

// =====================================================================
// WORLD 2 SPRITES — VitaBean mutants, mini-bosses 6-10, Hydra boss,
// new weapon projectiles/pickups, portraits, map icon.
// Every texture key + frame layout is defined in docs/world2-spec.md §5.
// All enemy art faces LEFT by default (entities flipX when facing right).
// =====================================================================

type DrawFn = (ctx: CanvasRenderingContext2D, frame: number) => void;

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

function registerSheet(
  scene: Phaser.Scene,
  key: string,
  fw: number,
  fh: number,
  count: number,
  drawFrame: DrawFn,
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
    drawFrame(ctx, i);
    ctx.restore();
  }
  const tex = scene.textures.addCanvas(key, canvas);
  if (tex) {
    for (let i = 0; i < count; i++) tex.add(i, 0, i * fw, 0, fw, fh);
  }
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

function dome(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  w: number,
  h: number,
  fill: string,
  light: string,
  dark: string,
): void {
  // Ink outline dome
  for (let i = 0; i < h; i += 2) {
    const t = (h - i) / h;
    const half = Math.max(1, Math.round((w / 2) * Math.sqrt(Math.max(0, 1 - t * t))));
    px(ctx, cx - half - 1, bottomY - h + i, half * 2 + 2, 2, PAL.ink);
  }
  // Fill
  for (let i = 2; i < h - 2; i += 2) {
    const t = (h - i) / h;
    const half = Math.max(1, Math.round((w / 2 - 2) * Math.sqrt(Math.max(0, 1 - t * t))));
    px(ctx, cx - half, bottomY - h + i, half * 2, 2, i < h * 0.45 ? light : fill);
  }
  // Shaded underside
  px(ctx, cx - Math.round(w / 2 - 3), bottomY - 4, Math.max(2, w - 6), 2, dark);
}

function addAnim(
  scene: Phaser.Scene,
  key: string,
  sheet: string,
  end: number,
  frameRate: number,
  repeat = -1,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({
    key,
    frames: scene.anims.generateFrameNumbers(sheet, { start: 0, end }),
    frameRate,
    repeat,
  });
}

// =====================================================================
// ENEMY DRAWINGS
// =====================================================================

function drawSporeling(
  ctx: CanvasRenderingContext2D,
  o: {
    bob: number;
    legA: number;
    legB: number;
    squash: number;
    mouth: boolean;
    leap?: boolean;
    tilt?: number;
  },
): void {
  const b = o.bob;
  if (!o.leap) px(ctx, 8, 30, 15, 2, 'rgba(13,9,20,0.35)');
  // Skittering legs
  px(ctx, 9 + o.legA, 22 + b, 5, 8, PAL.ink);
  px(ctx, 10 + o.legA, 23 + b, 3, 6, PAL.jungleMid);
  px(ctx, 18 + o.legB, 22 + b, 5, 8, PAL.ink);
  px(ctx, 19 + o.legB, 23 + b, 3, 6, PAL.leafDark);
  // Hunched stalk body
  px(ctx, 10, 14 + b, 13, 10, PAL.ink);
  px(ctx, 11, 15 + b, 11, 8, PAL.toxDark);
  px(ctx, 12, 16 + b, 9, 5, PAL.zSkin);
  px(ctx, 13, 21 + b, 7, 2, PAL.toxDeep);
  // Arm / leaping claws
  if (o.leap) {
    px(ctx, 1, 11 + b, 10, 5, PAL.ink);
    px(ctx, 2, 12 + b, 7, 3, PAL.zSkin);
    px(ctx, 0, 10 + b, 3, 2, PAL.bone);
    px(ctx, 0, 14 + b, 3, 2, PAL.bone);
  } else {
    px(ctx, 4, 19 + b, 8, 4, PAL.ink);
    px(ctx, 5, 20 + b, 5, 2, PAL.zSkin);
    px(ctx, 2, 20 + b, 3, 2, PAL.bone);
    px(ctx, 3, 18 + b, 2, 2, PAL.bone);
  }
  // Face
  px(ctx, 10, 10 + b, 13, 7, PAL.ink);
  px(ctx, 11, 11 + b, 11, 5, PAL.zSkinDark);
  // Glowing eyes
  px(ctx, 11, 12 + b, 3, 2, PAL.toxBright);
  px(ctx, 17, 12 + b, 3, 2, PAL.toxBright);
  px(ctx, 12, 12 + b, 1, 1, PAL.white);
  px(ctx, 18, 12 + b, 1, 1, PAL.white);
  if (o.mouth) {
    px(ctx, 11, 14 + b, 7, 3, PAL.ink);
    px(ctx, 12, 15 + b, 5, 2, PAL.sporeBright);
    px(ctx, 13, 15 + b, 2, 1, PAL.toxBright);
  } else {
    px(ctx, 13, 14 + b, 5, 1, PAL.ink);
  }
  // Mushroom cap
  const capW = 28 + o.squash * 6;
  const capH = 12 - o.squash * 3;
  const capBottom = 11 + b;
  const tx = o.tilt ?? 0;
  dome(ctx, 16 + tx, capBottom, capW, capH, PAL.spore, PAL.sporeBright, PAL.sporeDark);
  // Gills shadow
  px(ctx, 16 + tx - Math.round(capW / 2) + 4, capBottom - 2, capW - 8, 1, PAL.sporeDark);
  // Glowing spots
  px(ctx, 9 + tx, capBottom - capH + 3, 3, 2, PAL.sporeGlow);
  px(ctx, 18 + tx, capBottom - capH + 4, 2, 2, PAL.sporeGlow);
  px(ctx, 22 + tx, capBottom - 4, 2, 2, PAL.sporeGlow);
  px(ctx, 12 + tx, capBottom - 5, 2, 1, PAL.sporeGlow);
}

function drawVinelasher(
  ctx: CanvasRenderingContext2D,
  o: { bob: number; arm: number; whip: 0 | 1 | 2 | 3 | 4 },
): void {
  const b = o.bob;
  // Root base
  px(ctx, 6, 28, 20, 4, PAL.ink);
  px(ctx, 8, 27, 16, 4, PAL.beanDark);
  px(ctx, 5, 25, 4, 6, PAL.ink);
  px(ctx, 6, 26, 3, 4, PAL.beanMid);
  px(ctx, 23, 25, 4, 6, PAL.ink);
  px(ctx, 23, 26, 3, 4, PAL.beanMid);
  px(ctx, 12, 26, 8, 3, PAL.beanDark);
  // Trunk body
  px(ctx, 11, 12 + b, 11, 16, PAL.ink);
  px(ctx, 12, 13 + b, 9, 14, PAL.bean);
  px(ctx, 14, 14 + b, 5, 10, PAL.beanMid);
  // Vine ribs
  px(ctx, 12, 17 + b, 9, 1, PAL.leafDark);
  px(ctx, 12, 21 + b, 9, 1, PAL.leafDark);
  // Leaves on body
  px(ctx, 19, 22 + b, 6, 4, PAL.ink);
  px(ctx, 20, 23 + b, 4, 2, PAL.leafBright);
  px(ctx, 6, 23 + b, 6, 4, PAL.ink);
  px(ctx, 7, 24 + b, 4, 2, PAL.leafDark);
  // Head
  px(ctx, 9, 4 + b, 14, 11, PAL.ink);
  px(ctx, 10, 5 + b, 12, 9, PAL.zSkinDark);
  px(ctx, 11, 6 + b, 10, 6, PAL.zSkin);
  px(ctx, 11, 10 + b, 10, 2, PAL.leafDark);
  // Leaf crown + thorn
  px(ctx, 7, 2 + b, 16, 4, PAL.ink);
  px(ctx, 8, 3 + b, 14, 3, PAL.leafDark);
  px(ctx, 10, 1 + b, 4, 3, PAL.leafBright);
  px(ctx, 17, 1 + b, 4, 3, PAL.leafBright);
  px(ctx, 14, 0 + b, 2, 3, PAL.ink);
  // Glowing eyes
  px(ctx, 11, 7 + b, 3, 2, PAL.toxBright);
  px(ctx, 16, 7 + b, 3, 2, PAL.toxBright);
  px(ctx, 12, 7 + b, 1, 1, PAL.white);
  // Jagged mouth with thorn teeth
  px(ctx, 11, 11 + b, 8, 2, PAL.ink);
  px(ctx, 12, 11 + b, 1, 2, PAL.bone);
  px(ctx, 14, 11 + b, 1, 2, PAL.bone);
  px(ctx, 16, 11 + b, 1, 2, PAL.bone);
  // Vine whip arm
  const wob = o.arm;
  if (o.whip === 0) {
    // Rest: arm hanging left with thorn buds
    px(ctx, 4, 17 + b, 9, 5, PAL.ink);
    px(ctx, 5, 18 + b, 7, 3, PAL.jungleMid);
    px(ctx, 2 + wob, 19 + b, 4, 2, PAL.ink);
    px(ctx, 3 + wob, 19 + b, 2, 1, PAL.leafBright);
    px(ctx, 1 + wob, 21 + b, 3, 2, PAL.bone);
    px(ctx, 7, 20 + b, 2, 2, PAL.bone);
  } else if (o.whip === 1) {
    // Raised windup
    px(ctx, 5, 8 + b, 8, 10, PAL.ink);
    px(ctx, 6, 9 + b, 6, 8, PAL.jungleMid);
    px(ctx, 3 + wob, 3 + b, 6, 7, PAL.ink);
    px(ctx, 4 + wob, 4 + b, 4, 5, PAL.leafBright);
    px(ctx, 2 + wob, 1 + b, 2, 3, PAL.bone);
    px(ctx, 8 + wob, 2 + b, 2, 2, PAL.bone);
    px(ctx, 5 + wob, 7 + b, 2, 2, PAL.toxBright);
  } else if (o.whip === 2) {
    // Raised higher, glowing
    px(ctx, 4, 5 + b, 9, 12, PAL.ink);
    px(ctx, 5, 6 + b, 7, 10, PAL.jungleMid);
    px(ctx, 2 + wob, 0 + b, 7, 7, PAL.ink);
    px(ctx, 3 + wob, 1 + b, 5, 5, PAL.leafBright);
    px(ctx, 0 + wob, 0 + b, 3, 2, PAL.toxBright);
    px(ctx, 6 + wob, 4 + b, 2, 2, PAL.toxBright);
    px(ctx, 8 + wob, 1 + b, 2, 2, PAL.bone);
  } else if (o.whip === 3) {
    // Mid-swing: lash arcs up-left and cracks
    const pts = [[11, 15 + b], [8, 11 + b], [4, 8 + b], [0, 7 + b]];
    for (let i = 0; i < pts.length - 1; i++) {
      limb(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 5, PAL.ink);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      limb(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 3, PAL.jungleMid);
      limb(ctx, pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, 1, PAL.leafBright);
    }
    // Thorn barbs
    px(ctx, 6, 8 + b, 2, 2, PAL.bone);
    px(ctx, 2, 5 + b, 2, 2, PAL.bone);
    // Crack flash at the tip (jagged white star)
    px(ctx, 0, 4 + b, 5, 3, PAL.toxBright);
    px(ctx, 0, 8 + b, 4, 3, PAL.toxBright);
    px(ctx, 1, 6 + b, 4, 3, PAL.white);
    px(ctx, 5, 2 + b, 2, 3, PAL.toxBright);
    px(ctx, 0, 11 + b, 2, 2, PAL.toxBright);
    // Motion smear
    px(ctx, 2, 12 + b, 4, 1, 'rgba(168,255,62,0.6)');
    px(ctx, 6, 15 + b, 4, 1, 'rgba(168,255,62,0.45)');
    // Shoulder arm stub
    px(ctx, 8, 14 + b, 5, 5, PAL.ink);
    px(ctx, 9, 15 + b, 3, 3, PAL.jungleMid);
  } else {
    // Follow through low
    const pts = [[11, 16 + b], [7, 21 + b], [2, 25 + b]];
    for (let i = 0; i < pts.length - 1; i++) {
      limb(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 5, PAL.ink);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      limb(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 3, PAL.leafDark);
    }
    px(ctx, 6, 20 + b, 2, 2, PAL.leafBright);
    px(ctx, 1, 25 + b, 4, 3, PAL.ink);
    px(ctx, 1, 26 + b, 3, 2, PAL.bone);
    px(ctx, 0, 24 + b, 2, 2, PAL.toxBright);
    px(ctx, 8, 14 + b, 5, 5, PAL.ink);
    px(ctx, 9, 15 + b, 3, 3, PAL.jungleMid);
  }
}

function drawSlimerShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  w: number,
  h: number,
  mouth: number,
): void {
  px(ctx, 8, 29, 16, 2, 'rgba(13,9,20,0.35)');
  // Ink silhouette + toxic body
  ell(ctx, cx, by - h / 2, w / 2 + 1, h / 2 + 1, PAL.ink);
  ell(ctx, cx, by - h / 2, w / 2 - 1, h / 2 - 1, PAL.toxMid);
  // Top highlight
  ell(ctx, cx - 3, by - h * 0.68, w * 0.26, Math.max(2, h * 0.2), PAL.toxic);
  px(ctx, cx - Math.round(w * 0.24), by - Math.round(h * 0.8), 3, 2, PAL.toxBright);
  // Bottom shade
  ell(ctx, cx, by - 2, w / 2 - 3, 2, PAL.toxDark);
  // Bubbles
  px(ctx, cx + 4, by - Math.round(h * 0.5), 2, 2, PAL.acidBright);
  px(ctx, cx - 5, by - Math.round(h * 0.34), 2, 2, PAL.toxBright);
  px(ctx, cx + 1, by - Math.round(h * 0.82), 2, 1, PAL.acidBright);
  // Skull trapped inside
  const sx = cx + 2;
  const sy = by - Math.round(h * 0.48);
  px(ctx, sx - 4, sy - 5, 9, 9, PAL.boneShade);
  px(ctx, sx - 3, sy - 5, 7, 6, PAL.bone);
  px(ctx, sx - 3, sy - 2, 2, 2, PAL.ink);
  px(ctx, sx + 1, sy - 2, 2, 2, PAL.ink);
  px(ctx, sx - 1, sy + 1, 3, 1, PAL.ink);
  px(ctx, sx - 2, sy + 2, 5, 2, PAL.bone);
  // Rib bone
  px(ctx, sx - 7, sy + 4, 11, 2, PAL.boneShade);
  px(ctx, sx - 6, sy + 3, 2, 1, PAL.bone);
  // Eyes on the front-left
  const ex = cx - Math.max(5, Math.round(w * 0.26));
  const ey = by - Math.round(h * 0.66);
  px(ctx, ex, ey, 4, 4, PAL.ink);
  px(ctx, ex + 1, ey + 1, 2, 2, PAL.acidBright);
  px(ctx, ex + 10, ey, 4, 4, PAL.ink);
  px(ctx, ex + 11, ey + 1, 2, 2, PAL.acidBright);
  // Mouth
  if (mouth > 0) {
    ell(ctx, cx - 4, by - Math.round(h * 0.38), 2 + mouth, 1 + mouth, PAL.ink);
    ell(ctx, cx - 4, by - Math.round(h * 0.38), 1 + mouth, mouth, PAL.acidBright);
  } else {
    px(ctx, cx - 8, by - Math.round(h * 0.42), 6, 2, PAL.toxDark);
  }
}

function drawSlimelet(
  ctx: CanvasRenderingContext2D,
  o: { by: number; w: number; h: number; mouth?: boolean; flash?: boolean },
): void {
  if (o.by < 15) px(ctx, 4, 15, 8, 1, 'rgba(13,9,20,0.3)');
  ell(ctx, 8, o.by - o.h / 2, o.w / 2 + 1, o.h / 2 + 1, PAL.ink);
  ell(ctx, 8, o.by - o.h / 2, o.w / 2 - 1, o.h / 2 - 1, o.flash ? PAL.toxBright : PAL.toxMid);
  ell(ctx, 6, o.by - o.h * 0.66, o.w * 0.24, Math.max(1, o.h * 0.18), PAL.toxic);
  px(ctx, 5, o.by - Math.round(o.h * 0.75), 2, 1, PAL.toxBright);
  // Eyes
  px(ctx, 5, o.by - Math.round(o.h * 0.6), 2, 2, PAL.ink);
  px(ctx, 10, o.by - Math.round(o.h * 0.6), 2, 2, PAL.ink);
  px(ctx, 5, o.by - Math.round(o.h * 0.6) + 1, 1, 1, PAL.acidBright);
  px(ctx, 10, o.by - Math.round(o.h * 0.6) + 1, 1, 1, PAL.acidBright);
  if (o.mouth) {
    px(ctx, 6, o.by - Math.round(o.h * 0.32), 4, 2, PAL.ink);
    px(ctx, 7, o.by - Math.round(o.h * 0.32), 2, 1, PAL.acidBright);
  }
}

function drawLabTrooper(
  ctx: CanvasRenderingContext2D,
  o: {
    bob: number;
    legA: number;
    legB: number;
    pose: 'walk' | 'aim' | 'fire' | 'recoil';
  },
): void {
  const b = o.bob;
  px(ctx, 8, 30, 16, 2, 'rgba(13,9,20,0.35)');
  // Legs — hazmat pants + hazard boots
  px(ctx, 10 + o.legA, 22 + b, 5, 8, PAL.ink);
  px(ctx, 11 + o.legA, 23 + b, 3, 5, PAL.vbTealDark);
  px(ctx, 10 + o.legA, 28 + b, 5, 2, PAL.hazardY);
  px(ctx, 18 + o.legB, 22 + b, 5, 8, PAL.ink);
  px(ctx, 19 + o.legB, 23 + b, 3, 5, PAL.labPanel);
  px(ctx, 18 + o.legB, 28 + b, 5, 2, PAL.hazardY);
  // Back tank
  px(ctx, 22, 13 + b, 5, 11, PAL.ink);
  px(ctx, 23, 14 + b, 3, 9, PAL.vbTeal);
  px(ctx, 23, 15 + b, 1, 3, PAL.vbTealBright);
  // Hazmat torso
  px(ctx, 9, 13 + b, 14, 11, PAL.ink);
  px(ctx, 10, 14 + b, 12, 9, PAL.vbWhite);
  px(ctx, 10, 19 + b, 12, 4, PAL.vbMint);
  px(ctx, 12, 16 + b, 8, 2, PAL.vbTeal);
  px(ctx, 10, 21 + b, 12, 2, PAL.ink);
  px(ctx, 14, 21 + b, 4, 2, PAL.hazardY);
  // Hazmat hood
  px(ctx, 10, 3 + b, 13, 12, PAL.ink);
  px(ctx, 11, 4 + b, 11, 10, PAL.vbWhite);
  px(ctx, 11, 10 + b, 11, 3, PAL.vbMint);
  px(ctx, 12, 4 + b, 3, 7, PAL.white);
  // Single glowing gas-mask eye port
  px(ctx, 13, 7 + b, 6, 4, PAL.ink);
  px(ctx, 14, 8 + b, 4, 2, PAL.labCyan);
  px(ctx, 15, 8 + b, 1, 1, PAL.white);
  // Protruding respirator snout + canister filter
  px(ctx, 6, 8 + b, 7, 7, PAL.ink);
  px(ctx, 7, 9 + b, 5, 5, PAL.gunMetal);
  px(ctx, 7, 9 + b, 5, 1, PAL.gunLight);
  px(ctx, 8, 11 + b, 3, 2, PAL.hazardY);
  px(ctx, 8, 12 + b, 3, 1, PAL.hazardInk);
  px(ctx, 5, 10 + b, 2, 4, PAL.ink);
  px(ctx, 5, 11 + b, 2, 2, PAL.toxMid);
  // Breathing hose down to the tank
  px(ctx, 11, 14 + b, 2, 3, PAL.ink);
  px(ctx, 11, 15 + b, 1, 2, PAL.vbTeal);
  // Rifle + arm
  const rx = o.pose === 'fire' ? 4 : o.pose === 'recoil' ? 2 : 0;
  const ry = o.pose === 'aim' || o.pose === 'fire' ? 15 + b : 18 + b;
  // arm
  px(ctx, 10, ry - 1, 6, 4, PAL.ink);
  px(ctx, 11, ry, 4, 2, PAL.vbWhite);
  // gun body
  px(ctx, 1 + rx, ry - 1, 12, 5, PAL.ink);
  px(ctx, 2 + rx, ry, 10, 3, PAL.gunMetal);
  px(ctx, 2 + rx, ry, 10, 1, PAL.gunLight);
  px(ctx, 5 + rx, ry + 2, 3, 2, PAL.darkSlate);
  px(ctx, 8 + rx, ry - 1, 3, 2, PAL.vbTeal);
  px(ctx, 1 + rx, ry, 3, 2, PAL.labCyan);
  if (o.pose === 'aim') {
    px(ctx, 0, ry + 1, 3, 1, PAL.labCyan);
    px(ctx, 9 + rx, ry - 1, 2, 1, PAL.white);
  } else if (o.pose === 'fire') {
    px(ctx, 0, ry - 2, 6, 8, PAL.labCyan);
    px(ctx, 0, ry, 4, 4, PAL.white);
    px(ctx, -1, ry + 1, 3, 2, PAL.vbTealBright);
  } else if (o.pose === 'recoil') {
    px(ctx, 0, ry - 3, 4, 2, PAL.labLight);
    px(ctx, 0, ry - 6, 3, 2, PAL.midGray);
    px(ctx, 1, ry + 4, 3, 2, PAL.midGray);
  }
}

function drawBeanHulk(
  ctx: CanvasRenderingContext2D,
  o: { bob: number; legA: number; legB: number; curl?: number; flash?: boolean },
): void {
  const b = o.bob;
  // Shadow
  px(ctx, 7, 36, 26, 3, 'rgba(13,9,20,0.45)');

  if (o.curl !== undefined) {
    // Rolling bean ball frames (1: curl, 2: rolling)
    const cy = 23 + (o.curl === 0 ? 2 : 0);
    ell(ctx, 20, cy, 18, 17, PAL.ink);
    ell(ctx, 20, cy, 16, 15, PAL.bean);
    ell(ctx, 18, cy - 6, 10, 6, PAL.beanMid);
    // Bean centre crease
    px(ctx, 19, cy - 12, 3, 24, PAL.beanDark);
    px(ctx, 20, cy - 8, 2, 16, PAL.ink);
    // Armor plates
    px(ctx, 8, cy - 8, 7, 5, PAL.gunMetal);
    px(ctx, 26, cy + 2, 7, 6, PAL.gunMetal);
    px(ctx, 9, cy - 7, 5, 1, PAL.gunLight);
    px(ctx, 27, cy + 3, 5, 1, PAL.gunLight);
    // Hazard stripes
    px(ctx, 14, cy + 8, 12, 3, PAL.hazardY);
    px(ctx, 17, cy + 8, 3, 3, PAL.hazardInk);
    px(ctx, 22, cy + 8, 3, 3, PAL.hazardInk);
    // Angry eyes visible in ball
    px(ctx, 12, cy - 4, 5, 3, PAL.toxBright);
    px(ctx, 14, cy - 4, 2, 2, PAL.white);
    // Spin streaks + dust
    if (o.curl >= 1) {
      px(ctx, 2, cy - 10, 6, 2, PAL.beanLight);
      px(ctx, 1, cy + 6, 8, 2, PAL.beanMid);
      px(ctx, 32, cy - 6, 6, 2, PAL.beanLight);
      px(ctx, 33, cy + 8, 5, 2, PAL.beanMid);
      px(ctx, 4, 34, 10, 3, 'rgba(224,148,63,0.55)');
      px(ctx, 26, 34, 10, 3, 'rgba(224,148,63,0.55)');
    }
    return;
  }

  // Heavy legs
  px(ctx, 9 + o.legA, 27 + b, 9, 11, PAL.ink);
  px(ctx, 10 + o.legA, 28 + b, 7, 9, PAL.beanDark);
  px(ctx, 8 + o.legA, 34 + b, 10, 3, PAL.gunMetal);
  px(ctx, 22 + o.legB, 27 + b, 9, 11, PAL.ink);
  px(ctx, 23 + o.legB, 28 + b, 7, 9, PAL.bean);
  px(ctx, 22 + o.legB, 34 + b, 10, 3, PAL.gunMetal);

  // Huge bean-shaped armoured body
  ell(ctx, 20, 21 + b, 16, 14, PAL.ink);
  ell(ctx, 20, 21 + b, 14, 12, o.flash ? PAL.beanRoast : PAL.bean);
  ell(ctx, 15, 16 + b, 8, 6, PAL.beanMid);
  ell(ctx, 20, 30 + b, 11, 4, PAL.beanDark);
  // Bean crease
  px(ctx, 20, 10 + b, 3, 22, PAL.beanDark);
  px(ctx, 21, 12 + b, 1, 19, PAL.ink);
  // Steel shoulder plates + hazard trim
  px(ctx, 5, 15 + b, 9, 6, PAL.ink);
  px(ctx, 6, 16 + b, 7, 4, PAL.gunMetal);
  px(ctx, 6, 16 + b, 7, 1, PAL.gunLight);
  px(ctx, 27, 14 + b, 9, 6, PAL.ink);
  px(ctx, 28, 15 + b, 7, 4, PAL.gunMetal);
  px(ctx, 28, 15 + b, 7, 1, PAL.gunLight);
  px(ctx, 12, 29 + b, 16, 3, PAL.hazardY);
  px(ctx, 15, 29 + b, 3, 3, PAL.hazardInk);
  px(ctx, 21, 29 + b, 3, 3, PAL.hazardInk);
  // Chest armor plate
  px(ctx, 14, 20 + b, 10, 7, PAL.ink);
  px(ctx, 15, 21 + b, 8, 5, PAL.darkSlate);
  px(ctx, 16, 22 + b, 6, 1, PAL.gunLight);
  // Huge front fist (left)
  px(ctx, 0, 22 + b, 10, 9, PAL.ink);
  px(ctx, 1, 23 + b, 8, 7, PAL.beanMid);
  px(ctx, 1, 23 + b, 8, 2, PAL.beanLight);
  px(ctx, 0, 26 + b, 4, 2, PAL.gunMetal);
  // Small angry head sunk into shoulders
  px(ctx, 12, 5 + b, 13, 11, PAL.ink);
  px(ctx, 13, 6 + b, 11, 9, PAL.zSkinDark);
  px(ctx, 13, 6 + b, 11, 5, PAL.zSkin);
  // Brow / tusks
  px(ctx, 12, 6 + b, 13, 2, PAL.ink);
  px(ctx, 14, 12 + b, 2, 3, PAL.bone);
  px(ctx, 21, 12 + b, 2, 3, PAL.bone);
  px(ctx, 15, 13 + b, 7, 3, PAL.ink);
  px(ctx, 16, 14 + b, 5, 1, PAL.white);
  // Glowing eyes
  px(ctx, 14, 9 + b, 3, 2, PAL.toxBright);
  px(ctx, 19, 9 + b, 3, 2, PAL.toxBright);
  px(ctx, 15, 9 + b, 1, 1, PAL.white);
  px(ctx, 20, 9 + b, 1, 1, PAL.white);
  // Scars / cracks on bean shell
  px(ctx, 27, 20 + b, 4, 2, PAL.beanDark);
  px(ctx, 29, 22 + b, 2, 4, PAL.beanDark);
  px(ctx, 8, 20 + b, 3, 2, PAL.beanLight);
}

// =====================================================================
// MINI-BOSS 6 — OVERSEER REX (wide hat, machete + vine whip)
// =====================================================================

function drawRex(ctx: CanvasRenderingContext2D, f: number, atk: boolean): void {
  const bob = atk ? [0, -1, 2][f] : [0, -1, 0, 1][f];
  const step = atk ? 0 : [0, 3, 0, -3][f];
  px(ctx, 6, 44, 36, 4, 'rgba(13,9,20,0.45)');
  // Legs
  px(ctx, 14 + step, 33, 8, 12, PAL.ink);
  px(ctx, 15 + step, 34, 6, 10, PAL.beanMid);
  px(ctx, 13 + step, 42, 10, 3, PAL.beanDark);
  px(ctx, 26 - step, 33, 8, 12, PAL.ink);
  px(ctx, 27 - step, 34, 6, 10, PAL.bean);
  px(ctx, 25 - step, 42, 10, 3, PAL.beanDark);
  // Torso — dirty overseer shirt + overalls
  px(ctx, 11, 16 + bob, 26, 20, PAL.ink);
  px(ctx, 12, 17 + bob, 24, 18, PAL.vbMint);
  px(ctx, 12, 17 + bob, 24, 4, PAL.vbWhite);
  px(ctx, 12, 31 + bob, 24, 4, PAL.vbTealDark);
  px(ctx, 17, 22 + bob, 14, 13, PAL.beanMid);
  px(ctx, 15, 19 + bob, 4, 6, PAL.beanMid);
  px(ctx, 29, 19 + bob, 4, 6, PAL.beanMid);
  px(ctx, 20, 26 + bob, 8, 5, PAL.bean);
  px(ctx, 20, 26 + bob, 8, 1, PAL.beanLight);
  // Gore splatter
  px(ctx, 24, 20 + bob, 6, 4, PAL.blood);
  px(ctx, 31, 25 + bob, 4, 3, PAL.bloodDark);
  px(ctx, 14, 26 + bob, 3, 3, PAL.blood);
  // Belt
  px(ctx, 12, 34 + bob, 24, 3, PAL.ink);
  px(ctx, 22, 34 + bob, 4, 3, PAL.gold);
  // Head
  px(ctx, 16, 8 + bob, 15, 12, PAL.ink);
  px(ctx, 17, 9 + bob, 13, 10, PAL.zSkin);
  px(ctx, 17, 15 + bob, 13, 4, PAL.zSkinDark);
  px(ctx, 18, 11 + bob, 3, 2, PAL.bloodBright);
  px(ctx, 24, 11 + bob, 3, 2, PAL.bloodBright);
  px(ctx, 19, 11 + bob, 1, 1, PAL.goldBright);
  px(ctx, 25, 11 + bob, 1, 1, PAL.goldBright);
  // Big handlebar moustache + mouth
  px(ctx, 16, 15 + bob, 10, 3, PAL.hair);
  px(ctx, 13, 16 + bob, 4, 2, PAL.hair);
  px(ctx, 25, 16 + bob, 4, 2, PAL.hair);
  px(ctx, 18, 15 + bob, 6, 1, PAL.ink);
  // Wide overseer hat
  px(ctx, 5, 7 + bob, 40, 4, PAL.ink);
  px(ctx, 6, 8 + bob, 38, 2, PAL.beanLight);
  px(ctx, 6, 8 + bob, 38, 1, PAL.beanRoast);
  px(ctx, 15, 2 + bob, 20, 7, PAL.ink);
  px(ctx, 16, 3 + bob, 18, 5, PAL.beanMid);
  px(ctx, 16, 3 + bob, 18, 1, PAL.beanLight);
  px(ctx, 16, 6 + bob, 18, 2, PAL.blood);
  px(ctx, 24, 6 + bob, 3, 2, PAL.gold);
  // Back arm + vine whip (right side)
  const whipPhase = atk ? f : f % 2;
  if (atk === false || f === 2) {
    // Whip curling behind on the right
    px(ctx, 36, 22 + bob, 6, 5, PAL.ink);
    px(ctx, 37, 23 + bob, 4, 3, PAL.zSkinDark);
    px(ctx, 41, 18 + bob + whipPhase, 3, 8, PAL.ink);
    px(ctx, 41, 19 + bob + whipPhase, 2, 6, PAL.jungleMid);
    px(ctx, 42, 10 + bob + whipPhase, 2, 9, PAL.ink);
    px(ctx, 43, 12 + bob + whipPhase, 1, 6, PAL.leafBright);
    px(ctx, 44, 12 + bob + whipPhase, 2, 2, PAL.bone);
    px(ctx, 43, 20 + bob + whipPhase, 2, 2, PAL.bone);
  } else if (f === 0) {
    // Whip coiled high behind
    px(ctx, 35, 18 + bob, 8, 5, PAL.ink);
    px(ctx, 36, 19 + bob, 6, 3, PAL.zSkinDark);
    px(ctx, 40, 10 + bob, 4, 10, PAL.ink);
    px(ctx, 41, 11 + bob, 2, 8, PAL.jungleMid);
    px(ctx, 40, 6 + bob, 4, 5, PAL.ink);
    px(ctx, 41, 7 + bob, 2, 4, PAL.leafBright);
    px(ctx, 39, 5 + bob, 2, 2, PAL.bone);
  } else {
    // Whip cracks forward across the top-left
    px(ctx, 26, 12 + bob, 12, 4, PAL.ink);
    px(ctx, 27, 13 + bob, 10, 2, PAL.jungleMid);
    px(ctx, 6, 8 + bob, 22, 3, PAL.ink);
    px(ctx, 7, 9 + bob, 20, 1, PAL.jungleMid);
    px(ctx, 0, 6 + bob, 8, 3, PAL.ink);
    px(ctx, 1, 7 + bob, 6, 1, PAL.leafBright);
    px(ctx, 0, 9 + bob, 2, 2, PAL.toxBright);
    px(ctx, 10, 5 + bob, 2, 2, PAL.bone);
    px(ctx, 18, 6 + bob, 2, 2, PAL.bone);
  }
  // Front arm + machete (left side)
  if (!atk) {
    // Held low, ready
    px(ctx, 6, 22 + bob, 9, 5, PAL.ink);
    px(ctx, 7, 23 + bob, 7, 3, PAL.zSkin);
    px(ctx, 1, 26 + bob, 8, 8, PAL.ink);
    px(ctx, 1, 27 + bob, 6, 6, PAL.mowerSteel);
    px(ctx, 1, 27 + bob, 2, 6, PAL.bloodBright);
    px(ctx, 3, 22 + bob, 2, 5, PAL.beanDark);
  } else if (f === 0) {
    // Windup: machete raised high
    px(ctx, 8, 14 + bob, 8, 9, PAL.ink);
    px(ctx, 9, 15 + bob, 6, 7, PAL.zSkin);
    px(ctx, 4, 2 + bob, 8, 14, PAL.ink);
    px(ctx, 5, 3 + bob, 6, 12, PAL.mowerSteel);
    px(ctx, 5, 3 + bob, 2, 12, PAL.bloodBright);
    px(ctx, 7, 14 + bob, 3, 4, PAL.beanDark);
  } else if (f === 1) {
    // Slash down-left!
    px(ctx, 2, 22 + bob, 12, 6, PAL.ink);
    px(ctx, 3, 23 + bob, 10, 4, PAL.zSkin);
    px(ctx, 0, 26 + bob, 10, 8, PAL.ink);
    px(ctx, 1, 27 + bob, 8, 6, PAL.mowerSteel);
    px(ctx, 1, 27 + bob, 2, 6, PAL.bloodBright);
    px(ctx, 8, 30 + bob, 4, 9, PAL.ink);
    px(ctx, 9, 31 + bob, 2, 7, PAL.mowerSteel);
    // Slash arc
    px(ctx, 0, 18 + bob, 4, 2, PAL.white);
    px(ctx, 4, 16 + bob, 4, 2, PAL.toxBright);
  } else {
    // Follow through
    px(ctx, 4, 26 + bob, 9, 5, PAL.ink);
    px(ctx, 5, 27 + bob, 7, 3, PAL.zSkin);
    px(ctx, 0, 30 + bob, 7, 6, PAL.ink);
    px(ctx, 1, 31 + bob, 5, 4, PAL.mowerSteel);
    px(ctx, 1, 31 + bob, 2, 4, PAL.bloodBright);
  }
}

// =====================================================================
// MINI-BOSS 7 — BOG MOTHER (giant toxic slime matriarch with bones)
// =====================================================================

function drawBogMother(ctx: CanvasRenderingContext2D, f: number, atk: boolean): void {
  let cx = 24;
  let baseY = 46;
  let w = 40;
  let h = 30;
  let mouth = 1;
  if (!atk) {
    const ws = [40, 42, 40, 38];
    const hs = [30, 32, 30, 28];
    w = ws[f];
    h = hs[f];
    mouth = f % 2 === 0 ? 1 : 2;
  } else if (f === 0) {
    // Squish windup
    w = 44;
    h = 26;
    mouth = 0;
  } else if (f === 1) {
    // Leap up, stretched
    baseY = 41;
    w = 32;
    h = 40;
    mouth = 2;
  } else {
    // Slam flat, wide splash
    w = 46;
    h = 22;
    mouth = 3;
  }
  const cy = baseY - h / 2;

  if (atk && f === 2) {
    // Splash droplets
    px(ctx, 1, 30, 4, 3, PAL.toxic);
    px(ctx, 43, 28, 4, 4, PAL.toxic);
    px(ctx, 6, 24, 3, 3, PAL.toxBright);
    px(ctx, 40, 22, 3, 3, PAL.toxBright);
    px(ctx, 12, 34, 3, 2, PAL.acidBright);
    px(ctx, 32, 34, 3, 2, PAL.acidBright);
  }
  if (atk && f === 1) {
    // Ooze trailing under
    px(ctx, 16, 42, 3, 4, PAL.toxMid);
    px(ctx, 28, 43, 2, 3, PAL.toxMid);
    px(ctx, 20, 44, 2, 2, PAL.toxBright);
  }

  // Ground puddle skirt
  ell(ctx, cx, baseY, w / 2 + 4, 5, PAL.ink);
  ell(ctx, cx, baseY, w / 2 + 2, 3, PAL.toxDark);
  px(ctx, 3, 47, 42, 2, 'rgba(13,9,20,0.40)');
  // Ink silhouette + toxic body
  ell(ctx, cx, cy, w / 2 + 1, h / 2 + 1, PAL.ink);
  ell(ctx, cx, cy, w / 2 - 1, h / 2 - 1, PAL.toxMid);
  // Bright top crown
  ell(ctx, cx - 2, baseY - h * 0.74, w * 0.3, Math.max(2, h * 0.17), PAL.toxic);
  px(ctx, cx - 9, baseY - Math.round(h * 0.86), 4, 2, PAL.toxBright);
  // Bottom shade
  ell(ctx, cx, baseY - 3, w / 2 - 3, 3, PAL.toxDark);

  // Trapped bones & skulls
  // Ribcage (left-mid)
  for (let i = 0; i < 3; i++) {
    px(ctx, cx - 13, cy - 3 + i * 4, 11, 2, PAL.boneShade);
    px(ctx, cx - 12, cy - 3 + i * 4, 8, 1, PAL.bone);
  }
  px(ctx, cx - 15, cy - 4, 2, 14, PAL.bone);
  px(ctx, cx - 4, cy - 4, 2, 14, PAL.boneShade);
  // Big skull (right-mid)
  const sx = cx + 6;
  const sy = cy - 1;
  px(ctx, sx - 5, sy - 6, 11, 11, PAL.boneShade);
  px(ctx, sx - 4, sy - 6, 9, 8, PAL.bone);
  px(ctx, sx - 3, sy - 2, 3, 3, PAL.ink);
  px(ctx, sx + 1, sy - 2, 3, 3, PAL.ink);
  px(ctx, sx - 1, sy + 2, 3, 1, PAL.ink);
  px(ctx, sx - 2, sy + 3, 5, 2, PAL.bone);
  // Small skull top-right
  px(ctx, cx + 13, cy - 13, 7, 7, PAL.boneShade);
  px(ctx, cx + 14, cy - 13, 5, 5, PAL.bone);
  px(ctx, cx + 14, cy - 11, 1, 2, PAL.ink);
  px(ctx, cx + 17, cy - 11, 1, 2, PAL.ink);
  // Bone sticking out of the top of the blob
  px(ctx, cx - 2, cy - h / 2 - 5, 2, 8, PAL.bone);
  px(ctx, cx - 4, cy - h / 2 - 6, 3, 3, PAL.boneShade);
  px(ctx, cx + 1, cy - h / 2 - 4, 3, 2, PAL.bone);

  // Matriarch face (front-left): glaring eyes
  const ex = cx - Math.round(w * 0.28);
  const ey = cy - Math.round(h * 0.16);
  px(ctx, ex - 2, ey - 1, 8, 6, PAL.ink);
  px(ctx, ex - 1, ey, 5, 4, PAL.toxBright);
  px(ctx, ex, ey + 1, 2, 2, PAL.ink);
  px(ctx, ex, ey, 2, 1, PAL.white);
  px(ctx, ex + 11, ey - 2, 8, 6, PAL.ink);
  px(ctx, ex + 12, ey - 1, 5, 4, PAL.toxBright);
  px(ctx, ex + 13, ey, 2, 2, PAL.ink);
  px(ctx, ex + 13, ey - 1, 2, 1, PAL.white);
  px(ctx, ex - 1, ey - 3, 7, 2, PAL.toxDark);
  px(ctx, ex + 12, ey - 4, 7, 2, PAL.toxDark);
  // Mouth
  const my = cy + Math.round(h * 0.18);
  if (mouth > 0) {
    ell(ctx, cx - Math.round(w * 0.16), my + 1, 4 + mouth * 3, 2 + mouth * 2, PAL.ink);
    ell(ctx, cx - Math.round(w * 0.16), my + 1, 2 + mouth * 2, 1 + mouth, PAL.acidBright);
    // Jagged bone teeth
    px(ctx, cx - Math.round(w * 0.16) - 5, my - 2, 2, 3, PAL.bone);
    px(ctx, cx - Math.round(w * 0.16) + 1, my - 2, 2, 3, PAL.bone);
    px(ctx, cx - Math.round(w * 0.16) + 5, my - 1, 2, 3, PAL.bone);
  }

  // Crown of bubbling sludge spikes
  px(ctx, cx - 14, cy - h / 2 - 2, 4, 4, PAL.toxMid);
  px(ctx, cx + 8, cy - h / 2 - 3, 4, 5, PAL.toxMid);
  px(ctx, cx - 14, cy - h / 2 - 3, 2, 2, PAL.toxBright);
  px(ctx, cx + 9, cy - h / 2 - 4, 2, 2, PAL.toxBright);
  // Rising bubbles
  const bub = f % 3;
  px(ctx, cx - 7, cy - 4 - bub * 2, 3, 3, PAL.acidBright);
  px(ctx, cx + 2, cy + 4 - ((f + 1) % 3) * 2, 2, 2, PAL.toxBright);
  px(ctx, cx + 15, cy + 4, 2, 2, PAL.acidBright);
  px(ctx, cx - 16, cy + 6, 2, 2, PAL.toxBright);
}

// =====================================================================
// MINI-BOSS 8 — ROASTMASTER BRUTUS (flamethrower tank, fire-proof apron)
// =====================================================================

function drawBrutus(ctx: CanvasRenderingContext2D, f: number, atk: boolean): void {
  const bob = atk ? [0, -1, 2][f] : [0, -1, 0, 1][f];
  const step = atk ? 0 : [0, 1, 0, -1][f];
  px(ctx, 7, 44, 34, 4, 'rgba(13,9,20,0.45)');
  // Heavy legs + boots
  px(ctx, 13 + step, 33, 9, 12, PAL.ink);
  px(ctx, 14 + step, 34, 7, 9, PAL.darkSlate);
  px(ctx, 12 + step, 42, 11, 3, PAL.beanDark);
  px(ctx, 26 - step, 33, 9, 12, PAL.ink);
  px(ctx, 27 - step, 34, 7, 9, PAL.slate);
  px(ctx, 26 - step, 42, 11, 3, PAL.beanDark);
  // Flamethrower tanks on the back (right side)
  px(ctx, 35, 13 + bob, 11, 23, PAL.ink);
  px(ctx, 36, 14 + bob, 9, 21, PAL.gunMetal);
  px(ctx, 36, 14 + bob, 3, 21, PAL.gunLight);
  px(ctx, 36, 21 + bob, 9, 3, PAL.hazardY);
  px(ctx, 38, 21 + bob, 2, 3, PAL.hazardInk);
  px(ctx, 42, 21 + bob, 2, 3, PAL.hazardInk);
  px(ctx, 36, 28 + bob, 9, 2, PAL.red);
  px(ctx, 38, 11 + bob, 5, 3, PAL.ink);
  px(ctx, 39, 10 + bob, 3, 2, PAL.molten);
  // Huge barrel torso + fire-proof apron
  px(ctx, 9, 15 + bob, 30, 21, PAL.ink);
  px(ctx, 10, 16 + bob, 28, 19, PAL.beanDark);
  px(ctx, 12, 18 + bob, 14, 15, PAL.bean);
  px(ctx, 14, 19 + bob, 4, 13, PAL.beanMid);
  // Scorched apron edge + hazard stripes
  px(ctx, 10, 28 + bob, 28, 4, PAL.hazardY);
  for (let i = 0; i < 5; i++) px(ctx, 12 + i * 5, 28 + bob, 3, 4, PAL.hazardInk);
  px(ctx, 10, 32 + bob, 28, 3, PAL.beanDark);
  // Apron straps
  px(ctx, 14, 16 + bob, 3, 4, PAL.beanDark);
  // Back arm hanging
  px(ctx, 36, 22 + bob, 7, 10, PAL.ink);
  px(ctx, 37, 23 + bob, 5, 8, PAL.skinShade);
  px(ctx, 36, 30 + bob, 7, 4, PAL.beanDark);
  // Head — bald, soot-stained, huge beard
  px(ctx, 14, 4 + bob, 17, 13, PAL.ink);
  px(ctx, 15, 5 + bob, 15, 11, PAL.skin);
  px(ctx, 15, 5 + bob, 15, 3, PAL.skinShade);
  // Soot marks
  px(ctx, 18, 6 + bob, 4, 2, PAL.ink);
  px(ctx, 26, 8 + bob, 3, 2, PAL.darkSlate);
  // Glowing furnace eyes + angry brow
  px(ctx, 17, 9 + bob, 4, 2, PAL.molten);
  px(ctx, 24, 9 + bob, 4, 2, PAL.molten);
  px(ctx, 18, 9 + bob, 1, 1, PAL.moltenBright);
  px(ctx, 25, 9 + bob, 1, 1, PAL.moltenBright);
  px(ctx, 15, 8 + bob, 7, 2, PAL.ink);
  px(ctx, 23, 8 + bob, 7, 2, PAL.ink);
  // Huge coffee-brown beard with embers
  px(ctx, 14, 12 + bob, 16, 6, PAL.ink);
  px(ctx, 15, 13 + bob, 14, 4, PAL.beanMid);
  px(ctx, 17, 15 + bob, 10, 4, PAL.bean);
  px(ctx, 19, 17 + bob, 6, 3, PAL.beanMid);
  px(ctx, 21, 15 + bob, 2, 2, PAL.molten);
  px(ctx, 24, 17 + bob, 2, 2, PAL.moltenBright);
  // Front arm + flamethrower nozzle
  const ny = atk ? [24, 22, 25][f] + bob : 24 + bob;
  px(ctx, 10, ny - 3, 9, 7, PAL.ink);
  px(ctx, 11, ny - 2, 7, 5, PAL.skinShade);
  // nozzle pipe
  px(ctx, 1, ny - 2, 12, 5, PAL.ink);
  px(ctx, 2, ny - 1, 10, 3, PAL.gunMetal);
  px(ctx, 2, ny - 1, 10, 1, PAL.gunLight);
  px(ctx, 0, ny - 3, 4, 7, PAL.ink);
  px(ctx, 1, ny - 2, 2, 5, PAL.hazardY);
  // Flame / pilot spark
  if (!atk) {
    const fl = f % 2;
    px(ctx, 0, ny - 3 - fl, 2, 3, PAL.molten);
    px(ctx, 0, ny - 2, 1, 2, PAL.moltenBright);
  } else if (f === 0) {
    // Windup: nozzle pilot flame surges
    px(ctx, 0, ny - 5, 4, 8, PAL.molten);
    px(ctx, 0, ny - 3, 2, 5, PAL.moltenBright);
    px(ctx, 0, ny - 2, 1, 2, PAL.white);
  } else if (f === 1) {
    // Big flame cone blasting left!
    px(ctx, 0, ny - 4, 8, 8, PAL.molten);
    px(ctx, 0, ny - 2, 6, 5, PAL.moltenBright);
    px(ctx, 0, ny - 1, 4, 3, PAL.white);
    px(ctx, 0, ny - 9, 5, 4, PAL.molten);
    px(ctx, 0, ny + 5, 5, 4, PAL.molten);
    px(ctx, 2, ny - 12, 3, 3, PAL.beanRoast);
    px(ctx, 3, ny + 9, 3, 3, PAL.beanRoast);
    px(ctx, 0, ny - 7, 2, 2, PAL.moltenBright);
    px(ctx, 0, ny + 5, 2, 2, PAL.moltenBright);
  } else {
    // Recoil smoke
    px(ctx, 0, ny - 4, 3, 2, PAL.midGray);
    px(ctx, 2, ny - 6, 2, 2, PAL.slate);
    px(ctx, 1, ny + 2, 3, 2, PAL.midGray);
    px(ctx, 0, ny - 1, 2, 2, PAL.molten);
  }
}

// =====================================================================
// MINI-BOSS 9 — DR. SPRITZ (lab coat, syringe gun, mutated arm)
// =====================================================================

function drawSpritz(ctx: CanvasRenderingContext2D, f: number, atk: boolean): void {
  const bob = atk ? [0, -1, 1][f] : [0, -1, 0, 1][f];
  const step = atk ? 0 : [0, 1, 0, -1][f];
  px(ctx, 8, 44, 32, 4, 'rgba(13,9,20,0.45)');
  // Legs
  px(ctx, 17 + step, 34, 6, 11, PAL.ink);
  px(ctx, 18 + step, 35, 4, 9, PAL.labWall);
  px(ctx, 17 + step, 43, 7, 2, PAL.vbWhite);
  px(ctx, 25 - step, 34, 6, 11, PAL.ink);
  px(ctx, 26 - step, 35, 4, 9, PAL.labPanel);
  px(ctx, 25 - step, 43, 7, 2, PAL.vbWhite);
  // Lab coat tails flaring behind
  const tail = f % 2;
  px(ctx, 29, 28 + bob, 10, 14 + tail * 2, PAL.ink);
  px(ctx, 30, 29 + bob, 8, 12 + tail * 2, PAL.vbMint);
  px(ctx, 33, 32 + bob, 4, 8, PAL.vbWhite);
  // Coat body
  px(ctx, 12, 16 + bob, 21, 20, PAL.ink);
  px(ctx, 13, 17 + bob, 19, 18, PAL.vbWhite);
  px(ctx, 13, 17 + bob, 6, 18, PAL.vbMint);
  // Open front — teal shirt + tie
  px(ctx, 19, 18 + bob, 6, 15, PAL.vbTealDark);
  px(ctx, 21, 19 + bob, 2, 10, PAL.vbTealBright);
  // Lab coat blood/serum stains
  px(ctx, 15, 27 + bob, 5, 4, PAL.blood);
  px(ctx, 25, 23 + bob, 4, 3, PAL.toxMid);
  px(ctx, 27, 31 + bob, 3, 3, PAL.toxBright);
  // Head
  px(ctx, 15, 5 + bob, 15, 12, PAL.ink);
  px(ctx, 16, 6 + bob, 13, 10, PAL.skin);
  px(ctx, 16, 13 + bob, 13, 3, PAL.skinShade);
  // Wild mad-scientist hair
  px(ctx, 13, 2 + bob, 19, 5, PAL.ink);
  px(ctx, 14, 3 + bob, 17, 3, PAL.lightGray);
  px(ctx, 12, 5 + bob, 4, 5, PAL.lightGray);
  px(ctx, 30, 4 + bob, 4, 6, PAL.lightGray);
  px(ctx, 16, 1 + bob, 4, 3, PAL.white);
  px(ctx, 23, 0 + bob, 4, 3, PAL.lightGray);
  px(ctx, 27, 2 + bob, 4, 3, PAL.white);
  // Goggles with glowing cyan lens
  px(ctx, 15, 8 + bob, 8, 5, PAL.ink);
  px(ctx, 24, 8 + bob, 7, 5, PAL.ink);
  px(ctx, 16, 9 + bob, 6, 3, PAL.hazardY);
  px(ctx, 25, 9 + bob, 5, 3, PAL.hazardY);
  px(ctx, 17, 9 + bob, 4, 2, PAL.labCyan);
  px(ctx, 26, 9 + bob, 3, 2, PAL.labCyan);
  px(ctx, 18, 9 + bob, 1, 1, PAL.white);
  px(ctx, 23, 10 + bob, 1, 1, PAL.ink);
  // Manic grin / screaming mouth
  if (atk && f === 1) {
    px(ctx, 18, 13 + bob, 9, 4, PAL.ink);
    px(ctx, 19, 13 + bob, 7, 2, PAL.white);
    px(ctx, 20, 16 + bob, 5, 1, PAL.blood);
  } else {
    px(ctx, 18, 14 + bob, 9, 2, PAL.ink);
    px(ctx, 19, 14 + bob, 7, 1, PAL.white);
  }
  // Mutated huge right arm (back, on the right) — purple/green mutant claw
  const swell = atk ? (f === 0 ? 2 : f === 1 ? 3 : 1) : f % 2;
  const mx = 33;
  const my = 22 + bob;
  ell(ctx, mx + 2, my + 4, 7 + swell, 10 + swell, PAL.ink);
  ell(ctx, mx + 2, my + 4, 5 + swell, 8 + swell, PAL.spore);
  ell(ctx, mx + 1, my + 1, 3 + swell, 4, PAL.sporeBright);
  // Pustules
  px(ctx, mx + 4, my + 4, 2, 2, PAL.toxBright);
  px(ctx, mx - 1, my + 10, 2, 2, PAL.flesh);
  // Claws
  px(ctx, mx - 3, my + 12, 3, 5, PAL.ink);
  px(ctx, mx - 3, my + 13, 2, 3, PAL.bone);
  px(ctx, mx + 2, my + 14, 3, 5, PAL.ink);
  px(ctx, mx + 3, my + 15, 2, 3, PAL.bone);
  px(ctx, mx + 7, my + 11, 3, 6, PAL.ink);
  px(ctx, mx + 8, my + 12, 2, 4, PAL.bone);
  // Front arm + giant syringe gun (left)
  const gy = atk ? [21, 20, 23][f] + bob : 22 + bob;
  px(ctx, 10, gy, 8, 5, PAL.ink);
  px(ctx, 11, gy + 1, 6, 3, PAL.vbWhite);
  // syringe barrel
  px(ctx, 1, gy - 1, 11, 6, PAL.ink);
  px(ctx, 2, gy, 9, 4, PAL.vbMint);
  px(ctx, 4, gy + 1, 5, 2, PAL.toxBright);
  px(ctx, 3, gy + 1, 1, 2, PAL.white);
  // plunger
  px(ctx, 11, gy + 1, 3, 2, PAL.gunMetal);
  px(ctx, 13, gy, 2, 4, PAL.ink);
  // needle
  px(ctx, 0, gy + 1, 3, 2, PAL.gunLight);
  px(ctx, 0, gy + 1, 1, 1, PAL.white);
  if (atk && f === 0) {
    px(ctx, 0, gy, 1, 4, PAL.toxBright);
  } else if (atk && f === 1) {
    // Firing green burst
    px(ctx, 0, gy - 2, 5, 8, PAL.toxBright);
    px(ctx, 0, gy + 1, 3, 2, PAL.white);
    px(ctx, 1, gy - 4, 3, 2, PAL.toxMid);
    px(ctx, 1, gy + 5, 3, 2, PAL.toxMid);
  } else if (atk && f === 2) {
    px(ctx, 0, gy, 2, 2, PAL.toxMid);
    px(ctx, 2, gy - 2, 2, 2, PAL.toxMid);
  }
}

// =====================================================================
// MINI-BOSS 10 — SECURITY CHIEF MORTIMER (exo-suit + shoulder plasma cannon)
// =====================================================================

function drawMortimer(ctx: CanvasRenderingContext2D, f: number, atk: boolean): void {
  const bob = atk ? [0, -1, 2][f] : [0, -1, 0, 1][f];
  const step = atk ? 0 : [0, 3, 0, -3][f];
  px(ctx, 6, 44, 36, 4, 'rgba(13,9,20,0.45)');
  // Heavy armoured legs
  px(ctx, 12 + step, 32, 10, 13, PAL.ink);
  px(ctx, 13 + step, 33, 8, 10, PAL.vbNavy);
  px(ctx, 13 + step, 37, 8, 2, PAL.vbTeal);
  px(ctx, 11 + step, 42, 11, 3, PAL.hazardY);
  px(ctx, 14 + step, 42, 2, 3, PAL.hazardInk);
  px(ctx, 18 + step, 42, 2, 3, PAL.hazardInk);
  px(ctx, 26 - step, 32, 10, 13, PAL.ink);
  px(ctx, 27 - step, 33, 8, 10, PAL.labPanel);
  px(ctx, 27 - step, 37, 8, 2, PAL.vbTeal);
  px(ctx, 26 - step, 42, 11, 3, PAL.hazardY);
  px(ctx, 29 - step, 42, 2, 3, PAL.hazardInk);
  px(ctx, 33 - step, 42, 2, 3, PAL.hazardInk);
  // Torso exo-suit
  px(ctx, 10, 15 + bob, 28, 19, PAL.ink);
  px(ctx, 11, 16 + bob, 26, 17, PAL.vbNavy);
  px(ctx, 14, 19 + bob, 18, 11, PAL.labPanel);
  px(ctx, 14, 19 + bob, 18, 2, PAL.labLight);
  // Chest reactor core
  const coreC = f % 2 === 0 ? PAL.labCyan : PAL.vbTealBright;
  px(ctx, 20, 23 + bob, 6, 6, PAL.ink);
  px(ctx, 21, 24 + bob, 4, 4, coreC);
  px(ctx, 22, 25 + bob, 1, 1, PAL.white);
  // Hazard belt & chest stripe
  px(ctx, 11, 30 + bob, 26, 3, PAL.hazardY);
  for (let i = 0; i < 6; i++) px(ctx, 12 + i * 5, 30 + bob, 2, 3, PAL.hazardInk);
  // Big shoulder pads
  px(ctx, 5, 14 + bob, 10, 8, PAL.ink);
  px(ctx, 6, 15 + bob, 8, 6, PAL.vbNavy);
  px(ctx, 6, 16 + bob, 8, 2, PAL.vbTeal);
  px(ctx, 5, 18 + bob, 10, 2, PAL.ink);
  // Helmet with red visor
  px(ctx, 13, 8 + bob, 14, 11, PAL.ink);
  px(ctx, 14, 9 + bob, 12, 9, PAL.labPanel);
  px(ctx, 14, 9 + bob, 12, 3, PAL.vbNavy);
  px(ctx, 15, 13 + bob, 9, 3, PAL.ink);
  px(ctx, 16, 14 + bob, 7, 1, PAL.labRed);
  px(ctx, 17, 14 + bob, 2, 1, PAL.white);
  // Antenna
  px(ctx, 27, 5 + bob, 2, 5, PAL.ink);
  px(ctx, 27, 5 + bob, 1, 2, PAL.labRed);
  // Arm cannon (front left)
  px(ctx, 7, 22 + bob, 8, 7, PAL.ink);
  px(ctx, 8, 23 + bob, 6, 5, PAL.vbTealDark);
  px(ctx, 1, 22 + bob, 10, 7, PAL.ink);
  px(ctx, 2, 23 + bob, 8, 5, PAL.gunMetal);
  px(ctx, 2, 23 + bob, 8, 1, PAL.gunLight);
  px(ctx, 2, 26 + bob, 5, 2, PAL.labCyan);
  px(ctx, 0, 24 + bob, 3, 3, PAL.labCyan);
  if (atk && f === 1) {
    px(ctx, 0, 21 + bob, 4, 4, PAL.labCyan);
    px(ctx, 0, 25 + bob, 4, 4, PAL.labCyan);
    px(ctx, 0, 24 + bob, 2, 3, PAL.white);
  }
  // Shoulder plasma cannon (mounted on the right shoulder, barrel above the helmet)
  const recoil = atk && f === 1 ? 3 : atk && f === 2 ? 1 : 0;
  const cy = 1 + bob;
  // Mount housing on the (viewer-right) shoulder
  px(ctx, 29 + recoil, cy + 4, 12, 12, PAL.ink);
  px(ctx, 30 + recoil, cy + 5, 10, 10, PAL.gunMetal);
  px(ctx, 30 + recoil, cy + 5, 10, 2, PAL.gunLight);
  px(ctx, 31 + recoil, cy + 11, 8, 2, PAL.hazardY);
  px(ctx, 33 + recoil, cy + 11, 2, 2, PAL.hazardInk);
  px(ctx, 37 + recoil, cy + 11, 2, 2, PAL.hazardInk);
  // Long barrel pointing left above the helmet
  px(ctx, 4 + recoil, cy, 30, 8, PAL.ink);
  px(ctx, 5 + recoil, cy + 1, 28, 6, PAL.slate);
  px(ctx, 5 + recoil, cy + 1, 28, 2, PAL.gunLight);
  px(ctx, 5 + recoil, cy + 5, 28, 2, PAL.darkSlate);
  // Muzzle brake
  px(ctx, 2 + recoil, cy - 1, 5, 10, PAL.ink);
  px(ctx, 3 + recoil, cy, 3, 8, PAL.gunMetal);
  px(ctx, 3 + recoil, cy + 2, 2, 4, PAL.labCyan);
  // Plasma coils
  const coil = atk && f === 0 ? PAL.white : atk && f === 1 ? PAL.labCyan : f % 2 === 0 ? PAL.labCyan : PAL.vbTealBright;
  for (let i = 0; i < 5; i++) px(ctx, 9 + i * 5 + recoil, cy + 3, 3, 3, coil);
  if (atk && f === 0) {
    // Charging glow at muzzle
    px(ctx, 1, cy + 1, 5, 6, PAL.labCyan);
    px(ctx, 1, cy + 2, 3, 4, PAL.white);
  } else if (atk && f === 1) {
    // Firing flash
    px(ctx, 0, cy - 2, 8, 12, PAL.labCyan);
    px(ctx, 1, cy, 5, 8, PAL.white);
    px(ctx, 0, cy + 3, 4, 3, PAL.vbTealBright);
  } else if (atk && f === 2) {
    // Vents smoke
    px(ctx, 38, cy + 2, 3, 2, PAL.midGray);
    px(ctx, 39, cy - 1, 2, 2, PAL.slate);
    px(ctx, 0, cy + 3, 3, 2, PAL.labLight);
  }
}

// =====================================================================
// HYDRA BOSS (112x96)
// =====================================================================

type HeadPal = {
  main: string;
  light: string;
  dark: string;
  eye: string;
  maw: string;
  glow: string;
};

function drawHydraHeadShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  open: number,
  p: HeadPal,
): void {
  // Leaf crest on the back of the head
  ell(ctx, cx + 11, cy - 4, 7, 5, PAL.ink);
  ell(ctx, cx + 11, cy - 4, 5, 3, p.dark);
  px(ctx, cx + 15, cy - 8, 4, 3, PAL.ink);
  px(ctx, cx + 15, cy - 7, 3, 2, p.light);
  px(ctx, cx + 8, cy - 4, 2, 8, p.light);

  const jawDrop = open === 0 ? 0 : open === 1 ? 4 : 7;
  if (open > 0) {
    // Maw interior
    ell(ctx, cx - 4, cy + 2 + jawDrop * 0.6, 14, 3 + jawDrop * 0.6, p.maw);
    ell(ctx, cx - 4, cy + 2 + jawDrop * 0.6, 9, 1 + jawDrop * 0.4, p.glow);
  }
  // Lower jaw
  ell(ctx, cx - 4, cy + 5 + jawDrop, 12, 4, PAL.ink);
  ell(ctx, cx - 4, cy + 5 + jawDrop, 10, 2, p.dark);
  px(ctx, cx - 17, cy + 2 + jawDrop, 8, 5, PAL.ink);
  px(ctx, cx - 16, cy + 3 + jawDrop, 7, 3, p.dark);
  // Upper head & snout
  ell(ctx, cx, cy - 2, 14, 8, PAL.ink);
  ell(ctx, cx, cy - 2, 12, 6, p.main);
  ell(ctx, cx - 1, cy - 5, 9, 3, p.light);
  px(ctx, cx - 19, cy - 5, 9, 7, PAL.ink);
  px(ctx, cx - 18, cy - 4, 8, 5, p.main);
  px(ctx, cx - 18, cy - 4, 8, 1, p.light);
  // Teeth
  const ty = cy + 2;
  px(ctx, cx - 16, ty, 2, 3, PAL.bone);
  px(ctx, cx - 12, ty, 2, 2, PAL.bone);
  px(ctx, cx - 8, ty, 2, 3, PAL.bone);
  if (open > 1) {
    px(ctx, cx - 14, ty + jawDrop, 2, 3, PAL.bone);
    px(ctx, cx - 9, ty + jawDrop, 2, 2, PAL.bone);
    px(ctx, cx - 20, cy + 3, 2, 2, p.glow);
  }
  // Eye
  px(ctx, cx - 6, cy - 6, 6, 4, PAL.ink);
  px(ctx, cx - 5, cy - 5, 4, 3, p.eye);
  px(ctx, cx - 5, cy - 5, 1, 1, PAL.white);
  // Nostril + head spikes
  px(ctx, cx - 17, cy - 3, 2, 1, PAL.ink);
  px(ctx, cx - 2, cy - 12, 3, 4, PAL.ink);
  px(ctx, cx + 4, cy - 10, 3, 3, PAL.ink);
  px(ctx, cx - 2, cy - 11, 2, 2, p.light);
}

function limb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thick: number,
  color: string,
): void {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    px(ctx, x1 + (x2 - x1) * t - thick / 2, y1 + (y2 - y1) * t - thick / 2, thick, thick, color);
  }
}

function stroke(
  ctx: CanvasRenderingContext2D,
  pts: number[][],
  thick: number,
  color: string,
): void {
  for (let i = 0; i < pts.length - 1; i++) {
    limb(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], thick, color);
  }
}

type HydraMode = 'idle' | 'attack' | 'enrage' | 'core' | 'defeat';

function drawHydra(ctx: CanvasRenderingContext2D, mode: HydraMode, f: number): void {
  const dead = mode === 'defeat';
  const enr = mode === 'enrage' || mode === 'core';
  const coreOpen = mode === 'core';

  const trunk = dead ? PAL.slate : PAL.beanMid;
  const trunkLight = dead ? PAL.midGray : PAL.beanLight;
  const trunkDark = dead ? PAL.darkSlate : PAL.beanDark;
  const leafC = dead ? PAL.darkSlate : PAL.leafDark;
  const leafHi = dead ? PAL.midGray : (enr ? PAL.spore : PAL.leafBright);
  const vineC = dead ? PAL.slate : PAL.jungleMid;
  const vineHi = dead ? PAL.midGray : PAL.jungleLight;
  const glowC = dead ? PAL.darkSlate : enr ? PAL.sporeBright : PAL.toxic;
  const pulse = f % 2;

  // Ground shadow
  ell(ctx, 82, 92, 30, 5, 'rgba(13,9,20,0.45)');

  // Back leaves (behind the trunk)
  ell(ctx, 102, 64, 12, 20, PAL.ink);
  ell(ctx, 102, 64, 10, 18, leafC);
  px(ctx, 100, 50, 2, 26, leafHi);
  ell(ctx, 62, 78, 12, 10, PAL.ink);
  ell(ctx, 62, 78, 10, 8, leafC);
  px(ctx, 58, 74, 8, 2, leafHi);

  // Root mass
  ell(ctx, 84, 89, 29, 8, PAL.ink);
  ell(ctx, 84, 89, 27, 6, trunkDark);
  // Root tendrils
  px(ctx, 52, 88, 10, 5, PAL.ink);
  px(ctx, 53, 89, 8, 3, trunkDark);
  px(ctx, 54, 84, 5, 5, PAL.ink);
  px(ctx, 55, 85, 3, 4, trunk);
  px(ctx, 106, 88, 5, 5, PAL.ink);
  px(ctx, 107, 89, 3, 3, trunkDark);
  px(ctx, 96, 93, 12, 3, PAL.ink);
  px(ctx, 98, 93, 8, 2, trunkDark);
  // Glowing toxic cracks in the roots
  if (!dead) {
    px(ctx, 68, 89, 5, 2, glowC);
    px(ctx, 92, 91, 4, 2, glowC);
    px(ctx, 78, 90, 3, 1, enr ? PAL.sporeGlow : PAL.toxBright);
  }

  // Main trunk (tapered, twisted)
  for (let y = 40; y < 88; y += 4) {
    const t = (y - 40) / 48;
    const hw = 9 + Math.round(t * 8);
    px(ctx, 84 - hw - 1, y, hw * 2 + 2, 4, PAL.ink);
    px(ctx, 84 - hw, y, hw * 2, 4, trunk);
    px(ctx, 84 - hw + 2, y, 4, 4, trunkLight);
    px(ctx, 84 + hw - 5, y, 4, 4, trunkDark);
  }
  // Twisting vine lines around the trunk
  for (let y = 46; y < 86; y += 10) {
    const shift = ((y / 10) % 2 === 0 ? -1 : 1) * 4;
    px(ctx, 74 + shift, y, 16, 2, trunkDark);
    px(ctx, 76 + shift, y, 6, 1, trunkLight);
  }
  // Glowing veins / cracks
  if (!dead) {
    px(ctx, 79, 52, 2, 10 + pulse * 2, glowC);
    px(ctx, 86, 62, 2, 12, glowC);
    px(ctx, 82, 74, 2, 8 + pulse * 2, glowC);
    px(ctx, 90, 56, 4, 2, enr ? PAL.sporeGlow : PAL.toxBright);
  } else {
    px(ctx, 80, 58, 2, 14, PAL.ink);
    px(ctx, 88, 48, 2, 20, PAL.ink);
    px(ctx, 76, 72, 8, 2, PAL.ink);
  }
  // Trunk thorns, small leaves & coffee cherries
  px(ctx, 104, 56, 5, 3, PAL.ink);
  px(ctx, 105, 56, 3, 2, leafHi);
  px(ctx, 100, 70, 3, 3, dead ? PAL.slate : PAL.bloodBright);
  px(ctx, 101, 71, 1, 1, dead ? PAL.midGray : PAL.white);
  px(ctx, 65, 72, 3, 3, dead ? PAL.slate : PAL.blood);
  px(ctx, 96, 80, 3, 3, dead ? PAL.slate : PAL.bloodBright);
  px(ctx, 64, 66, 5, 3, PAL.ink);
  px(ctx, 65, 67, 3, 2, leafC);
  px(ctx, 98, 74, 4, 4, PAL.ink);
  px(ctx, 99, 75, 2, 2, PAL.bone);

  // ---- Three heads on stalks -------------------------------------
  // Base head anchors
  const bases: number[][] = [
    [34, 12],
    [20, 44],
    [40, 67],
  ];
  // Per-frame offsets for each head + mouth state: [dx, dy, mouthOpen]
  let offs: number[][][];
  if (mode === 'idle') {
    offs = [
      [[0, 1, 0], [1, 0, 1], [0, -1, 0]],
      [[-1, 1, 0], [1, 2, 0], [1, 0, 0]],
      [[0, 0, 0], [0, 1, 1], [0, 2, 0]],
      [[1, 1, 1], [-1, 0, 0], [-1, 0, 1]],
    ];
  } else if (mode === 'attack') {
    offs = [
      [[8, -6, 1], [6, -4, 1], [7, -3, 1]],
      [[-8, 1, 2], [-6, 2, 2], [-8, 0, 2]],
      [[-10, 2, 2], [-8, 4, 2], [-10, 1, 2]],
      [[-3, 0, 1], [-2, 1, 1], [-3, 0, 1]],
    ];
  } else if (mode === 'enrage') {
    offs = [
      [[-4, -5, 2], [4, 3, 2], [6, -4, 2]],
      [[3, 4, 2], [-5, -3, 2], [-4, 5, 2]],
      [[-5, 2, 2], [5, 2, 2], [4, 3, 2]],
      [[4, -3, 1], [-3, 3, 2], [3, -4, 2]],
    ];
  } else if (mode === 'core') {
    offs = [
      [[5, 4, 1], [3, 6, 1], [6, 3, 0]],
      [[6, 3, 1], [4, 5, 1], [7, 2, 0]],
      [[4, 5, 0], [2, 7, 1], [6, 4, 0]],
      [[5, 4, 1], [3, 6, 1], [5, 3, 0]],
    ];
  } else {
    offs = [
      [[2, 12, 0], [3, 14, 0], [2, 10, 0]],
      [[3, 14, 0], [4, 16, 0], [3, 12, 0]],
      [[2, 15, 0], [3, 17, 0], [2, 13, 0]],
      [[3, 13, 0], [4, 15, 0], [3, 11, 0]],
    ];
  }
  const o = offs[f % 4];

  const headPal: HeadPal = dead
    ? {
        main: PAL.jungleTeal,
        light: PAL.jungleMid,
        dark: PAL.jungleDeep,
        eye: PAL.darkSlate,
        maw: PAL.jungleDeep,
        glow: PAL.jungleDeep,
      }
    : enr
      ? {
          main: PAL.jungleLight,
          light: PAL.leafBright,
          dark: PAL.jungleMid,
          eye: PAL.sporeGlow,
          maw: PAL.sporeDark,
          glow: PAL.sporeBright,
        }
      : {
          main: PAL.jungleLight,
          light: PAL.leafBright,
          dark: PAL.jungleMid,
          eye: PAL.toxBright,
          maw: PAL.sporeDark,
          glow: PAL.toxic,
        };

  const headPos: number[][] = [];
  for (let i = 0; i < 3; i++) {
    headPos.push([
      bases[i][0] + o[i][0],
      bases[i][1] + o[i][1],
      o[i][2],
    ]);
  }
  const anchors: number[][] = [
    [78, 44],
    [74, 54],
    [76, 64],
  ];
  const mids: number[][][] = [
    [[68, 30], [58, 18]],
    [[56, 48], [42, 44]],
    [[62, 68], [54, 70]],
  ];
  for (let i = 0; i < 3; i++) {
    const hp = headPos[i];
    const endX = hp[0] + 12;
    const endY = hp[1];
    const pts = [
      anchors[i],
      mids[i][0],
      mids[i][1],
      [endX, endY],
    ];
    // Ink outline, vine body, highlight
    stroke(ctx, pts, 10, PAL.ink);
    stroke(ctx, pts, 7, dead ? PAL.slate : vineC);
    stroke(ctx, pts.map((q) => [q[0], q[1] - 1]), 2, dead ? PAL.midGray : vineHi);
    // Thorns along the stalk
    const mx = mids[i][0];
    px(ctx, mx[0] - 4, mx[1] - 6, 3, 4, PAL.ink);
    px(ctx, mx[0] - 4, mx[1] - 5, 2, 2, dead ? PAL.midGray : PAL.bone);
    px(ctx, mids[i][1][0] - 2, mids[i][1][1] + 3, 3, 4, PAL.ink);
    px(ctx, mids[i][1][0] - 2, mids[i][1][1] + 4, 2, 2, dead ? PAL.midGray : PAL.bone);
  }
  // Heads (drawn after stalks so they sit on top)
  for (let i = 0; i < 3; i++) {
    const hp = headPos[i];
    drawHydraHeadShape(ctx, hp[0], hp[1], hp[2], headPal);
  }

  // ---- Flower core with Dr. Kross fused inside --------------------
  const fcx = 86;
  const fcy = 30 + (dead ? 4 : 0) + (mode === 'idle' ? (pulse === 0 ? 0 : -1) : 0);
  const petalR = coreOpen ? 21 : enr ? 17 : dead ? 15 : 13;
  const petals = 8;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2 + (dead ? 0.2 : 0) + (enr ? f * 0.12 : 0);
    const pxp = fcx + Math.cos(a) * petalR;
    const pyp = fcy + Math.sin(a) * petalR * 0.85;
    const pw = coreOpen ? 11 : 9;
    const ph = coreOpen ? 8 : 7;
    const fill = dead ? PAL.slate : coreOpen ? PAL.fleshDark : PAL.flesh;
    const hi = dead ? PAL.midGray : coreOpen ? PAL.flesh : enr ? PAL.sporeBright : PAL.fleshLight;
    ell(ctx, pxp, pyp, pw + 1, ph + 1, PAL.ink);
    ell(ctx, pxp, pyp, pw, ph, fill);
    ell(ctx, pxp - 1, pyp - 2, Math.max(2, pw - 5), Math.max(1, ph - 4), hi);
  }
  // Core socket
  ell(ctx, fcx, fcy, 13, 11, PAL.ink);
  ell(ctx, fcx, fcy, 11, 9, dead ? PAL.darkSlate : PAL.sporeDark);
  if (!dead) {
    ell(ctx, fcx, fcy + 4, 9, 5, enr ? PAL.spore : PAL.sporeBright);
  }

  // --- Dr. Kross fused into the flower ---
  const kBob = dead ? 5 : mode === 'idle' ? (pulse === 0 ? 0 : -1) : 0;
  const ky = fcy + kBob;
  if (coreOpen) ell(ctx, fcx, ky + 4, 17, 15, 'rgba(125,255,74,0.16)');
  // Suit shoulders / torso rising out of the flower
  px(ctx, fcx - 10, ky + 6, 20, 10, PAL.ink);
  px(ctx, fcx - 9, ky + 7, 18, 8, PAL.krossSuit);
  px(ctx, fcx - 9, ky + 7, 3, 8, PAL.krossSuitLight);
  px(ctx, fcx + 6, ky + 7, 3, 8, PAL.krossSuitLight);
  // White collar
  px(ctx, fcx - 4, ky + 6, 8, 2, PAL.vbWhite);
  if (dead) {
    px(ctx, fcx - 8, ky + 5, 16, 4, PAL.ink);
  }
  // Neck
  px(ctx, fcx - 2, ky + 4, 4, 3, PAL.boneShade);
  // Flowing white hair (back layer) — unmistakable Kross silhouette
  px(ctx, fcx - 9, ky - 9, 18, 13, PAL.ink);
  px(ctx, fcx - 8, ky - 8, 16, 11, dead ? PAL.midGray : PAL.krossHair);
  px(ctx, fcx - 8, ky - 8, 16, 2, dead ? PAL.lightGray : PAL.white);
  px(ctx, fcx - 8, ky - 6, 2, 12, dead ? PAL.midGray : PAL.krossHairShade);
  px(ctx, fcx + 5, ky - 6, 3, 13, dead ? PAL.midGray : PAL.krossHairShade);
  // Head
  px(ctx, fcx - 5, ky - 6, 10, 12, PAL.ink);
  px(ctx, fcx - 4, ky - 5, 8, 10, dead ? PAL.boneShade : PAL.bone);
  // Slicked fringe / hairline
  px(ctx, fcx - 4, ky - 5, 8, 2, dead ? PAL.midGray : PAL.krossHair);
  px(ctx, fcx + 2, ky - 4, 2, 4, dead ? PAL.midGray : PAL.krossHairShade);
  px(ctx, fcx - 4, ky - 3, 8, 1, PAL.ink);
  // Face: normal eye + glowing mutagen eye
  if (dead) {
    px(ctx, fcx - 3, ky, 2, 1, PAL.ink);
    px(ctx, fcx + 1, ky, 2, 1, PAL.ink);
    px(ctx, fcx - 2, ky + 3, 4, 1, PAL.ink);
  } else {
    px(ctx, fcx - 3, ky - 1, 2, 2, PAL.ink);
    px(ctx, fcx - 3, ky - 1, 1, 1, PAL.white);
    // Mutagen eye glows
    px(ctx, fcx + 1, ky - 1, 3, 2, enr ? PAL.sporeGlow : PAL.krossGreen);
    px(ctx, fcx + 1, ky - 1, 1, 1, PAL.white);
    if (enr) px(ctx, fcx + 1, ky - 3, 3, 2, 'rgba(125,255,74,0.45)');
    // Mouth
    if (mode === 'enrage' || coreOpen) {
      px(ctx, fcx - 2, ky + 2, 5, 3, PAL.ink);
      px(ctx, fcx - 1, ky + 2, 3, 1, PAL.white);
    } else {
      px(ctx, fcx - 2, ky + 3, 4, 1, PAL.krossLip);
    }
  }

  // Phase 3 core: exposed glowing mutagen heart (large, unmistakable)
  if (coreOpen) {
    const heartC = pulse === 0 ? PAL.krossGreen : PAL.toxBright;
    ell(ctx, fcx, ky + 10, 10 + pulse, 8 + pulse, PAL.ink);
    ell(ctx, fcx, ky + 10, 8 + pulse, 6 + pulse, PAL.krossGreen);
    ell(ctx, fcx, ky + 10, 5 + pulse, 4, PAL.toxBright);
    ell(ctx, fcx, ky + 10, 2 + pulse, 2, PAL.white);
    // Pulsing light rays
    px(ctx, fcx - 20 - pulse * 2, ky + 9, 9, 3, 'rgba(125,255,74,0.65)');
    px(ctx, fcx + 12 + pulse * 2, ky + 9, 9, 3, 'rgba(125,255,74,0.65)');
    px(ctx, fcx - 1, ky - 18 - pulse * 2, 3, 7, 'rgba(125,255,74,0.65)');
    px(ctx, fcx - 12, ky + 3, 3, 6, 'rgba(125,255,74,0.45)');
    px(ctx, fcx + 10, ky + 3, 3, 6, 'rgba(125,255,74,0.45)');
  } else if (!dead) {
    // Subtle core glow through the petals
    px(ctx, fcx - 1, ky + 9, 2, 2, pulse === 0 ? PAL.krossGreen : PAL.toxBright);
  }

  // Enrage: glowing veins & spore sparks all over
  if (mode === 'enrage') {
    px(ctx, 100, 48 + pulse * 2, 2, 10, PAL.sporeBright);
    px(ctx, 70, 56, 8, 2, PAL.sporeBright);
    px(ctx, 8 + pulse * 3, 20, 3, 3, PAL.sporeGlow);
    px(ctx, 100 - pulse * 2, 16, 2, 2, PAL.toxBright);
    px(ctx, 52, 4 + pulse * 2, 2, 2, PAL.sporeBright);
    px(ctx, 60, 84 - pulse * 2, 3, 2, PAL.sporeGlow);
  }
  if (mode === 'attack') {
    // Venom spatter in front of the heads
    px(ctx, 0 + f * 2, 48, 2, 2, PAL.toxBright);
    px(ctx, 2 + f, 58, 2, 2, PAL.toxMid);
    px(ctx, 0, 28 + f, 2, 2, PAL.toxBright);
  }
  if (mode === 'defeat') {
    // Explosions & debris per frame
    if (f === 0) {
      ell(ctx, 77, 44, 9, 8, PAL.molten);
      ell(ctx, 77, 44, 5, 4, PAL.moltenBright);
      ell(ctx, 77, 44, 2, 2, PAL.white);
      ell(ctx, 96, 64, 5, 5, PAL.bloodBright);
    } else if (f === 1) {
      ell(ctx, 71, 37, 11, 9, PAL.ink);
      ell(ctx, 71, 37, 9, 7, PAL.orange);
      ell(ctx, 71, 37, 5, 4, PAL.goldBright);
      ell(ctx, 71, 37, 2, 2, PAL.white);
      ell(ctx, 102, 54, 8, 7, PAL.molten);
      ell(ctx, 102, 54, 4, 4, PAL.moltenBright);
      ell(ctx, 85, 19, 6, 5, PAL.bloodBright);
    } else if (f === 2) {
      ell(ctx, 63, 48, 8, 7, PAL.orange);
      ell(ctx, 63, 48, 4, 3, PAL.goldBright);
      ell(ctx, 96, 33, 10, 8, PAL.orange);
      ell(ctx, 96, 33, 5, 4, PAL.moltenBright);
      ell(ctx, 81, 80, 6, 5, PAL.goldBright);
      ell(ctx, 33, 33, 4, 4, PAL.midGray);
    } else {
      ell(ctx, 66, 60, 7, 5, PAL.moltenDark);
      ell(ctx, 66, 60, 4, 3, PAL.molten);
      ell(ctx, 95, 44, 6, 5, PAL.molten);
      ell(ctx, 86, 15, 5, 4, PAL.midGray);
      ell(ctx, 48, 86, 5, 3, PAL.slate);
      // Falling petals
      px(ctx, 96, 84, 4, 3, PAL.flesh);
      px(ctx, 66, 20, 4, 3, PAL.fleshDark);
    }
  }
}

// =====================================================================
// WORLD 2 OVERWORLD MAP HYDRA SILHOUETTE (96x72, 4f)
// =====================================================================

function drawMapHydra(ctx: CanvasRenderingContext2D, f: number): void {
  const sway = [-1, 0, 1, 0][f];
  const pulse = f % 2;
  const dark = PAL.jungleDeep;
  const mid = PAL.jungleTeal;
  const hi = PAL.jungleMid;
  const p: HeadPal = {
    main: mid,
    light: hi,
    dark: dark,
    eye: PAL.toxBright,
    maw: PAL.sporeDark,
    glow: PAL.toxMid,
  };
  // Base roots
  ell(ctx, 66, 68, 22, 5, 'rgba(13,9,20,0.45)');
  ell(ctx, 66, 66, 20, 5, PAL.ink);
  ell(ctx, 66, 66, 18, 3, dark);
  // Body blob
  ell(ctx, 66, 52, 17, 16, PAL.ink);
  ell(ctx, 66, 52, 15, 14, mid);
  ell(ctx, 62, 46, 8, 7, hi);
  // Stalks to three heads
  const heads = [
    [28, 14 + sway],
    [15, 34 - sway],
    [28, 52 + sway],
  ];
  const anchors = [[58, 40], [56, 48], [58, 56]];
  const mids = [
    [[48, 24], [40, 16]],
    [[42, 38], [32, 34]],
    [[46, 54], [38, 54]],
  ];
  for (let i = 0; i < 3; i++) {
    const hp = heads[i];
    const pts = [anchors[i], mids[i][0], mids[i][1], [hp[0] + 9, hp[1]]];
    stroke(ctx, pts, 7, PAL.ink);
    stroke(ctx, pts, 5, mid);
    stroke(ctx, pts, 1, hi);
  }
  for (let i = 0; i < 3; i++) {
    drawHydraHeadShape(ctx, heads[i][0], heads[i][1], pulse, p);
  }
  // Flower core glowing
  ell(ctx, 68, 42, 8, 7, PAL.ink);
  ell(ctx, 68, 42, 6, 5, PAL.spore);
  ell(ctx, 68, 42, 4, 3, pulse === 0 ? PAL.krossGreen : PAL.toxBright);
  px(ctx, 67, 41, 2, 2, PAL.white);
  // Glow motes
  px(ctx, 12 + f * 2, 8, 2, 2, PAL.toxBright);
  px(ctx, 86 - f * 2, 18, 2, 2, PAL.toxMid);
  px(ctx, 82, 48 - f * 2, 2, 2, PAL.sporeBright);
  px(ctx, 8, 56, 2, 2, PAL.toxMid);
}

// =====================================================================
// MAIN EXPORT
// =====================================================================

export function generateWorld2Sprites(scene: Phaser.Scene): void {
  // =================================================================
  // 1. SPORELING (32x32)
  // =================================================================
  registerSheet(scene, 'sporeling-move', 32, 32, 6, (ctx, f) => {
    const bob = [0, -1, 0, 1, 0, -1][f];
    const legA = [0, -2, 2, 0, 2, -2][f];
    const legB = [0, 2, -2, 0, -2, 2][f];
    const squash = [0, 0, 1, 0, 0, -1][f];
    drawSporeling(ctx, { bob, legA, legB, squash, mouth: f === 2 });
  });
  registerSheet(scene, 'sporeling-attack', 32, 32, 3, (ctx, f) => {
    if (f === 0) {
      // Crouch windup
      drawSporeling(ctx, { bob: 3, legA: 1, legB: -1, squash: 1, mouth: true });
      px(ctx, 12, 26, 8, 2, PAL.sporeBright);
    } else if (f === 1) {
      // Spring up
      drawSporeling(ctx, { bob: -2, legA: 0, legB: 0, squash: -1, mouth: true });
      px(ctx, 8, 28, 4, 2, PAL.spore);
      px(ctx, 20, 28, 4, 2, PAL.spore);
    } else {
      // Airborne leap pose (spore puff trail below)
      drawSporeling(ctx, {
        bob: -4,
        legA: -3,
        legB: -3,
        squash: 0,
        mouth: true,
        leap: true,
        tilt: 2,
      });
      ell(ctx, 24, 27, 5, 3, PAL.sporeDark);
      ell(ctx, 24, 26, 3, 2, PAL.spore);
      ell(ctx, 7, 28, 4, 2, PAL.sporeDark);
      px(ctx, 26, 23, 2, 2, PAL.sporeBright);
      px(ctx, 6, 25, 2, 2, PAL.sporeBright);
      px(ctx, 14, 29, 4, 2, PAL.spore);
    }
  });
  registerSheet(scene, 'sporeling-death', 32, 32, 5, (ctx, f) => {
    if (f === 0) {
      // Hit flash — cracking white
      ell(ctx, 16, 18, 13, 12, PAL.ink);
      ell(ctx, 16, 18, 11, 10, PAL.white);
      px(ctx, 11, 14, 4, 4, PAL.sporeBright);
      px(ctx, 18, 18, 5, 4, PAL.sporeBright);
      px(ctx, 14, 22, 5, 3, PAL.spore);
      px(ctx, 8, 22, 4, 2, PAL.bone);
    } else if (f === 1) {
      // Cap pops off, body splits, spore gush
      dome(ctx, 10, 9, 20, 9, PAL.spore, PAL.sporeBright, PAL.sporeDark);
      px(ctx, 14, 12, 8, 13, PAL.ink);
      px(ctx, 15, 13, 6, 10, PAL.zSkin);
      px(ctx, 8, 17, 10, 9, PAL.sporeBright);
      px(ctx, 18, 13, 9, 11, PAL.spore);
      px(ctx, 12, 21, 7, 6, PAL.sporeGlow);
      px(ctx, 5, 21, 4, 3, PAL.bone);
      px(ctx, 23, 24, 4, 3, PAL.zSkinDark);
    } else if (f === 2) {
      // Full spore burst
      ell(ctx, 16, 16, 14, 12, PAL.sporeDark);
      ell(ctx, 16, 16, 12, 10, PAL.spore);
      ell(ctx, 14, 15, 7, 6, PAL.sporeBright);
      ell(ctx, 13, 14, 4, 3, PAL.sporeGlow);
      px(ctx, 3, 8, 4, 3, PAL.bone);
      px(ctx, 25, 10, 4, 3, PAL.zSkinDark);
      px(ctx, 6, 26, 5, 3, PAL.leafDark);
      px(ctx, 22, 25, 4, 4, PAL.toxDark);
      px(ctx, 16, 4, 3, 3, PAL.sporeGlow);
    } else if (f === 3) {
      // Dissipating cloud, debris settles
      ell(ctx, 16, 22, 12, 6, PAL.sporeDark);
      ell(ctx, 16, 21, 10, 4, PAL.spore);
      px(ctx, 10, 20, 6, 2, PAL.sporeBright);
      px(ctx, 22, 14, 3, 3, PAL.spore);
      px(ctx, 6, 18, 2, 2, PAL.sporeBright);
      px(ctx, 5, 27, 4, 3, PAL.bone);
      px(ctx, 23, 27, 4, 2, PAL.zSkinDark);
    } else {
      // Lingering spore puddle
      px(ctx, 4, 27, 24, 4, PAL.sporeDark);
      px(ctx, 6, 26, 16, 4, PAL.spore);
      px(ctx, 9, 27, 8, 2, PAL.sporeBright);
      px(ctx, 21, 24, 4, 4, PAL.bone);
      px(ctx, 7, 23, 2, 2, PAL.spore);
      px(ctx, 17, 22, 2, 2, PAL.sporeBright);
    }
  });

  // =================================================================
  // 2. VINELASHER (32x32)
  // =================================================================
  registerSheet(scene, 'vinelasher-move', 32, 32, 4, (ctx, f) => {
    const bob = [0, 0, 1, 0][f];
    const arm = [0, 1, 0, -1][f];
    drawVinelasher(ctx, { bob, arm, whip: 0 });
  });
  registerSheet(scene, 'vinelasher-attack', 32, 32, 4, (ctx, f) => {
    if (f === 0) drawVinelasher(ctx, { bob: 0, arm: 0, whip: 1 });
    else if (f === 1) drawVinelasher(ctx, { bob: -1, arm: 1, whip: 2 });
    else if (f === 2) drawVinelasher(ctx, { bob: 1, arm: 0, whip: 3 });
    else drawVinelasher(ctx, { bob: 0, arm: 0, whip: 4 });
  });
  registerSheet(scene, 'vinelasher-death', 32, 32, 5, (ctx, f) => {
    if (f === 0) {
      // Hit recoil with sap splatter
      px(ctx, 11, 10, 11, 18, PAL.ink);
      px(ctx, 12, 11, 9, 15, PAL.bean);
      px(ctx, 14, 14, 4, 8, PAL.beanMid);
      px(ctx, 10, 4, 13, 8, PAL.ink);
      px(ctx, 11, 5, 11, 6, PAL.zSkinDark);
      px(ctx, 12, 8, 9, 2, PAL.ink);
      px(ctx, 6, 14, 6, 4, PAL.acidMid);
      px(ctx, 21, 18, 6, 5, PAL.toxBright);
      px(ctx, 24, 12, 3, 3, PAL.acidMid);
      px(ctx, 8, 20, 4, 4, PAL.toxMid);
    } else if (f === 1) {
      // Trunk splitting with acid glow
      px(ctx, 10, 8, 13, 20, PAL.ink);
      px(ctx, 11, 9, 5, 18, PAL.bean);
      px(ctx, 18, 10, 4, 16, PAL.beanDark);
      px(ctx, 15, 10, 2, 18, PAL.acidMid);
      px(ctx, 12, 14, 3, 6, PAL.toxBright);
      px(ctx, 20, 12, 4, 4, PAL.acidMid);
      px(ctx, 5, 6, 6, 5, PAL.leafBright);
      px(ctx, 22, 4, 5, 5, PAL.leafDark);
    } else if (f === 2) {
      // Falling apart — leaves & chunks flying
      ell(ctx, 12, 24, 9, 4, PAL.ink);
      ell(ctx, 12, 24, 7, 2, PAL.acidMid);
      px(ctx, 4, 8, 7, 5, PAL.ink);
      px(ctx, 5, 9, 5, 3, PAL.leafBright);
      px(ctx, 20, 5, 8, 6, PAL.ink);
      px(ctx, 21, 6, 6, 4, PAL.leafDark);
      px(ctx, 24, 16, 6, 5, PAL.ink);
      px(ctx, 25, 17, 4, 3, PAL.leafBright);
      px(ctx, 14, 10, 5, 6, PAL.beanMid);
      px(ctx, 16, 12, 3, 3, PAL.bean);
      px(ctx, 9, 15, 4, 4, PAL.toxBright);
      px(ctx, 19, 22, 4, 3, PAL.acidBright);
      px(ctx, 2, 18, 4, 3, PAL.leafDark);
    } else if (f === 3) {
      // Pile of leaves + sap puddle
      px(ctx, 3, 26, 26, 5, PAL.ink);
      px(ctx, 5, 25, 20, 4, PAL.acidDark);
      px(ctx, 7, 25, 14, 2, PAL.acidMid);
      px(ctx, 10, 26, 6, 1, PAL.toxBright);
      ell(ctx, 11, 22, 7, 4, PAL.ink);
      ell(ctx, 11, 22, 5, 2, PAL.leafDark);
      px(ctx, 8, 20, 4, 3, PAL.leafBright);
      px(ctx, 18, 21, 8, 4, PAL.ink);
      px(ctx, 19, 22, 6, 2, PAL.jungleMid);
      px(ctx, 23, 19, 4, 3, PAL.leafDark);
      px(ctx, 13, 17, 4, 4, PAL.bean);
    } else {
      // Sap puddle with bones & sprout
      px(ctx, 3, 27, 26, 4, PAL.acidDark);
      px(ctx, 6, 26, 18, 4, PAL.acidMid);
      px(ctx, 9, 27, 8, 2, PAL.toxBright);
      px(ctx, 20, 25, 5, 4, PAL.bone);
      px(ctx, 8, 24, 3, 3, PAL.boneShade);
      px(ctx, 14, 22, 3, 4, PAL.beanDark);
      px(ctx, 14, 20, 5, 2, PAL.leafDark);
      px(ctx, 16, 19, 2, 2, PAL.leafBright);
      px(ctx, 5, 23, 2, 2, PAL.acidBright);
    }
  });

  // =================================================================
  // 3. SLIMER (32x32)
  // =================================================================
  registerSheet(scene, 'slimer-move', 32, 32, 6, (ctx, f) => {
    const shapes = [
      { cx: 16, by: 29, w: 26, h: 20 },
      { cx: 16, by: 29, w: 22, h: 24 },
      { cx: 16, by: 26, w: 20, h: 26 },
      { cx: 16, by: 29, w: 28, h: 18 },
      { cx: 16, by: 29, w: 24, h: 22 },
      { cx: 16, by: 29, w: 26, h: 21 },
    ];
    const s = shapes[f];
    drawSlimerShape(ctx, s.cx, s.by, s.w, s.h, 0);
  });
  registerSheet(scene, 'slimer-attack', 32, 32, 3, (ctx, f) => {
    if (f === 0) {
      drawSlimerShape(ctx, 16, 29, 24, 26, 1);
      px(ctx, 8, 4, 2, 2, PAL.toxBright);
    } else if (f === 1) {
      drawSlimerShape(ctx, 15, 29, 26, 24, 3);
      px(ctx, 6, 14, 4, 4, PAL.acidBright);
      px(ctx, 12, 15, 4, 3, PAL.toxBright);
    } else {
      drawSlimerShape(ctx, 13, 29, 22, 25, 4);
      px(ctx, 2, 20, 5, 5, PAL.toxMid);
      px(ctx, 1, 21, 3, 3, PAL.acidBright);
      px(ctx, 5, 14, 3, 3, PAL.toxBright);
    }
  });
  registerSheet(scene, 'slimer-death', 32, 32, 5, (ctx, f) => {
    if (f === 0) {
      // White flash, cracked
      ell(ctx, 16, 19, 14, 11, PAL.ink);
      ell(ctx, 16, 19, 12, 9, PAL.white);
      px(ctx, 10, 14, 3, 3, PAL.toxBright);
      px(ctx, 18, 20, 3, 3, PAL.toxBright);
      px(ctx, 14, 10, 2, 6, PAL.toxMid);
      px(ctx, 12, 22, 8, 2, PAL.toxMid);
    } else if (f === 1) {
      // Splitting down the middle
      px(ctx, 15, 8, 3, 22, PAL.ink);
      ell(ctx, 9, 21, 8, 9, PAL.ink);
      ell(ctx, 9, 21, 6, 7, PAL.toxMid);
      ell(ctx, 7, 17, 4, 3, PAL.toxic);
      ell(ctx, 23, 21, 8, 9, PAL.ink);
      ell(ctx, 23, 21, 6, 7, PAL.toxMid);
      ell(ctx, 21, 17, 4, 3, PAL.toxic);
      px(ctx, 12, 28, 8, 3, PAL.toxDark);
      px(ctx, 5, 12, 3, 4, PAL.toxBright);
      px(ctx, 24, 11, 3, 4, PAL.acidBright);
      // Skull tumbling out
      px(ctx, 14, 4, 6, 6, PAL.bone);
      px(ctx, 15, 6, 1, 1, PAL.ink);
      px(ctx, 18, 6, 1, 1, PAL.ink);
    } else if (f === 2) {
      // Two blobs flying apart + droplets
      ell(ctx, 6, 22, 6, 7, PAL.ink);
      ell(ctx, 6, 22, 4, 5, PAL.toxMid);
      px(ctx, 4, 18, 3, 2, PAL.toxic);
      ell(ctx, 26, 22, 6, 7, PAL.ink);
      ell(ctx, 26, 22, 4, 5, PAL.toxMid);
      px(ctx, 24, 18, 3, 2, PAL.toxic);
      px(ctx, 14, 12, 4, 4, PAL.acidBright);
      px(ctx, 14, 20, 3, 3, PAL.toxBright);
      px(ctx, 20, 8, 3, 3, PAL.toxMid);
      px(ctx, 10, 4, 2, 2, PAL.boneShade);
      px(ctx, 16, 29, 12, 3, PAL.toxDark);
    } else if (f === 3) {
      // Two small slimelets re-forming + puddle
      px(ctx, 6, 27, 20, 4, PAL.ink);
      px(ctx, 8, 26, 16, 3, PAL.toxDark);
      px(ctx, 10, 27, 8, 1, PAL.toxMid);
      ell(ctx, 8, 24, 5, 4, PAL.ink);
      ell(ctx, 8, 24, 3, 2, PAL.toxMid);
      px(ctx, 7, 23, 2, 1, PAL.toxBright);
      ell(ctx, 24, 24, 5, 4, PAL.ink);
      ell(ctx, 24, 24, 3, 2, PAL.toxMid);
      px(ctx, 23, 23, 2, 1, PAL.toxBright);
      px(ctx, 15, 22, 3, 3, PAL.toxMid);
      px(ctx, 17, 15, 2, 2, PAL.acidBright);
    } else {
      // Acid pool with skull & bubbles
      px(ctx, 3, 27, 26, 4, PAL.ink);
      px(ctx, 5, 26, 22, 4, PAL.toxDark);
      px(ctx, 7, 26, 14, 3, PAL.toxMid);
      px(ctx, 10, 27, 6, 1, PAL.toxic);
      px(ctx, 19, 24, 7, 6, PAL.boneShade);
      px(ctx, 20, 24, 5, 4, PAL.bone);
      px(ctx, 21, 26, 1, 1, PAL.ink);
      px(ctx, 24, 26, 1, 1, PAL.ink);
      px(ctx, 10, 23, 3, 3, PAL.toxBright);
      px(ctx, 6, 22, 2, 2, PAL.acidBright);
    }
  });

  // =================================================================
  // 4. SLIMELET (16x16)
  // =================================================================
  registerSheet(scene, 'slimelet-move', 16, 16, 4, (ctx, f) => {
    const shapes = [
      { by: 15, w: 12, h: 9 },
      { by: 15, w: 10, h: 11 },
      { by: 12, w: 9, h: 12 },
      { by: 15, w: 13, h: 8 },
    ];
    const s = shapes[f];
    drawSlimelet(ctx, { by: s.by, w: s.w, h: s.h });
  });
  registerSheet(scene, 'slimelet-attack', 16, 16, 2, (ctx, f) => {
    if (f === 0) drawSlimelet(ctx, { by: 15, w: 10, h: 12, mouth: true });
    else {
      drawSlimelet(ctx, { by: 14, w: 9, h: 12, mouth: true });
      px(ctx, 0, 6, 3, 3, PAL.toxMid);
      px(ctx, 0, 7, 2, 2, PAL.acidBright);
    }
  });
  registerSheet(scene, 'slimelet-death', 16, 16, 4, (ctx, f) => {
    if (f === 0) {
      ell(ctx, 8, 9, 7, 6, PAL.ink);
      ell(ctx, 8, 9, 5, 4, PAL.white);
      px(ctx, 5, 8, 2, 2, PAL.toxBright);
    } else if (f === 1) {
      // Pop halves
      ell(ctx, 4, 8, 4, 4, PAL.ink);
      ell(ctx, 4, 8, 2, 2, PAL.toxMid);
      ell(ctx, 12, 9, 4, 4, PAL.ink);
      ell(ctx, 12, 9, 2, 2, PAL.toxMid);
      px(ctx, 7, 3, 2, 2, PAL.acidBright);
      px(ctx, 9, 11, 2, 2, PAL.toxBright);
      px(ctx, 2, 13, 2, 2, PAL.toxMid);
    } else if (f === 2) {
      // Droplets falling
      px(ctx, 3, 4, 2, 2, PAL.toxMid);
      px(ctx, 7, 8, 2, 2, PAL.toxBright);
      px(ctx, 11, 3, 2, 2, PAL.toxMid);
      px(ctx, 5, 12, 3, 2, PAL.acidBright);
      px(ctx, 10, 11, 3, 2, PAL.toxMid);
      px(ctx, 8, 14, 4, 1, PAL.toxDark);
    } else {
      px(ctx, 2, 13, 12, 3, PAL.ink);
      px(ctx, 3, 12, 10, 3, PAL.toxDark);
      px(ctx, 5, 13, 5, 1, PAL.toxMid);
      px(ctx, 9, 11, 2, 2, PAL.toxBright);
    }
  });

  // =================================================================
  // 5. LABTROOPER (32x32)
  // =================================================================
  registerSheet(scene, 'labtrooper-move', 32, 32, 6, (ctx, f) => {
    const bob = [0, -1, 0, 1, 0, -1][f];
    const legA = [0, -3, -4, 0, 3, 3][f];
    const legB = [0, 3, 3, 0, -3, -4][f];
    drawLabTrooper(ctx, { bob, legA, legB, pose: 'walk' });
  });
  registerSheet(scene, 'labtrooper-attack', 32, 32, 3, (ctx, f) => {
    if (f === 0) drawLabTrooper(ctx, { bob: 0, legA: -1, legB: 1, pose: 'aim' });
    else if (f === 1) drawLabTrooper(ctx, { bob: 0, legA: -1, legB: 1, pose: 'fire' });
    else drawLabTrooper(ctx, { bob: 1, legA: -1, legB: 1, pose: 'recoil' });
  });
  registerSheet(scene, 'labtrooper-death', 32, 32, 5, (ctx, f) => {
    if (f === 0) {
      // Hit flash — white silhouette
      // Full-body white hit flash (keeps helmet, tank, boots, rifle silhouette)
      px(ctx, 9, 3, 14, 12, PAL.ink);
      px(ctx, 10, 4, 12, 10, PAL.white);
      px(ctx, 11, 7, 7, 4, PAL.ink);
      px(ctx, 12, 8, 5, 2, PAL.labCyan);
      px(ctx, 22, 13, 5, 11, PAL.ink);
      px(ctx, 23, 14, 3, 9, PAL.white);
      px(ctx, 9, 14, 14, 11, PAL.ink);
      px(ctx, 10, 15, 12, 9, PAL.white);
      px(ctx, 10, 20, 12, 2, PAL.labCyan);
      px(ctx, 9, 23, 6, 8, PAL.ink);
      px(ctx, 10, 24, 4, 6, PAL.white);
      px(ctx, 9, 29, 6, 2, PAL.hazardY);
      px(ctx, 18, 23, 6, 8, PAL.ink);
      px(ctx, 19, 24, 4, 6, PAL.white);
      px(ctx, 18, 29, 6, 2, PAL.hazardY);
      // Rifle + arm in the white flash
      px(ctx, 1, 16, 12, 5, PAL.ink);
      px(ctx, 2, 17, 10, 3, PAL.white);
      px(ctx, 2, 17, 3, 3, PAL.labCyan);
      px(ctx, 0, 16, 2, 2, PAL.white);
    } else if (f === 1) {
      // Stumble back, blood & oil sparks
      px(ctx, 11, 8, 13, 12, PAL.ink);
      px(ctx, 12, 9, 11, 10, PAL.vbWhite);
      px(ctx, 12, 13, 11, 4, PAL.vbMint);
      px(ctx, 13, 9, 6, 4, PAL.ink);
      px(ctx, 14, 10, 4, 2, PAL.labCyan);
      px(ctx, 10, 22, 5, 8, PAL.ink);
      px(ctx, 18, 20, 6, 10, PAL.ink);
      px(ctx, 11, 17, 4, 4, PAL.blood);
      px(ctx, 22, 14, 4, 4, PAL.bloodBright);
      px(ctx, 24, 20, 3, 3, PAL.labCyan);
      px(ctx, 6, 22, 3, 3, PAL.molten);
    } else if (f === 2) {
      // Mask flies off, mutant face revealed
      // Mask tumbling away
      px(ctx, 22, 6, 9, 8, PAL.ink);
      px(ctx, 23, 7, 7, 6, PAL.vbWhite);
      px(ctx, 24, 9, 5, 3, PAL.ink);
      px(ctx, 25, 10, 3, 1, PAL.labCyan);
      // Head — mutant purple-green face
      px(ctx, 12, 5, 12, 11, PAL.ink);
      px(ctx, 13, 6, 10, 9, PAL.zSkinDark);
      px(ctx, 14, 7, 8, 6, PAL.zSkin);
      px(ctx, 14, 9, 3, 2, PAL.sporeBright);
      px(ctx, 19, 9, 2, 2, PAL.sporeBright);
      px(ctx, 16, 12, 5, 2, PAL.ink);
      // Body collapsing
      px(ctx, 10, 16, 14, 12, PAL.ink);
      px(ctx, 11, 17, 12, 10, PAL.vbWhite);
      px(ctx, 11, 21, 12, 4, PAL.vbMint);
      px(ctx, 10, 26, 8, 5, PAL.ink);
      px(ctx, 20, 26, 8, 5, PAL.ink);
      px(ctx, 14, 19, 6, 5, PAL.bloodBright);
      px(ctx, 22, 16, 4, 3, PAL.blood);
      px(ctx, 5, 24, 3, 3, PAL.labCyan);
      px(ctx, 26, 26, 3, 2, PAL.molten);
    } else if (f === 3) {
      // Collapsed body, mask on ground, sparks
      px(ctx, 3, 26, 26, 5, PAL.ink);
      px(ctx, 5, 25, 20, 5, PAL.bloodDark);
      px(ctx, 8, 25, 12, 3, PAL.blood);
      px(ctx, 10, 25, 6, 2, PAL.bloodBright);
      px(ctx, 6, 20, 16, 7, PAL.ink);
      px(ctx, 7, 21, 14, 5, PAL.vbWhite);
      px(ctx, 7, 24, 14, 2, PAL.vbMint);
      px(ctx, 9, 22, 5, 3, PAL.blood);
      px(ctx, 22, 22, 7, 6, PAL.ink);
      px(ctx, 23, 23, 5, 4, PAL.vbWhite);
      px(ctx, 24, 24, 3, 2, PAL.labCyan);
      px(ctx, 16, 15, 2, 2, PAL.labCyan);
      px(ctx, 20, 12, 2, 2, PAL.molten);
      px(ctx, 8, 16, 2, 2, PAL.labCyan);
    } else {
      // Gore puddle + cracked mask
      px(ctx, 3, 27, 26, 4, PAL.ink);
      px(ctx, 5, 26, 20, 4, PAL.bloodDark);
      px(ctx, 8, 26, 11, 2, PAL.blood);
      px(ctx, 11, 27, 5, 1, PAL.bloodBright);
      px(ctx, 21, 23, 7, 5, PAL.ink);
      px(ctx, 22, 24, 5, 3, PAL.vbWhite);
      px(ctx, 23, 25, 3, 1, PAL.labCyan);
      px(ctx, 8, 23, 3, 3, PAL.boneShade);
      px(ctx, 14, 24, 3, 2, PAL.bloodBright);
    }
  });

  // =================================================================
  // 6. BEANHULK (40x40)
  // =================================================================
  registerSheet(scene, 'beanhulk-move', 40, 40, 4, (ctx, f) => {
    const bob = [0, 1, 0, -1][f];
    const legA = [0, 2, 0, -2][f];
    const legB = [0, -2, 0, 2][f];
    drawBeanHulk(ctx, { bob, legA, legB });
  });
  registerSheet(scene, 'beanhulk-attack', 40, 40, 3, (ctx, f) => {
    if (f === 0) {
      // Crouch windup, arms raised, eyes flaring
      drawBeanHulk(ctx, { bob: 2, legA: 1, legB: -1 });
      px(ctx, 3, 15, 6, 8, PAL.ink);
      px(ctx, 4, 16, 4, 6, PAL.beanMid);
      px(ctx, 13, 9, 3, 2, PAL.white);
      px(ctx, 19, 9, 3, 2, PAL.white);
    } else if (f === 1) {
      // Curled into a rolling bean ball
      drawBeanHulk(ctx, { bob: 0, legA: 0, legB: 0, curl: 0 });
    } else {
      // Rolling / charging ball
      drawBeanHulk(ctx, { bob: 0, legA: 0, legB: 0, curl: 1 });
      px(ctx, 1, 30, 8, 3, 'rgba(224,148,63,0.5)');
      px(ctx, 30, 30, 8, 3, 'rgba(224,148,63,0.5)');
    }
  });
  registerSheet(scene, 'beanhulk-death', 40, 40, 4, (ctx, f) => {
    if (f === 0) {
      // White hit flash + cracks
      ell(ctx, 20, 20, 16, 15, PAL.ink);
      ell(ctx, 20, 20, 14, 13, PAL.beanRoast);
      ell(ctx, 20, 20, 9, 8, PAL.white);
      px(ctx, 19, 8, 2, 24, PAL.ink);
      px(ctx, 8, 20, 24, 2, PAL.ink);
      px(ctx, 12, 12, 3, 3, PAL.white);
      px(ctx, 26, 26, 3, 3, PAL.white);
      px(ctx, 11, 14, 8, 6, PAL.ink);
      px(ctx, 22, 15, 8, 6, PAL.ink);
    } else if (f === 1) {
      // Massive explosion burst: hot core + gore rays + flying bean-shell shards
      ell(ctx, 20, 20, 15, 13, PAL.orange);
      ell(ctx, 20, 20, 11, 9, PAL.goldBright);
      ell(ctx, 20, 20, 6, 5, PAL.white);
      // Blood / gore splatter rays
      px(ctx, 1, 13, 7, 4, PAL.bloodBright);
      px(ctx, 32, 9, 6, 5, PAL.blood);
      px(ctx, 33, 24, 5, 5, PAL.bloodDark);
      px(ctx, 5, 31, 9, 4, PAL.bloodDark);
      px(ctx, 9, 8, 4, 3, PAL.bloodBright);
      px(ctx, 26, 21, 4, 4, PAL.blood);
      // Asymmetrical bean-shell shards flying outward
      px(ctx, 29, 3, 5, 3, PAL.ink);
      px(ctx, 30, 4, 3, 1, PAL.beanLight);
      px(ctx, 2, 5, 4, 5, PAL.ink);
      px(ctx, 3, 6, 2, 3, PAL.beanMid);
      px(ctx, 12, 1, 4, 4, PAL.ink);
      px(ctx, 13, 2, 2, 2, PAL.bean);
      px(ctx, 7, 25, 4, 4, PAL.ink);
      px(ctx, 8, 26, 2, 2, PAL.beanDark);
      px(ctx, 30, 32, 5, 3, PAL.ink);
      px(ctx, 31, 33, 3, 1, PAL.beanMid);
      // Ribs / bone
      px(ctx, 23, 30, 4, 4, PAL.ink);
      px(ctx, 24, 31, 2, 2, PAL.bone);
      px(ctx, 36, 19, 2, 2, PAL.boneShade);
    } else if (f === 2) {
      // Guts, skull & armour shards raining down
      ell(ctx, 20, 29, 18, 5, PAL.ink);
      ell(ctx, 20, 28, 16, 4, PAL.bloodDark);
      ell(ctx, 19, 28, 11, 3, PAL.blood);
      px(ctx, 12, 28, 10, 2, PAL.bloodBright);
      // Skull
      px(ctx, 22, 14, 10, 10, PAL.ink);
      px(ctx, 23, 15, 8, 8, PAL.bone);
      px(ctx, 24, 18, 2, 2, PAL.ink);
      px(ctx, 28, 18, 2, 2, PAL.ink);
      px(ctx, 26, 21, 3, 1, PAL.ink);
      // Spine / ribs
      px(ctx, 14, 12, 3, 12, PAL.bone);
      px(ctx, 11, 14, 8, 2, PAL.boneShade);
      px(ctx, 11, 18, 8, 2, PAL.boneShade);
      // Bean shell shards + steel
      px(ctx, 5, 8, 7, 6, PAL.beanMid);
      px(ctx, 32, 10, 5, 5, PAL.bean);
      px(ctx, 8, 18, 4, 4, PAL.gunMetal);
      px(ctx, 30, 18, 5, 4, PAL.hazardY);
      px(ctx, 18, 4, 4, 4, PAL.beanLight);
    } else {
      // Wide gore puddle + skull + beans
      px(ctx, 2, 30, 36, 6, PAL.ink);
      px(ctx, 4, 28, 32, 6, PAL.bloodDark);
      px(ctx, 7, 29, 22, 4, PAL.blood);
      px(ctx, 10, 30, 12, 2, PAL.bloodBright);
      px(ctx, 26, 26, 8, 7, PAL.boneShade);
      px(ctx, 27, 27, 6, 5, PAL.bone);
      px(ctx, 28, 29, 1, 1, PAL.ink);
      px(ctx, 31, 29, 1, 1, PAL.ink);
      px(ctx, 7, 26, 4, 3, PAL.bone);
      px(ctx, 13, 27, 5, 3, PAL.bean);
      px(ctx, 20, 26, 4, 4, PAL.beanMid);
      px(ctx, 34, 27, 3, 3, PAL.hazardY);
      px(ctx, 16, 22, 3, 3, PAL.bloodBright);
    }
  });

  // =================================================================
  // 7. MINI-BOSSES 6-10 (48x48)
  // =================================================================
  registerSheet(scene, 'mb6-walk', 48, 48, 4, (ctx, f) => drawRex(ctx, f, false));
  registerSheet(scene, 'mb6-atk', 48, 48, 3, (ctx, f) => drawRex(ctx, f, true));
  registerSheet(scene, 'mb7-walk', 48, 48, 4, (ctx, f) => drawBogMother(ctx, f, false));
  registerSheet(scene, 'mb7-atk', 48, 48, 3, (ctx, f) => drawBogMother(ctx, f, true));
  registerSheet(scene, 'mb8-walk', 48, 48, 4, (ctx, f) => drawBrutus(ctx, f, false));
  registerSheet(scene, 'mb8-atk', 48, 48, 3, (ctx, f) => drawBrutus(ctx, f, true));
  registerSheet(scene, 'mb9-walk', 48, 48, 4, (ctx, f) => drawSpritz(ctx, f, false));
  registerSheet(scene, 'mb9-atk', 48, 48, 3, (ctx, f) => drawSpritz(ctx, f, true));
  registerSheet(scene, 'mb10-walk', 48, 48, 4, (ctx, f) => drawMortimer(ctx, f, false));
  registerSheet(scene, 'mb10-atk', 48, 48, 3, (ctx, f) => drawMortimer(ctx, f, true));

  // =================================================================
  // 8. VITABEAN HYDRA (112x96)
  // =================================================================
  registerSheet(scene, 'hydra-idle', 112, 96, 4, (ctx, f) => drawHydra(ctx, 'idle', f));
  registerSheet(scene, 'hydra-attack', 112, 96, 4, (ctx, f) => drawHydra(ctx, 'attack', f));
  registerSheet(scene, 'hydra-enrage', 112, 96, 4, (ctx, f) => drawHydra(ctx, 'enrage', f));
  registerSheet(scene, 'hydra-core', 112, 96, 4, (ctx, f) => drawHydra(ctx, 'core', f));
  registerSheet(scene, 'hydra-defeat', 112, 96, 4, (ctx, f) => drawHydra(ctx, 'defeat', f));

  // Separate hydra head (32x32, 4f: 0-1 idle, 2-3 bite/spit)
  registerSheet(scene, 'hydra-head', 32, 32, 4, (ctx, f) => {
    const p: HeadPal = {
      main: PAL.jungleLight,
      light: PAL.leafBright,
      dark: PAL.jungleMid,
      eye: PAL.toxBright,
      maw: PAL.sporeDark,
      glow: PAL.toxic,
    };
    if (f === 0) drawHydraHeadShape(ctx, 17, 17, 0, p);
    else if (f === 1) drawHydraHeadShape(ctx, 17, 18, 1, p);
    else if (f === 2) {
      drawHydraHeadShape(ctx, 15, 17, 2, p);
      px(ctx, 2, 21, 3, 3, PAL.toxic);
      px(ctx, 0, 17, 2, 2, PAL.toxBright);
    } else {
      drawHydraHeadShape(ctx, 16, 17, 2, p);
      // Spit burst
      ell(ctx, 5, 18, 5, 3, PAL.spore);
      ell(ctx, 4, 18, 3, 2, PAL.sporeBright);
      px(ctx, 1, 17, 3, 2, PAL.sporeGlow);
      px(ctx, 8, 12, 2, 2, PAL.toxic);
    }
  });

  // Vine tentacle (16x64, 4f: 0 sprout -> 3 fully up)
  registerSheet(scene, 'vine-tentacle', 16, 64, 4, (ctx, f) => {
    const h = [10, 26, 46, 64][f];
    // Ground crack / dirt mound
    ell(ctx, 8, 61, 7, 3, PAL.ink);
    ell(ctx, 8, 61, 6, 2, PAL.beanDark);
    px(ctx, 2, 60, 3, 2, PAL.beanMid);
    px(ctx, 11, 60, 3, 2, PAL.beanMid);
    if (f === 0) {
      // Sprout bud with glowing tip
      px(ctx, 6, 58, 4, 4, PAL.ink);
      px(ctx, 6, 55, 4, 4, PAL.ink);
      px(ctx, 7, 56, 2, 3, PAL.leafBright);
      px(ctx, 6, 52, 4, 4, PAL.ink);
      px(ctx, 7, 53, 2, 3, PAL.toxBright);
      px(ctx, 5, 59, 2, 2, PAL.beanMid);
      px(ctx, 9, 59, 2, 2, PAL.beanMid);
      return;
    }
    const top = 64 - h;
    // Vine column, tapered towards the tip
    for (let y = top; y < 62; y += 2) {
      const t = (y - top) / Math.max(1, h);
      const hw = Math.max(2, Math.round(4 - t * 1.5));
      px(ctx, 8 - hw - 1, y, hw * 2 + 2, 2, PAL.ink);
      px(ctx, 8 - hw, y, hw * 2, 2, t < 0.35 ? PAL.jungleMid : PAL.leafDark);
      if (hw >= 3) px(ctx, 8 - hw, y, 2, 2, PAL.jungleLight);
    }
    // Thorns
    for (let y = top + 8; y < 58; y += 12) {
      px(ctx, 12, y, 3, 2, PAL.ink);
      px(ctx, 13, y, 2, 1, PAL.bone);
      px(ctx, 1, y + 5, 3, 2, PAL.ink);
      px(ctx, 2, y + 5, 2, 1, PAL.bone);
    }
    // Leaves
    px(ctx, 11, top + 20, 4, 3, PAL.leafBright);
    px(ctx, 1, top + 30, 4, 3, PAL.leafDark);
    // Sharp glowing tip
    px(ctx, 6, top - 4, 4, 6, PAL.ink);
    px(ctx, 6, top - 3, 4, 5, PAL.ink);
    px(ctx, 7, top - 5, 2, 6, PAL.toxBright);
    px(ctx, 7, top - 2, 2, 3, PAL.acidBright);
    px(ctx, 7, top, 2, 2, PAL.white);
    // Spore motes
    if (f >= 2) {
      px(ctx, 12, top + 4, 2, 2, PAL.toxMid);
      px(ctx, 2, top + 10, 2, 2, PAL.toxBright);
      px(ctx, 13, top + 30, 2, 2, PAL.sporeBright);
    }
  });

  // =================================================================
  // 9. ENEMY PROJECTILES
  // =================================================================
  registerSheet(scene, 'spore-cloud', 16, 16, 4, (ctx, f) => {
    const s = [0, 1, 0, -1][f];
    ell(ctx, 8, 8, 7 + s, 6 + s, PAL.sporeDark);
    ell(ctx, 8, 8, 6 + s, 5 + s, PAL.spore);
    ell(ctx, 6, 7, 4, 3, PAL.sporeBright);
    ell(ctx, 5, 6, 2, 2, PAL.sporeGlow);
    px(ctx, 11, 9 + (f % 2), 2, 2, PAL.sporeBright);
    px(ctx, 3, 11 - (f % 2), 2, 2, PAL.spore);
    px(ctx, 9, 2 + (f % 2), 1, 1, PAL.sporeGlow);
    px(ctx, 2, 5, 1, 1, PAL.sporeGlow);
    px(ctx, 11, 13, 2, 1, PAL.sporeDark);
  });
  registerSheet(scene, 'thorn', 10, 6, 2, (ctx, f) => {
    // Pointing left
    const y = f === 0 ? 2 : 1;
    px(ctx, 0, y + 1, 2, 2, PAL.ink);
    px(ctx, 1, y, 3, 4, PAL.ink);
    px(ctx, 2, y, 4, 5, PAL.ink);
    px(ctx, 4, 1, 5, 4, PAL.ink);
    px(ctx, 1, y + 1, 3, 2, PAL.leafBright);
    px(ctx, 3, 2, 4, 2, PAL.beanMid);
    px(ctx, 0, y + 1, 2, 1, PAL.white);
    px(ctx, 6, 2, 2, 1, PAL.beanDark);
    if (f === 1) px(ctx, 1, y + 1, 1, 1, PAL.toxBright);
  });
  registerSheet(scene, 'slime-glob', 12, 12, 3, (ctx, f) => {
    const s = [0, 1, 0][f];
    ell(ctx, 6, 6, 5 + s, 5 - s, PAL.ink);
    ell(ctx, 6, 6, 4 + s, 4 - s, PAL.toxMid);
    ell(ctx, 5, 5, 2, 2, PAL.toxic);
    px(ctx, 4, 4, 2, 1, PAL.acidBright);
    px(ctx, 7, 7 + (f % 2), 2, 2, PAL.toxDark);
    px(ctx, 2 + (f % 2), 8, 1, 1, PAL.toxMid);
  });
  registerSheet(scene, 'plasma-bolt', 14, 6, 2, (ctx, f) => {
    // Pointing left
    px(ctx, 1, 2, 7, 2, PAL.vbTeal);
    px(ctx, 3, 1, 8, 4, PAL.vbTeal);
    px(ctx, 5, 0, 9, 2, PAL.vbTealDark);
    px(ctx, 5, 4, 9, 2, PAL.vbTealDark);
    px(ctx, 0, 2, 6, 2, f === 0 ? PAL.white : PAL.labCyan);
    px(ctx, 2, 2, 7, 2, PAL.labCyan);
    px(ctx, 1, 2, 3, 1, PAL.white);
    px(ctx, 8, 1, 4, 1, PAL.vbTealBright);
    px(ctx, 8, 4, 4, 1, PAL.vbTealBright);
    px(ctx, 12, 2 + (f % 2), 2, 2, PAL.vbTealBright);
  });
  registerSheet(scene, 'syringe', 14, 6, 2, (ctx, f) => {
    // Pointing left: needle | barrel | plunger
    px(ctx, 0, 2, 4, 2, PAL.gunLight);
    px(ctx, 0, 2, 3, 1, PAL.white);
    px(ctx, 4, 1, 7, 4, PAL.ink);
    px(ctx, 5, 1, 5, 4, PAL.vbWhite);
    px(ctx, 5, 2, 4, 2, PAL.toxBright);
    px(ctx, 6, 2, 2, 1, PAL.acidBright);
    px(ctx, 10, 0, 2, 6, PAL.ink);
    px(ctx, 10, 1, 1, 4, PAL.gunMetal);
    px(ctx, 11, 2, 3, 2, PAL.gunMetal);
    px(ctx, 11, 2, 2, 1, PAL.gunLight);
    if (f === 1) px(ctx, 0, 1, 2, 1, PAL.toxBright);
    if (f === 1) px(ctx, 13, 1, 1, 4, PAL.vbTealBright);
  });
  registerSheet(scene, 'toxic-wave', 20, 14, 3, (ctx, f) => {
    // Ground wave crest
    const crest = [4, 7, 5][f];
    ell(ctx, 10, 10, 10, 3, PAL.ink);
    px(ctx, 1, 9, 18, 5, PAL.ink);
    ell(ctx, 10, 10, 9, 2, PAL.toxDark);
    px(ctx, 2, 9, 16, 4, PAL.toxMid);
    px(ctx, 3, 8, 14, 3, PAL.toxic);
    // Crests
    px(ctx, 2, 12 - crest, 5, crest, PAL.ink);
    px(ctx, 3, 11 - crest, 3, crest, PAL.toxBright);
    px(ctx, 8, 13 - crest - 2, 5, crest + 2, PAL.ink);
    px(ctx, 9, 12 - crest - 2, 3, crest + 1, PAL.toxBright);
    px(ctx, 14, 12 - crest, 5, crest, PAL.ink);
    px(ctx, 15, 11 - crest, 3, crest, PAL.toxic);
    px(ctx, 4, 12 - crest, 1, 2, PAL.white);
    px(ctx, 10, 12 - crest - 1, 1, 2, PAL.white);
    px(ctx, 16, 12 - crest, 1, 2, PAL.acidBright);
    // Bubbles
    px(ctx, 6 + (f % 2), 9, 2, 2, PAL.acidBright);
    px(ctx, 13, 10 - (f % 2), 2, 2, PAL.white);
    px(ctx, 1 + f, 4 + f, 2, 2, PAL.toxMid);
    px(ctx, 17 - f, 2 + f, 2, 2, PAL.toxBright);
  });
  registerSheet(scene, 'flame-burst', 14, 16, 3, (ctx, f) => {
    const flick = f % 2;
    // Outer flame column
    ell(ctx, 7, 9, 6, 6, PAL.moltenDark);
    ell(ctx, 7, 9, 5, 5, PAL.molten);
    px(ctx, 4, 10, 6, 6, PAL.molten);
    // Mid bright
    ell(ctx, 7, 10, 4 - flick, 4, PAL.moltenBright);
    px(ctx, 6, 6 + flick, 3, 8, PAL.moltenBright);
    // Core
    px(ctx, 6, 9, 3, 5, PAL.white);
    px(ctx, 6, 12, 3, 2, PAL.goldBright);
    // Tongues
    px(ctx, 2 + flick, 3 + flick, 3, 6, PAL.moltenDark);
    px(ctx, 3 + flick, 4 + flick, 2, 4, PAL.molten);
    px(ctx, 2 + flick, 6, 1, 3, PAL.moltenBright);
    px(ctx, 9 - flick, 2 + flick, 3, 5, PAL.moltenDark);
    px(ctx, 10 - flick, 3 + flick, 2, 3, PAL.molten);
    px(ctx, 10, 5, 1, 2, PAL.moltenBright);
    // Embers
    px(ctx, 5, 1 + flick, 2, 2, PAL.goldBright);
    px(ctx, 8, 0 + flick, 1, 2, PAL.molten);
    px(ctx, 1, 10, 2, 2, PAL.orange);
    px(ctx, 11, 12, 2, 2, PAL.orange);
  });
  registerSheet(scene, 'bean-bomb', 12, 12, 3, (ctx, f) => {
    const s = [0, 1, 0][f];
    // Coffee bean body
    ell(ctx, 6, 7, 4 + s, 5 - s, PAL.ink);
    ell(ctx, 6, 7, 3 + s, 4 - s, PAL.bean);
    ell(ctx, 5, 6, 2, 2, PAL.beanMid);
    px(ctx, 6, 3, 2, 8, PAL.beanDark);
    px(ctx, 5, 4, 1, 2, PAL.beanLight);
    // Fuse + spark
    px(ctx, 6, 1, 2, 2, PAL.gunMetal);
    px(ctx, 8 - (f % 2), 0, 2, 2, f === 1 ? PAL.white : PAL.moltenBright);
    px(ctx, 10 - (f % 2), 1, 2, 2, PAL.molten);
    px(ctx, 9, 2, 1, 1, PAL.goldBright);
  });

  // =================================================================
  // 10. PLAYER BULLETS
  // =================================================================
  registerSheet(scene, 'bullet-flame', 12, 12, 4, (ctx, f) => {
    const dir = f % 2;
    const r = [5, 6, 7, 6][f];
    ell(ctx, 6, 6, r, r - 1, 'rgba(255,106,26,0.35)');
    ell(ctx, 6, 6, r - 1, r - 2, PAL.molten);
    ell(ctx, 6 + dir, 6, r - 2, Math.max(2, r - 3), PAL.moltenBright);
    px(ctx, 5, 5, 3, 3, PAL.white);
    px(ctx, 8 + dir, 4 - dir, 2, 2, PAL.molten);
    px(ctx, 3 - dir, 8 + dir, 2, 2, PAL.goldBright);
    px(ctx, 9, 7 + dir, 1, 1, PAL.beanRoast);
  });
  registerSheet(scene, 'bullet-rail', 32, 6, 2, (ctx, f) => {
    const flick = f % 2;
    // Beam slug pointing right
    px(ctx, 0, 2, 32, 2, 'rgba(95,245,224,0.45)');
    px(ctx, 4, 1, 28, 4, PAL.vbTeal);
    px(ctx, 6, 0, 24, 2, PAL.vbTealDark);
    px(ctx, 6, 4, 24, 2, PAL.vbTealDark);
    px(ctx, 8, 1, 24, 4, PAL.labCyan);
    px(ctx, 10, 2, 22, 2, PAL.white);
    px(ctx, 19, 2, 8, 2, PAL.white);
    // Head glow
    ell(ctx, 28, 3, 4, 3, PAL.vbTealBright);
    px(ctx, 26, 2, 4, 2, PAL.white);
    // Trail sparks
    px(ctx, 1 + flick * 2, 1, 3, 1, PAL.vbTealBright);
    px(ctx, 2 + flick, 4, 4, 1, PAL.vbTeal);
    px(ctx, 0, 3, 3, 1, PAL.labCyan);
    px(ctx, 5, 5 - flick, 2, 1, PAL.white);
  });
  registerSheet(scene, 'bullet-grenade', 8, 8, 2, (ctx, f) => {
    // Toxic mocca grenade shell
    ell(ctx, 4, 4, 4, 4, PAL.ink);
    ell(ctx, 4, 4, 3, 3, PAL.toxic);
    ell(ctx, 3, 3, 2, 2, PAL.toxBright);
    px(ctx, 3, 2, 2, 5, PAL.toxDark);
    px(ctx, 2, 3, 1, 1, PAL.white);
    px(ctx, 6, 5, 1, 1, PAL.toxMid);
    if (f === 1) px(ctx, 0, 6, 2, 2, PAL.toxDark);
    // Blinking cap
    px(ctx, 4, 0, 2, 2, f === 0 ? PAL.moltenBright : PAL.white);
  });

  // =================================================================
  // 11. PICKUPS (16x16, 4f, crate style like makeWeaponPickup)
  // =================================================================
  const makePickup = (key: string, accent: string, symbol: 'F' | 'R' | 'G') => {
    registerSheet(scene, key, 16, 16, 4, (ctx, f) => {
      const glow = f % 2 === 0 ? PAL.goldBright : accent;
      px(ctx, 1, 2, 14, 12, PAL.ink);
      px(ctx, 2, 3, 12, 10, PAL.darkSlate);
      px(ctx, 2, 3, 12, 2, glow);
      px(ctx, 2, 11, 12, 2, accent);
      if (symbol === 'F') {
        // Little flame icon
        px(ctx, 7, 5, 3, 5, accent);
        px(ctx, 6, 7, 5, 3, accent);
        px(ctx, 7, 7, 3, 3, PAL.goldBright);
        px(ctx, 8, 8, 1, 2, PAL.white);
        px(ctx, 5, 6, 2, 2, PAL.orange);
        px(ctx, 10, 6, 2, 2, PAL.orange);
      } else if (symbol === 'R') {
        // Rail beam bar
        px(ctx, 3, 7, 10, 2, PAL.vbTealBright);
        px(ctx, 4, 7, 8, 1, PAL.white);
        px(ctx, 11, 6, 2, 4, accent);
        px(ctx, 3, 8, 2, 1, accent);
      } else {
        // Grenade icon
        ell(ctx, 8, 8, 3, 3, PAL.ink);
        ell(ctx, 8, 8, 2, 2, accent);
        px(ctx, 7, 7, 2, 2, PAL.toxBright);
        px(ctx, 8, 4, 2, 2, PAL.gunMetal);
        px(ctx, 10, 5, 2, 1, accent);
      }
      // Sparkle pixels
      if (f === 1) px(ctx, 13, 4, 2, 2, PAL.white);
      if (f === 3) px(ctx, 2, 4, 2, 2, accent);
    });
  };
  makePickup('pickup-flame', '#ff8a1e', 'F');
  makePickup('pickup-rail', '#9ff6ff', 'R');
  makePickup('pickup-grenade', '#a8ff3e', 'G');

  // =================================================================
  // 12. PORTRAITS (48x48, 2f: 0 closed mouth, 1 open mouth)
  // =================================================================
  registerSheet(scene, 'portrait-kross', 48, 48, 2, (ctx, f) => {
    // Corporate teal-lit background
    px(ctx, 0, 0, 48, 48, PAL.ink);
    px(ctx, 2, 2, 44, 44, PAL.vbNavy);
    px(ctx, 2, 2, 44, 3, PAL.vbTealDark);
    px(ctx, 2, 43, 44, 3, PAL.vbTealDark);
    for (let i = 0; i < 4; i++) px(ctx, 4, 8 + i * 9, 2, 4, PAL.vbTeal);
    // Glow emblem behind head
    ell(ctx, 25, 22, 15, 15, 'rgba(125,255,74,0.10)');
    // Sharp suit shoulders
    px(ctx, 5, 35, 38, 13, PAL.ink);
    px(ctx, 7, 36, 34, 12, PAL.krossSuit);
    px(ctx, 7, 37, 34, 2, PAL.krossSuitLight);
    // White blouse V + teal brooch
    px(ctx, 19, 36, 10, 12, PAL.vbWhite);
    px(ctx, 21, 38, 6, 5, PAL.vbMint);
    px(ctx, 23, 39, 3, 3, PAL.vbTeal);
    px(ctx, 24, 40, 1, 1, PAL.vbTealBright);
    // Sharp lapels
    px(ctx, 14, 36, 4, 12, PAL.krossSuitLight);
    px(ctx, 30, 36, 4, 12, PAL.krossSuitLight);
    // Neck
    px(ctx, 21, 32, 6, 5, PAL.ink);
    px(ctx, 22, 33, 4, 4, PAL.boneShade);
    // Head — pale, sharp cheekbones
    px(ctx, 13, 10, 22, 25, PAL.ink);
    px(ctx, 15, 12, 18, 21, PAL.bone);
    px(ctx, 15, 27, 18, 5, PAL.boneShade);
    px(ctx, 27, 14, 5, 16, PAL.boneShade);
    // Slicked-back white hair (sharp parting, strong contrast with the face)
    px(ctx, 10, 5, 27, 11, PAL.ink);
    px(ctx, 12, 7, 22, 8, PAL.white);
    px(ctx, 12, 11, 22, 4, PAL.krossHairShade);
    px(ctx, 27, 8, 8, 9, PAL.krossHairShade);
    px(ctx, 14, 12, 20, 1, PAL.lightGray);
    px(ctx, 12, 14, 4, 6, PAL.krossHair);
    px(ctx, 9, 12, 4, 10, PAL.krossHairShade);
    px(ctx, 34, 10, 4, 9, PAL.krossHairShade);
    // Crisp hairline shadow over the forehead
    px(ctx, 15, 15, 6, 1, PAL.ink);
    px(ctx, 22, 14, 9, 1, PAL.ink);
    px(ctx, 30, 15, 3, 1, PAL.ink);
    // Sharp dark brows
    px(ctx, 16, 15, 7, 2, PAL.ink);
    px(ctx, 25, 15, 7, 2, PAL.ink);
    // Normal left eye (viewer's left)
    px(ctx, 17, 18, 5, 4, PAL.white);
    px(ctx, 18, 19, 2, 3, PAL.ink);
    px(ctx, 16, 17, 7, 2, PAL.ink);
    // Mutagen eye (viewer's right) — green glowing cybernetic iris
    px(ctx, 26, 17, 8, 6, PAL.ink);
    px(ctx, 27, 18, 6, 4, PAL.krossGreen);
    px(ctx, 28, 19, 3, 2, PAL.toxBright);
    px(ctx, 29, 19, 1, 1, PAL.white);
    ell(ctx, 30, 20, 6, 4, 'rgba(125,255,74,0.25)');
    px(ctx, 28, 22, 4, 1, PAL.krossGreen);
    // Nose
    px(ctx, 23, 21, 2, 5, PAL.boneShade);
    px(ctx, 22, 26, 3, 1, PAL.boneShade);
    // Sharp red lips
    if (f === 0) {
      // Cold smirk
      px(ctx, 19, 30, 9, 2, PAL.krossLip);
      px(ctx, 27, 29, 3, 1, PAL.krossLip);
    } else {
      // Evil laugh — mouth wide open
      px(ctx, 17, 27, 14, 9, PAL.ink);
      px(ctx, 19, 27, 10, 2, PAL.white);
      px(ctx, 19, 32, 10, 2, PAL.white);
      px(ctx, 21, 30, 7, 2, PAL.redDark);
      px(ctx, 19, 34, 10, 2, PAL.krossLip);
      px(ctx, 25, 33, 3, 3, PAL.krossLip);
    }
    // Sharp earring
    px(ctx, 13, 23, 2, 3, PAL.vbTealBright);
  });

  registerSheet(scene, 'portrait-rosa', 48, 48, 2, (ctx, f) => {
    // Jungle warm background
    px(ctx, 0, 0, 48, 48, PAL.ink);
    px(ctx, 2, 2, 44, 44, PAL.jungleTeal);
    px(ctx, 2, 2, 44, 3, PAL.jungleMid);
    px(ctx, 2, 43, 44, 3, PAL.jungleDeep);
    for (let i = 0; i < 4; i++) px(ctx, 43, 8 + i * 9, 2, 4, PAL.rosaBandana);
    ell(ctx, 24, 22, 15, 15, 'rgba(232,74,47,0.10)');
    // Dark shirt shoulders + barista apron
    px(ctx, 5, 35, 38, 13, PAL.ink);
    px(ctx, 7, 36, 34, 12, PAL.darkSlate);
    px(ctx, 12, 38, 24, 10, PAL.rosaApron);
    px(ctx, 14, 39, 20, 2, PAL.leafDark);
    // Apron straps
    px(ctx, 13, 36, 3, 4, PAL.rosaApron);
    px(ctx, 32, 36, 3, 4, PAL.rosaApron);
    // Coffee pin on apron
    px(ctx, 29, 41, 4, 4, PAL.vbWhite);
    px(ctx, 30, 42, 2, 2, PAL.coffee);
    // Neck
    px(ctx, 21, 33, 6, 4, PAL.ink);
    px(ctx, 22, 34, 4, 3, PAL.rosaSkinShade);
    // Head
    px(ctx, 14, 12, 21, 23, PAL.ink);
    px(ctx, 16, 14, 17, 19, PAL.rosaSkin);
    px(ctx, 16, 28, 17, 5, PAL.rosaSkinShade);
    px(ctx, 28, 16, 5, 14, PAL.rosaSkinShade);
    // Dark hair (fierce swept back)
    px(ctx, 11, 7, 27, 13, PAL.ink);
    px(ctx, 13, 9, 23, 10, PAL.rosaHair);
    px(ctx, 10, 16, 6, 16, PAL.rosaHair);
    px(ctx, 13, 20, 4, 9, PAL.rosaHair);
    px(ctx, 33, 15, 5, 14, PAL.rosaHair);
    px(ctx, 15, 8, 10, 3, '#4a2e22');
    // Red bandana across forehead with knot tails
    px(ctx, 12, 11, 25, 5, PAL.ink);
    px(ctx, 13, 12, 23, 3, PAL.rosaBandana);
    px(ctx, 15, 12, 12, 1, PAL.moltenBright);
    px(ctx, 34, 12, 6, 4, PAL.ink);
    px(ctx, 35, 13, 4, 2, PAL.rosaBandana);
    px(ctx, 38, 16, 3, 5, PAL.ink);
    px(ctx, 38, 17, 2, 4, PAL.rosaBandanaDark);
    px(ctx, 11, 16, 3, 7, PAL.ink);
    px(ctx, 12, 17, 2, 5, PAL.rosaBandanaDark);
    // Headset over ear + mic boom
    px(ctx, 30, 14, 6, 9, PAL.ink);
    px(ctx, 31, 15, 4, 7, PAL.rosaHeadset);
    px(ctx, 32, 17, 2, 3, PAL.labCyan);
    px(ctx, 32, 22, 2, 8, PAL.ink);
    px(ctx, 33, 23, 1, 6, PAL.rosaHeadset);
    px(ctx, 30, 29, 5, 3, PAL.ink);
    px(ctx, 31, 30, 4, 2, PAL.rosaHeadset);
    px(ctx, 31, 31, 2, 1, PAL.midGray);
    // Bandana-tail behind neck
    px(ctx, 9, 22, 4, 8, PAL.ink);
    px(ctx, 10, 23, 2, 6, PAL.rosaBandanaDark);
    // Fierce brows
    px(ctx, 16, 18, 7, 2, PAL.rosaHair);
    px(ctx, 25, 18, 7, 2, PAL.rosaHair);
    // Eyes
    px(ctx, 17, 20, 5, 4, PAL.white);
    px(ctx, 18, 21, 3, 3, '#2a5a3a');
    px(ctx, 19, 22, 1, 1, PAL.ink);
    px(ctx, 26, 20, 5, 4, PAL.white);
    px(ctx, 27, 21, 3, 3, '#2a5a3a');
    px(ctx, 28, 22, 1, 1, PAL.ink);
    px(ctx, 16, 19, 7, 1, PAL.ink);
    px(ctx, 25, 19, 7, 1, PAL.ink);
    // Freckles
    px(ctx, 19, 25, 1, 1, PAL.rosaSkinShade);
    px(ctx, 21, 26, 1, 1, PAL.rosaSkinShade);
    px(ctx, 27, 25, 1, 1, PAL.rosaSkinShade);
    // Nose
    px(ctx, 23, 23, 2, 4, PAL.rosaSkinShade);
    // Mouth
    if (f === 0) {
      // Confident smirk
      px(ctx, 20, 29, 8, 2, PAL.coffee);
      px(ctx, 27, 28, 2, 1, PAL.coffee);
      px(ctx, 21, 30, 3, 1, PAL.bloodDark);
    } else {
      // Shouting / talking
      px(ctx, 19, 28, 10, 5, PAL.ink);
      px(ctx, 21, 28, 6, 2, PAL.white);
      px(ctx, 22, 32, 4, 1, PAL.bloodDark);
    }
  });

  // =================================================================
  // 13. OVERWORLD MAP HYDRA SILHOUETTE (96x72, 4f)
  // =================================================================
  registerSheet(scene, 'map2-hydra', 96, 72, 4, (ctx, f) => drawMapHydra(ctx, f));

  // =================================================================
  // 14. ANIMATIONS (anim key == texture key)
  // =================================================================
  addAnim(scene, 'sporeling-move', 'sporeling-move', 5, 12, -1);
  addAnim(scene, 'sporeling-attack', 'sporeling-attack', 2, 10, 0);
  addAnim(scene, 'sporeling-death', 'sporeling-death', 4, 12, 0);

  addAnim(scene, 'vinelasher-move', 'vinelasher-move', 3, 6, -1);
  addAnim(scene, 'vinelasher-attack', 'vinelasher-attack', 3, 12, 0);
  addAnim(scene, 'vinelasher-death', 'vinelasher-death', 4, 12, 0);

  addAnim(scene, 'slimer-move', 'slimer-move', 5, 10, -1);
  addAnim(scene, 'slimer-attack', 'slimer-attack', 2, 10, 0);
  addAnim(scene, 'slimer-death', 'slimer-death', 4, 12, 0);

  addAnim(scene, 'slimelet-move', 'slimelet-move', 3, 12, -1);
  addAnim(scene, 'slimelet-attack', 'slimelet-attack', 1, 10, 0);
  addAnim(scene, 'slimelet-death', 'slimelet-death', 3, 14, 0);

  addAnim(scene, 'labtrooper-move', 'labtrooper-move', 5, 11, -1);
  addAnim(scene, 'labtrooper-attack', 'labtrooper-attack', 2, 12, 0);
  addAnim(scene, 'labtrooper-death', 'labtrooper-death', 4, 12, 0);

  addAnim(scene, 'beanhulk-move', 'beanhulk-move', 3, 5, -1);
  addAnim(scene, 'beanhulk-attack', 'beanhulk-attack', 2, 10, 0);
  addAnim(scene, 'beanhulk-death', 'beanhulk-death', 3, 10, 0);

  ([6, 7, 8, 9, 10] as const).forEach((v) => {
    addAnim(scene, `mb${v}-walk`, `mb${v}-walk`, 3, 7, -1);
    addAnim(scene, `mb${v}-atk`, `mb${v}-atk`, 2, 9, 0);
  });

  addAnim(scene, 'hydra-idle', 'hydra-idle', 3, 8, -1);
  addAnim(scene, 'hydra-attack', 'hydra-attack', 3, 12, -1);
  addAnim(scene, 'hydra-enrage', 'hydra-enrage', 3, 14, -1);
  addAnim(scene, 'hydra-core', 'hydra-core', 3, 12, -1);
  addAnim(scene, 'hydra-defeat', 'hydra-defeat', 3, 10, -1);
  addAnim(scene, 'hydra-head', 'hydra-head', 3, 10, -1);
  addAnim(scene, 'vine-tentacle', 'vine-tentacle', 3, 14, 0);

  addAnim(scene, 'spore-cloud', 'spore-cloud', 3, 8, -1);
  addAnim(scene, 'thorn', 'thorn', 1, 10, -1);
  addAnim(scene, 'slime-glob', 'slime-glob', 2, 9, -1);
  addAnim(scene, 'plasma-bolt', 'plasma-bolt', 1, 16, -1);
  addAnim(scene, 'syringe', 'syringe', 1, 14, -1);
  addAnim(scene, 'toxic-wave', 'toxic-wave', 2, 10, -1);
  addAnim(scene, 'flame-burst', 'flame-burst', 2, 14, -1);
  addAnim(scene, 'bean-bomb', 'bean-bomb', 2, 10, -1);

  addAnim(scene, 'bullet-flame', 'bullet-flame', 3, 16, -1);
  addAnim(scene, 'bullet-rail', 'bullet-rail', 1, 20, -1);
  addAnim(scene, 'bullet-grenade', 'bullet-grenade', 1, 12, -1);

  addAnim(scene, 'pickup-flame', 'pickup-flame', 3, 7, -1);
  addAnim(scene, 'pickup-rail', 'pickup-rail', 3, 7, -1);
  addAnim(scene, 'pickup-grenade', 'pickup-grenade', 3, 7, -1);

  addAnim(scene, 'map2-hydra', 'map2-hydra', 3, 8, -1);
}
