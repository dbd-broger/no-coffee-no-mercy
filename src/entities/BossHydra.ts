import Phaser from 'phaser';
import { SoundEngine } from '../audio/SoundEngine';
import type { BossHooks, FinalBoss } from './FinalBoss';

// =====================================================================
// WORLD 2 FINAL BOSS — THE VITABEAN HYDRA (Dr. Valentina Kross fused with
// the Mother Plant). Three phases, see docs/world2-spec.md.
//
// PLACEHOLDER implementation: stands still, lobs goo, switches phase by HP.
// The boss agent replaces the internals; keep the constructor + FinalBoss API.
// =====================================================================

export class BossHydra extends Phaser.Physics.Arcade.Sprite implements FinalBoss {
  public readonly uid = 999998;
  public readonly maxHp = 160;
  public hp = 160;
  public phase: 1 | 2 | 3 = 1;
  public dead = false;

  private arenaLeftPx: number;
  private arenaRightPx: number;
  private enemyBullets: Phaser.Physics.Arcade.Group;
  private hooks: BossHooks;
  private fighting = false;
  private attackTimer = 1500;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaLeftPx: number,
    arenaRightPx: number,
    enemyBullets: Phaser.Physics.Arcade.Group,
    hooks: BossHooks,
  ) {
    super(scene, x, y, scene.textures.exists('hydra-idle') ? 'hydra-idle' : 'mech-idle', 0);
    this.arenaLeftPx = arenaLeftPx;
    this.arenaRightPx = arenaRightPx;
    this.enemyBullets = enemyBullets;
    this.hooks = hooks;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(68, 56);
    body.setOffset(14, 14);
    body.setCollideWorldBounds(true);
    this.setDepth(18);
    if (scene.anims.exists('hydra-idle')) this.play('hydra-idle');
    else this.play('mech-idle');
  }

  public startFight(): void {
    this.dead = false;
    this.phase = 1;
    this.hp = this.maxHp;
    this.fighting = true;
    this.attackTimer = 1500;
    this.setAlpha(1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setVelocity(0, 0);
  }

  public takeHit(damage: number): void {
    if (this.dead || !this.fighting) return;
    this.hp = Math.max(0, this.hp - damage);
    SoundEngine.playHit();
    this.setTintFill(0xa8ff3e);
    this.scene.time.delayedCall(60, () => {
      if (this.active && !this.dead) this.clearTint();
    });
    if (this.phase === 1 && this.hp <= this.maxHp * 0.66) this.phase = 2;
    if (this.phase === 2 && this.hp <= this.maxHp * 0.33) this.phase = 3;
    if (this.hp <= 0) {
      this.dead = true;
      this.fighting = false;
      (this.body as Phaser.Physics.Arcade.Body).enable = false;
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 900,
        onComplete: () => this.hooks.defeated(),
      });
    }
  }

  public updateBoss(delta: number, playerX: number, playerY: number): void {
    if (this.dead || !this.fighting) return;
    void playerY;
    void this.arenaLeftPx;
    void this.arenaRightPx;
    this.setFlipX(playerX > this.x);
    this.attackTimer -= delta;
    if (this.attackTimer <= 0) {
      this.attackTimer = this.phase === 3 ? 900 : this.phase === 2 ? 1200 : 1600;
      const dir = playerX < this.x ? -1 : 1;
      const glob = this.enemyBullets.create(this.x + dir * 20, this.y - 10, 'acid-glob', 0) as Phaser.Physics.Arcade.Sprite;
      if (glob) {
        glob.setDepth(19);
        glob.play('acid-glob');
        const b = glob.body as Phaser.Physics.Arcade.Body;
        b.setSize(8, 8);
        b.setAllowGravity(true);
        b.setGravityY(-420);
        b.setVelocity(dir * Phaser.Math.Between(110, 190), -150);
        this.scene.time.delayedCall(2600, () => {
          if (glob.active) glob.destroy();
        });
      }
      SoundEngine.playSpit();
    }
  }
}
