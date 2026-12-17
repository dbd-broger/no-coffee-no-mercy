import Phaser from 'phaser';
import { PAL } from './palette';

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
    for (let i = 0; i < count; i++) {
      tex.add(i, 0, i * fw, 0, fw, fh);
    }
  }
}

// Helper to draw Dave (32x32) with pose parameters
function drawDavePose(
  ctx: CanvasRenderingContext2D,
  opts: {
    bobY?: number;
    leftLegX?: number;
    leftLegY?: number;
    rightLegX?: number;
    rightLegY?: number;
    tieDX?: number;
    tieDY?: number;
    gunRecoil?: number;
    blink?: boolean;
    hurt?: boolean;
    victory?: boolean;
    leanX?: number;
    coffeeLift?: number;
  },
): void {
  const by = opts.bobY ?? 0;
  const lx = opts.leanX ?? 0;
  const llx = opts.leftLegX ?? 12;
  const lly = opts.leftLegY ?? 24;
  const rlx = opts.rightLegX ?? 17;
  const rly = opts.rightLegY ?? 24;
  const tieDX = opts.tieDX ?? 0;
  const tieDY = opts.tieDY ?? 0;
  const recoil = opts.gunRecoil ?? 0;

  // Shadow (only if near ground)
  px(ctx, 10, 30, 12, 2, 'rgba(20,16,32,0.35)');

  // Back leg & shoe
  px(ctx, llx - 1, lly - 1, 5, 7, PAL.ink);
  px(ctx, llx, lly, 3, 5, PAL.pantsDark);
  px(ctx, llx, lly + 5, 4, 2, PAL.shoe);

  // Front leg & shoe
  px(ctx, rlx - 1, rly - 1, 5, 7, PAL.ink);
  px(ctx, rlx, rly, 3, 5, PAL.pants);
  px(ctx, rlx, rly + 5, 4, 2, PAL.shoe);

  // Torso (wrinkled office shirt)
  const tx = 10 + lx;
  const ty = 14 + by;
  px(ctx, tx - 1, ty - 1, 13, 12, PAL.ink);
  px(ctx, tx, ty, 11, 10, PAL.shirt);
  px(ctx, tx, ty + 6, 11, 4, PAL.shirtShade);
  // Belt
  px(ctx, tx, ty + 9, 11, 2, PAL.ink);
  px(ctx, tx + 5, ty + 9, 2, 2, PAL.gold);

  // Crooked red tie (animated sway/flap!)
  px(ctx, tx + 6, ty + 1, 2, 2, PAL.tieDark);
  px(ctx, tx + 6 + tieDX, ty + 3 + tieDY, 2, 4, PAL.tie);
  px(ctx, tx + 7 + tieDX * 1.4, ty + 6 + tieDY, 2, 2, PAL.tie);

  // Head
  const hx = 10 + lx;
  const hy = 4 + by;
  px(ctx, hx - 1, hy - 1, 13, 11, PAL.ink);
  px(ctx, hx, hy, 11, 9, PAL.skin);
  px(ctx, hx, hy + 7, 11, 2, PAL.skinShade);

  // Messy tired hair
  px(ctx, hx - 1, hy - 2, 12, 4, PAL.ink);
  px(ctx, hx, hy - 1, 10, 3, PAL.hair);
  px(ctx, hx - 2, hy, 3, 4, PAL.hair); // messy tuft in back
  px(ctx, hx + 8, hy - 2, 3, 2, PAL.hair); // cowlick

  // Face (tired bags under eyes!)
  if (opts.hurt) {
    px(ctx, hx + 7, hy + 3, 2, 2, PAL.white);
    px(ctx, hx + 8, hy + 4, 1, 1, PAL.ink);
    px(ctx, hx + 6, hy + 6, 3, 2, PAL.ink); // open shock mouth
  } else if (opts.blink) {
    px(ctx, hx + 7, hy + 4, 3, 1, PAL.ink);
    px(ctx, hx + 6, hy + 7, 3, 1, PAL.skinShade);
  } else {
    px(ctx, hx + 7, hy + 3, 2, 2, PAL.ink);
    px(ctx, hx + 7, hy + 3, 1, 1, PAL.white);
    // Tired under-eye bag
    px(ctx, hx + 7, hy + 5, 2, 1, PAL.midGray);
    // Determined grumpy brow
    px(ctx, hx + 6, hy + 2, 4, 1, PAL.hair);
    // Grumpy frown (or grin on victory)
    if (opts.victory) {
      px(ctx, hx + 6, hy + 6, 4, 2, PAL.white);
    } else {
      px(ctx, hx + 7, hy + 7, 3, 1, PAL.ink);
    }
  }

  if (opts.victory) {
    // Raising a steaming coffee mug!
    const lift = opts.coffeeLift ?? 0;
    px(ctx, tx + 9, ty - 4 - lift, 4, 6, PAL.ink);
    px(ctx, tx + 10, ty - 3 - lift, 2, 5, PAL.shirt);
    // Coffee mug
    px(ctx, tx + 9, ty - 10 - lift, 7, 7, PAL.ink);
    px(ctx, tx + 10, ty - 9 - lift, 5, 5, PAL.white);
    px(ctx, tx + 11, ty - 9 - lift, 3, 2, PAL.coffee);
    px(ctx, tx + 15, ty - 8 - lift, 2, 3, PAL.white);
    // Steam wisps
    px(ctx, tx + 11 + (lift % 2), ty - 13 - lift, 1, 2, PAL.white);
    px(ctx, tx + 13 - (lift % 2), ty - 14 - lift, 1, 2, PAL.lightGray);
  } else {
    // Arm holding Industrial Staple-Blaster
    const gx = tx + 8 - recoil;
    const gy = ty + 3;
    px(ctx, gx - 2, gy, 5, 4, PAL.ink);
    px(ctx, gx - 1, gy + 1, 4, 2, PAL.shirt);
    px(ctx, gx + 2, gy + 1, 2, 2, PAL.skin); // hand
    // Chunky Staple-Blaster
    px(ctx, gx + 2, gy - 2, 10, 6, PAL.ink);
    px(ctx, gx + 3, gy - 1, 8, 3, PAL.gunMetal);
    px(ctx, gx + 3, gy - 1, 8, 1, PAL.gunLight);
    px(ctx, gx + 4, gy + 2, 3, 2, PAL.darkSlate); // grip
    px(ctx, gx + 9, gy - 1, 2, 2, PAL.orange); // industrial tip
  }
}

function drawZombieDeath(
  ctx: CanvasRenderingContext2D,
  frame: number,
  bodyColor: string,
  shirtColor: string,
): void {
  // 5-frame BRUTAL head-pop & crimson gore explosion!
  if (frame === 0) {
    px(ctx, 10, 6, 11, 10, PAL.white);
    px(ctx, 11, 16, 10, 10, PAL.bloodBright);
    px(ctx, 11, 25, 4, 6, PAL.white);
    px(ctx, 16, 25, 4, 6, PAL.white);
  } else if (frame === 1) {
    // Decapitated head rockets up + crimson fountain!
    px(ctx, 11, 0, 10, 8, PAL.ink);
    px(ctx, 12, 1, 8, 6, bodyColor);
    px(ctx, 14, 3, 2, 2, PAL.bloodBright);
    px(ctx, 17, 3, 2, 2, PAL.bloodBright);
    // Fountain of pixel blood from neck!
    px(ctx, 12, 9, 8, 7, PAL.bloodBright);
    px(ctx, 10, 11, 12, 4, PAL.blood);
    px(ctx, 14, 7, 4, 4, PAL.bone); // spine nub!
    px(ctx, 10, 16, 11, 10, PAL.ink);
    px(ctx, 11, 17, 9, 8, shirtColor);
  } else if (frame === 2) {
    // Torso splits & ribs burst!
    px(ctx, 19, 4, 9, 7, PAL.ink);
    px(ctx, 20, 5, 7, 5, bodyColor);
    px(ctx, 5, 20, 17, 9, PAL.ink);
    px(ctx, 6, 21, 15, 7, shirtColor);
    px(ctx, 10, 16, 11, 7, PAL.bloodBright);
    px(ctx, 13, 18, 2, 4, PAL.bone);
    px(ctx, 16, 18, 2, 4, PAL.bone);
    px(ctx, 8, 13, 3, 3, PAL.blood);
    px(ctx, 19, 14, 3, 3, PAL.bloodBright);
  } else if (frame === 3) {
    // Massive bloody splat & skull on the ground!
    px(ctx, 3, 24, 26, 7, PAL.ink);
    px(ctx, 4, 25, 24, 5, PAL.bloodDark);
    px(ctx, 7, 24, 18, 4, PAL.blood);
    px(ctx, 10, 25, 11, 2, PAL.bloodBright);
    px(ctx, 21, 22, 6, 6, PAL.bone); // skull!
    px(ctx, 22, 24, 1, 1, PAL.ink);
    px(ctx, 25, 24, 1, 1, PAL.ink);
    px(ctx, 8, 19, 3, 3, PAL.bloodBright);
  } else {
    // Persistent dark crimson gore puddle
    px(ctx, 4, 27, 24, 4, PAL.bloodDark);
    px(ctx, 7, 26, 18, 3, PAL.blood);
    px(ctx, 10, 27, 9, 2, PAL.bloodBright);
    px(ctx, 22, 26, 5, 4, PAL.bone);
  }
}

export function generateAllSprites(scene: Phaser.Scene): void {
  // === 1. DAVE (Player) 32x32 ===
  registerSheet(scene, 'dave-idle', 32, 32, 4, (ctx, f) => {
    const bob = f === 1 || f === 2 ? 1 : 0;
    const tie = f === 2 ? 1 : 0;
    drawDavePose(ctx, { bobY: bob, tieDX: tie, blink: f === 3 });
  });

  registerSheet(scene, 'dave-run', 32, 32, 6, (ctx, f) => {
    const strides = [
      { llx: 8, lly: 24, rlx: 19, rly: 23, bob: 0, tie: -2 },
      { llx: 11, lly: 25, rlx: 16, rly: 24, bob: 1, tie: -1 },
      { llx: 15, lly: 24, rlx: 12, rly: 23, bob: 0, tie: -2 },
      { llx: 19, lly: 23, rlx: 8, rly: 24, bob: -1, tie: -3 },
      { llx: 16, lly: 24, rlx: 11, rly: 25, bob: 1, tie: -2 },
      { llx: 12, lly: 23, rlx: 16, rly: 24, bob: 0, tie: -1 },
    ];
    const s = strides[f];
    drawDavePose(ctx, {
      bobY: s.bob,
      leftLegX: s.llx,
      leftLegY: s.lly,
      rightLegX: s.rlx,
      rightLegY: s.rly,
      tieDX: s.tie,
      leanX: 1,
    });
  });

  registerSheet(scene, 'dave-jump', 32, 32, 2, (ctx, f) => {
    drawDavePose(ctx, {
      bobY: f === 0 ? 1 : -2,
      leftLegX: 10,
      leftLegY: f === 0 ? 24 : 21,
      rightLegX: 17,
      rightLegY: f === 0 ? 23 : 23,
      tieDX: -1,
      tieDY: f === 1 ? 1 : 0,
    });
  });

  registerSheet(scene, 'dave-fall', 32, 32, 2, (ctx, f) => {
    drawDavePose(ctx, {
      bobY: -1,
      leftLegX: 10,
      leftLegY: 23 + (f % 2),
      rightLegX: 18,
      rightLegY: 22 - (f % 2),
      tieDX: -2,
      tieDY: -3, // tie flies upward while falling!
    });
  });

  registerSheet(scene, 'dave-shoot', 32, 32, 2, (ctx, f) => {
    drawDavePose(ctx, {
      bobY: 0,
      gunRecoil: f === 0 ? 3 : 1,
      leanX: f === 0 ? -1 : 0,
      tieDX: -1,
    });
  });

  registerSheet(scene, 'dave-hurt', 32, 32, 2, (ctx, f) => {
    drawDavePose(ctx, {
      bobY: f === 0 ? -1 : 0,
      leanX: -2,
      hurt: true,
      tieDX: -3,
      tieDY: -2,
    });
  });

  registerSheet(scene, 'dave-victory', 32, 32, 4, (ctx, f) => {
    drawDavePose(ctx, {
      bobY: f % 2 === 0 ? 0 : -1,
      victory: true,
      coffeeLift: f % 2 === 0 ? 0 : 2,
    });
  });

  // === 2. SHAMBLER ZOMBIE (Neighbor) 32x32 ===
  registerSheet(scene, 'shambler-walk', 32, 32, 6, (ctx, f) => {
    const bob = [0, 1, 2, 1, 0, -1][f];
    const lx = [11, 13, 15, 17, 15, 12][f];
    const rx = [18, 16, 13, 11, 14, 17][f];
    px(ctx, 9, 30, 14, 2, 'rgba(20,16,32,0.35)');
    // Legs
    px(ctx, lx - 1, 23, 5, 8, PAL.ink);
    px(ctx, lx, 24, 3, 6, PAL.pantsDark);
    px(ctx, rx - 1, 23, 5, 8, PAL.ink);
    px(ctx, rx, 24, 3, 6, PAL.pants);
    // Hunched polo torso
    px(ctx, 10, 13 + bob, 12, 12, PAL.ink);
    px(ctx, 11, 14 + bob, 10, 10, PAL.zShirt);
    px(ctx, 11, 19 + bob, 10, 2, PAL.gold); // torn suburban stripe
    px(ctx, 13, 21 + bob, 3, 2, PAL.zSkin); // ripped belly hole
    // Outstretched zombie arms facing left by default (we flipX when facing right)
    const armY = 15 + bob + (f % 2);
    px(ctx, 3, armY - 1, 10, 5, PAL.ink);
    px(ctx, 4, armY, 8, 3, PAL.zSkin);
    px(ctx, 4, armY + 2, 4, 1, PAL.zSkinDark);
    // Head
    px(ctx, 8, 4 + bob, 13, 11, PAL.ink);
    px(ctx, 9, 5 + bob, 11, 9, PAL.zSkin);
    px(ctx, 9, 11 + bob, 11, 3, PAL.zSkinDark);
    // Messy balding hair
    px(ctx, 15, 4 + bob, 6, 3, PAL.darkSlate);
    // Big goofy zombie eye & drool
    px(ctx, 10, 7 + bob, 3, 3, PAL.white);
    px(ctx, 10, 8 + bob, 1, 1, PAL.red);
    px(ctx, 9, 11 + bob, 4, 2, PAL.ink);
    px(ctx, 10, 13 + bob, 1, 2 + (f % 2), PAL.zAcid); // drool!
  });

  registerSheet(scene, 'shambler-death', 32, 32, 5, (ctx, f) => {
    drawZombieDeath(ctx, f, PAL.zSkin, PAL.zShirt);
  });

  // === 3. JOGGER ZOMBIE (Fast 80s Tracksuit) 32x32 ===
  registerSheet(scene, 'jogger-run', 32, 32, 6, (ctx, f) => {
    const bob = [0, -1, 1, 0, -1, 1][f];
    const lx = [7, 11, 16, 20, 15, 10][f];
    const rx = [20, 15, 10, 7, 12, 17][f];
    px(ctx, 8, 30, 16, 2, 'rgba(20,16,32,0.35)');
    // Sprinting legs + neon sneakers
    px(ctx, lx - 1, 22, 5, 8, PAL.ink);
    px(ctx, lx, 23, 3, 5, PAL.zNeonCyan);
    px(ctx, lx - 1, 28, 4, 2, PAL.white);
    px(ctx, rx - 1, 22, 5, 8, PAL.ink);
    px(ctx, rx, 23, 3, 5, PAL.zNeonCyan);
    px(ctx, rx - 1, 28, 4, 2, PAL.white);
    // Tracksuit jacket leaning forward left
    px(ctx, 8, 12 + bob, 12, 11, PAL.ink);
    px(ctx, 9, 13 + bob, 10, 9, PAL.zNeonPink);
    px(ctx, 9, 16 + bob, 10, 2, PAL.zNeonCyan);
    // Pumping arm
    const ax = f % 2 === 0 ? 4 : 7;
    px(ctx, ax, 14 + bob, 8, 4, PAL.ink);
    px(ctx, ax + 1, 15 + bob, 6, 2, PAL.zSkin);
    // Head + neon headband
    px(ctx, 6, 3 + bob, 12, 11, PAL.ink);
    px(ctx, 7, 4 + bob, 10, 9, PAL.zSkinBright);
    px(ctx, 6, 5 + bob, 12, 2, PAL.zNeonPink); // headband
    px(ctx, 18, 5 + bob + (f % 2), 4, 2, PAL.zNeonPink); // fluttering tails!
    // Intense eyes
    px(ctx, 8, 7 + bob, 3, 2, PAL.white);
    px(ctx, 8, 7 + bob, 1, 2, PAL.red);
    px(ctx, 7, 10 + bob, 4, 2, PAL.ink);
  });

  registerSheet(scene, 'jogger-death', 32, 32, 5, (ctx, f) => {
    drawZombieDeath(ctx, f, PAL.zSkinBright, PAL.zNeonPink);
  });

  // === 4. SPITTER ZOMBIE (Bloated Acid Commuter) 32x32 ===
  const drawSpitter = (
    ctx: CanvasRenderingContext2D,
    cheekSize: number,
    glow: boolean,
    mouthOpen: boolean,
    bob: number,
  ) => {
    px(ctx, 8, 30, 16, 2, 'rgba(20,16,32,0.35)');
    // Stubby legs
    px(ctx, 10, 23, 5, 7, PAL.ink);
    px(ctx, 11, 24, 3, 5, PAL.darkSlate);
    px(ctx, 17, 23, 5, 7, PAL.ink);
    px(ctx, 18, 24, 3, 5, PAL.darkSlate);
    // Barista apron torso
    px(ctx, 9, 13 + bob, 14, 12, PAL.ink);
    px(ctx, 10, 14 + bob, 12, 10, PAL.grassDark);
    px(ctx, 12, 15 + bob, 8, 8, PAL.coffee); // stained apron
    // Head
    px(ctx, 8, 4 + bob, 14, 11, PAL.ink);
    px(ctx, 9, 5 + bob, 12, 9, PAL.zSkin);
    // Bloated glowing acid cheeks!
    const cw = 4 + cheekSize;
    px(ctx, 7 - cheekSize, 8 + bob, cw, 5 + cheekSize, PAL.ink);
    px(
      ctx,
      8 - cheekSize,
      9 + bob,
      cw - 2,
      3 + cheekSize,
      glow ? PAL.zAcid : PAL.zSkinBright,
    );
    // Eyes
    px(ctx, 10, 6 + bob, 2, 2, PAL.white);
    px(ctx, 10, 6 + bob, 1, 1, PAL.ink);
    if (mouthOpen) {
      px(ctx, 5, 9 + bob, 5, 4, PAL.ink);
      px(ctx, 6, 10 + bob, 3, 2, PAL.zAcid);
    }
  };

  registerSheet(scene, 'spitter-idle', 32, 32, 4, (ctx, f) => {
    drawSpitter(ctx, f % 2, false, false, f === 2 ? 1 : 0);
  });

  registerSheet(scene, 'spitter-windup', 32, 32, 3, (ctx, f) => {
    drawSpitter(ctx, 1 + f, true, false, -f);
  });

  registerSheet(scene, 'spitter-spit', 32, 32, 2, (ctx, f) => {
    drawSpitter(ctx, f === 0 ? 1 : 0, f === 0, true, 0);
  });

  registerSheet(scene, 'spitter-death', 32, 32, 5, (ctx, f) => {
    drawZombieDeath(ctx, f, PAL.zAcid, PAL.grassDark);
  });

  // === 5. BOSS MARGARET, HOA PRESIDENT ON POSSESSED LAWNMOWER (64x48) ===
  const drawMargaret = (
    ctx: CanvasRenderingContext2D,
    opts: {
      chugY?: number;
      wheelSpin?: number;
      tilt?: number;
      headlightRed?: boolean;
      flames?: boolean;
      clipboardUp?: boolean;
      throwPose?: boolean;
      defeated?: boolean;
      sparkFrame?: number;
    },
  ) => {
    const cy = opts.chugY ?? 0;
    const tilt = opts.tilt ?? 0;
    const spin = opts.wheelSpin ?? 0;

    // Ground shadow
    px(ctx, 6, 44, 52, 4, 'rgba(20,16,32,0.45)');

    ctx.save();
    if (tilt !== 0) {
      ctx.translate(46, 38);
      ctx.rotate((tilt * Math.PI) / 180);
      ctx.translate(-46, -38);
    }

    // --- Margaret (top rider, facing left) ---
    const mx = 26;
    const my = 4 + cy;
    // Big voluminous HOA hair
    px(ctx, mx + 2, my - 2, 16, 10, PAL.ink);
    px(ctx, mx + 3, my - 1, 14, 8, PAL.margHair);
    px(ctx, mx + 14, my + 2, 5, 6, PAL.margHair);
    // Zombie face
    px(ctx, mx + 2, my + 4, 12, 9, PAL.ink);
    px(ctx, mx + 3, my + 5, 10, 7, PAL.zSkin);
    // Sharp HOA glasses
    px(ctx, mx + 3, my + 6, 5, 4, PAL.ink);
    px(ctx, mx + 4, my + 7, 3, 2, opts.flames ? PAL.red : PAL.white);
    px(ctx, mx + 4, my + 7, 1, 1, PAL.red);
    // Angry shouting mouth
    px(ctx, mx + 3, my + 10, 5, 2, PAL.ink);
    px(ctx, mx + 4, my + 10, 2, 1, PAL.white);

    // Purple HOA cardigan + gold badge
    px(ctx, mx + 3, my + 13, 14, 11, PAL.ink);
    px(ctx, mx + 4, my + 14, 12, 9, PAL.margDress);
    px(ctx, mx + 6, my + 16, 3, 3, PAL.gold);

    // Arm holding clipboard or throwing gnome!
    if (opts.throwPose) {
      px(ctx, mx - 8, my + 6, 12, 5, PAL.ink);
      px(ctx, mx - 7, my + 7, 10, 3, PAL.zSkin);
      // Lawn gnome in hand!
      px(ctx, mx - 12, my + 2, 6, 8, PAL.red);
      px(ctx, mx - 11, my + 6, 4, 4, PAL.white);
    } else if (opts.clipboardUp) {
      px(ctx, mx - 4, my + 5, 6, 10, PAL.ink);
      px(ctx, mx - 3, my + 6, 4, 8, PAL.wood);
      px(ctx, mx - 2, my + 7, 2, 5, PAL.white);
    } else {
      // Steering wheel grip
      px(ctx, mx - 4, my + 16, 9, 4, PAL.ink);
      px(ctx, mx - 3, my + 17, 7, 2, PAL.zSkin);
    }

    // --- Possessed Red Ride-On Lawnmower ---
    const lx = 8;
    const ly = 22 + cy;
    // Steering column
    px(ctx, lx + 14, ly - 5, 3, 8, PAL.ink);
    px(ctx, lx + 12, ly - 6, 7, 2, PAL.darkSlate);
    // Main red mower chassis
    px(ctx, lx, ly + 2, 46, 15, PAL.ink);
    px(ctx, lx + 1, ly + 3, 44, 13, PAL.mowerRed);
    px(ctx, lx + 1, ly + 11, 44, 5, PAL.mowerDark);
    // Hood vent stripes
    px(ctx, lx + 5, ly + 5, 10, 2, PAL.ink);
    px(ctx, lx + 5, ly + 8, 10, 2, PAL.ink);
    // "HOA" decal
    px(ctx, lx + 20, ly + 6, 14, 5, PAL.gold);
    px(ctx, lx + 22, ly + 7, 10, 3, PAL.ink);

    // Headlight (glows red during windup/enrage!)
    px(ctx, lx - 1, ly + 4, 4, 5, PAL.ink);
    px(
      ctx,
      lx,
      ly + 5,
      3,
      3,
      opts.headlightRed || opts.flames ? PAL.red : PAL.goldBright,
    );
    if (opts.headlightRed) {
      px(ctx, lx - 5, ly + 3, 4, 7, 'rgba(255,60,60,0.45)');
    }

    // Front spinning razor blades!
    const bladeOffset = spin % 2 === 0 ? 0 : 2;
    px(ctx, lx - 6, ly + 12, 9, 5, PAL.ink);
    px(ctx, lx - 5, ly + 13, 7, 3, PAL.mowerSteel);
    px(ctx, lx - 5 + bladeOffset, ly + 12, 2, 5, PAL.white);
    px(ctx, lx - 1 - bladeOffset, ly + 13, 2, 4, PAL.lightGray);

    // Exhaust pipe at rear + smoke puffs
    px(ctx, lx + 44, ly - 4, 5, 10, PAL.ink);
    px(ctx, lx + 45, ly - 3, 3, 8, PAL.gunMetal);
    if (!opts.defeated) {
      const puff = spin % 4;
      px(ctx, lx + 47 + puff * 2, ly - 8 - puff, 5, 4, PAL.lightGray);
    }

    // Phase 2 Flames roaring from hood!
    if (opts.flames) {
      const fShift = spin % 2;
      px(ctx, lx + 4, ly - 4 - fShift, 12, 7, PAL.orange);
      px(ctx, lx + 6, ly - 7 + fShift, 8, 6, PAL.gold);
      px(ctx, lx + 8, ly - 3, 4, 4, PAL.goldBright);
    }

    // Wheels (front smaller, back chunkier)
    const drawWheel = (wx: number, wy: number, size: number) => {
      px(ctx, wx, wy, size, size, PAL.ink);
      px(ctx, wx + 2, wy + 2, size - 4, size - 4, PAL.darkSlate);
      const hx = spin % 2 === 0 ? wx + 3 : wx + 4;
      px(ctx, hx, wy + 3, size - 7, size - 7, PAL.gold);
    };
    drawWheel(lx + 4, ly + 12, 10);
    drawWheel(lx + 31, ly + 9, 13);

    // Defeated sparks & dizzy stars
    if (opts.defeated) {
      const sf = opts.sparkFrame ?? 0;
      px(ctx, lx + 8 + sf * 5, ly - 2, 5, 5, PAL.goldBright);
      px(ctx, lx + 28 - sf * 4, ly + 4, 6, 6, PAL.orange);
      px(ctx, mx + 2 + sf * 3, my - 5, 3, 3, PAL.gold);
    }

    ctx.restore();
  };

  registerSheet(scene, 'boss-idle', 64, 48, 4, (ctx, f) => {
    drawMargaret(ctx, { chugY: f % 2, wheelSpin: f });
  });

  registerSheet(scene, 'boss-rev', 64, 48, 4, (ctx, f) => {
    drawMargaret(ctx, {
      chugY: f % 2 === 0 ? -1 : 1,
      wheelSpin: f,
      tilt: 8 + (f % 2) * 3,
      headlightRed: true,
      clipboardUp: true,
    });
  });

  registerSheet(scene, 'boss-charge', 64, 48, 4, (ctx, f) => {
    drawMargaret(ctx, {
      chugY: f % 2 === 0 ? 0 : -1,
      wheelSpin: f,
      tilt: -3,
      headlightRed: true,
    });
  });

  registerSheet(scene, 'boss-throw', 64, 48, 3, (ctx, f) => {
    drawMargaret(ctx, {
      chugY: 0,
      wheelSpin: f,
      throwPose: f < 2,
      clipboardUp: f === 2,
    });
  });

  registerSheet(scene, 'boss-enrage', 64, 48, 4, (ctx, f) => {
    drawMargaret(ctx, {
      chugY: f % 2 === 0 ? -1 : 1,
      wheelSpin: f,
      tilt: f % 2 === 0 ? 4 : -2,
      headlightRed: true,
      flames: true,
    });
  });

  registerSheet(scene, 'boss-defeat', 64, 48, 4, (ctx, f) => {
    drawMargaret(ctx, {
      chugY: f % 2,
      wheelSpin: f,
      tilt: -6 + f * 2,
      defeated: true,
      sparkFrame: f,
    });
  });

  // === 6. PROJECTILES, FX & PICKUPS ===
  registerSheet(scene, 'bullet-staple', 10, 6, 2, (ctx, f) => {
    px(ctx, 0, 1, 9, 4, PAL.ink);
    px(ctx, 1, 2, 7, 2, f === 0 ? PAL.goldBright : PAL.gold);
    px(ctx, 6, 1, 2, 4, PAL.white);
  });

  registerSheet(scene, 'bullet-spread', 8, 8, 2, (ctx, f) => {
    px(ctx, 1, 1, 6, 6, PAL.ink);
    px(ctx, 2, 2, 4, 4, f === 0 ? PAL.orange : PAL.goldBright);
  });

  registerSheet(scene, 'bullet-laser', 24, 6, 2, (ctx, f) => {
    px(ctx, 0, 1, 24, 4, PAL.red);
    px(ctx, 0, 2, 24, 2, f === 0 ? PAL.goldBright : PAL.white);
  });

  registerSheet(scene, 'muzzle-flash', 14, 14, 3, (ctx, f) => {
    if (f === 0) {
      px(ctx, 2, 3, 10, 8, PAL.orange);
      px(ctx, 4, 4, 7, 6, PAL.goldBright);
      px(ctx, 5, 5, 4, 4, PAL.white);
    } else if (f === 1) {
      px(ctx, 3, 4, 8, 6, PAL.gold);
      px(ctx, 5, 5, 5, 4, PAL.white);
    } else {
      px(ctx, 6, 5, 4, 4, PAL.orange);
    }
  });

  registerSheet(scene, 'acid-glob', 12, 12, 3, (ctx, f) => {
    const s = f === 1 ? 1 : 0;
    px(ctx, 2 - s, 2, 8 + s * 2, 8, PAL.ink);
    px(ctx, 3 - s, 3, 6 + s * 2, 6, PAL.zAcid);
    px(ctx, 4, 4, 3, 2, PAL.white);
  });

  registerSheet(scene, 'lawn-gnome', 16, 16, 4, (ctx, f) => {
    ctx.save();
    ctx.translate(8, 8);
    ctx.rotate((f * Math.PI) / 2);
    ctx.translate(-8, -8);
    // Pointy red hat + white beard + blue coat
    px(ctx, 5, 1, 6, 6, PAL.ink);
    px(ctx, 6, 2, 4, 5, PAL.red);
    px(ctx, 4, 7, 8, 4, PAL.white);
    px(ctx, 4, 10, 8, 5, PAL.ink);
    px(ctx, 5, 11, 6, 3, PAL.gnomeBlue);
    ctx.restore();
  });

  registerSheet(scene, 'shockwave', 20, 14, 3, (ctx, f) => {
    const h = 10 - f * 2;
    px(ctx, 1, 14 - h, 18, h, PAL.ink);
    px(ctx, 2, 15 - h, 16, h - 2, f % 2 === 0 ? PAL.orange : PAL.gold);
    px(ctx, 4, 15 - h, 12, 3, PAL.white);
  });

  // Coffee pickup (16x16, animated steam!)
  registerSheet(scene, 'pickup-coffee', 16, 16, 4, (ctx, f) => {
    px(ctx, 3, 5, 9, 9, PAL.ink);
    px(ctx, 4, 6, 7, 7, PAL.white);
    px(ctx, 5, 6, 5, 2, PAL.coffee);
    px(ctx, 11, 7, 3, 5, PAL.ink);
    px(ctx, 11, 8, 2, 3, PAL.white);
    // Rising steam
    px(ctx, 5 + (f % 2), 2 - (f > 1 ? 1 : 0), 1, 3, PAL.goldBright);
    px(ctx, 8 - (f % 2), 1 + (f % 2), 1, 3, PAL.white);
  });

  // Weapon crate pickups (16x16)
  const makeWeaponPickup = (key: string, accent: string, symbol: 'S' | 'R' | 'L') => {
    registerSheet(scene, key, 16, 16, 4, (ctx, f) => {
      const glow = f % 2 === 0 ? PAL.goldBright : accent;
      px(ctx, 1, 2, 14, 12, PAL.ink);
      px(ctx, 2, 3, 12, 10, PAL.darkSlate);
      px(ctx, 2, 3, 12, 2, glow);
      px(ctx, 2, 11, 12, 2, accent);
      if (symbol === 'S') {
        // 3 dots for spread
        px(ctx, 4, 7, 2, 2, PAL.goldBright);
        px(ctx, 7, 6, 2, 2, PAL.goldBright);
        px(ctx, 10, 7, 2, 2, PAL.goldBright);
      } else if (symbol === 'R') {
        // Double chevrons for rapid
        px(ctx, 4, 6, 3, 4, PAL.zNeonCyan);
        px(ctx, 9, 6, 3, 4, PAL.zNeonCyan);
      } else {
        // Laser beam bar
        px(ctx, 3, 7, 10, 2, PAL.red);
        px(ctx, 4, 7, 8, 1, PAL.white);
      }
    });
  };
  makeWeaponPickup('pickup-spread', PAL.orange, 'S');
  makeWeaponPickup('pickup-rapid', PAL.zNeonCyan, 'R');
  makeWeaponPickup('pickup-laser', PAL.red, 'L');

  // Checkpoint Watercooler (24x36: frames 0-1 inactive, 2-5 active bubbling + flag!)
  registerSheet(scene, 'checkpoint', 24, 36, 6, (ctx, f) => {
    const active = f >= 2;
    // Cooler stand
    px(ctx, 6, 16, 12, 19, PAL.ink);
    px(ctx, 7, 17, 10, 17, PAL.shirt);
    px(ctx, 7, 24, 10, 10, PAL.shirtShade);
    // Tap spouts
    px(ctx, 9, 21, 2, 2, PAL.red);
    px(ctx, 13, 21, 2, 2, PAL.waterBlue);
    // Water jug
    px(ctx, 7, 6, 10, 11, PAL.ink);
    px(ctx, 8, 7, 8, 9, active ? PAL.waterBlue : PAL.midGray);
    px(ctx, 9, 8, 3, 6, active ? PAL.waterLight : PAL.lightGray);
    if (active) {
      // Animated rising bubbles + green "SAVED" pennant!
      const by = 14 - ((f - 2) * 2);
      px(ctx, 11, by, 2, 2, PAL.white);
      px(ctx, 18, 2, 2, 16, PAL.ink);
      px(ctx, 20, 3 + (f % 2), 4, 5, PAL.zAcid);
    }
  });

  // Explosion burst (32x32, 5 frames)
  registerSheet(scene, 'explosion', 32, 32, 5, (ctx, f) => {
    const r = [6, 11, 14, 11, 6][f];
    const c1 = f < 2 ? PAL.goldBright : f < 4 ? PAL.orange : PAL.midGray;
    const c2 = f < 3 ? PAL.white : PAL.red;
    px(ctx, 16 - r, 16 - r, r * 2, r * 2, c1);
    const r2 = Math.max(2, Math.floor(r * 0.6));
    px(ctx, 16 - r2, 16 - r2, r2 * 2, r2 * 2, c2);
  });

  // === 6B. ZOMBIE MANAGER BRUTE (40x40 Heavy Slow Mini-Boss!) ===
  const drawBrute = (
    ctx: CanvasRenderingContext2D,
    opts: { bob?: number; step?: number; slam?: boolean; deadFrame?: number },
  ) => {
    if (opts.deadFrame !== undefined) {
      const f = opts.deadFrame;
      if (f === 0) {
        px(ctx, 8, 6, 24, 30, PAL.white);
      } else if (f === 1) {
        px(ctx, 12, 2, 14, 10, PAL.zSkin);
        px(ctx, 8, 16, 24, 18, PAL.darkSlate);
        px(ctx, 14, 12, 12, 6, PAL.zAcid);
      } else if (f === 2) {
        px(ctx, 22, 10, 12, 9, PAL.zSkin);
        px(ctx, 4, 24, 26, 12, PAL.darkSlate);
        px(ctx, 10, 20, 16, 6, PAL.blood);
      } else {
        px(ctx, 4, 31, 32, 7, PAL.ink);
        px(ctx, 6, 32, 28, 5, PAL.blood);
        px(ctx, 10, 31, 18, 3, PAL.zAcid);
      }
      return;
    }

    const bob = opts.bob ?? 0;
    const st = opts.step ?? 0;
    px(ctx, 7, 37, 26, 3, 'rgba(20,16,32,0.45)');
    // Heavy legs
    const lx = 10 + (st % 2 === 0 ? -1 : 1);
    const rx = 23 + (st % 2 === 0 ? 1 : -1);
    px(ctx, lx - 1, 29, 8, 9, PAL.ink);
    px(ctx, lx, 30, 6, 7, PAL.pantsDark);
    px(ctx, rx - 1, 29, 8, 9, PAL.ink);
    px(ctx, rx, 30, 6, 7, PAL.pants);
    // Broad shouldered zombie blazer
    px(ctx, 6, 13 + bob, 28, 18, PAL.ink);
    px(ctx, 7, 14 + bob, 26, 16, PAL.darkSlate);
    px(ctx, 15, 15 + bob, 10, 14, PAL.shirtShade);
    px(ctx, 18, 16 + bob, 4, 11, PAL.orange); // hideous loud boss tie
    // Massive fist / briefcase slam arm
    if (opts.slam) {
      px(ctx, 1, 22, 12, 12, PAL.ink);
      px(ctx, 2, 23, 10, 10, PAL.wood); // giant heavy briefcase slamming down!
      px(ctx, 5, 25, 4, 3, PAL.gold);
    } else {
      px(ctx, 2, 17 + bob, 9, 10, PAL.ink);
      px(ctx, 3, 18 + bob, 7, 8, PAL.zSkin);
      // Briefcase hanging in hand
      px(ctx, 1, 25 + bob, 10, 8, PAL.ink);
      px(ctx, 2, 26 + bob, 8, 6, PAL.wood);
      px(ctx, 5, 28 + bob, 2, 2, PAL.gold);
    }
    // Angry square manager head
    px(ctx, 11, 2 + bob, 18, 13, PAL.ink);
    px(ctx, 12, 3 + bob, 16, 11, PAL.zSkinDark);
    px(ctx, 12, 3 + bob, 16, 8, PAL.zSkin);
    // Slicked-back combover
    px(ctx, 11, 1 + bob, 18, 4, PAL.ink);
    px(ctx, 13, 2 + bob, 14, 2, PAL.midGray);
    // Glowing angry eyes + shouted mouth
    px(ctx, 13, 6 + bob, 4, 3, PAL.red);
    px(ctx, 14, 7 + bob, 2, 1, PAL.goldBright);
    px(ctx, 13, 10 + bob, 7, 3, PAL.ink);
    px(ctx, 14, 11 + bob, 5, 1, PAL.white);
  };

  registerSheet(scene, 'brute-walk', 40, 40, 4, (ctx, f) => {
    drawBrute(ctx, { bob: f % 2, step: f });
  });
  registerSheet(scene, 'brute-slam', 40, 40, 3, (ctx, f) => {
    drawBrute(ctx, { bob: f === 0 ? -3 : 2, slam: f >= 1 });
  });
  registerSheet(scene, 'brute-death', 40, 40, 4, (ctx, f) => {
    drawBrute(ctx, { deadFrame: f });
  });

  // === 6C. EXPLOSIVE PROPANE BARREL (18x24) ===
  registerSheet(scene, 'barrel', 18, 24, 3, (ctx, f) => {
    const flash = f === 2;
    px(ctx, 2, 2, 14, 21, PAL.ink);
    px(ctx, 3, 3, 12, 19, flash ? PAL.goldBright : PAL.red);
    px(ctx, 3, 7, 12, 2, PAL.ink);
    px(ctx, 3, 16, 12, 2, PAL.ink);
    px(ctx, 4, 4, 3, 17, flash ? PAL.white : PAL.orange);
    px(ctx, 7, 10, 4, 5, PAL.goldBright);
    px(ctx, 8, 11, 2, 3, PAL.red);
    px(ctx, 5, 1, 8, 2, PAL.gunLight);
  });

  // === 6D. BRUTAL GIBS, BLOOD DECAL, SAWBLADE, NAPALM & EXIT PORTAL ===
  registerSheet(scene, 'gib-skull', 8, 8, 1, (ctx) => {
    px(ctx, 1, 0, 6, 7, PAL.ink);
    px(ctx, 2, 1, 4, 5, PAL.bone);
    px(ctx, 2, 3, 1, 1, PAL.bloodBright);
    px(ctx, 5, 3, 1, 1, PAL.bloodBright);
    px(ctx, 3, 5, 2, 1, PAL.ink);
  });

  registerSheet(scene, 'gib-bone', 8, 4, 1, (ctx) => {
    px(ctx, 0, 0, 2, 4, PAL.bone);
    px(ctx, 2, 1, 4, 2, PAL.boneShade);
    px(ctx, 6, 0, 2, 4, PAL.bone);
  });

  registerSheet(scene, 'blood-decal', 20, 6, 1, (ctx) => {
    px(ctx, 2, 2, 16, 3, PAL.bloodDark);
    px(ctx, 4, 1, 12, 3, PAL.blood);
    px(ctx, 7, 2, 6, 2, PAL.bloodBright);
  });

  // Spinning Bloody Sawblade Boomerang (18x18, 4 frames)
  registerSheet(scene, 'sawblade', 18, 18, 4, (ctx, f) => {
    ctx.save();
    ctx.translate(9, 9);
    ctx.rotate((f * Math.PI) / 4);
    ctx.translate(-9, -9);
    px(ctx, 2, 2, 14, 14, PAL.ink);
    px(ctx, 3, 3, 12, 12, PAL.mowerSteel);
    px(ctx, 1, 7, 16, 4, PAL.white);
    px(ctx, 7, 1, 4, 16, PAL.white);
    px(ctx, 3, 3, 3, 3, PAL.bloodBright);
    px(ctx, 12, 12, 3, 3, PAL.bloodBright);
    px(ctx, 7, 7, 4, 4, PAL.ink);
    px(ctx, 8, 8, 2, 2, PAL.red);
    ctx.restore();
  });

  // Falling Napalm Coffee Bomb (14x16, 3 frames)
  registerSheet(scene, 'napalm', 14, 16, 3, (ctx, f) => {
    px(ctx, 3, 4, 8, 10, PAL.ink);
    px(ctx, 4, 5, 6, 8, PAL.darkSlate);
    px(ctx, 5, 7, 4, 4, f % 2 === 0 ? PAL.bloodBright : PAL.orange);
    px(ctx, 5, 1 + (f % 2), 4, 4, PAL.goldBright);
    px(ctx, 6, 0, 2, 3, PAL.orange);
  });

  // Level Exit Coffee-Portal Door (32x48, 4 glowing animated frames)
  registerSheet(scene, 'exit-portal', 32, 48, 4, (ctx, f) => {
    px(ctx, 2, 2, 28, 46, PAL.ink);
    px(ctx, 4, 4, 24, 42, PAL.darkSlate);
    const glow = f % 2 === 0 ? PAL.goldBright : PAL.orange;
    px(ctx, 6, 6, 20, 38, PAL.coffee);
    px(ctx, 8, 8, 16, 34, f === 1 || f === 3 ? PAL.gold : PAL.orange);
    px(ctx, 11, 11, 10, 28, PAL.white);
    // "EXIT" glowing bar & arrow
    px(ctx, 4, 0, 24, 6, PAL.ink);
    px(ctx, 6, 1, 20, 4, glow);
    // Floating arrow chevron
    const ay = 18 + (f % 2) * 2;
    px(ctx, 12, ay, 8, 3, PAL.red);
    px(ctx, 16, ay - 2, 4, 7, PAL.red);
  });

  // === 6E. EPIC FINAL BOSS: HOA DOOM-HARVESTER MECH (96x72) ===
  const drawDoomMech = (
    ctx: CanvasRenderingContext2D,
    opts: {
      bob?: number;
      spin?: number;
      hover?: boolean;
      laserCharge?: boolean;
      coreExposed?: boolean;
      defeated?: boolean;
    },
  ) => {
    const by = opts.bob ?? 0;
    const sp = opts.spin ?? 0;

    if (!opts.hover) {
      px(ctx, 10, 67, 76, 5, 'rgba(13,9,20,0.55)');
    }

    // Jet thruster flames underneath when hovering (Phase 2/3!)
    if (opts.hover) {
      const fh = 10 + (sp % 2) * 5;
      px(ctx, 20, 56, 14, fh, PAL.orange);
      px(ctx, 23, 56, 8, fh - 3, PAL.goldBright);
      px(ctx, 60, 56, 14, fh, PAL.orange);
      px(ctx, 63, 56, 8, fh - 3, PAL.goldBright);
    }

    // --- Glass Dome Cockpit on Top with Zombie Margaret ---
    const cx = 34;
    const cy = 4 + by;
    px(ctx, cx, cy, 30, 22, PAL.ink);
    px(ctx, cx + 2, cy + 2, 26, 18, opts.coreExposed ? '#5e1424' : '#263a52');
    // Margaret inside dome!
    px(ctx, cx + 7, cy + 4, 16, 14, PAL.margHair);
    px(ctx, cx + 8, cy + 7, 12, 9, PAL.zSkin);
    px(ctx, cx + 9, cy + 9, 4, 3, PAL.bloodBright); // glowing red eyes
    px(ctx, cx + 15, cy + 9, 4, 3, PAL.bloodBright);
    px(ctx, cx + 10, cy + 14, 8, 2, PAL.ink);
    // Dome glass sheen
    px(ctx, cx + 4, cy + 4, 4, 8, 'rgba(255,255,255,0.35)');

    // --- Shoulder Rocket-Gnome Mortar Pods ---
    px(ctx, 64, 14 + by, 20, 16, PAL.ink);
    px(ctx, 66, 16 + by, 16, 12, PAL.darkSlate);
    px(ctx, 68, 12 + by, 5, 6, PAL.red); // sticking-out gnome hats!
    px(ctx, 75, 12 + by, 5, 6, PAL.red);

    // --- Massive Armored Crimson Mech Chassis ---
    const bx = 14;
    const by2 = 24 + by;
    px(ctx, bx, by2, 68, 34, PAL.ink);
    px(ctx, bx + 2, by2 + 2, 64, 30, PAL.mowerRed);
    px(ctx, bx + 2, by2 + 22, 64, 10, PAL.mowerDark);
    // Armored steel ribs & bloody spikes
    px(ctx, bx + 6, by2 + 5, 56, 4, PAL.darkSlate);
    px(ctx, bx + 4, by2 + 12, 14, 14, PAL.gunMetal);

    // Central Core: Armored HOA Plate OR Exposed Pulsing Skull Reactor (Phase 3)!
    if (opts.coreExposed) {
      const pulse = sp % 2 === 0 ? PAL.bloodBright : PAL.goldBright;
      px(ctx, bx + 24, by2 + 9, 22, 18, PAL.ink);
      px(ctx, bx + 26, by2 + 11, 18, 14, pulse);
      // Glowing pixel skull inside reactor!
      px(ctx, bx + 30, by2 + 13, 10, 9, PAL.bone);
      px(ctx, bx + 32, by2 + 16, 2, 2, PAL.bloodBright);
      px(ctx, bx + 36, by2 + 16, 2, 2, PAL.bloodBright);
      // Roaring flames out the top!
      px(ctx, bx + 18, by2 - 8 - (sp % 2) * 3, 14, 10, PAL.orange);
      px(ctx, bx + 50, by2 - 10 + (sp % 2) * 3, 14, 12, PAL.bloodBright);
    } else {
      px(ctx, bx + 24, by2 + 10, 24, 14, PAL.ink);
      px(ctx, bx + 26, by2 + 12, 20, 10, PAL.gold);
      px(ctx, bx + 29, by2 + 14, 14, 6, PAL.ink);
    }

    // Front Death-Laser Emitter Eye!
    const eyeColor = opts.laserCharge ? PAL.white : PAL.bloodBright;
    px(ctx, bx - 4, by2 + 6, 10, 10, PAL.ink);
    px(ctx, bx - 2, by2 + 8, 6, 6, eyeColor);
    if (opts.laserCharge) {
      px(ctx, bx - 10, by2 + 4, 8, 14, 'rgba(255,30,56,0.55)');
    }

    // Twin Bloody Spinning Chainsaw Blades in Front!
    const tooth = sp % 2 === 0 ? 0 : 3;
    px(ctx, 2, by2 + 20, 18, 12, PAL.ink);
    px(ctx, 3, by2 + 21, 16, 10, PAL.mowerSteel);
    px(ctx, 3 + tooth, by2 + 19, 3, 14, PAL.white);
    px(ctx, 11 - tooth, by2 + 19, 3, 14, PAL.bloodBright);
    px(ctx, 4, by2 + 24, 12, 3, PAL.blood);

    // Heavy Armored Tank Treads / Monster Wheels
    if (!opts.hover) {
      px(ctx, 14, 54 + by, 68, 15, PAL.ink);
      px(ctx, 16, 56 + by, 64, 11, PAL.darkSlate);
      for (let wx = 18; wx <= 66; wx += 15) {
        px(ctx, wx, 57 + by, 10, 9, PAL.gunMetal);
        px(ctx, wx + 2 + (sp % 2), 59 + by, 5, 5, PAL.gold);
      }
    }

    if (opts.defeated) {
      px(ctx, 18 + sp * 9, 20, 10, 10, PAL.goldBright);
      px(ctx, 64 - sp * 8, 36, 12, 12, PAL.orange);
      px(ctx, 38, 10 + sp * 4, 8, 8, PAL.bloodBright);
    }
  };

  registerSheet(scene, 'mech-idle', 96, 72, 4, (ctx, f) => {
    drawDoomMech(ctx, { bob: f % 2, spin: f });
  });
  registerSheet(scene, 'mech-charge', 96, 72, 4, (ctx, f) => {
    drawDoomMech(ctx, { bob: f % 2 === 0 ? -1 : 1, spin: f, laserCharge: true });
  });
  registerSheet(scene, 'mech-hover', 96, 72, 4, (ctx, f) => {
    drawDoomMech(ctx, { bob: f % 2 === 0 ? -2 : 1, spin: f, hover: true });
  });
  registerSheet(scene, 'mech-laser', 96, 72, 4, (ctx, f) => {
    drawDoomMech(ctx, { bob: 0, spin: f, hover: true, laserCharge: true });
  });
  registerSheet(scene, 'mech-core', 96, 72, 4, (ctx, f) => {
    drawDoomMech(ctx, { bob: f % 2 === 0 ? -2 : 1, spin: f, coreExposed: true, laserCharge: f % 2 === 0 });
  });
  registerSheet(scene, 'mech-defeat', 96, 72, 4, (ctx, f) => {
    drawDoomMech(ctx, { bob: f % 2, spin: f, coreExposed: true, defeated: true });
  });

  // === 6F. FIVE UNIQUE LEVEL MINI-BOSSES (48x48) + CLEAVER + MAP ICONS ===
  const drawMiniBoss = (
    ctx: CanvasRenderingContext2D,
    variant: 1 | 2 | 3 | 4 | 5,
    frame: number,
    attacking: boolean,
  ) => {
    const bob = frame % 2 === 0 ? 0 : -2;
    const step = frame % 2 === 0 ? -2 : 2;
    px(ctx, 8, 44, 32, 4, 'rgba(13,9,20,0.45)');

    // Heavy boots/legs
    px(ctx, 13 + step, 34, 8, 11, PAL.ink);
    px(ctx, 14 + step, 35, 6, 9, PAL.pantsDark);
    px(ctx, 27 - step, 34, 8, 11, PAL.ink);
    px(ctx, 28 - step, 35, 6, 9, PAL.pants);

    // Distinct torso & gear per level mini-boss!
    const torsoColors: Record<number, { main: string; accent: string; head: string; hat: string }> = {
      1: { main: PAL.white, accent: PAL.bloodBright, head: PAL.zSkin, hat: PAL.red }, // Butcher Bob (bloody BBQ apron)
      2: { main: PAL.darkSlate, accent: PAL.orange, head: PAL.zSkinDark, hat: PAL.mowerRed }, // Trucker Hank (biker vest + cap)
      3: { main: PAL.grassDark, accent: PAL.zNeonCyan, head: PAL.zSkinBright, hat: PAL.zNeonPink }, // Barista Chad (neon hipster)
      4: { main: PAL.margDress, accent: PAL.gold, head: PAL.zSkin, hat: PAL.margHair }, // HR Director Karen
      5: { main: PAL.gunMetal, accent: PAL.bloodBright, head: PAL.mowerSteel, hat: PAL.mowerRed }, // Cyber-Guardian X9
    };
    const c = torsoColors[variant];

    // Broad menacing torso
    px(ctx, 10, 16 + bob, 28, 20, PAL.ink);
    px(ctx, 11, 17 + bob, 26, 18, c.main);
    px(ctx, 14, 20 + bob, 20, 12, c.accent);
    if (variant === 1) {
      // Blood splatters across butcher apron
      px(ctx, 13, 19 + bob, 6, 5, PAL.blood);
      px(ctx, 22, 24 + bob, 8, 6, PAL.bloodDark);
    } else if (variant === 2) {
      // Steel shoulder spikes!
      px(ctx, 8, 13 + bob, 5, 5, PAL.mowerSteel);
      px(ctx, 35, 13 + bob, 5, 5, PAL.mowerSteel);
    } else if (variant === 5) {
      // Cyber glowing core!
      px(ctx, 19, 22 + bob, 10, 8, PAL.ink);
      px(ctx, 21, 24 + bob, 6, 4, frame % 2 === 0 ? PAL.bloodBright : PAL.goldBright);
    }

    // Weapon arm on left (sprites face left by default)
    const armY = attacking ? 14 + bob : 21 + bob;
    px(ctx, 1, armY, 13, 8, PAL.ink);
    px(ctx, 2, armY + 1, 11, 6, c.head);
    if (variant === 1) {
      // Giant bloody Meat Cleaver!
      px(ctx, 0, armY - 10, 9, 13, PAL.ink);
      px(ctx, 1, armY - 9, 7, 11, PAL.mowerSteel);
      px(ctx, 1, armY - 9, 3, 11, PAL.bloodBright);
    } else if (variant === 4 || variant === 5) {
      // Heavy twin cannon!
      px(ctx, 0, armY - 2, 12, 9, PAL.ink);
      px(ctx, 1, armY - 1, 10, 7, PAL.gunMetal);
      px(ctx, 0, armY + 1, 3, 3, PAL.goldBright);
    }

    // Head + headgear
    px(ctx, 14, 4 + bob, 20, 14, PAL.ink);
    px(ctx, 15, 5 + bob, 18, 12, c.head);
    px(ctx, 13, 2 + bob, 22, 5, PAL.ink);
    px(ctx, 14, 3 + bob, 20, 3, c.hat);
    // Glowing angry eyes + roaring mouth
    px(ctx, 16, 8 + bob, 4, 3, PAL.bloodBright);
    px(ctx, 17, 9 + bob, 2, 1, PAL.white);
    px(ctx, 23, 8 + bob, 4, 3, PAL.bloodBright);
    px(ctx, 16, 13 + bob, 9, 3, PAL.ink);
    px(ctx, 17, 13 + bob, 7, 1, PAL.white);
  };

  ([1, 2, 3, 4, 5] as const).forEach((v) => {
    registerSheet(scene, `mb${v}-walk`, 48, 48, 4, (ctx, f) => drawMiniBoss(ctx, v, f, false));
    registerSheet(scene, `mb${v}-atk`, 48, 48, 3, (ctx, f) => drawMiniBoss(ctx, v, f, true));
  });

  // Spinning Bloody Meat Cleaver (16x16, 4 frames)
  registerSheet(scene, 'cleaver', 16, 16, 4, (ctx, f) => {
    ctx.save();
    ctx.translate(8, 8);
    ctx.rotate((f * Math.PI) / 2);
    ctx.translate(-8, -8);
    px(ctx, 4, 2, 8, 9, PAL.ink);
    px(ctx, 5, 3, 6, 7, PAL.mowerSteel);
    px(ctx, 5, 3, 3, 7, PAL.bloodBright);
    px(ctx, 7, 10, 3, 5, PAL.wood);
    ctx.restore();
  });

  // Map Padlock (16x18) & Animated Victory Flag (16x22, 3 frames)
  registerSheet(scene, 'map-lock', 16, 18, 1, (ctx) => {
    px(ctx, 4, 1, 8, 8, PAL.ink);
    px(ctx, 5, 2, 6, 6, PAL.lightGray);
    px(ctx, 6, 4, 4, 4, PAL.darkSlate);
    px(ctx, 2, 7, 12, 10, PAL.ink);
    px(ctx, 3, 8, 10, 8, PAL.midGray);
    px(ctx, 7, 11, 2, 3, PAL.ink);
  });

  registerSheet(scene, 'map-flag', 16, 22, 3, (ctx, f) => {
    px(ctx, 2, 2, 2, 19, PAL.white);
    px(ctx, 4, 3 + (f % 2), 10, 8, PAL.ink);
    px(ctx, 4, 4 + (f % 2), 9, 6, PAL.gold);
    px(ctx, 6, 5 + (f % 2), 5, 4, PAL.coffee);
  });

  // === 7. TALKING PORTRAITS FOR CUTSCENES (48x48, 2 frames: closed / open mouth) ===
  registerSheet(scene, 'portrait-dave', 48, 48, 2, (ctx, f) => {
    // Background frame
    px(ctx, 0, 0, 48, 48, PAL.darkSlate);
    px(ctx, 2, 2, 44, 44, PAL.slate);
    // Shoulders & crooked red tie
    px(ctx, 8, 34, 32, 14, PAL.ink);
    px(ctx, 10, 36, 28, 12, PAL.shirt);
    px(ctx, 21, 36, 6, 12, PAL.tie);
    // Head
    px(ctx, 12, 10, 24, 26, PAL.ink);
    px(ctx, 14, 12, 20, 22, PAL.skin);
    px(ctx, 14, 28, 20, 6, PAL.skinShade);
    // Messy hair
    px(ctx, 10, 6, 28, 10, PAL.ink);
    px(ctx, 12, 8, 24, 7, PAL.hair);
    px(ctx, 30, 5, 6, 4, PAL.hair);
    // Tired heavy eyes
    px(ctx, 17, 19, 5, 4, PAL.white);
    px(ctx, 27, 19, 5, 4, PAL.white);
    px(ctx, 19, 20, 2, 3, PAL.ink);
    px(ctx, 29, 20, 2, 3, PAL.ink);
    // Heavy eyelids + dark eye bags
    px(ctx, 16, 18, 7, 2, PAL.skinShade);
    px(ctx, 26, 18, 7, 2, PAL.skinShade);
    px(ctx, 17, 23, 5, 2, PAL.midGray);
    px(ctx, 27, 23, 5, 2, PAL.midGray);
    // Mouth (talking!)
    if (f === 0) {
      px(ctx, 20, 29, 9, 2, PAL.ink);
    } else {
      px(ctx, 20, 28, 9, 5, PAL.ink);
      px(ctx, 21, 29, 7, 2, PAL.white);
    }
  });

  registerSheet(scene, 'portrait-margaret', 48, 48, 2, (ctx, f) => {
    px(ctx, 0, 0, 48, 48, PAL.redDark);
    px(ctx, 2, 2, 44, 44, PAL.skyMid);
    // Purple cardigan + gold HOA badge
    px(ctx, 8, 34, 32, 14, PAL.ink);
    px(ctx, 10, 36, 28, 12, PAL.margDress);
    px(ctx, 14, 38, 6, 6, PAL.gold);
    // Huge voluminous hair
    px(ctx, 6, 4, 36, 20, PAL.ink);
    px(ctx, 8, 6, 32, 16, PAL.margHair);
    // Zombie face
    px(ctx, 13, 13, 22, 23, PAL.ink);
    px(ctx, 15, 15, 18, 19, PAL.zSkin);
    // Furious HOA glasses
    px(ctx, 14, 19, 9, 6, PAL.ink);
    px(ctx, 25, 19, 9, 6, PAL.ink);
    px(ctx, 16, 21, 5, 3, PAL.white);
    px(ctx, 27, 21, 5, 3, PAL.white);
    px(ctx, 18, 21, 2, 2, PAL.red);
    px(ctx, 29, 21, 2, 2, PAL.red);
    // Angry eyebrows
    px(ctx, 15, 17, 8, 2, PAL.ink);
    px(ctx, 25, 17, 8, 2, PAL.ink);
    // Mouth
    if (f === 0) {
      px(ctx, 19, 28, 10, 3, PAL.ink);
      px(ctx, 20, 29, 3, 1, PAL.white);
    } else {
      px(ctx, 18, 27, 12, 6, PAL.ink);
      px(ctx, 20, 28, 8, 2, PAL.white);
      px(ctx, 21, 31, 6, 2, PAL.zAcid);
    }
  });

  // Register all Phaser Animations
  const addAnim = (
    key: string,
    sheet: string,
    end: number,
    frameRate: number,
    repeat = -1,
  ) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(sheet, { start: 0, end }),
      frameRate,
      repeat,
    });
  };

  addAnim('dave-idle', 'dave-idle', 3, 5, -1);
  addAnim('dave-run', 'dave-run', 5, 12, -1);
  addAnim('dave-jump', 'dave-jump', 1, 8, 0);
  addAnim('dave-fall', 'dave-fall', 1, 8, -1);
  addAnim('dave-shoot', 'dave-shoot', 1, 16, 0);
  addAnim('dave-hurt', 'dave-hurt', 1, 10, -1);
  addAnim('dave-victory', 'dave-victory', 3, 6, -1);

  addAnim('shambler-walk', 'shambler-walk', 5, 7, -1);
  addAnim('shambler-death', 'shambler-death', 4, 12, 0);
  addAnim('jogger-run', 'jogger-run', 5, 13, -1);
  addAnim('jogger-death', 'jogger-death', 4, 12, 0);
  addAnim('spitter-idle', 'spitter-idle', 3, 6, -1);
  addAnim('spitter-windup', 'spitter-windup', 2, 8, 0);
  addAnim('spitter-spit', 'spitter-spit', 1, 10, 0);
  addAnim('spitter-death', 'spitter-death', 4, 12, 0);

  addAnim('boss-idle', 'boss-idle', 3, 8, -1);
  addAnim('boss-rev', 'boss-rev', 3, 12, -1);
  addAnim('boss-charge', 'boss-charge', 3, 16, -1);
  addAnim('boss-throw', 'boss-throw', 2, 8, 0);
  addAnim('boss-enrage', 'boss-enrage', 3, 14, -1);
  addAnim('boss-defeat', 'boss-defeat', 3, 10, -1);

  addAnim('bullet-staple', 'bullet-staple', 1, 14, -1);
  addAnim('bullet-spread', 'bullet-spread', 1, 14, -1);
  addAnim('bullet-laser', 'bullet-laser', 1, 20, -1);
  addAnim('muzzle-flash', 'muzzle-flash', 2, 24, 0);
  addAnim('acid-glob', 'acid-glob', 2, 10, -1);
  addAnim('lawn-gnome', 'lawn-gnome', 3, 14, -1);
  addAnim('shockwave', 'shockwave', 2, 12, -1);
  addAnim('pickup-coffee', 'pickup-coffee', 3, 7, -1);
  addAnim('pickup-spread', 'pickup-spread', 3, 7, -1);
  addAnim('pickup-rapid', 'pickup-rapid', 3, 7, -1);
  addAnim('pickup-laser', 'pickup-laser', 3, 7, -1);
  addAnim('explosion', 'explosion', 4, 15, 0);
  addAnim('brute-walk', 'brute-walk', 3, 5, -1);
  addAnim('brute-slam', 'brute-slam', 2, 7, 0);
  addAnim('brute-death', 'brute-death', 3, 10, 0);
  addAnim('barrel-idle', 'barrel', 1, 2, -1);
  addAnim('barrel-warn', 'barrel', 2, 16, -1);
  addAnim('sawblade', 'sawblade', 3, 20, -1);
  addAnim('napalm', 'napalm', 2, 12, -1);
  addAnim('exit-portal', 'exit-portal', 3, 8, -1);
  addAnim('mech-idle', 'mech-idle', 3, 8, -1);
  addAnim('mech-charge', 'mech-charge', 3, 16, -1);
  addAnim('mech-hover', 'mech-hover', 3, 12, -1);
  addAnim('mech-laser', 'mech-laser', 3, 16, -1);
  addAnim('mech-core', 'mech-core', 3, 14, -1);
  addAnim('mech-defeat', 'mech-defeat', 3, 10, -1);
  ([1, 2, 3, 4, 5] as const).forEach((v) => {
    addAnim(`mb${v}-walk`, `mb${v}-walk`, 3, 7, -1);
    addAnim(`mb${v}-atk`, `mb${v}-atk`, 2, 9, 0);
  });
  addAnim('cleaver', 'cleaver', 3, 18, -1);
  addAnim('map-flag', 'map-flag', 2, 6, -1);

  if (!scene.anims.exists('checkpoint-idle')) {
    scene.anims.create({
      key: 'checkpoint-idle',
      frames: scene.anims.generateFrameNumbers('checkpoint', { start: 0, end: 1 }),
      frameRate: 3,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('checkpoint-active')) {
    scene.anims.create({
      key: 'checkpoint-active',
      frames: scene.anims.generateFrameNumbers('checkpoint', { start: 2, end: 5 }),
      frameRate: 7,
      repeat: -1,
    });
  }
}
