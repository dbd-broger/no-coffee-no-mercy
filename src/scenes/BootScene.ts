import Phaser from 'phaser';
import { generateAllSprites } from '../art/SpriteGenerator';
import { generateTilesAndBackgrounds } from '../art/TileGenerator';
import { generateWorld2Sprites } from '../art/World2Sprites';
import { generateWorld2TilesAndBackgrounds } from '../art/World2Tiles';
import { Fx } from '../fx/Fx';
import { generateCollectibleSprites } from '../art/CollectibleSprites';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    generateAllSprites(this);
    generateTilesAndBackgrounds(this);
    generateWorld2Sprites(this);
    generateWorld2TilesAndBackgrounds(this);
    Fx.generateTextures(this);
    generateCollectibleSprites(this);
    // Boot directly into the brutal animated Start Menu!
    this.scene.start('StartMenuScene');
  }
}
