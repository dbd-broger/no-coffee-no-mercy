import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { StartMenuScene } from './scenes/StartMenuScene';
import { TitleScene } from './scenes/TitleScene';
import { CutsceneScene } from './scenes/CutsceneScene';
import { GameScene } from './scenes/GameScene';
import { HudScene } from './scenes/HudScene';

// 960x540 (exact 2x of 480x270):
// - Pixel art sprites & tiles render at crisp 2x integer pixel scale (camera zoom = 2 in GameScene)
// - All text, HUD, cutscenes, and comic popups render at sharp high resolution!
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 960,
  height: 540,
  backgroundColor: '#141020',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.NO_CENTER,
    width: 960,
    height: 540,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 740 },
      debug: false,
    },
  },
  scene: [BootScene, StartMenuScene, TitleScene, CutsceneScene, GameScene, HudScene],
};

const game = new Phaser.Game(config);

// Dev-only debug handle for automated playtests (stripped from production builds).
if (import.meta.env.DEV) {
  (window as unknown as { __game: Phaser.Game }).__game = game;
}

// Hide HTML loading screen as soon as Phaser finishes booting
game.events.once(Phaser.Core.Events.READY, () => {
  const loader = document.getElementById('loading-screen');
  if (loader) loader.remove();
  game.scale.refresh();
});

// Bulletproof mobile rotation & fullscreen resize refresh
const refreshScale = () => {
  game.scale.refresh();
  window.setTimeout(() => game.scale.refresh(), 150);
  window.setTimeout(() => game.scale.refresh(), 450);
};

window.addEventListener('resize', refreshScale);
window.addEventListener('orientationchange', refreshScale);
document.addEventListener('fullscreenchange', refreshScale);
document.addEventListener('webkitfullscreenchange', refreshScale);
window.visualViewport?.addEventListener('resize', refreshScale);
