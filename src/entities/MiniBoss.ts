import Phaser from 'phaser';
import { SoundEngine } from '../audio/SoundEngine';
import { InputManager } from '../systems/InputManager';
import type { MiniBossVariantId, ZombieKind } from '../data/levels';

/** 1-5 = World 1, 6-10 = World 2 (see docs/world2-spec.md). Textures: `mb${v}-walk` / `mb${v}-atk`. */
export type MiniBossVariant = MiniBossVariantId;

export class MiniBoss extends Phaser.Physics.Arcade.Sprite {
  public readonly uid = 888888;
  public readonly variant: MiniBossVariant;
  public readonly maxHp: number;
  public hp: number;
  public activeFight = false;
  public dead = false;

  private homeX: number;
  private dir: -1 | 1 = -1;
  private aiState: 'idle' | 'windup' | 'attack' = 'idle';
  private stateTimer = 0;
  private attackCooldown = 1100;
  private enemyBullets: Phaser.Physics.Arcade.Group;
  private onSummonHelper: (x: number, y: number, kind?: ZombieKind) => void;
  private onDefeated: () => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    variant: MiniBossVariant,
    hp: number,
    enemyBullets: Phaser.Physics.Arcade.Group,
    onSummonHelper: (x: number, y: number, kind?: ZombieKind) => void,
    onDefeated: () => void,
  ) {
    super(scene, x, y, MiniBoss.tex(scene, variant, 'walk'), 0);
    this.variant = variant;
    this.maxHp = hp;
    this.hp = hp;
    this.homeX = x;
    this.enemyBullets = enemyBullets;
    this.onSummonHelper = onSummonHelper;
    this.onDefeated = onDefeated;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 38);
    body.setOffset(10, 9);
    body.setCollideWorldBounds(true);

    this.setDepth(18);
    this.play(MiniBoss.tex(scene, variant, 'walk'));
  }

  /** `mb${v}-walk|atk`, falling back to the matching World 1 sheet while World 2 art is missing. */
  public static tex(scene: Phaser.Scene, v: MiniBossVariant, kind: 'walk' | 'atk'): string {
    const key = `mb${v}-${kind}`;
    if (scene.textures.exists(key)) return key;
    return `mb${((v - 1) % 5) + 1}-${kind}`;
  }

  public updateMiniBoss(delta: number, playerX: number): void {
    if (this.dead || !this.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.x;

    // Wake up when Dave enters the final stretch!
    if (!this.activeFight) {
      body.setVelocityX(0);
      if (Math.abs(dx) < 230) {
        this.activeFight = true;
        SoundEngine.playBossRev();
      }
      return;
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

    if (this.aiState === 'windup') {
      body.setVelocityX(0);
      this.stateTimer -= delta;
      this.setTint(Math.floor(this.stateTimer / 65) % 2 === 0 ? 0xff1e38 : 0xffffff);
      if (this.stateTimer <= 0) {
        this.clearTint();
        this.executeSignatureAttack();
      }
      return;
    }

    if (this.aiState === 'attack') {
      this.stateTimer -= delta;
      if (this.stateTimer <= 0) {
        this.aiState = 'idle';
        this.attackCooldown = this.variant >= 4 ? 1550 : 1850;
      }
      return;
    }

    // Slow heavy menacing march toward Dave (stays near end-of-level arena!)
    this.dir = dx < 0 ? -1 : 1;
    this.setFlipX(this.dir > 0);
    const speed = this.variant === 3 ? 32 : 24;
    if (Math.abs(dx) > 42 && Math.abs(this.x - this.homeX) < 160) {
      body.setVelocityX(this.dir * speed);
    } else if (Math.abs(this.x - this.homeX) >= 160) {
      body.setVelocityX(Math.sign(this.homeX - this.x) * speed);
    } else {
      body.setVelocityX(0);
    }
    this.play(MiniBoss.tex(this.scene, this.variant, 'walk'), true);

    if (this.attackCooldown <= 0 && Math.abs(dx) < 260) {
      this.aiState = 'windup';
      this.stateTimer = 460;
      this.play(MiniBoss.tex(this.scene, this.variant, 'atk'), true);
    }
  }

  private executeSignatureAttack(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.aiState = 'attack';
    this.stateTimer = 580;

    // STUB: World 2 variants (6-10) reuse World 1 attacks until the enemy agent implements them.
    const v = this.variant > 5 ? ((this.variant - 1) % 5) + 1 : this.variant;
    if (v === 1) {
      // Butcher Bob: Lunge + spinning bloody Meat Cleavers!
      body.setVelocityX(this.dir * 135);
      this.fireProjectile('cleaver', this.dir * 165, -90, true);
      this.scene.time.delayedCall(180, () => {
        if (this.active && !this.dead) {
          this.fireProjectile('cleaver', this.dir * 135, -135, true);
        }
      });
      SoundEngine.playBossThrow();
    } else if (v === 2) {
      // Trucker Hank: Heavy armored rush + ground shockwave!
      body.setVelocityX(this.dir * 155);
      SoundEngine.playShockwave();
      this.scene.cameras.main.shake(140, 0.008);
      this.fireProjectile('shockwave', this.dir * 150, 0, false);
    } else if (v === 3) {
      // Barista Chad: Triple scalding acid arc + hop!
      body.setVelocity(-this.dir * 60, -210);
      SoundEngine.playSpit();
      [110, 145, 180].forEach((spd, i) => {
        this.fireProjectile('acid-glob', this.dir * spd, -110 - i * 25, true);
      });
    } else if (v === 4) {
      // HR Director Karen: Twin fast shredder volleys + intern summon!
      SoundEngine.playBossRev();
      for (let i = 0; i < 3; i++) {
        this.scene.time.delayedCall(i * 140, () => {
          if (this.active && !this.dead) {
            this.fireProjectile('sawblade', this.dir * 175, i === 1 ? -18 : 0, false);
          }
        });
      }
      if (Math.random() < 0.45) {
        this.onSummonHelper(this.x - this.dir * 45, this.y - 10);
      }
    } else {
      // Cyber-Guardian X9: Napalm bombs + spinning sawblade + shockwave!
      SoundEngine.playShockwave();
      this.scene.cameras.main.shake(160, 0.01);
      this.fireProjectile('sawblade', this.dir * 185, 0, false);
      this.fireProjectile('napalm', this.dir * 125, -165, true);
      this.fireProjectile('shockwave', this.dir * 140, 0, false);
    }
  }

  private fireProjectile(
    key: 'cleaver' | 'shockwave' | 'acid-glob' | 'sawblade' | 'napalm',
    vx: number,
    vy: number,
    gravity: boolean,
  ): void {
    if (!this.scene) return;
    const p = this.enemyBullets.create(
      this.x + this.dir * 18,
      key === 'shockwave' ? this.y + 14 : this.y - 4,
      key,
      0,
    ) as Phaser.Physics.Arcade.Sprite;
    if (!p) return;
    p.setDepth(20);
    p.setFlipX(this.dir < 0);
    p.play(key);
    const b = p.body as Phaser.Physics.Arcade.Body;
    b.setSize(12, 12);
    b.setAllowGravity(gravity);
    if (gravity) b.setGravityY(-420);
    b.setVelocity(vx, vy);
    this.scene.time.delayedCall(2400, () => {
      if (p.active) p.destroy();
    });
  }

  public takeHit(damage: number, hitDir: number): boolean {
    if (this.dead) return false;
    this.activeFight = true;
    this.hp = Math.max(0, this.hp - damage);
    SoundEngine.playHit();

    this.setTintFill(0xff1e38);
    this.scene.time.delayedCall(60, () => {
      if (this.active && !this.dead) this.clearTint();
    });

    for (let i = 0; i < 5; i++) {
      const drop = this.scene.add.rectangle(
        this.x,
        this.y + Phaser.Math.Between(-10, 8),
        3,
        3,
        i % 2 === 0 ? 0xff1e38 : 0xffbe3b,
      );
      drop.setDepth(25);
      this.scene.tweens.add({
        targets: drop,
        x: drop.x + hitDir * Phaser.Math.Between(14, 28),
        y: drop.y + Phaser.Math.Between(-16, 12),
        alpha: 0,
        duration: 220,
        onComplete: () => drop.destroy(),
      });
    }

    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  private die(): void {
    this.dead = true;
    this.activeFight = false;
    this.clearTint();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;

    SoundEngine.playExplosion(true);
    InputManager.rumble(320, 0.85, 0.55);
    this.scene.cameras.main.shake(380, 0.015);

    // Big crimson gore + explosion burst!
    for (let i = 0; i < 3; i++) {
      this.scene.time.delayedCall(i * 140, () => {
        if (!this.scene) return;
        const ex = this.scene.add.sprite(
          this.x + (i - 1) * 16,
          this.y + Phaser.Math.Between(-12, 8),
          'explosion',
          0,
        );
        ex.setScale(1.3);
        ex.setDepth(32);
        ex.play('explosion');
        ex.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ex.destroy());
      });
    }

    // Persistent blood pool + flying skulls/bones!
    this.scene.add.image(this.x, this.y + 20, 'blood-decal').setDepth(9).setScale(2);
    for (let k = 0; k < 2; k++) {
      const sk = this.scene.add.image(this.x, this.y - 10, 'gib-skull').setDepth(26);
      this.scene.tweens.add({
        targets: sk,
        x: this.x + (k === 0 ? -42 : 42),
        y: this.y + 18,
        angle: k === 0 ? -540 : 540,
        duration: 600,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          this.scene?.tweens.add({ targets: sk, alpha: 0, delay: 1400, duration: 400, onComplete: () => sk.destroy() });
        },
      });
    }

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      duration: 500,
      onComplete: () => {
        this.destroy();
        this.onDefeated();
      },
    });
  }
}
