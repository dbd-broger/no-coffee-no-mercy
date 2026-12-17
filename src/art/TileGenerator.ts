import Phaser from 'phaser';
import { PAL } from './palette';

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

export function generateTilesAndBackgrounds(scene: Phaser.Scene): void {
  // === 16x16 WORLD TILES ===

  // 1: Sidewalk / Asphalt top ground
  makeTexture(scene, 'tile-road-top', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, PAL.asphalt);
    px(ctx, 0, 0, 16, 3, PAL.curb);
    px(ctx, 0, 3, 16, 1, PAL.ink);
    px(ctx, 2, 7, 7, 2, PAL.roadLine); // dashed yellow road line
    px(ctx, 12, 11, 2, 2, PAL.asphaltDark);
    px(ctx, 4, 13, 3, 1, PAL.asphaltDark);
  });

  // 2: Deep asphalt / earth fill
  makeTexture(scene, 'tile-road-fill', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, PAL.asphaltDark);
    px(ctx, 2, 3, 4, 2, PAL.asphalt);
    px(ctx, 10, 9, 4, 2, PAL.asphalt);
    px(ctx, 6, 13, 3, 2, PAL.ink);
  });

  // 3: Suburban Grass top
  makeTexture(scene, 'tile-grass-top', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, PAL.dirt);
    px(ctx, 0, 0, 16, 5, PAL.grassTop);
    px(ctx, 0, 5, 16, 2, PAL.grassDark);
    px(ctx, 2, 4, 2, 3, PAL.grassTop);
    px(ctx, 9, 4, 3, 3, PAL.grassTop);
    px(ctx, 3, 10, 3, 2, PAL.dirtDark);
    px(ctx, 11, 12, 3, 2, PAL.dirtDark);
  });

  // 4: Wooden shipping crate / suburban box (solid)
  makeTexture(scene, 'tile-crate', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, PAL.ink);
    px(ctx, 1, 1, 14, 14, PAL.wood);
    px(ctx, 2, 2, 12, 12, PAL.woodDark);
    px(ctx, 3, 3, 10, 10, PAL.wood);
    px(ctx, 1, 7, 14, 2, PAL.woodDark);
    px(ctx, 3, 3, 2, 2, PAL.gold); // corner nails
    px(ctx, 11, 3, 2, 2, PAL.gold);
    px(ctx, 3, 11, 2, 2, PAL.gold);
    px(ctx, 11, 11, 2, 2, PAL.gold);
  });

  // 5: Striped One-Way Awning / Rooftop Platform
  makeTexture(scene, 'tile-platform', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 8, PAL.ink);
    px(ctx, 0, 1, 4, 6, PAL.awningRed);
    px(ctx, 4, 1, 4, 6, PAL.awningWhite);
    px(ctx, 8, 1, 4, 6, PAL.awningRed);
    px(ctx, 12, 1, 4, 6, PAL.awningWhite);
    px(ctx, 0, 7, 16, 2, PAL.darkSlate);
  });

  // 6: Brutal Bloody Steel Spikes Hazard
  makeTexture(scene, 'tile-hazard', 16, 16, (ctx) => {
    px(ctx, 0, 12, 16, 4, PAL.ink);
    px(ctx, 0, 13, 16, 3, PAL.bloodDark);
    // 3 razor-sharp blood-tipped spikes!
    [1, 6, 11].forEach((sx) => {
      px(ctx, sx, 9, 4, 4, PAL.gunMetal);
      px(ctx, sx + 1, 5, 2, 5, PAL.mowerSteel);
      px(ctx, sx + 1, 4, 2, 3, PAL.bloodBright);
      px(ctx, sx + 2, 7, 1, 4, PAL.blood);
    });
  });

  // Decorative Props
  makeTexture(scene, 'prop-lamp', 16, 48, (ctx) => {
    px(ctx, 7, 8, 2, 40, PAL.darkSlate);
    px(ctx, 5, 44, 6, 4, PAL.ink);
    px(ctx, 3, 4, 10, 5, PAL.ink);
    px(ctx, 4, 5, 8, 3, PAL.goldBright);
    px(ctx, 2, 9, 12, 6, 'rgba(255, 224, 130, 0.22)');
  });

  makeTexture(scene, 'prop-busstop', 24, 40, (ctx) => {
    px(ctx, 11, 12, 2, 28, PAL.midGray);
    px(ctx, 5, 2, 14, 11, PAL.ink);
    px(ctx, 6, 3, 12, 9, PAL.gnomeBlue);
    px(ctx, 8, 5, 8, 5, PAL.white);
    px(ctx, 9, 6, 6, 2, PAL.gold);
  });

  makeTexture(scene, 'prop-mailbox', 14, 24, (ctx) => {
    px(ctx, 6, 10, 2, 14, PAL.woodDark);
    px(ctx, 2, 4, 10, 7, PAL.ink);
    px(ctx, 3, 5, 8, 5, PAL.gunMetal);
    px(ctx, 9, 2, 2, 5, PAL.red); // little red flag
  });

  makeTexture(scene, 'prop-coffee-sign', 48, 32, (ctx) => {
    px(ctx, 22, 18, 4, 14, PAL.darkSlate);
    px(ctx, 2, 2, 44, 18, PAL.ink);
    px(ctx, 4, 4, 40, 14, PAL.coffee);
    px(ctx, 6, 6, 36, 10, PAL.gold);
    px(ctx, 8, 8, 32, 6, PAL.coffee);
    // Arrow pointing right
    px(ctx, 34, 8, 4, 6, PAL.goldBright);
  });

  // Small particle dot
  makeTexture(scene, 'px-particle', 4, 4, (ctx) => {
    px(ctx, 0, 0, 4, 4, '#ffffff');
  });

  // === PARALLAX BACKGROUNDS (480x270) ===

  // Layer 0: Dawn-Apocalypse Sky + Big Retro Sun + Clouds
  makeTexture(scene, 'bg-sky', 480, 270, (ctx) => {
    const bands = [
      { y: 0, h: 48, c: PAL.skyTop },
      { y: 48, h: 46, c: '#382148' },
      { y: 94, h: 46, c: PAL.skyMid },
      { y: 140, h: 46, c: '#8d3f58' },
      { y: 186, h: 42, c: PAL.skyLow },
      { y: 228, h: 42, c: PAL.skyHorizon },
    ];
    bands.forEach((b) => px(ctx, 0, b.y, 480, b.h, b.c));

    // Pixel stars at top
    const stars = [
      [34, 16], [88, 28], [140, 12], [210, 32], [290, 18], [360, 24], [430, 14], [460, 34],
    ];
    stars.forEach(([sx, sy]) => px(ctx, sx, sy, 2, 2, PAL.goldBright));

    // Big retro striped dawn sun
    const sunX = 365;
    const sunY = 128;
    const r = 34;
    for (let dy = -r; dy <= r; dy += 2) {
      const half = Math.floor(Math.sqrt(r * r - dy * dy));
      if (dy > 8 && dy % 6 === 0) continue; // retro synthwave stripes
      px(ctx, sunX - half, sunY + dy, half * 2, 2, dy < 0 ? PAL.goldBright : PAL.orange);
    }

    // Drifting pixel clouds
    const drawCloud = (cx: number, cy: number, w: number) => {
      px(ctx, cx, cy, w, 8, PAL.skyLow);
      px(ctx, cx + 8, cy - 5, w - 16, 6, PAL.skyHorizon);
      px(ctx, cx + 16, cy - 8, w - 32, 4, PAL.white);
    };
    drawCloud(30, 74, 72);
    drawCloud(190, 56, 92);
    drawCloud(380, 72, 68);
  });

  // Extra Biome Skies (Highway Crimson, Neon Night, Steel Office, Blood-Moon Storm!)
  const makeBiomeSky = (
    key: string,
    bands: string[],
    moonColor: string,
    moonAccent: string,
    cloudColor: string,
  ) => {
    makeTexture(scene, key, 480, 270, (ctx) => {
      bands.forEach((c, i) => px(ctx, 0, i * 45, 480, 46, c));
      const stars = [
        [24, 18], [94, 30], [156, 14], [220, 26], [302, 16], [420, 20], [456, 38],
      ];
      stars.forEach(([sx, sy]) => px(ctx, sx, sy, 2, 2, moonAccent));
      const mx = 365;
      const my = 112;
      const r = 36;
      for (let dy = -r; dy <= r; dy += 2) {
        const half = Math.floor(Math.sqrt(r * r - dy * dy));
        if (dy > 10 && dy % 6 === 0) continue;
        px(ctx, mx - half, my + dy, half * 2, 2, dy < 0 ? moonAccent : moonColor);
      }
      px(ctx, 35, 68, 80, 8, cloudColor);
      px(ctx, 200, 52, 96, 8, cloudColor);
      px(ctx, 380, 74, 72, 8, cloudColor);
    });
  };

  makeBiomeSky(
    'bg-sky-highway',
    ['#1c0916', '#3b0e20', '#6e1626', '#a82328', '#d94d26', '#f28c38'],
    '#ff3b30',
    '#ffbe3b',
    '#5e1424',
  );
  makeBiomeSky(
    'bg-sky-neon',
    ['#0c0821', '#1a0f3d', '#2f165c', '#4f1b75', '#78227a', '#b32d7d'],
    '#ff3884',
    '#38e8ff',
    '#2a144a',
  );
  makeBiomeSky(
    'bg-sky-office',
    ['#0d111a', '#161f2e', '#1f2d42', '#2c3c54', '#404e66', '#5e6478'],
    '#c8d4e3',
    '#fff7e8',
    '#222c3d',
  );
  makeBiomeSky(
    'bg-sky-bloodmoon',
    ['#0d0408', '#21070f', '#3d0a16', '#610d1b', '#8c1222', '#b81d2c'],
    '#b80f24',
    '#ff1e38',
    '#2e070e',
  );

  // Layer 1: Distant Downtown Skyline (tileable 480x270)
  makeTexture(scene, 'bg-far', 480, 270, (ctx) => {
    const buildings = [
      [0, 132, 36, 138], [34, 108, 42, 162], [74, 144, 28, 126],
      [102, 92, 48, 178], [148, 136, 36, 134], [184, 118, 44, 152],
      [226, 150, 32, 120], [258, 100, 50, 170], [306, 132, 38, 138],
      [344, 114, 46, 156], [390, 140, 34, 130], [424, 104, 56, 166],
    ];
    buildings.forEach(([x, y, w, h]) => {
      px(ctx, x, y, w, h, '#281d3d');
      px(ctx, x + 2, y + 2, w - 4, h - 2, '#34244d');
      // Warm lit office windows
      for (let wy = y + 8; wy < 215; wy += 10) {
        for (let wx = x + 6; wx < x + w - 8; wx += 8) {
          if ((wx + wy) % 3 !== 0) {
            px(ctx, wx, wy, 4, 5, (wx + wy) % 5 === 0 ? PAL.gold : '#523a6e');
          }
        }
      }
    });
  });

  // Layer 2: Suburban Houses & Trees (tileable 480x270)
  makeTexture(scene, 'bg-mid', 480, 270, (ctx) => {
    const houses = [16, 126, 250, 366];
    houses.forEach((hx, i) => {
      const hw = 68;
      const hy = 166 + (i % 2) * 6;
      // Roof triangle (stepped pixels)
      for (let row = 0; row < 18; row += 2) {
        px(ctx, hx - 4 + row * 1.6, hy - row, hw + 8 - row * 3.2, 2, '#2d2342');
      }
      // House wall
      px(ctx, hx, hy, hw, 80, i % 2 === 0 ? '#453459' : '#4e395e');
      // Glowing yellow windows
      px(ctx, hx + 10, hy + 14, 14, 14, PAL.ink);
      px(ctx, hx + 12, hy + 16, 10, 10, i === 1 ? PAL.zAcid : PAL.gold);
      px(ctx, hx + 42, hy + 14, 14, 14, PAL.ink);
      px(ctx, hx + 44, hy + 16, 10, 10, PAL.orange);
      // Front door
      px(ctx, hx + 28, hy + 34, 12, 24, '#241b35');
      // Picket fence between houses
      for (let fx = hx + hw + 4; fx < hx + hw + 42; fx += 6) {
        px(ctx, fx, 212, 3, 22, '#5a4a70');
      }
      px(ctx, hx + hw + 2, 218, 42, 2, '#4a3b5e');
      // Suburban silhouette tree
      const tx = hx + hw + 18;
      px(ctx, tx, 186, 6, 48, '#281e38');
      px(ctx, tx - 12, 166, 30, 24, '#2e3b46');
      px(ctx, tx - 8, 158, 22, 12, '#3a4f52');
    });
  });
}
