import Phaser from 'phaser';
import { ZombieKind } from '../data/levels';
import { SoundEngine } from '../audio/SoundEngine';
import { SaveManager } from '../systems/SaveManager';
import { Fx, FX_TEX, type GoreKind } from '../fx/Fx';

let nextZombieId = 1;

/** Options for an enemy projectile spawned into `enemyBullets`. */
interface BulletOpts {
  /** Use arcade gravity (throws/lobs). */
  gravity?: boolean;
  bodyW?: number;
  bodyH?: number;
  /** Self-destroy timer in ms (default 2400). */
  lifeMs?: number;
  depth?: number;
  flipX?: boolean;
}

/** Fallback texture per World 2 projectile when the art sheet is missing. */
const PROJECTILE_FALLBACK: Record<string, string> = {
  'spore-cloud': 'shockwave',
  thorn: 'acid-glob',
  'slime-glob': 'acid-glob',
  'plasma-bolt': 'acid-glob',
  'toxic-wave': 'shockwave',
  'flame-burst': 'shockwave',
  'bean-bomb': 'acid-glob',
  syringe: 'acid-glob',
};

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

  // --- World 2 AI scratch state (no per-frame allocations) ---
  /** Which attack is being telegraphed: 1 = roll/whip, 2 = slam/fan, 3 = aimed burst. */
  private attackStage = 0;
  private hopCooldown = 0;
  private wasOnFloor = true;
  private rolling = false;
  private aimY = 0;
  private tellObjs: Phaser.GameObjects.Rectangle[] = [];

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
    if (scene.anims.exists(startTex)) this.play(startTex);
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

  /** Gore flavor passed to Fx.gore / Fx.killBurst (World 1 zombies use blood). */
  public static goreKind(kind: ZombieKind): GoreKind {
    switch (kind) {
      case 'sporeling':
        return 'spore';
      case 'vinelasher':
        return 'sap';
      case 'slimer':
      case 'slimelet':
        return 'slime';
      default:
        return 'blood';
    }
  }

  /** Particle / droplet palette per enemy kind (4 colors, same order as Fx palettes). */
  private static goreColors(kind: ZombieKind): number[] {
    switch (Zombie.goreKind(kind)) {
      case 'spore':
        return [0xf2e6c4, 0xd8c08a, 0xa58ad8, 0x6b4f9e];
      case 'sap':
        return [0xffd36b, 0xc98a2b, 0x7a4a12, 0x3f6b22];
      case 'slime':
        return [0xd4ff6b, 0xa8ff3e, 0x5fd12a, 0x2f7a1a];
      default:
        return [0xff1e38, 0xc7122a, 0x6e0717, 0xf2e8d5];
    }
  }

  /** Decal tint for goo enemies; null keeps the crimson blood decal. */
  private static decalTint(kind: ZombieKind): number | null {
    if (kind === 'slimer' || kind === 'slimelet') return 0x7cff3e;
    if (kind === 'sporeling') return 0x9c7be0;
    if (kind === 'vinelasher') return 0x9bd13a;
    return null;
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
    if (scene.anims.exists(key)) return key;
    return kind === 'beanhulk' ? 'brute-walk' : 'shambler-walk';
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

  /** Attack anim key (`${kind}-attack`) for World 2 kinds; null when the anim is missing. */
  public static attackAnim(scene: Phaser.Scene, kind: ZombieKind): string | null {
    if (!Zombie.isWorld2(kind)) return null;
    const key = `${kind}-attack`;
    return scene.anims.exists(key) ? key : null;
  }

  /** Play an anim only when it exists (World 2 art may still be missing — never spam warnings). */
  private playAnim(key: string, ignoreIfPlaying = false): void {
    if (this.scene.anims.exists(key)) this.play(key, ignoreIfPlaying);
  }

  private playMove(ignoreIfPlaying = true): void {
    this.playAnim(Zombie.moveTexture(this.scene, this.kind), ignoreIfPlaying);
  }

  private playAttack(): void {
    const key = Zombie.attackAnim(this.scene, this.kind);
    if (key) this.play(key);
  }

  /** Flip patrol direction around homeX and bounce off walls. */
  private updatePatrolDir(body: Phaser.Physics.Arcade.Body): void {
    if (this.x < this.homeX - this.patrolRadius) this.dir = 1;
    if (this.x > this.homeX + this.patrolRadius) this.dir = -1;
    if (body.blocked.left) this.dir = 1;
    if (body.blocked.right) this.dir = -1;
  }

  /** Quick squash & stretch cosmetics (slime hops / boss landings). */
  private squash(sx: number, sy: number, ms = 170): void {
    this.setScale(sx, sy);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: ms,
      ease: 'Quad.easeOut',
    });
  }

  // =====================================================================
  // Enemy projectile factory (falls back when World 2 art keys are missing)
  // =====================================================================

  private spawnBullet(
    key: string,
    x: number,
    y: number,
    vx: number,
    vy: number,
    opts: BulletOpts = {},
  ): Phaser.Physics.Arcade.Sprite | null {
    const scene = this.scene;
    if (!scene || !this.enemyBullets) return null;
    const fallback = PROJECTILE_FALLBACK[key];
    const tex = scene.textures.exists(key) ? key : fallback && scene.textures.exists(fallback) ? fallback : null;
    if (!tex) return null;
    const p = this.enemyBullets.create(x, y, tex, 0) as Phaser.Physics.Arcade.Sprite | null;
    if (!p || !p.body) return null;
    p.setDepth(opts.depth ?? 20);
    p.setFlipX(Boolean(opts.flipX));
    if (scene.anims.exists(key)) p.play(key);
    else if (tex !== key && scene.anims.exists(tex)) p.play(tex);
    const b = p.body as Phaser.Physics.Arcade.Body;
    b.setSize(opts.bodyW ?? 10, opts.bodyH ?? 10);
    b.setAllowGravity(Boolean(opts.gravity));
    if (opts.gravity) b.setGravityY(-460);
    b.setVelocity(vx, vy);
    const life = opts.lifeMs ?? 2400;
    scene.time.delayedCall(life, () => {
      if (p.active) p.destroy();
    });
    return p;
  }

  private destroyTells(): void {
    for (const o of this.tellObjs) {
      if (o && o.active) o.destroy();
    }
    this.tellObjs.length = 0;
  }

  // =====================================================================
  // Per-frame update
  // =====================================================================

  public updateZombie(delta: number, playerX: number, playerY: number): void {
    if (this.dead || !this.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!body || !body.enable) return;
    const dx = playerX - this.x;
    const dy = playerY - this.y;
    const dist = Math.hypot(dx, dy);

    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

    // --- World 2: VitaBean mutants (dedicated AI per kind) ---
    if (Zombie.isWorld2(this.kind)) {
      const onFloor = body.blocked.down || body.touching.down;
      switch (this.kind) {
        case 'sporeling':
          this.updateSporeling(delta, dx, dy, onFloor);
          break;
        case 'vinelasher':
          this.updateVinelasher(delta, dx, dy);
          break;
        case 'slimer':
          this.updateSlimer(delta, dx, dy, onFloor);
          break;
        case 'slimelet':
          this.updateSlimelet(delta, dx, dy, onFloor);
          break;
        case 'labtrooper':
          this.updateLabtrooper(delta, dx, dy, onFloor);
          break;
        case 'beanhulk':
          this.updateBeanhulk(delta, dx, dy, onFloor);
          break;
      }
      return;
    }

    // --- World 1 zombies ---
    if (Math.abs(dx) > 360) {
      body.setVelocityX(0);
      return;
    }

    if (this.kind === 'shambler') {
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

  // =====================================================================
  // WORLD 2 ENEMIES
  // =====================================================================

  /** SPORELING — fast skitter, 250 ms windup flash, then an arcing leap at Dave. */
  private updateSporeling(delta: number, dx: number, dy: number, onFloor: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.actionState === 'windup') {
      body.setVelocityX(0);
      this.actionTimer -= delta;
      this.setTint(Math.floor(this.actionTimer / 55) % 2 === 0 ? 0xffe066 : 0xffffff);
      if (this.actionTimer <= 0) {
        this.clearTint();
        this.actionState = 'attack';
        this.actionTimer = 420;
        this.dir = dx < 0 ? -1 : 1;
        this.setFlipX(this.dir > 0);
        body.setVelocity(this.dir * 150, -190);
        SoundEngine.playJump();
        Fx.of(this.scene).gore(this.x, this.y + 8, this.dir >= 0 ? 1 : -1, 'spore', 0.6);
      }
      return;
    }

    if (this.actionState === 'attack') {
      this.actionTimer -= delta;
      if (this.actionTimer <= 0) {
        this.actionState = 'idle';
        this.attackCooldown = 950;
      }
      return;
    }

    const adx = Math.abs(dx);
    const aggro = adx < 210 && Math.abs(dy) < 90;
    if (aggro) {
      this.dir = dx < 0 ? -1 : 1;
      this.setFlipX(this.dir > 0);
      if (adx < 92 && Math.abs(dy) < 62 && onFloor && this.attackCooldown <= 0) {
        this.actionState = 'windup';
        this.actionTimer = 250;
        body.setVelocityX(0);
        this.playAttack();
        return;
      }
      body.setVelocityX(this.dir * 70);
    } else {
      this.updatePatrolDir(body);
      body.setVelocityX(this.dir * 26);
      this.setFlipX(this.dir > 0);
    }
    this.playMove(true);
  }

  /** VINELASHER — rooted plant-zombie: 400 ms whip telegraph up close, 3-thorn fan at range. */
  private updateVinelasher(delta: number, dx: number, dy: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(0);
    if (Math.abs(dx) > 2) {
      this.dir = dx < 0 ? -1 : 1;
      this.setFlipX(this.dir > 0);
    }

    if (this.actionState === 'windup') {
      this.actionTimer -= delta;
      this.setTint(Math.floor(this.actionTimer / 70) % 2 === 0 ? 0xb5ff4d : 0xffffff);
      if (this.actionTimer <= 0) {
        this.clearTint();
        this.actionState = 'attack';
        if (this.attackStage === 1) {
          this.actionTimer = 280;
          this.doWhip();
        } else {
          this.actionTimer = 380;
          this.doThornFan();
        }
      }
      return;
    }

    if (this.actionState === 'attack') {
      this.actionTimer -= delta;
      if (this.actionTimer <= 0) {
        this.actionState = 'idle';
        this.attackCooldown = this.attackStage === 1 ? 1500 : 1900;
      }
      return;
    }

    this.playMove(true);
    if (this.attackCooldown <= 0) {
      if (Math.abs(dx) < 82 && Math.abs(dy) < 42) {
        // Whip melee
        this.attackStage = 1;
        this.actionState = 'windup';
        this.actionTimer = 400;
        this.playAttack();
      } else if (Math.abs(dx) < 270 && Math.abs(dy) < 120) {
        // Thorn fan
        this.attackStage = 2;
        this.actionState = 'windup';
        this.actionTimer = 360;
        this.playAttack();
      }
    }
  }

  /** Vine whip: short-lived invisible hitbox in front + jade slash flash. */
  private doWhip(): void {
    SoundEngine.playVineWhip();
    const scene = this.scene;
    const dir = this.dir;
    const hit = this.spawnBullet('fx-dot', this.x + dir * 40, this.y - 4, dir * 60, 0, {
      bodyW: 78,
      bodyH: 34,
      lifeMs: 150,
      depth: 22,
    });
    if (hit) hit.setVisible(false);

    if (scene.textures.exists(FX_TEX.spark)) {
      const slash = scene.add.image(this.x + dir * 40, this.y - 6, FX_TEX.spark);
      slash.setDepth(23).setTint(0xb5ff4d).setBlendMode(Phaser.BlendModes.ADD).setFlipX(dir < 0);
      slash.setScale(6.4, 10);
      scene.tweens.add({
        targets: slash,
        scaleX: 8.6,
        scaleY: 2.8,
        alpha: 0,
        duration: 160,
        ease: 'Quad.easeOut',
        onComplete: () => slash.destroy(),
      });
    }
    scene.cameras.main.shake(70, 0.004);
  }

  /** Three thorns lobbed in a fan (arcade gravity). */
  private doThornFan(): void {
    SoundEngine.playSpit();
    const dir = this.dir;
    const ox = this.x + dir * 12;
    const oy = this.y - 8;
    const shots: Array<[number, number]> = [
      [105, -215],
      [138, -190],
      [165, -235],
    ];
    for (const [vx, vy] of shots) {
      this.spawnBullet('thorn', ox, oy, dir * vx, vy, {
        gravity: true,
        bodyW: 8,
        bodyH: 6,
        lifeMs: 2400,
        depth: 21,
        flipX: dir < 0,
      });
    }
  }

  /** SLIMER — squish-hops at Dave and spits arcing slime-globs. Splits into 2 slimelets on death. */
  private updateSlimer(delta: number, dx: number, dy: number, onFloor: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (onFloor && !this.wasOnFloor) this.squash(1.22, 0.8);
    this.wasOnFloor = onFloor;

    if (this.actionState === 'windup') {
      body.setVelocityX(0);
      this.actionTimer -= delta;
      this.setTint(Math.floor(this.actionTimer / 65) % 2 === 0 ? 0xa8ff3e : 0xffffff);
      if (this.actionTimer <= 0) {
        this.clearTint();
        this.actionState = 'attack';
        this.actionTimer = 380;
        this.dir = dx < 0 ? -1 : 1;
        this.setFlipX(this.dir > 0);
        this.spitSlimeGlob();
      }
      return;
    }

    if (this.actionState === 'attack') {
      body.setVelocityX(0);
      this.actionTimer -= delta;
      if (this.actionTimer <= 0) {
        this.actionState = 'idle';
        this.attackCooldown = 2100;
      }
      return;
    }

    const adx = Math.abs(dx);
    const aggro = adx < 250 && Math.abs(dy) < 100;
    if (aggro) this.dir = dx < 0 ? -1 : 1;
    else this.updatePatrolDir(body);
    this.setFlipX(this.dir > 0);
    this.hopCooldown -= delta;

    if (onFloor) {
      if (this.hopCooldown <= 0) {
        // Too close to spit? Hop backwards to open up a gap.
        const backingOff = aggro && adx < 46;
        const hopDir = backingOff ? ((this.dir * -1) as -1 | 1) : this.dir;
        const hopSpeed = backingOff ? 60 : aggro ? 78 : 42;
        body.setVelocity(hopDir * hopSpeed, backingOff ? -165 : -195);
        this.hopCooldown = aggro ? 700 : 1100;
        this.squash(0.85, 1.16);
      } else {
        body.setVelocityX(0);
      }
    }
    if (body.blocked.left) this.dir = 1;
    if (body.blocked.right) this.dir = -1;

    this.playMove(true);

    if (aggro && onFloor && this.attackCooldown <= 0 && adx < 235 && Math.abs(dy) < 80) {
      this.actionState = 'windup';
      this.actionTimer = 380;
      body.setVelocityX(0);
      this.playAttack();
    }
  }

  private spitSlimeGlob(): void {
    SoundEngine.playSpit();
    const p = this.spawnBullet(
      'slime-glob',
      this.x + this.dir * 10,
      this.y - 6,
      this.dir * (95 + Phaser.Math.Between(0, 20)),
      -175,
      { gravity: true, bodyW: 10, bodyH: 10, lifeMs: 2600, depth: 21 },
    );
    if (p) Fx.of(this.scene).glow(p.x, p.y, 12, 0xa8ff3e, 160);
  }

  /** SLIMELET — tiny fast hopping slime. */
  private updateSlimelet(delta: number, dx: number, dy: number, onFloor: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (onFloor && !this.wasOnFloor) this.squash(1.3, 0.72, 140);
    this.wasOnFloor = onFloor;

    const adx = Math.abs(dx);
    const aggro = adx < 280 && Math.abs(dy) < 110;
    if (aggro) this.dir = dx < 0 ? -1 : 1;
    else this.updatePatrolDir(body);
    this.setFlipX(this.dir > 0);
    this.hopCooldown -= delta;

    if (onFloor) {
      if (this.hopCooldown <= 0) {
        body.setVelocity(this.dir * (aggro ? 96 : 46), -170);
        this.hopCooldown = aggro ? Phaser.Math.Between(480, 680) : 1000;
        this.squash(0.8, 1.25, 140);
      } else {
        body.setVelocityX(0);
      }
    }
    if (body.blocked.left) this.dir = 1;
    if (body.blocked.right) this.dir = -1;

    this.playMove(true);
  }

  /** LABTROOPER — keeps ~140 px distance, paints a red laser sight for 450 ms, fires a 3-round plasma burst. */
  private updateLabtrooper(delta: number, dx: number, dy: number, onFloor: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.dir = dx < 0 ? -1 : 1;
    this.setFlipX(this.dir > 0);

    if (this.actionState === 'windup') {
      body.setVelocityX(0);
      this.actionTimer -= delta;
      const hot = Math.floor(this.actionTimer / 70) % 2 === 0;
      this.setTint(Math.floor(this.actionTimer / 45) % 2 === 0 ? 0x9ff6ff : 0xffffff);
      for (const o of this.tellObjs) {
        if (o.active) o.setAlpha(hot ? 1 : 0.45);
      }
      if (this.actionTimer <= 0) {
        this.clearTint();
        this.destroyTells();
        this.actionState = 'attack';
        this.actionTimer = 480;
        this.firePlasmaBurst();
      }
      return;
    }

    if (this.actionState === 'attack') {
      body.setVelocityX(0);
      this.actionTimer -= delta;
      if (this.actionTimer <= 0) {
        this.actionState = 'idle';
        this.attackCooldown = 1700;
      }
      return;
    }

    const adx = Math.abs(dx);
    const wantMove = adx < 110 ? (dx < 0 ? 1 : -1) : adx > 175 ? (dx < 0 ? -1 : 1) : 0;
    if (wantMove !== 0) {
      const retreating = wantMove !== this.dir;
      body.setVelocityX(wantMove * (retreating ? 62 : 42));
      if (retreating && onFloor && (body.blocked.left || body.blocked.right)) {
        body.setVelocityY(-235);
      }
    } else {
      body.setVelocityX(0);
    }
    this.playMove(true);

    if (this.attackCooldown <= 0 && onFloor && adx < 290 && Math.abs(dy) < 80) {
      this.actionState = 'windup';
      this.actionTimer = 450;
      this.aimY = Phaser.Math.Clamp(this.y + dy, this.y - 48, this.y + 48);
      body.setVelocityX(0);
      this.playAttack();
      this.spawnLaserSight(this.aimY);
    }
  }

  /** Thin additive red laser sight telling the player exactly where the burst will go. */
  private spawnLaserSight(aimY: number): void {
    this.destroyTells();
    const dir = this.dir;
    const len = 290;
    const line = this.scene.add.rectangle(this.x + dir * (8 + len / 2), aimY, len, 1, 0xff2a2a, 0.9);
    line.setDepth(21).setBlendMode(Phaser.BlendModes.ADD);
    const dot = this.scene.add.rectangle(this.x + dir * 12, aimY, 3, 3, 0xfff08a, 1);
    dot.setDepth(22);
    this.tellObjs.push(line, dot);
  }

  private firePlasmaBurst(): void {
    const fire = () => {
      if (!this.scene || !this.active || this.dead) return;
      SoundEngine.playPlasmaShot();
      this.spawnBullet('plasma-bolt', this.x + this.dir * 14, this.aimY, this.dir * 200, 0, {
        bodyW: 10,
        bodyH: 6,
        lifeMs: 2200,
        depth: 21,
        flipX: this.dir < 0,
      });
      Fx.of(this.scene).glow(this.x + this.dir * 18, this.aimY, 14, 0x2ce0ff, 150);
    };
    fire();
    this.scene.time.delayedCall(110, fire);
    this.scene.time.delayedCall(220, fire);
  }

  /** BEANHULK — slow walk; telegraphed roll charge (stops on walls with shake) or toxic-wave slam. */
  private updateBeanhulk(delta: number, dx: number, dy: number, onFloor: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.actionState === 'windup') {
      body.setVelocityX(0);
      this.actionTimer -= delta;
      const flash = this.attackStage === 1 ? 0xffbe3b : 0xb5ff4d;
      this.setTint(Math.floor(this.actionTimer / 70) % 2 === 0 ? flash : 0xffffff);
      if (this.actionTimer <= 0) {
        this.clearTint();
        this.actionState = 'attack';
        if (this.attackStage === 1) {
          // Roll charge
          this.dir = dx < 0 ? -1 : 1;
          this.setFlipX(this.dir > 0);
          this.actionTimer = 700;
          this.rolling = true;
          this.playAttack();
          SoundEngine.playWhoosh();
          body.setVelocityX(this.dir * 180);
        } else {
          // Toxic slam
          this.actionTimer = 440;
          this.playAttack();
          this.doToxicSlam();
        }
      }
      return;
    }

    if (this.actionState === 'attack') {
      this.actionTimer -= delta;
      if (this.rolling) {
        if (body.blocked.left || body.blocked.right) {
          // Crashed into a wall: stop, shake, splinter
          this.rolling = false;
          this.actionTimer = Math.min(this.actionTimer, 90);
          body.setVelocityX(0);
          this.scene.cameras.main.shake(170, 0.012);
          SoundEngine.playBigImpact();
          const fx = Fx.of(this.scene);
          const wallX = this.x + this.dir * 14;
          fx.shockRing(wallX, this.y, 30, 0xffbe3b, 260);
          fx.gore(wallX, this.y - 4, this.dir > 0 ? -1 : 1, 'blood', 0.8);
        } else {
          body.setVelocityX(this.dir * 180);
        }
      } else {
        body.setVelocityX(0);
      }
      if (this.actionTimer <= 0) {
        this.rolling = false;
        this.actionState = 'idle';
        this.attackCooldown = this.attackStage === 1 ? 1750 : 2150;
      }
      return;
    }

    // Idle: slow menacing walk
    const adx = Math.abs(dx);
    if (adx < 235 && Math.abs(dy) < 80) {
      this.dir = dx < 0 ? -1 : 1;
    } else {
      this.updatePatrolDir(body);
    }
    body.setVelocityX(this.dir * 22);
    this.setFlipX(this.dir > 0);
    this.playMove(true);

    if (this.attackCooldown <= 0 && onFloor) {
      if (adx < 72 && Math.abs(dy) < 44) {
        this.attackStage = 2; // toxic slam
        this.actionState = 'windup';
        this.actionTimer = 440;
        body.setVelocityX(0);
        this.playAttack();
      } else if (adx >= 72 && adx < 230 && Math.abs(dy) < 60) {
        this.attackStage = 1; // roll
        this.actionState = 'windup';
        this.actionTimer = 460;
        body.setVelocityX(0);
        this.playAttack();
      }
    }
  }

  /** SLAM: toxic waves along the ground in both directions. */
  private doToxicSlam(): void {
    SoundEngine.playShockwave();
    this.scene.cameras.main.shake(160, 0.01);
    const y = this.y + 13;
    this.spawnBullet('toxic-wave', this.x + 14, y, 130, 0, {
      bodyW: 14,
      bodyH: 10,
      lifeMs: 1900,
      depth: 20,
    });
    this.spawnBullet('toxic-wave', this.x - 14, y, -130, 0, {
      bodyW: 14,
      bodyH: 10,
      lifeMs: 1900,
      depth: 20,
      flipX: true,
    });
    const fx = Fx.of(this.scene);
    fx.shockRing(this.x, this.y + 10, 46, 0xa8ff3e, 340);
    fx.gore(this.x, this.y + 8, 1, 'slime', 1);
    fx.gore(this.x, this.y + 8, -1, 'slime', 1);
  }

  // =====================================================================
  // World 1 projectiles (unchanged behaviour)
  // =====================================================================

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

  // =====================================================================
  // Damage
  // =====================================================================

  public takeHit(damage: number, hitFromDir: number, combo = 1): boolean {
    if (this.dead) return false;
    this.hp -= damage;
    const dir: 1 | -1 = hitFromDir >= 0 ? 1 : -1;

    this.setTintFill(0xff1e38);
    this.scene.time.delayedCall(65, () => {
      if (this.active && !this.dead) this.clearTint();
    });

    // Visceral goo/blood spray on EVERY bullet impact (palette depends on the mutant)!
    const colors = Zombie.goreColors(this.kind);
    const drops = this.kind === 'slimelet' ? 3 : 6;
    for (let i = 0; i < drops; i++) {
      const drop = this.scene.add.rectangle(
        this.x,
        this.y + Phaser.Math.Between(-7, 5),
        Phaser.Math.Between(2, 3),
        Phaser.Math.Between(2, 3),
        colors[i % colors.length],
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

    // WOW FX: gore burst from the Fx layer (spore / sap / slime / blood + oil sparks for lab troopers).
    if (this.scene && this.scene.sys) {
      const fx = Fx.of(this.scene);
      const amount = this.kind === 'slimelet' || this.kind === 'sporeling' ? 0.7 : 1;
      fx.gore(this.x, this.y - 2, dir, Zombie.goreKind(this.kind), amount);
      if (this.kind === 'labtrooper') fx.gore(this.x, this.y - 4, dir, 'oil', 0.6);
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body && !this.rolling) body.setVelocityX(dir * (Zombie.isHeavy(this.kind) ? 14 : 44));

    if (this.hp <= 0) {
      this.die(combo, hitFromDir);
      return true;
    }
    SoundEngine.playHit();
    return false;
  }

  // =====================================================================
  // Death — WOW effects for every kind (plus special deaths)
  // =====================================================================

  private die(combo: number, hitDir: number): void {
    this.dead = true;
    this.clearTint();
    this.destroyTells();
    this.rolling = false;
    const scene = this.scene;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;

    const x = this.x;
    const y = this.y;
    const kind = this.kind;
    const dir: 1 | -1 = hitDir >= 0 ? 1 : -1;
    const fx = Fx.of(scene);

    // --- Death audio per kind ---
    switch (kind) {
      case 'sporeling':
        SoundEngine.playSporeBurst();
        break;
      case 'slimer':
      case 'slimelet':
      case 'vinelasher':
        SoundEngine.playSlimeSplat(combo);
        break;
      case 'labtrooper':
        SoundEngine.playZombieSplat(combo);
        SoundEngine.playShatter();
        break;
      case 'beanhulk':
        SoundEngine.playZombieSplat(combo);
        SoundEngine.playBigImpact();
        break;
      default:
        SoundEngine.playZombieSplat(combo);
        break;
    }

    // --- Death animation (falls back gracefully when a World 2 sheet is missing) ---
    const fadeOut = () => {
      if (!this.scene || !this.active) return;
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 420,
        onComplete: () => this.destroy(),
      });
    };
    const deathKey = Zombie.deathAnim(scene, kind);
    if (scene.anims.exists(deathKey)) {
      this.play(deathKey);
      this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, fadeOut);
    } else {
      scene.time.delayedCall(140, fadeOut);
    }

    // --- Persistent goo / blood splatter painted onto the floor ---
    const tint = Zombie.decalTint(kind);
    const decalScale = kind === 'beanhulk' ? 2.0 : kind === 'brute' ? 1.6 : kind === 'slimelet' ? 0.6 : 1.1;
    const decalY = y + (kind === 'beanhulk' ? 19 : kind === 'brute' ? 17 : kind === 'slimelet' ? 7 : 13);
    const decal = scene.add.image(x, decalY, 'blood-decal').setDepth(9).setScale(decalScale).setAlpha(0.88);
    if (tint !== null) decal.setTint(tint);
    scene.time.delayedCall(25000, () => {
      if (decal.active) decal.destroy();
    });

    // --- Flying pixel skulls & bouncing bones (slimes/sporelings pop without them) ---
    const skullCount = kind === 'beanhulk' ? 2 : kind === 'slimelet' || kind === 'sporeling' || kind === 'vinelasher' ? 0 : 1;
    const boneCount = kind === 'beanhulk' ? 4 : kind === 'slimelet' || kind === 'sporeling' ? 0 : kind === 'vinelasher' ? 1 : 2;
    for (let k = 0; k < skullCount; k++) {
      const skull = scene.add.image(x, y - 8, 'gib-skull').setDepth(26);
      const tx = x + hitDir * Phaser.Math.Between(24, 52) + (k === 1 ? -hitDir * 34 : 0);
      scene.tweens.add({
        targets: skull,
        x: tx,
        y: y + 12,
        angle: hitDir * Phaser.Math.Between(360, 720),
        duration: 560,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          if (!skull.scene) return;
          skull.scene.tweens.add({
            targets: skull,
            alpha: 0,
            delay: 1400,
            duration: 500,
            onComplete: () => skull.destroy(),
          });
        },
      });
    }
    for (let b = 0; b < boneCount; b++) {
      const bone = scene.add.image(x, y - 4, 'gib-bone').setDepth(25);
      scene.tweens.add({
        targets: bone,
        x: x + Phaser.Math.Between(-42, 42),
        y: y + 12,
        angle: Phaser.Math.Between(-540, 540),
        duration: 480 + b * 70,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          if (!bone.scene) return;
          bone.scene.tweens.add({
            targets: bone,
            alpha: 0,
            delay: 900,
            duration: 400,
            onComplete: () => bone.destroy(),
          });
        },
      });
    }

    // --- Colourful gore fountain particles ---
    const colors = Zombie.goreColors(kind);
    const count = kind === 'beanhulk' ? 26 : kind === 'slimelet' ? 8 : kind === 'sporeling' ? 11 : 14;
    for (let i = 0; i < count; i++) {
      const p = scene.add.rectangle(
        x,
        y - 2,
        Phaser.Math.Between(2, 4),
        Phaser.Math.Between(2, 4),
        colors[i % colors.length],
      );
      p.setDepth(24);
      scene.tweens.add({
        targets: p,
        x: x + Phaser.Math.Between(-36, 36) + hitDir * 12,
        y: y + Phaser.Math.Between(-38, 12),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        duration: 460,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }

    // --- WOW Fx layer: kill burst (+ extra per-kind flourishes) ---
    const heavy = Zombie.isHeavy(kind);
    const gore = Zombie.goreKind(kind);
    fx.killBurst(x, y, dir, gore, heavy);
    if (kind === 'labtrooper') fx.gore(x, y - 4, dir, 'oil', 1.2);

    switch (kind) {
      case 'sporeling': {
        // Bursts into a lingering spore cloud (persistent, ~1.2 s, slow drift).
        this.spawnSporeCloud(x, y - 2);
        fx.shockRing(x, y, 28, 0xa58ad8, 300);
        break;
      }
      case 'vinelasher': {
        // Falls apart into leaves.
        fx.gore(x, y - 2, dir, 'sap', 1.2);
        fx.shockRing(x, y, 34, 0xffd36b, 300);
        this.spawnLeaves(x, y);
        break;
      }
      case 'slimer': {
        // Splits into 2 slimelets (emitted outside the physics step).
        fx.gore(x, y, dir, 'slime', 1.4);
        fx.shockRing(x, y, 40, 0xa8ff3e, 340);
        const sceneRef = scene;
        sceneRef.time.delayedCall(160, () => {
          if (!sceneRef.events) return;
          sceneRef.events.emit('spawn-zombie', x - 8, y - 2, 'slimelet' as ZombieKind);
          sceneRef.events.emit('spawn-zombie', x + 8, y - 2, 'slimelet' as ZombieKind);
        });
        break;
      }
      case 'slimelet': {
        fx.shockRing(x, y, 20, 0xd4ff6b, 240);
        break;
      }
      case 'labtrooper': {
        // Gas mask flies off.
        this.spawnFlyingMask(x, y - 8, hitDir);
        break;
      }
      case 'beanhulk': {
        fx.shockRing(x, y, 58, 0xff1e38, 380);
        fx.gore(x, y - 4, 1, 'blood', 1.5);
        fx.gore(x, y - 4, -1, 'blood', 1.5);
        break;
      }
      default:
        break;
    }

    // --- Crisp high-res localized brutal comic popup ---
    const t = SaveManager.t();
    const isW2 = Zombie.isWorld2(kind);
    const words = isW2 && t.comicWords2 && t.comicWords2.length > 0 ? t.comicWords2 : t.comicWords;
    const baseWord = words[Phaser.Math.Between(0, words.length - 1)] ?? '!';
    const word = combo >= 3 ? `${combo}x ${baseWord}` : baseWord;
    const pop = scene.add
      .text(x, y - 18, word, {
        fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
        fontSize: combo >= 3 ? '24px' : '19px',
        fontStyle: 'bold',
        color: combo >= 3 ? '#ff1e38' : isW2 ? '#a8ff3e' : '#ffbe3b',
        stroke: '#0d0914',
        strokeThickness: 6,
      })
      .setResolution(2)
      .setScale(0.5)
      .setOrigin(0.5)
      .setDepth(30);

    scene.tweens.add({
      targets: pop,
      y: pop.y - 22,
      alpha: 0,
      duration: 740,
      ease: 'Cubic.easeOut',
      onComplete: () => pop.destroy(),
    });
  }

  /** Sporeling death: persistent, slow-drifting spore cloud that lingers ~1.2 s. */
  private spawnSporeCloud(x: number, y: number): void {
    const scene = this.scene;
    const cloud = this.spawnBullet('spore-cloud', x, y, Phaser.Math.Between(-9, 9), Phaser.Math.Between(-16, -8), {
      bodyW: 14,
      bodyH: 14,
      lifeMs: 1200,
      depth: 21,
    });
    if (!cloud) return;
    cloud.setAlpha(0.95);
    scene.tweens.add({
      targets: cloud,
      scale: 1.35,
      duration: 1100,
      ease: 'Sine.easeOut',
    });
    scene.tweens.add({
      targets: cloud,
      alpha: 0,
      delay: 760,
      duration: 420,
      onComplete: () => cloud.destroy(),
    });
    const fx = Fx.of(scene);
    fx.gore(x, y, 1, 'spore', 1.2);
    fx.gore(x, y, -1, 'spore', 1.2);
    fx.shockRing(x, y, 40, 0xb5e36c, 420);
  }

  /** Vinelasher death: a swirl of shed leaves. */
  private spawnLeaves(x: number, y: number): void {
    const scene = this.scene;
    if (!scene.textures.exists(FX_TEX.leaf)) return;
    const leafColors = [0x9bd13a, 0x5fd12a, 0x2f7a1a, 0xc98a2b, 0xffd36b];
    for (let i = 0; i < 12; i++) {
      const leaf = scene.add
        .image(x + Phaser.Math.Between(-6, 6), y + Phaser.Math.Between(-10, 8), FX_TEX.leaf)
        .setDepth(26)
        .setTint(leafColors[i % leafColors.length]);
      scene.tweens.add({
        targets: leaf,
        x: leaf.x + Phaser.Math.Between(-46, 46),
        y: leaf.y + Phaser.Math.Between(-34, 24),
        angle: Phaser.Math.Between(-360, 360),
        alpha: 0,
        duration: 520 + Phaser.Math.Between(0, 220),
        ease: 'Quad.easeOut',
        onComplete: () => leaf.destroy(),
      });
    }
  }

  /** Labtrooper death: the gas mask pops off and tumbles away. */
  private spawnFlyingMask(x: number, y: number, hitDir: number): void {
    const scene = this.scene;
    const mask = scene.add.container(x, y).setDepth(27);
    const shell = scene.add.rectangle(0, 0, 8, 6, 0x2c3340);
    const lensL = scene.add.rectangle(-2, 0, 2, 2, 0x9ff6ff);
    const lensR = scene.add.rectangle(2, 0, 2, 2, 0x9ff6ff);
    const filter = scene.add.rectangle(0, 4, 3, 2, 0x52607d);
    mask.add([shell, lensL, lensR, filter]);
    scene.tweens.add({
      targets: mask,
      x: x - hitDir * Phaser.Math.Between(30, 52),
      y: y - Phaser.Math.Between(26, 40),
      angle: hitDir * 420,
      duration: 620,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!mask.scene) return;
        mask.scene.tweens.add({
          targets: mask,
          alpha: 0,
          delay: 500,
          duration: 320,
          onComplete: () => mask.destroy(),
        });
      },
    });
  }
}
