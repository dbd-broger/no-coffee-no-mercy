import Phaser from 'phaser';

// =====================================================================
// COLLECTIBLES + HUD ICONS (procedural). Keys are a contract — see
// docs/lives-collectibles-spec.md. PLACEHOLDER art: the gameplay agent
// replaces the drawings (keep keys, sizes, frame counts, anim keys).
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

export function generateCollectibleSprites(scene: Phaser.Scene): void {
  // Coffee bean coin 10x10, 4 frames spin
  sheet(scene, 'bean-coin', 10, 10, 4, (ctx, f) => {
    const w = [8, 6, 2, 6][f];
    ctx.fillStyle = '#0d0914';
    ctx.fillRect(5 - w / 2 - 1, 0, w + 2, 10);
    ctx.fillStyle = '#c98a2b';
    ctx.fillRect(5 - w / 2, 1, w, 8);
    ctx.fillStyle = '#ffd36b';
    ctx.fillRect(5 - w / 2, 1, Math.max(1, w / 3), 3);
  });
  anim(scene, 'bean-coin', 3, 10);

  // Golden Mug 16x16, 4 frames shine
  sheet(scene, 'golden-mug', 16, 16, 4, (ctx, f) => {
    ctx.fillStyle = '#0d0914';
    ctx.fillRect(2, 3, 10, 12);
    ctx.fillRect(11, 5, 4, 7);
    ctx.fillStyle = '#ffbe3b';
    ctx.fillRect(3, 4, 8, 10);
    ctx.fillRect(12, 6, 2, 5);
    ctx.fillStyle = '#fff08a';
    ctx.fillRect(4 + f, 5, 2, 8);
  });
  anim(scene, 'golden-mug', 3, 8);

  // 1-UP Triple Espresso 16x16, 4 frames
  sheet(scene, 'oneup', 16, 16, 4, (ctx, f) => {
    ctx.fillStyle = '#0d0914';
    ctx.fillRect(2, 4, 12, 11);
    ctx.fillStyle = f % 2 ? '#38e8ff' : '#a8ff3e';
    ctx.fillRect(3, 5, 10, 9);
    ctx.fillStyle = '#0d0914';
    ctx.fillRect(5, 8, 6, 2);
    ctx.fillRect(7, 6, 2, 6);
  });
  anim(scene, 'oneup', 3, 8);

  // HUD icons (static): life (Dave head) 12x12, bean 10x10, mug 2 frames (0 empty outline, 1 filled) 14x14
  sheet(scene, 'icon-life', 12, 12, 1, (ctx) => {
    ctx.fillStyle = '#0d0914';
    ctx.fillRect(1, 1, 10, 10);
    ctx.fillStyle = '#f0c8a0';
    ctx.fillRect(2, 3, 8, 7);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(2, 2, 8, 2);
  });
  sheet(scene, 'icon-bean', 10, 10, 1, (ctx) => {
    ctx.fillStyle = '#0d0914';
    ctx.fillRect(1, 0, 8, 10);
    ctx.fillStyle = '#c98a2b';
    ctx.fillRect(2, 1, 6, 8);
  });
  sheet(scene, 'icon-mug', 14, 14, 2, (ctx, f) => {
    ctx.fillStyle = f ? '#ffbe3b' : '#3a3346';
    ctx.fillRect(2, 2, 8, 10);
    ctx.fillRect(10, 4, 3, 5);
    if (f) {
      ctx.fillStyle = '#fff08a';
      ctx.fillRect(3, 3, 2, 8);
    }
  });
}
