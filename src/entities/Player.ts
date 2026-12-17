import Phaser from 'phaser';
import { InputManager } from '../systems/InputManager';
import { SoundEngine } from '../audio/SoundEngine';
import { Fx, FX_TEX } from '../fx/Fx';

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

/** Signature colour per weapon (matches the HUD colours in HudScene). */
const WEAPON_COLOR: Record<WeaponType, number> = {
  stapler: 0x38e8ff,
  spread: 0xf7631b,
  rapid: 0x2ce0ff,
  laser: 0xff1e38,
  flame: 0xff8a1e,
  rail: 0x9ff6ff,
  grenade: 0xa8ff3e,
};

/** Base muzzle-flash sprite scale per weapon (rail draws its own cyan beam instead of the orange flash). */
const MUZZLE_SCALE: Record<WeaponType, number> = {
  stapler: 1,
  spread: 1.3,
  rapid: 0.8,
  laser: 1.4,
  flame: 0.8,
  rail: 1,
  grenade: 1.2,
};

const FLAME_LIFE_MS = 380;
const FLAME_ALPHA = 0.9;
const FLAME_GLOW_EVERY = 4;
const FLAME_MAX_TRACKED = 36;
const FLAME_TINTS = [0xffffff, 0xfff3cd, 0xffe3a6];

const RAIL_RECOIL_MS = 140;
const RAIL_RECOIL_SPEED = 66;

const GRENADE_LIFE_MS = 1100;
const GRENADE_AOE = 62;
const GRENADE_SMOKE_EVERY = 62;

interface FlamePuffTrack {
  b: PlayerBullet;
  age: number;
  spin: number;
  s0: number;
  s1: number;
}

interface GrenadeTrack {
  b: PlayerBullet;
  smokeAcc: number;
  spin: number;
}

interface RailTrack {
  b: PlayerBullet;
  ghostAcc: number;
  dir: 1 | -1;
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

  // Weapon-feel state (all driven from updatePlayer so nothing leaks across scene restarts).
  private flamePuffs: FlamePuffTrack[] = [];
  private grenades: GrenadeTrack[] = [];
  private rails: RailTrack[] = [];
  private flameShotCount = 0;
  private railChargeAcc = 0;
  private recoilTimer = 0;
  private recoilVx = 0;
  private powerFlashTimer = 0;
  private lastFallVy = 0;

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
    this.railChargeAcc = 0;

    // Satisfying power-up: double shock ring, coloured light burst, sparkles and a Dave silhouette flash.
    const color = WEAPON_COLOR[type];
    const fx = Fx.of(this.scene);
    fx.shockRing(this.x, this.y, type === 'stapler' ? 26 : 46, color, 420);
    fx.shockRing(this.x, this.y, 22, 0xffffff, 240);
    fx.glow(this.x, this.y, 66, color, 380);
    this.spawnParticles(this.x, this.y, color, type === 'stapler' ? 10 : 16);

    if (type !== 'stapler') {
      this.powerFlashTimer = 130;
      this.setTintFill(color);
      InputManager.rumble(90, 0.35, 0.25);
    }
  }

  public heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    // Golden glow + ring so a coffee pickup reads instantly on a busy screen.
    const fx = Fx.of(this.scene);
    fx.glow(this.x, this.y - 2, 54, 0xffe066, 420);
    fx.shockRing(this.x, this.y, 24, 0xfff08a, 340);
    this.spawnParticles(this.x, this.y, 0xfff08a, 10);
  }

  public takeDamage(amount: number, fromX: number): boolean {
    if (this.invulnTimer > 0 || this.dead || this.frozen) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1150;
    this.hurtStunTimer = 220;
    this.recoilTimer = 0;
    this.recoilVx = 0;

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

  /**
   * Instant death (pit fall etc.) that ignores invulnerability frames.
   * Returns true if the player actually died. GameScene handles lives/respawn.
   */
  public kill(): boolean {
    if (this.dead || this.frozen) return false;
    this.invulnTimer = 0;
    this.hp = 0;
    this.dead = true;
    SoundEngine.playPlayerHurt();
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
    this.shootCooldown = 0;
    this.shootAnimTimer = 0;
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;
    this.recoilTimer = 0;
    this.recoilVx = 0;
    this.powerFlashTimer = 0;
    this.railChargeAcc = 0;
    this.flameShotCount = 0;
    this.lastFallVy = 0;
    this.wasOnFloor = false;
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

    // Animate weapon FX (flame cone, grenade smoke trail, rail afterimages) even while frozen.
    this.updateWeaponFx(delta);

    if (this.powerFlashTimer > 0) {
      this.powerFlashTimer -= delta;
      if (this.powerFlashTimer <= 0) this.clearTint();
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer -= delta;
      this.setAlpha(Math.floor(time / 65) % 2 === 0 ? 0.4 : 1);
      if (this.invulnTimer <= 0) this.setAlpha(1);
    }

    if (this.frozen) {
      body.setVelocityX(0);
      this.recoilTimer = 0;
      this.recoilVx = 0;
      if (this.anims.currentAnim?.key !== 'dave-victory') {
        this.play('dave-idle', true);
      }
      return;
    }

    if (this.dead) {
      body.setVelocityX(body.velocity.x * 0.9);
      this.recoilTimer = 0;
      this.recoilVx = 0;
      this.play('dave-hurt', true);
      return;
    }

    const onFloor = body.blocked.down || body.touching.down;

    if (!onFloor && body.velocity.y > 0) {
      this.lastFallVy = body.velocity.y;
    }

    if (onFloor && !this.wasOnFloor && body.velocity.y >= 0) {
      const heavyLand = this.lastFallVy > 250;
      SoundEngine.playLand();
      this.spawnDust(this.x, this.y + 14, heavyLand);
      if (heavyLand) {
        Fx.of(this.scene).shockRing(this.x, this.y + 14, 18, 0xd8d4e8, 220);
      }
      this.lastFallVy = 0;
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
      this.recoilTimer = 0;
      this.recoilVx = 0;
    } else {
      const moveSpeed = 142;
      const wantLeft = InputManager.left && !InputManager.right;
      const wantRight = InputManager.right && !InputManager.left;

      if (wantLeft) {
        this.facing = -1;
        this.setFlipX(true);
      } else if (wantRight) {
        this.facing = 1;
        this.setFlipX(false);
      }

      if (this.recoilTimer > 0) {
        // Railgun kickback: Dave skids backwards for a moment, ignoring walk input.
        this.recoilTimer -= delta;
        body.setVelocityX(this.recoilVx);
        if (this.recoilTimer <= 0) this.recoilVx = 0;
      } else if (wantLeft) {
        body.setVelocityX(-moveSpeed);
      } else if (wantRight) {
        body.setVelocityX(moveSpeed);
      } else {
        body.setVelocityX(Math.abs(body.velocity.x) < 12 ? 0 : body.velocity.x * 0.72);
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        body.setVelocityY(-308);
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.lastFallVy = 0;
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

  // -------------------------------------------------------------------
  // Shooting
  // -------------------------------------------------------------------

  private fireWeapon(time: number): void {
    const muzzleX = this.x + this.facing * 13;
    const muzzleY = this.y + 2;
    const fx = Fx.of(this.scene);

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
      this.fireFlame(muzzleX, muzzleY, time);
    } else if (this.weapon === 'rail') {
      this.fireRail(muzzleX, muzzleY, time);
    } else if (this.weapon === 'grenade') {
      this.fireGrenade(muzzleX, muzzleY, time);
    }

    this.shootAnimTimer = 110;

    // Dedicated SFX for the World 2 weapons; playShoot handles the classics.
    if (this.weapon === 'flame') {
      SoundEngine.playFlame();
    } else if (this.weapon === 'rail') {
      SoundEngine.playRailgun();
    } else if (this.weapon === 'grenade') {
      SoundEngine.playGrenadeLaunch();
    } else {
      SoundEngine.playShoot(this.weapon);
    }

    // Base muzzle flash sprite (Fx.muzzle layers per-weapon sparkle on top).
    // The railgun draws its own cyan beam instead of the orange flash.
    if (this.weapon !== 'rail') this.spawnMuzzleFlash(muzzleX, muzzleY);

    // Ejecting brass casing for the ballistic weapons.
    if (
      this.weapon === 'stapler' ||
      this.weapon === 'spread' ||
      this.weapon === 'rapid' ||
      this.weapon === 'laser' ||
      this.weapon === 'rail'
    ) {
      this.spawnCasing(this.weapon === 'rail');
    }

    fx.muzzle(muzzleX, muzzleY, this.facing, this.weapon);
  }

  /**
   * ESPRESSO FLAMETHROWER — continuous roaring cone while holding shoot.
   * Two short-lived piercing 'bullet-flame' puffs per tick (fast core jet + slower outer lick): random
   * speed/angle, slows down via drag, drifts up with the heat, grows ~0.5 -> ~2x and fades over 380 ms.
   */
  private fireFlame(muzzleX: number, muzzleY: number, time: number): void {
    this.shootCooldown = 55;

    // Two puffs per tick: a fast, tight core jet that punches out of the nozzle...
    this.addFlamePuff(
      muzzleX,
      muzzleY,
      time,
      Phaser.Math.Between(235, 305),
      Phaser.Math.Between(-14, 14),
      Phaser.Math.FloatBetween(0.46, 0.58),
      Phaser.Math.FloatBetween(1.15, 1.45),
      50,
      5,
    );
    // ...and a slower, wider outer lick that billows sideways and rises with the heat.
    this.addFlamePuff(
      muzzleX,
      muzzleY,
      time,
      Phaser.Math.Between(175, 235),
      Phaser.Math.Between(-34, 22),
      Phaser.Math.FloatBetween(0.62, 0.78),
      Phaser.Math.FloatBetween(1.85, 2.25),
      28,
      2,
    );

    // Flickering warm light at the muzzle, capped to every 4th shot (~4 glows per second;
    // Fx.muzzle already adds its own glow per shot, so this only adds a subtle warm flicker).
    this.flameShotCount++;
    if (this.flameShotCount % FLAME_GLOW_EVERY === 0) {
      const warm = this.flameShotCount % (FLAME_GLOW_EVERY * 2) === 0 ? 0xffbe3b : 0xff8a1e;
      Fx.of(this.scene).glow(
        muzzleX + this.facing * 10,
        muzzleY + Phaser.Math.Between(-2, 2),
        Phaser.Math.Between(14, 22),
        warm,
        110,
      );
    }
  }

  /** Creates one 'bullet-flame' puff and puts it on the flame-FX tracker. */
  private addFlamePuff(
    muzzleX: number,
    muzzleY: number,
    time: number,
    speed: number,
    vy: number,
    s0: number,
    s1: number,
    rise: number,
    forward: number,
  ): void {
    const b = this.spawnBullet(
      muzzleX + this.facing * (forward + Phaser.Math.Between(-2, 2)),
      muzzleY + Phaser.Math.Between(-3, 3),
      this.facing * speed,
      vy,
      'bullet-flame',
      0.55,
      true,
      time,
    );
    if (!b) return;

    b.lifeMs = FLAME_LIFE_MS;
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setDrag(210, 0); // horizontal deceleration; Y is driven by the heat-rise acceleration below
    body.setAccelerationY(-rise);

    b.setScale(s0);
    b.setAlpha(FLAME_ALPHA);
    b.setAngle(Phaser.Math.Between(0, 360));
    b.setTint(FLAME_TINTS[Phaser.Math.Between(0, FLAME_TINTS.length - 1)]);

    this.flamePuffs.push({
      b,
      age: 0,
      spin: Phaser.Math.Between(-150, 150),
      s0,
      s1,
    });
    if (this.flamePuffs.length > FLAME_MAX_TRACKED) this.flamePuffs.shift();
  }

  /**
   * BEAN RAILGUN — slow, massive piercing slug with recoil, flash, camera kick and a glowing trail.
   */
  private fireRail(muzzleX: number, muzzleY: number, time: number): void {
    this.shootCooldown = 650;
    const b = this.spawnBullet(muzzleX, muzzleY, this.facing * 900, 0, 'bullet-rail', 6, true, time);

    // Strong kickback: Dave skids backwards unless he is already reeling from a hit.
    if (this.hurtStunTimer <= 0) {
      this.recoilTimer = RAIL_RECOIL_MS;
      this.recoilVx = -this.facing * RAIL_RECOIL_SPEED;
      (this.body as Phaser.Physics.Arcade.Body).setVelocityX(this.recoilVx);
    }

    const fx = Fx.of(this.scene);
    fx.flash(0x9ff6ff, 0.35, 90);
    fx.cameraKick(0.07, 150);
    fx.glow(muzzleX, muzzleY, 40, 0x9ff6ff, 150);
    fx.shockRing(muzzleX, muzzleY, 36, 0x9ff6ff, 220);
    fx.shockRing(muzzleX, muzzleY, 20, 0xffffff, 140);
    this.scene.cameras.main.shake(190, 0.014);
    InputManager.rumble(190, 0.85, 0.55);

    // Instant rail beam + afterimage line along the firing lane (the slug keeps dropping ghosts as it flies).
    this.spawnRailBeam(muzzleX, muzzleY);

    if (b) {
      this.rails.push({ b, ghostAcc: 0, dir: this.facing });
      if (this.rails.length > 6) this.rails.shift();
      fx.attachGlow(b, 0x9ff6ff, 22, false);
    }
  }

  /**
   * MOCHA GRENADE LAUNCHER — arcing explosive shell with spin and a smoke trail.
   * GameScene detonates it on any solid/enemy/barrel contact or when lifeMs runs out.
   */
  private fireGrenade(muzzleX: number, muzzleY: number, time: number): void {
    this.shootCooldown = 520;
    const b = this.spawnBullet(muzzleX, muzzleY - 2, this.facing * 215, -245, 'bullet-grenade', 8, false, time);
    if (!b) return;

    b.explosive = true;
    b.aoeRadius = GRENADE_AOE;
    b.lifeMs = GRENADE_LIFE_MS;
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);

    this.grenades.push({ b, smokeAcc: 0, spin: this.facing * 540 });
    if (this.grenades.length > 8) this.grenades.shift();

    const fx = Fx.of(this.scene);
    fx.glow(muzzleX, muzzleY, 34, 0xa8ff3e, 150);
    fx.attachGlow(b, 0xa8ff3e, 14, true);
    this.spawnSmokePuff(muzzleX + this.facing * 4, muzzleY, 0xd8d4e8, 0.5, 220);
    this.scene.cameras.main.shake(70, 0.004);
    InputManager.rumble(80, 0.35, 0.25);
  }

  // -------------------------------------------------------------------
  // Weapon FX drivers (called every frame from updatePlayer)
  // -------------------------------------------------------------------

  private updateWeaponFx(delta: number): void {
    if (this.flamePuffs.length > 0) this.updateFlamePuffs(delta);
    if (this.grenades.length > 0) this.updateGrenades(delta);
    if (this.rails.length > 0) this.updateRails(delta);

    // Railgun charge flicker at the muzzle while the trigger is held for the next slug.
    if (
      this.weapon === 'rail' &&
      InputManager.shoot &&
      !this.frozen &&
      !this.dead &&
      this.hurtStunTimer <= 0 &&
      this.shootCooldown > 0 &&
      this.shootCooldown <= 150
    ) {
      this.railChargeAcc += delta;
      if (this.railChargeAcc >= 60) {
        this.railChargeAcc = 0;
        const k = 1 - this.shootCooldown / 150;
        Fx.of(this.scene).glow(this.x + this.facing * 14, this.y + 2, 10 + k * 12, 0x9ff6ff, 90);
      }
    } else {
      this.railChargeAcc = 0;
    }
  }

  private updateFlamePuffs(delta: number): void {
    const dt = delta / 1000;
    let n = 0;
    for (let i = 0; i < this.flamePuffs.length; i++) {
      const p = this.flamePuffs[i];
      const b = p.b;
      // Bullet already removed by GameScene (hit wall timer, scene cleanup, ...).
      if (!b.active || !b.scene) continue;
      p.age += delta;
      const t = p.age / FLAME_LIFE_MS;
      if (t >= 1) continue; // fade complete; GameScene removes the sprite on its own lifeMs timer
      const grow = 1 - (1 - t) * (1 - t); // easeOutQuad
      b.setScale(p.s0 + (p.s1 - p.s0) * grow);
      // Stays hot and opaque through most of its life, then cools off quickly at the tip.
      b.setAlpha(FLAME_ALPHA * (1 - t * t * t));
      b.setAngle(b.angle + p.spin * dt);
      this.flamePuffs[n++] = p;
    }
    this.flamePuffs.length = n;
  }

  private updateGrenades(delta: number): void {
    const dt = delta / 1000;
    let n = 0;
    for (let i = 0; i < this.grenades.length; i++) {
      const g = this.grenades[i];
      const b = g.b;
      if (!b.active || !b.scene || b.exploded) continue;
      b.setAngle(b.angle + g.spin * dt);
      g.smokeAcc += delta;
      if (g.smokeAcc >= GRENADE_SMOKE_EVERY) {
        g.smokeAcc = 0;
        this.spawnSmokePuff(b.x, b.y, 0xb6c2a8, 0.55, 280);
      }
      this.grenades[n++] = g;
    }
    this.grenades.length = n;
  }

  private updateRails(delta: number): void {
    let n = 0;
    for (let i = 0; i < this.rails.length; i++) {
      const r = this.rails[i];
      const b = r.b;
      if (!b.active || !b.scene) continue;
      r.ghostAcc += delta;
      if (r.ghostAcc >= 26) {
        r.ghostAcc = 0;
        this.spawnRailGhostAt(b.x, b.y, 0.85, 190, r.dir);
      }
      this.rails[n++] = r;
    }
    this.rails.length = n;
  }

  // -------------------------------------------------------------------
  // Visual helpers
  // -------------------------------------------------------------------

  private spawnMuzzleFlash(muzzleX: number, muzzleY: number): void {
    const flash = this.scene.add.sprite(muzzleX + this.facing * 3, muzzleY, 'muzzle-flash', 0);
    flash.setFlipX(this.facing < 0);
    flash.setDepth(22);
    flash.setScale(MUZZLE_SCALE[this.weapon]);
    if (this.weapon === 'spread') flash.setAngle(Phaser.Math.Between(-14, 14));
    flash.play('muzzle-flash');
    flash.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => flash.destroy());
  }

  private spawnCasing(big = false): void {
    const casing = this.scene.add.rectangle(
      this.x + this.facing * 5,
      this.y + 1,
      big ? 5 : 3,
      big ? 3 : 2,
      big ? 0xffd36b : 0xffbe3b,
    );
    casing.setDepth(19);
    const vx = -this.facing * Phaser.Math.Between(28, 60) * (big ? 1.7 : 1);
    const vy = -Phaser.Math.Between(36, 70) * (big ? 1.3 : 1);
    this.scene.tweens.add({
      targets: casing,
      x: casing.x + vx * 0.45,
      y: casing.y + (big ? 28 : 18),
      angle: Phaser.Math.Between(120, 380),
      alpha: 0,
      duration: big ? 460 : 360,
      ease: 'Quad.easeIn',
      onUpdate: (tw) => {
        if (tw.progress < 0.4) {
          casing.y += vy * 0.015;
        }
      },
      onComplete: () => casing.destroy(),
    });
  }

  /** Soft smoke puff (uses the Fx smoke texture when present, chunky pixel fallback otherwise). */
  private spawnSmokePuff(x: number, y: number, color: number, alpha: number, duration: number): void {
    const scene = this.scene;
    const useTex = scene.textures.exists(FX_TEX.smoke);
    const puff: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle = useTex
      ? scene.add.image(x, y, FX_TEX.smoke).setTint(color)
      : scene.add.rectangle(x, y, 5, 5, color);
    puff.setDepth(20);
    puff.setAlpha(alpha);
    puff.setScale(Phaser.Math.FloatBetween(0.26, 0.42));
    const startScale = puff.scale;
    scene.tweens.add({
      targets: puff,
      x: puff.x + Phaser.Math.Between(-5, 5),
      y: puff.y - Phaser.Math.Between(2, 8),
      scale: startScale * 2.6,
      alpha: 0,
      duration,
      ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
  }

  /** Instant glowing rail streak + afterimage line along the firing lane. */
  private spawnRailBeam(muzzleX: number, muzzleY: number): void {
    const scene = this.scene;

    if (scene.textures.exists(FX_TEX.spark)) {
      // White-hot core right at the barrel...
      const core = scene.add.image(muzzleX + this.facing * 52, muzzleY, FX_TEX.spark);
      core.setDepth(23);
      core.setTint(0xffffff);
      core.setBlendMode(Phaser.BlendModes.ADD);
      core.setScale(13, 2);
      core.setAlpha(1);
      scene.tweens.add({
        targets: core,
        scaleX: 7,
        scaleY: 0.8,
        alpha: 0,
        duration: 140,
        ease: 'Quad.easeIn',
        onComplete: () => core.destroy(),
      });

      // ...and a long cyan rail that stays bright for a beat before it fades behind the slug.
      const beam = scene.add.image(muzzleX + this.facing * 120, muzzleY, FX_TEX.spark);
      beam.setDepth(22);
      beam.setTint(0x9ff6ff);
      beam.setBlendMode(Phaser.BlendModes.ADD);
      beam.setScale(30, 4);
      beam.setAlpha(1);
      scene.tweens.add({
        targets: beam,
        scaleX: 18,
        scaleY: 2,
        alpha: 0,
        duration: 210,
        ease: 'Quad.easeIn',
        onComplete: () => beam.destroy(),
      });
    }

    // Continuous afterimage line along the first stretch of the lane (visible from frame one).
    const offsets = [24, 54, 84, 114, 144, 174];
    for (let i = 0; i < offsets.length; i++) {
      this.spawnRailGhostAt(muzzleX + this.facing * offsets[i], muzzleY, 0.95 - i * 0.1, 200 + i * 20);
    }
  }

  /** Fading cyan afterimage of the rail slug (additive; thins out and drifts back as it cools). */
  private spawnRailGhostAt(x: number, y: number, alpha: number, duration: number, dir: 1 | -1 = this.facing): void {
    const scene = this.scene;
    if (!scene.textures.exists('bullet-rail')) return;
    const ghost = scene.add.sprite(x, y, 'bullet-rail', 0);
    ghost.setFlipX(dir < 0);
    ghost.setDepth(20);
    ghost.setTint(0x9ff6ff);
    ghost.setBlendMode(Phaser.BlendModes.ADD);
    ghost.setAlpha(alpha);
    ghost.setScale(1.3, 1.6);
    scene.tweens.add({
      targets: ghost,
      x: ghost.x - dir * 14,
      alpha: 0,
      scaleX: 0.5,
      scaleY: 2.6,
      duration,
      ease: 'Quad.easeIn',
      onComplete: () => ghost.destroy(),
    });
  }

  // -------------------------------------------------------------------
  // Spawning
  // -------------------------------------------------------------------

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
    if (this.anims.exists(key)) bullet.play(key);
    const body = bullet.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(vx, vy);
    return bullet;
  }

  private spawnDust(x: number, y: number, heavy = false): void {
    const count = heavy ? 8 : 5;
    for (let i = 0; i < count; i++) {
      const size = heavy && i < 3 ? 4 : 3;
      const p = this.scene.add.rectangle(
        x + Phaser.Math.Between(-6, 6),
        y,
        size,
        size,
        0xd8d4e8,
      );
      p.setDepth(18);
      this.scene.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-12, 12) * (heavy ? 1.5 : 1),
        y: p.y - Phaser.Math.Between(4, 10),
        alpha: 0,
        duration: heavy ? 300 : 240,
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
