import Phaser from 'phaser';
import { InputManager } from '../systems/InputManager';
import { SoundEngine } from '../audio/SoundEngine';

export type WeaponType = 'stapler' | 'spread' | 'rapid' | 'laser' | 'flame' | 'rail' | 'grenade';

export interface PlayerBullet extends Phaser.Physics.Arcade.Sprite {
  damage: number;
  piercing: boolean;
  hitIds: Set<number>;
  bornAt: number;
  /** Lifetime in ms before GameScene removes it (default 1200). Flame puffs use ~380. */
  lifeMs?: number;
  /** Explodes (AoE) on enemy/solid contact or when lifeMs runs out — handled by GameScene.explodeAt(). */
  explosive?: boolean;
  /** AoE radius in world px for explosive bullets (default 60). */
  aoeRadius?: number;
  /** Set by GameScene once the explosive bullet has detonated (prevents double blasts). */
  exploded?: boolean;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  public maxHp = 5;
  public hp = 5;
  public facing: 1 | -1 = 1;
  public weapon: WeaponType = 'stapler';
  public weaponTimer = 0;
  public readonly weaponMaxTime = 14000;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private shootCooldown = 0;
  private shootAnimTimer = 0;
  private invulnTimer = 0;
  private hurtStunTimer = 0;
  private wasOnFloor = false;
  public frozen = false;
  public dead = false;

  private bulletsGroup: Phaser.Physics.Arcade.Group;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    bulletsGroup: Phaser.Physics.Arcade.Group,
  ) {
    super(scene, x, y, 'dave-idle', 0);
    this.bulletsGroup = bulletsGroup;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(12, 24);
    body.setOffset(10, 7);
    body.setMaxVelocity(175, 420);
    body.setCollideWorldBounds(true);

    this.setDepth(20);
    this.play('dave-idle');
  }

  public grantWeapon(type: WeaponType): void {
    this.weapon = type;
    this.weaponTimer = type === 'stapler' ? 0 : this.weaponMaxTime;
    // Celebratory power-up sparkle burst!
    this.spawnParticles(this.x, this.y, 0x38e8ff, 10);
  }

  public heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.spawnParticles(this.x, this.y, 0xfff08a, 8);
  }

  public takeDamage(amount: number, fromX: number): boolean {
    if (this.invulnTimer > 0 || this.dead || this.frozen) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1150;
    this.hurtStunTimer = 220;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const pushDir = this.x < fromX ? -1 : 1;
    body.setVelocity(pushDir * 135, -175);

    SoundEngine.playPlayerHurt();
    InputManager.rumble(180, 0.7, 0.4);
    this.scene.cameras.main.shake(170, 0.011);
    this.spawnParticles(this.x, this.y, 0xffbe3b, 9);

    if (this.hp <= 0) {
      this.dead = true;
    }
    return true;
  }

  public respawnAt(x: number, y: number): void {
    this.dead = false;
    this.frozen = false;
    this.hp = this.maxHp;
    this.invulnTimer = 1200;
    this.hurtStunTimer = 0;
    this.weapon = 'stapler';
    this.weaponTimer = 0;
    this.setPosition(x, y);
    this.setAlpha(1);
    this.clearTint();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
  }

  public updatePlayer(time: number, delta: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.weapon !== 'stapler') {
      this.weaponTimer -= delta;
      if (this.weaponTimer <= 0) {
        this.weapon = 'stapler';
        this.weaponTimer = 0;
      }
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer -= delta;
      this.setAlpha(Math.floor(time / 65) % 2 === 0 ? 0.4 : 1);
      if (this.invulnTimer <= 0) this.setAlpha(1);
    }

    if (this.frozen) {
      body.setVelocityX(0);
      if (this.anims.currentAnim?.key !== 'dave-victory') {
        this.play('dave-idle', true);
      }
      return;
    }

    if (this.dead) {
      body.setVelocityX(body.velocity.x * 0.9);
      this.play('dave-hurt', true);
      return;
    }

    const onFloor = body.blocked.down || body.touching.down;

    if (onFloor && !this.wasOnFloor && body.velocity.y >= 0) {
      SoundEngine.playLand();
      this.spawnDust(this.x, this.y + 14);
    }
    this.wasOnFloor = onFloor;

    if (onFloor) {
      this.coyoteTimer = 115;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
    }

    if (InputManager.jumpJustPressed) {
      this.jumpBufferTimer = 125;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    }

    if (this.shootCooldown > 0) this.shootCooldown -= delta;
    if (this.shootAnimTimer > 0) this.shootAnimTimer -= delta;

    if (this.hurtStunTimer > 0) {
      this.hurtStunTimer -= delta;
    } else {
      const moveSpeed = 142;
      if (InputManager.left && !InputManager.right) {
        body.setVelocityX(-moveSpeed);
        this.facing = -1;
        this.setFlipX(true);
      } else if (InputManager.right && !InputManager.left) {
        body.setVelocityX(moveSpeed);
        this.facing = 1;
        this.setFlipX(false);
      } else {
        body.setVelocityX(Math.abs(body.velocity.x) < 12 ? 0 : body.velocity.x * 0.72);
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        body.setVelocityY(-308);
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        SoundEngine.playJump();
        this.spawnDust(this.x, this.y + 14);
      }

      if (!InputManager.jump && body.velocity.y < -120) {
        body.setVelocityY(body.velocity.y * 0.85);
      }

      if (InputManager.shoot && this.shootCooldown <= 0) {
        this.fireWeapon(time);
      }
    }

    if (this.hurtStunTimer > 0) {
      this.play('dave-hurt', true);
    } else if (!onFloor) {
      if (body.velocity.y < 15) {
        this.play('dave-jump', true);
      } else {
        this.play('dave-fall', true);
      }
    } else if (this.shootAnimTimer > 0 && Math.abs(body.velocity.x) < 20) {
      this.play('dave-shoot', true);
    } else if (Math.abs(body.velocity.x) > 18) {
      this.play('dave-run', true);
    } else {
      this.play('dave-idle', true);
    }
  }

  private fireWeapon(time: number): void {
    const muzzleX = this.x + this.facing * 13;
    const muzzleY = this.y + 2;

    if (this.weapon === 'stapler') {
      this.shootCooldown = 175;
      this.spawnBullet(muzzleX, muzzleY, this.facing * 340, 0, 'bullet-staple', 1, false, time);
    } else if (this.weapon === 'spread') {
      // Heavy 4-pellet Hole Puncher blast with punchy kick!
      this.shootCooldown = 290;
      [-64, -22, 22, 64].forEach((vy) => {
        this.spawnBullet(muzzleX, muzzleY, this.facing * 310, vy, 'bullet-spread', 1.25, false, time);
      });
      this.scene.cameras.main.shake(65, 0.0045);
      InputManager.rumble(65, 0.3, 0.2);
    } else if (this.weapon === 'rapid') {
      // Bullet-hose Turbo Fax-Blaster!
      this.shootCooldown = 80;
      const jitter = Phaser.Math.Between(-20, 20);
      this.spawnBullet(muzzleX, muzzleY, this.facing * 380, jitter, 'bullet-staple', 1, false, time);
      this.scene.cameras.main.shake(30, 0.002);
    } else if (this.weapon === 'laser') {
      // Mega Piercing Executive Laser Pointer!
      this.shootCooldown = 250;
      this.spawnBullet(muzzleX, muzzleY, this.facing * 470, 0, 'bullet-laser', 2.5, true, time);
      this.scene.cameras.main.shake(70, 0.005);
      InputManager.rumble(75, 0.35, 0.25);
    } else if (this.weapon === 'flame') {
      // Espresso Flamethrower: short-range piercing fire stream (BASIC version — weapons agent polishes)
      this.shootCooldown = 55;
      const b = this.spawnBullet(
        muzzleX,
        muzzleY + Phaser.Math.Between(-2, 2),
        this.facing * Phaser.Math.Between(200, 240),
        Phaser.Math.Between(-28, 28),
        'bullet-flame',
        0.55,
        true,
        time,
      );
      if (b) b.lifeMs = 380;
    } else if (this.weapon === 'rail') {
      // Bean Railgun: slow, massive piercing slug
      this.shootCooldown = 650;
      this.spawnBullet(muzzleX, muzzleY, this.facing * 900, 0, 'bullet-rail', 6, true, time);
      this.scene.cameras.main.shake(120, 0.009);
      InputManager.rumble(140, 0.6, 0.4);
    } else if (this.weapon === 'grenade') {
      // Mocha Grenade Launcher: arcing explosive shell
      this.shootCooldown = 520;
      const b = this.spawnBullet(muzzleX, muzzleY - 2, this.facing * 200, -230, 'bullet-grenade', 8, false, time);
      if (b) {
        b.explosive = true;
        b.aoeRadius = 60;
        b.lifeMs = 1100;
        (b.body as Phaser.Physics.Arcade.Body).setAllowGravity(true);
      }
    }

    this.shootAnimTimer = 110;
    SoundEngine.playShoot(this.weapon);

    // Muzzle flash sprite
    const flash = this.scene.add.sprite(muzzleX + this.facing * 3, muzzleY, 'muzzle-flash', 0);
    flash.setFlipX(this.facing < 0);
    flash.setDepth(22);
    flash.play('muzzle-flash');
    flash.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => flash.destroy());

    // Ejecting golden staple casing + tiny smoke wisp
    const casing = this.scene.add.rectangle(
      this.x + this.facing * 5,
      this.y + 1,
      3,
      2,
      0xffbe3b,
    );
    casing.setDepth(19);
    const vx = -this.facing * Phaser.Math.Between(28, 60);
    const vy = -Phaser.Math.Between(36, 70);
    this.scene.tweens.add({
      targets: casing,
      x: casing.x + vx * 0.45,
      y: casing.y + 18,
      angle: Phaser.Math.Between(120, 380),
      alpha: 0,
      duration: 360,
      ease: 'Quad.easeIn',
      onUpdate: (tw) => {
        if (tw.progress < 0.4) {
          casing.y += vy * 0.015;
        }
      },
      onComplete: () => casing.destroy(),
    });
  }

  private spawnBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    key: string,
    damage: number,
    piercing: boolean,
    time: number,
  ): PlayerBullet | null {
    const bullet = this.bulletsGroup.create(x, y, key, 0) as PlayerBullet;
    if (!bullet) return null;
    bullet.damage = damage;
    bullet.piercing = piercing;
    bullet.hitIds = new Set<number>();
    bullet.bornAt = time;
    bullet.setFlipX(vx < 0);
    bullet.setDepth(21);
    bullet.play(key);
    const body = bullet.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(vx, vy);
    return bullet;
  }

  private spawnDust(x: number, y: number): void {
    for (let i = 0; i < 5; i++) {
      const p = this.scene.add.rectangle(
        x + Phaser.Math.Between(-6, 6),
        y,
        3,
        3,
        0xd8d4e8,
      );
      p.setDepth(18);
      this.scene.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-12, 12),
        y: p.y - Phaser.Math.Between(4, 10),
        alpha: 0,
        duration: 240,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnParticles(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.scene.add.rectangle(x, y, 3, 3, color);
      p.setDepth(25);
      this.scene.tweens.add({
        targets: p,
        x: x + Phaser.Math.Between(-26, 26),
        y: y + Phaser.Math.Between(-26, 14),
        alpha: 0,
        duration: 340,
        onComplete: () => p.destroy(),
      });
    }
  }
}
