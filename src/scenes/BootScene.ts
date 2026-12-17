import Phaser from 'phaser';
import { generateAllSprites } from '../art/SpriteGenerator';
import { generateTilesAndBackgrounds } from '../art/TileGenerator';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    generateAllSprites(this);
    generateTilesAndBackgrounds(this);
    // Boot directly into the brutal animated Start Menu!
    this.scene.start('StartMenuScene');
  }
}
