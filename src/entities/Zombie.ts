import Phaser from 'phaser';
import { ZombieKind } from '../data/levels';
import { SoundEngine } from '../audio/SoundEngine';
import { SaveManager } from '../systems/SaveManager';

let nextZombieId = 1;

export class Zombie extends Phaser.Physics.Arcade.Sprite {
  public readonly uid: number;
  public readonly kind: ZombieKind;
  public hp: number;
  public maxHp: number;
  public dead = false;

  private homeX: number;
  private patrolRadius: number;
  private dir: -1 | 1 = -1;
  private attackCooldown = 0;
  private actionState: 'idle' | 'windup' | 'attack' = 'idle';
  private actionTimer = 0;
  private enemyBullets: Phaser.Physics.Arcade.Group;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    kind: ZombieKind,
    patrolRadius: number,
    enemyBullets: Phaser.Physics.Arcade.Group,
  ) {
    const startTex = Zombie.moveTexture(scene, kind);

    super(scene, x, y, startTex, 0);
    this.uid = nextZombieId++;
    this.kind = kind;
    this.homeX = x;
    this.patrolRadius = patrolRadius;
    this.enemyBullets = enemyBullets;

    // Slower, tougher, deadlier enemies (World 2 values: see docs/world2-spec.md)
    this.maxHp = Zombie.baseHp(kind);
    this.hp = this.maxHp;
    this.attackCooldown = Phaser.Math.Between(900, 1700);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (kind === 'brute' || kind === 'beanhulk') {
      body.setSize(22, 32);
      body.setOffset(9, 7);
    } else if (kind === 'slimelet') {
      body.setSize(10, 8);
      body.setOffset(3, 8);
    } else {
      body.setSize(14, 24);
      body.setOffset(9, 7);
    }
    body.setCollideWorldBounds(true);

    this.setDepth(Zombie.isHeavy(kind) ? 17 : 16);
    this.play(startTex);
  }

  /** Heavy enemies: bigger hitstop/shake on kill, guaranteed weapon/coffee drop. */
  public static isHeavy(kind: ZombieKind): boolean {
    return kind === 'brute' || kind === 'beanhulk';
  }

  public static isWorld2(kind: ZombieKind): boolean {
    return (
      kind === 'sporeling' ||
      kind === 'vinelasher' ||
      kind === 'slimer' ||
      kind === 'slimelet' ||
      kind === 'labtrooper' ||
      kind === 'beanhulk'
    );
  }

  public static baseHp(kind: ZombieKind): number {
    switch (kind) {
      case 'shambler':
        return 5;
      case 'jogger':
        return 5;
      case 'spitter':
        return 4;
      case 'brute':
        return 13;
      case 'sporeling':
        return 3;
      case 'vinelasher':
        return 7;
      case 'slimer':
        return 6;
      case 'slimelet':
        return 2;
      case 'labtrooper':
        return 6;
      case 'beanhulk':
        return 16;
    }
  }

  /** Texture/anim key used while moving. World 2 kinds use `${kind}-move` (fallback: shambler). */
  public static moveTexture(scene: Phaser.Scene, kind: ZombieKind): string {
    if (kind === 'shambler') return 'shambler-walk';
    if (kind === 'jogger') return 'jogger-run';
    if (kind === 'spitter') return 'spitter-idle';
    if (kind === 'brute') return 'brute-walk';
    const key = `${kind}-move`;
    return scene.textures.exists(key) ? key : kind === 'beanhulk' ? 'brute-walk' : 'shambler-walk';
  }

  /** Death anim key. World 2 kinds use `${kind}-death` (fallback: shambler). */
  public static deathAnim(scene: Phaser.Scene, kind: ZombieKind): string {
    if (kind === 'shambler') return 'shambler-death';
    if (kind === 'jogger') return 'jogger-death';
    if (kind === 'spitter') return 'spitter-death';
    if (kind === 'brute') return 'brute-death';
    const key = `${kind}-death`;
    return scene.anims.exists(key) ? key : kind === 'beanhulk' ? 'brute-death' : 'shambler-death';
  }

  public updateZombie(delta: number, playerX: number, playerY: number): void {
    if (this.dead || !this.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.x;
    const dist = Math.hypot(dx, playerY - this.y);

    if (Math.abs(dx) > 360) {
      body.setVelocityX(0);
      return;
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

    // STUB: World 2 kinds reuse shambler AI until the enemy agent implements them.
    if (this.kind === 'shambler' || Zombie.isWorld2(this.kind)) {
      if (this.actionState === 'windup') {
        body.setVelocityX(0);
        this.actionTimer -= delta;
        this.setTint(Math.floor(this.actionTimer / 60) % 2 === 0 ? 0xff1e38 : 0xffffff);
        if (this.actionTimer <= 0) {
          this.clearTint();
          this.actionState = 'attack';
          this.actionTimer = 320;
          body.setVelocity(this.dir * 112, -98);
        }
        return;
      }
      if (this.actionState === 'attack') {
        this.actionTimer -= delta;
        if (this.actionTimer <= 0) {
          this.actionState = 'idle';
          this.attackCooldown = 2000;
        }
        return;
      }

      if (dist < 68 && Math.abs(playerY - this.y) < 32 && this.attackCooldown <= 0) {
        this.dir = dx < 0 ? -1 : 1;
        this.setFlipX(this.dir > 0);
        this.actionState = 'windup';
        this.actionTimer = 350;
        return;
      }

      const speed = 22;
      if (dist < 195) {
        this.dir = dx < 0 ? -1 : 1;
      } else {
        if (this.x < this.homeX - this.patrolRadius) this.dir = 1;
        if (this.x > this.homeX + this.patrolRadius) this.dir = -1;
        if (body.blocked.left) this.dir = 1;
        if (body.blocked.right) this.dir = -1;
      }
      body.setVelocityX(this.dir * speed);
      this.setFlipX(this.dir > 0);
      this.play(Zombie.moveTexture(this.scene, this.kind), true);
    } else if (this.kind === 'jogger') {
      const aggro = dist < 245;
      const speed = aggro ? 56 : 36;
      if (aggro) {
        this.dir = dx < 0 ? -1 : 1;
      } else {
        if (this.x < this.homeX - this.patrolRadius) this.dir = 1;
        if (this.x > this.homeX + this.patrolRadius) this.dir = -1;
      }

      const onFloor = body.blocked.down || body.touching.down;
      if (aggro && onFloor && (body.blocked.left || body.blocked.right)) {
        body.setVelocityY(-235);
      } else if (!aggro && (body.blocked.left || body.blocked.right)) {
        this.dir = body.blocked.left ? 1 : -1;
      }

      body.setVelocityX(this.dir * speed);
      this.setFlipX(this.dir > 0);
      this.play('jogger-run', true);
    } else if (this.kind === 'spitter') {
      body.setVelocityX(0);
      this.dir = dx < 0 ? -1 : 1;
      this.setFlipX(this.dir > 0);

      if (this.actionState === 'idle') {
        this.play('spitter-idle', true);
        if (this.attackCooldown <= 0 && dist < 255) {
          this.actionState = 'windup';
          this.actionTimer = 450;
          this.play('spitter-windup', true);
        }
      } else if (this.actionState === 'windup') {
        this.actionTimer -= delta;
        if (this.actionTimer <= 0) {
          this.actionState = 'attack';
          this.actionTimer = 320;
          this.play('spitter-spit', true);
          this.fireAcidGlob(115, -135);
          this.scene.time.delayedCall(160, () => {
            if (this.active && !this.dead) {
              this.fireAcidGlob(152, -78);
            }
          });
        }
      } else if (this.actionState === 'attack') {
        this.actionTimer -= delta;
        if (this.actionTimer <= 0) {
          this.actionState = 'idle';
          this.attackCooldown = 2000;
        }
      }
    } else if (this.kind === 'brute') {
      if (this.actionState === 'windup') {
        body.setVelocityX(0);
        this.actionTimer -= delta;
        this.setTint(Math.floor(this.actionTimer / 75) % 2 === 0 ? 0xff1e38 : 0xffffff);
        if (this.actionTimer <= 0) {
          this.clearTint();
          this.actionState = 'attack';
          this.actionTimer = 460;
          this.play('brute-slam', true);
          this.fireBruteShockwave();
        }
        return;
      }
      if (this.actionState === 'attack') {
        body.setVelocityX(0);
        this.actionTimer -= delta;
        if (this.actionTimer <= 0) {
          this.actionState = 'idle';
          this.attackCooldown = 2400;
        }
        return;
      }

      if (dist < 180 && Math.abs(playerY - this.y) < 48 && this.attackCooldown <= 0) {
        this.dir = dx < 0 ? -1 : 1;
        this.setFlipX(this.dir > 0);
        this.actionState = 'windup';
        this.actionTimer = 480;
        return;
      }

      const speed = 18;
      if (dist < 225) {
        this.dir = dx < 0 ? -1 : 1;
      } else {
        if (this.x < this.homeX - this.patrolRadius) this.dir = 1;
        if (this.x > this.homeX + this.patrolRadius) this.dir = -1;
        if (body.blocked.left) this.dir = 1;
        if (body.blocked.right) this.dir = -1;
      }
      body.setVelocityX(this.dir * speed);
      this.setFlipX(this.dir > 0);
      this.play('brute-walk', true);
    }
  }

  private fireAcidGlob(speedX: number, speedY: number): void {
    SoundEngine.playSpit();
    const glob = this.enemyBullets.create(
      this.x + this.dir * 10,
      this.y - 4,
      'acid-glob',
      0,
    ) as Phaser.Physics.Arcade.Sprite;
    if (!glob) return;
    glob.setDepth(19);
    glob.play('acid-glob');
    const b = glob.body as Phaser.Physics.Arcade.Body;
    b.setSize(8, 8);
    b.setAllowGravity(true);
    b.setGravityY(-460);
    b.setVelocity(this.dir * speedX, speedY);
    this.scene.time.delayedCall(2600, () => {
      if (glob.active) glob.destroy();
    });
  }

  private fireBruteShockwave(): void {
    SoundEngine.playShockwave();
    this.scene.cameras.main.shake(140, 0.008);
    const wave = this.enemyBullets.create(
      this.x + this.dir * 16,
      this.y + 12,
      'shockwave',
      0,
    ) as Phaser.Physics.Arcade.Sprite;
    if (!wave) return;
    wave.setDepth(20);
    wave.setFlipX(this.dir < 0);
    wave.play('shockwave');
    const b = wave.body as Phaser.Physics.Arcade.Body;
    b.setSize(14, 10);
    b.setAllowGravity(false);
    b.setVelocityX(this.dir * 135);
    this.scene.time.delayedCall(2000, () => {
      if (wave.active) wave.destroy();
    });
  }

  public takeHit(damage: number, hitFromDir: number, combo = 1): boolean {
    if (this.dead) return false;
    this.hp -= damage;

    this.setTintFill(0xff1e38);
    this.scene.time.delayedCall(65, () => {
      if (this.active && !this.dead) this.clearTint();
    });

    // Visceral crimson blood spray on EVERY bullet impact!
    for (let i = 0; i < 6; i++) {
      const drop = this.scene.add.rectangle(
        this.x,
        this.y + Phaser.Math.Between(-7, 5),
        Phaser.Math.Between(2, 3),
        Phaser.Math.Between(2, 3),
        i % 3 === 0 ? 0xff1e38 : i % 3 === 1 ? 0xc7122a : 0x6e0717,
      );
      drop.setDepth(25);
      this.scene.tweens.add({
        targets: drop,
        x: drop.x + hitFromDir * Phaser.Math.Between(12, 30),
        y: drop.y + Phaser.Math.Between(-16, 14),
        alpha: 0,
        duration: 240,
        onComplete: () => drop.destroy(),
      });
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(hitFromDir * (Zombie.isHeavy(this.kind) ? 14 : 44));

    if (this.hp <= 0) {
      this.die(combo, hitFromDir);
      return true;
    }
    SoundEngine.playHit();
    return false;
  }

  private die(combo: number, hitDir: number): void {
    this.dead = true;
    this.clearTint();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;

    SoundEngine.playZombieSplat(combo);

    this.play(Zombie.deathAnim(this.scene, this.kind));

    // Persistent crimson blood splatter painted onto the floor!
    const decal = this.scene.add
      .image(this.x, this.y + (this.kind === 'brute' ? 17 : 13), 'blood-decal')
      .setDepth(9)
      .setScale(this.kind === 'brute' ? 1.6 : 1.1)
      .setAlpha(0.88);
    this.scene.time.delayedCall(25000, () => {
      if (decal.active) decal.destroy();
    });

    // Flying pixel skull & bouncing bones!
    const skull = this.scene.add.image(this.x, this.y - 8, 'gib-skull').setDepth(26);
    this.scene.tweens.add({
      targets: skull,
      x: this.x + hitDir * Phaser.Math.Between(24, 52),
      y: this.y + 12,
      angle: hitDir * Phaser.Math.Between(360, 720),
      duration: 560,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        this.scene?.tweens.add({
          targets: skull,
          alpha: 0,
          delay: 1400,
          duration: 500,
          onComplete: () => skull.destroy(),
        });
      },
    });

    for (let b = 0; b < (this.kind === 'brute' ? 4 : 2); b++) {
      const bone = this.scene.add.image(this.x, this.y - 4, 'gib-bone').setDepth(25);
      this.scene.tweens.add({
        targets: bone,
        x: this.x + Phaser.Math.Between(-42, 42),
        y: this.y + 12,
        angle: Phaser.Math.Between(-540, 540),
        duration: 480 + b * 70,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          this.scene?.tweens.add({
            targets: bone,
            alpha: 0,
            delay: 900,
            duration: 400,
            onComplete: () => bone.destroy(),
          });
        },
      });
    }

    // Massive crimson gore fountain particles!
    const count = this.kind === 'brute' ? 22 : 14;
    const colors = [0xff1e38, 0xc7122a, 0x6e0717, 0xf2e8d5];
    for (let i = 0; i < count; i++) {
      const p = this.scene.add.rectangle(
        this.x,
        this.y - 2,
        Phaser.Math.Between(2, 4),
        Phaser.Math.Between(2, 4),
        colors[i % colors.length],
      );
      p.setDepth(24);
      this.scene.tweens.add({
        targets: p,
        x: this.x + Phaser.Math.Between(-36, 36) + hitDir * 12,
        y: this.y + Phaser.Math.Between(-38, 12),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        duration: 460,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }

    // Crisp high-res localized brutal comic popup!
    const words = SaveManager.t().comicWords;
    const baseWord = words[Phaser.Math.Between(0, words.length - 1)];
    const word = combo >= 3 ? `${combo}x ${baseWord}` : baseWord;
    const pop = this.scene.add
      .text(this.x, this.y - 18, word, {
        fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
        fontSize: combo >= 3 ? '24px' : '19px',
        fontStyle: 'bold',
        color: combo >= 3 ? '#ff1e38' : '#ffbe3b',
        stroke: '#0d0914',
        strokeThickness: 6,
      })
      .setResolution(2)
      .setScale(0.5)
      .setOrigin(0.5)
      .setDepth(30);

    this.scene.tweens.add({
      targets: pop,
      y: pop.y - 22,
      alpha: 0,
      duration: 740,
      ease: 'Cubic.easeOut',
      onComplete: () => pop.destroy(),
    });

    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 420,
        onComplete: () => this.destroy(),
      });
    });
  }
}
