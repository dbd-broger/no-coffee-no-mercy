import Phaser from 'phaser';
import { SoundEngine } from '../audio/SoundEngine';
import { InputManager } from '../systems/InputManager';
import { Fx, type FxPalette, type GoreKind } from '../fx/Fx';
import type { MiniBossVariantId, ZombieKind } from '../data/levels';

/** 1-5 = World 1, 6-10 = World 2 (see docs/world2-spec.md). Textures: `mb${v}-walk` / `mb${v}-atk`. */
export type MiniBossVariant = MiniBossVariantId;

type ProjectileKey =
  | 'cleaver'
  | 'shockwave'
  | 'acid-glob'
  | 'sawblade'
  | 'napalm'
  | 'thorn'
  | 'slime-glob'
  | 'flame-burst'
  | 'bean-bomb'
  | 'syringe'
  | 'plasma-bolt'
  | 'toxic-wave';

interface ProjectileOpts {
  x?: number;
  y?: number;
  dir?: -1 | 1;
  offsetX?: number;
  bodyW?: number;
  bodyH?: number;
  lifeMs?: number;
  depth?: number;
}

export class MiniBoss extends Phaser.Physics.Arcade.Sprite {
  public readonly uid = 888888;
  public readonly variant: MiniBossVariant;
  public readonly maxHp: number;
  public hp: number;
  public activeFight = false;
  public dead = false;

  private homeX: number;
  private homeY: number;
  private dir: -1 | 1 = -1;
  private aiState: 'idle' | 'windup' | 'attack' = 'idle';
  private stateTimer = 0;
  private attackCooldown = 1100;
  private enemyBullets: Phaser.Physics.Arcade.Group;
  private onSummonHelper: (x: number, y: number, kind?: ZombieKind) => void;
  private onDefeated: () => void;

  // --- World 2 (variants 6-10) scratch state ---
  /** Attack rotation index. */
  private attackIndex = 0;
  /** Which attack is being telegraphed / executed right now. */
  private pendingAttack = 0;
  /** Cooldown applied once the current attack finishes. */
  private attackCooldownAfter = 1400;
  private airborne = false;
  private leftGround = false;
  /** Brutus flamethrower stream. */
  private spraying = false;
  private sprayLeft = 0;
  private sprayTimer = 0;
  /** Mortimer plasma barrage. */
  private shotLeft = 0;
  private shotTimer = 0;
  /** Rex whip count (every 2nd whip summons a sporeling). */
  private whipCount = 0;

  /** Fallback texture per World 2 projectile while the art sheet is missing. */
  private static readonly PROJECTILE_FALLBACK: Record<string, string> = {
    thorn: 'acid-glob',
    'slime-glob': 'acid-glob',
    syringe: 'acid-glob',
    'plasma-bolt': 'acid-glob',
    'bean-bomb': 'acid-glob',
    'toxic-wave': 'shockwave',
    'flame-burst': 'shockwave',
  };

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
    this.homeY = y;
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

  /**
   * Player died before defeating this mini-boss: send it back to its spawn,
   * at full HP and asleep (fight not yet triggered). A defeated mini-boss is
   * never reset (GameScene only calls this while `active && !dead`).
   */
  public resetToSpawn(): void {
    if (this.dead || !this.active) return;
    this.hp = this.maxHp;
    this.activeFight = false;
    this.airborne = false;
    this.leftGround = false;
    this.spraying = false;
    this.sprayLeft = 0;
    this.sprayTimer = 0;
    this.shotLeft = 0;
    this.shotTimer = 0;
    this.whipCount = 0;
    this.aiState = 'idle';
    this.stateTimer = 0;
    this.attackCooldown = 1100;
    this.attackIndex = 0;
    this.pendingAttack = 0;
    this.attackCooldownAfter = 1400;
    this.dir = -1;
    this.scene.tweens.killTweensOf(this);
    this.clearTint();
    this.setAlpha(1);
    this.setVisible(true);
    this.setFlipX(false);
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.enable = true;
      body.setVelocity(0, 0);
      body.reset(this.homeX, this.homeY);
    } else {
      this.setPosition(this.homeX, this.homeY);
    }
    this.play(MiniBoss.tex(this.scene, this.variant, 'walk'), true);
  }

  /** Telegraph flash colour per World 2 boss. */
  private static w2Flash(variant: MiniBossVariant): number {
    switch (variant) {
      case 6:
        return 0xff4d4d;
      case 7:
        return 0xa8ff3e;
      case 8:
        return 0xffbe3b;
      case 9:
        return 0xb86bff;
      case 10:
        return 0x2ce0ff;
      default:
        return 0xff1e38;
    }
  }

  public updateMiniBoss(delta: number, playerX: number): void {
    if (this.dead || !this.active) return;

    // World 2 mini-bosses have their own richer state machines.
    if (this.variant >= 6) {
      this.updateWorld2(delta, playerX);
      return;
    }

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

    const v = this.variant;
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
    } else if (v === 5) {
      // Cyber-Guardian X9: Napalm bombs + spinning sawblade + shockwave!
      SoundEngine.playShockwave();
      this.scene.cameras.main.shake(160, 0.01);
      this.fireProjectile('sawblade', this.dir * 185, 0, false);
      this.fireProjectile('napalm', this.dir * 125, -165, true);
      this.fireProjectile('shockwave', this.dir * 140, 0, false);
    }
  }

  // =====================================================================
  // WORLD 2 MINI-BOSSES (variants 6-10)
  // =====================================================================

  private updateWorld2(delta: number, playerX: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.x;
    const onFloor = body.blocked.down || body.touching.down;

    if (!this.activeFight) {
      body.setVelocityX(0);
      if (Math.abs(dx) < 250) {
        this.activeFight = true;
        this.attackCooldown = 650;
        SoundEngine.playBossRev();
      }
      return;
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

    // --- Windup telegraph: flashing tint per boss; Spritz also fades out as he charges a blink ---
    if (this.aiState === 'windup') {
      body.setVelocityX(0);
      this.stateTimer -= delta;
      const flash = MiniBoss.w2Flash(this.variant);
      this.setTint(Math.floor(this.stateTimer / 60) % 2 === 0 ? flash : 0xffffff);
      if (this.stateTimer <= 0) {
        this.clearTint();
        this.executeWorld2Attack(playerX);
      }
      return;
    }

    if (this.aiState === 'attack') {
      this.updateWorld2Attack(delta, playerX, onFloor);
      return;
    }

    // --- Idle: stalk Dave while staying inside the arena around homeX ---
    this.dir = dx < 0 ? -1 : 1;
    this.setFlipX(this.dir > 0);
    const speed = this.variant === 7 ? 20 : this.variant === 9 ? 38 : this.variant === 8 ? 22 : 26;
    const adx = Math.abs(dx);
    const lo = this.homeX - 155;
    const hi = this.homeX + 155;
    let move = 0;
    if (this.variant === 9) {
      // Dr. Spritz keeps his distance
      if (adx < 88) move = dx < 0 ? 1 : -1;
      else if (adx > 150) move = dx < 0 ? -1 : 1;
      if (this.x <= lo) move = 1;
      else if (this.x >= hi) move = -1;
    } else if (this.x <= lo) {
      move = 1;
    } else if (this.x >= hi) {
      move = -1;
    } else if (adx > 46) {
      move = dx < 0 ? -1 : 1;
    }
    body.setVelocityX(move * speed);
    this.play(MiniBoss.tex(this.scene, this.variant, 'walk'), true);

    if (this.attackCooldown <= 0 && adx < 320) {
      this.chooseWorld2Attack();
    }
  }

  /** Pick the next attack in this boss's rotation and start its telegraph. */
  private chooseWorld2Attack(): void {
    const v = this.variant;
    let attack = 0;
    let windup = 440;

    if (v === 6) {
      // Rex: machete lunge ↔ whip crack
      attack = this.attackIndex % 2;
      windup = attack === 0 ? 440 : 460;
    } else if (v === 7) {
      // Bog Mother: leap, glob volley, leap, summon slimelets
      attack = [0, 1, 0, 2][this.attackIndex % 4];
      windup = attack === 0 ? 420 : attack === 1 ? 400 : 380;
    } else if (v === 8) {
      // Brutus: flame stream ↔ bean-bomb lobs
      attack = this.attackIndex % 2;
      windup = attack === 0 ? 440 : 420;
    } else if (v === 9) {
      // Dr. Spritz: blink + syringes, syringe fan, blink + summon labtrooper
      attack = [0, 1, 2][this.attackIndex % 3];
      windup = 380;
    } else if (v === 10) {
      // Mortimer: plasma barrage ↔ jet jump stomp
      attack = this.attackIndex % 2;
      windup = attack === 0 ? 460 : 400;
    }

    this.attackIndex++;
    this.pendingAttack = attack;
    this.aiState = 'windup';
    this.stateTimer = windup;
    this.play(MiniBoss.tex(this.scene, this.variant, 'atk'), true);

    if (v === 9 && (attack === 0 || attack === 2)) {
      // Fade out while lining up the teleport
      this.scene.tweens.add({
        targets: this,
        alpha: 0.28,
        duration: Math.max(120, windup - 90),
        ease: 'Quad.easeIn',
      });
    }
  }

  /** Run the telegraphed attack. */
  private executeWorld2Attack(playerX: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const v = this.variant;
    const fx = Fx.of(this.scene);
    this.aiState = 'attack';

    if (v === 6) {
      this.dir = playerX < this.x ? -1 : 1;
      this.setFlipX(this.dir > 0);
      if (this.pendingAttack === 0) {
        // Machete lunge
        body.setVelocityX(this.dir * 230);
        this.stateTimer = 380;
        this.attackCooldownAfter = 1200;
        SoundEngine.playWhoosh();
      } else {
        // Whip crack → 3 thorns fan
        SoundEngine.playVineWhip();
        this.fireThornFan();
        fx.shockRing(this.x + this.dir * 26, this.y - 4, 34, 0xb5ff4d, 260);
        this.stateTimer = 420;
        this.attackCooldownAfter = 1350;
        this.whipCount++;
        if (this.whipCount % 2 === 0) {
          this.onSummonHelper(this.x - this.dir * 40, this.y - 12, 'sporeling');
        }
      }
      return;
    }

    if (v === 7) {
      if (this.pendingAttack === 0) {
        // Big leap toward Dave → landing sends toxic waves both ways
        const vx = Phaser.Math.Clamp((playerX - this.x) * 1.15, -230, 230);
        body.setVelocity(vx, -310);
        this.airborne = true;
        this.leftGround = false;
        this.stateTimer = 1800;
        this.attackCooldownAfter = 1450;
        SoundEngine.playWhoosh();
      } else if (this.pendingAttack === 1) {
        // Slime-glob volley
        this.dir = playerX < this.x ? -1 : 1;
        this.setFlipX(this.dir > 0);
        SoundEngine.playSpit();
        const ox = this.x + this.dir * 16;
        const oy = this.y - 8;
        const shots: Array<[number, number]> = [
          [100, -205],
          [140, -232],
          [180, -180],
        ];
        for (const [svx, svy] of shots) {
          this.fireProjectile('slime-glob', this.dir * svx, svy, true, { x: ox, y: oy, bodyW: 12, bodyH: 12 });
        }
        fx.glow(ox, oy, 18, 0xa8ff3e, 200);
        this.stateTimer = 420;
        this.attackCooldownAfter = 1350;
      } else {
        // Summon 2 slimelets
        SoundEngine.playSlimeSplat(1);
        this.onSummonHelper(this.x - 28, this.y - 14, 'slimelet');
        this.onSummonHelper(this.x + 28, this.y - 14, 'slimelet');
        fx.shockRing(this.x, this.y + 10, 40, 0xa8ff3e, 340);
        this.stateTimer = 380;
        this.attackCooldownAfter = 1500;
      }
      return;
    }

    if (v === 8) {
      this.dir = playerX < this.x ? -1 : 1;
      this.setFlipX(this.dir > 0);
      if (this.pendingAttack === 0) {
        // Flame stream (~0.8 s of short-lived flame bursts)
        this.spraying = true;
        this.sprayLeft = 12;
        this.sprayTimer = 0;
        this.stateTimer = 900;
        this.attackCooldownAfter = 1450;
        SoundEngine.playFlame();
        fx.glow(this.x + this.dir * 18, this.y - 4, 20, 0xffbe3b, 200);
      } else {
        // Lob 3 bean bombs
        SoundEngine.playBossThrow();
        const dir = this.dir;
        const lob = (vx: number, vy: number) => {
          if (!this.active || this.dead) return;
          this.fireProjectile('bean-bomb', dir * vx, vy, true, {
            dir,
            y: this.y - 6,
            offsetX: 16,
            bodyW: 12,
            bodyH: 12,
            lifeMs: 2800,
          });
        };
        lob(95, -235);
        this.scene.time.delayedCall(160, () => lob(130, -258));
        this.scene.time.delayedCall(320, () => lob(70, -208));
        this.stateTimer = 640;
        this.attackCooldownAfter = 1450;
      }
      return;
    }

    if (v === 9) {
      this.scene.tweens.killTweensOf(this);
      this.clearTint();
      if (this.pendingAttack === 0 || this.pendingAttack === 2) {
        // Blink out → reappear near Dave
        const newX = this.blinkTargetX(playerX);
        body.reset(newX, this.y);
        this.dir = playerX < this.x ? -1 : 1;
        this.setFlipX(this.dir > 0);
        this.setAlpha(0.25);
        this.scene.tweens.add({ targets: this, alpha: 1, duration: 140, ease: 'Quad.easeOut' });
        SoundEngine.playWhoosh();
        fx.shockRing(newX, this.y, 42, 0xb86bff, 320);
        fx.glow(newX, this.y, 34, 0xb86bff, 260);
        if (this.pendingAttack === 0) {
          // Fan of 3 syringes after reappearing
          this.fireSyringeFan();
          this.stateTimer = 460;
          this.attackCooldownAfter = 1300;
        } else {
          // Summon a labtrooper
          this.onSummonHelper(this.x - this.dir * 34, this.y - 12, 'labtrooper');
          this.stateTimer = 420;
          this.attackCooldownAfter = 1450;
        }
      } else {
        // Syringe fan from range
        this.setAlpha(1);
        this.dir = playerX < this.x ? -1 : 1;
        this.setFlipX(this.dir > 0);
        this.fireSyringeFan();
        this.stateTimer = 420;
        this.attackCooldownAfter = 1250;
      }
      return;
    }

    // v === 10: SECURITY CHIEF MORTIMER
    this.dir = playerX < this.x ? -1 : 1;
    this.setFlipX(this.dir > 0);
    if (this.pendingAttack === 0) {
      // Plasma barrage (4 bolts)
      this.shotLeft = 4;
      this.shotTimer = 0;
      this.stateTimer = 560;
      this.attackCooldownAfter = 1400;
      SoundEngine.playPlasmaShot();
    } else {
      // Jet jump stomp toward Dave → toxic waves both sides on landing
      const vx = Phaser.Math.Clamp((playerX - this.x) * 1.15, -190, 190);
      body.setVelocity(vx, -360);
      this.airborne = true;
      this.leftGround = false;
      this.stateTimer = 1800;
      this.attackCooldownAfter = 1450;
      SoundEngine.playWhoosh();
      SoundEngine.playFlame();
      fx.glow(this.x, this.y + 12, 24, 0x2ce0ff, 260);
    }
  }

  private updateWorld2Attack(delta: number, playerX: number, onFloor: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const v = this.variant;

    // --- Airborne attacks (Bog Mother leap, Mortimer jet stomp): wait for the landing ---
    if (this.airborne) {
      if (!onFloor) this.leftGround = true;
      if (this.leftGround && onFloor) {
        this.airborne = false;
        body.setVelocityX(0);
        this.onWorld2Landing();
        this.stateTimer = 320;
        this.play(MiniBoss.tex(this.scene, this.variant, 'walk'), true);
        return;
      }
      this.stateTimer -= delta;
      if (this.stateTimer <= 0) {
        // Safety timeout: recover without a landing blast.
        this.airborne = false;
        this.aiState = 'idle';
        this.attackCooldown = 1000;
      }
      return;
    }

    // --- Rex machete lunge: keep charging; crashing into a wall ends the lunge ---
    if (v === 6 && this.pendingAttack === 0) {
      if (body.blocked.left || body.blocked.right) {
        const fx = Fx.of(this.scene);
        this.scene.cameras.main.shake(150, 0.01);
        SoundEngine.playBigImpact();
        fx.shockRing(this.x + this.dir * 16, this.y, 34, 0xff4d4d, 280);
        fx.gore(this.x + this.dir * 16, this.y - 4, this.dir > 0 ? -1 : 1, 'blood', 0.8);
        body.setVelocityX(0);
        this.stateTimer = Math.min(this.stateTimer, 90);
      } else {
        body.setVelocityX(this.dir * 230);
      }
    }

    // --- Brutus flame stream ---
    if (this.spraying) {
      this.sprayTimer -= delta;
      while (this.sprayTimer <= 0 && this.sprayLeft > 0) {
        this.fireFlameBurst();
        this.sprayLeft--;
        this.sprayTimer += 68;
      }
      if (this.sprayLeft <= 0) this.spraying = false;
    }

    // --- Mortimer plasma barrage ---
    if (this.shotLeft > 0) {
      this.shotTimer -= delta;
      while (this.shotTimer <= 0 && this.shotLeft > 0) {
        const idx = 4 - this.shotLeft;
        const vy = [-70, -25, 20, 65][idx];
        SoundEngine.playPlasmaShot();
        this.fireProjectile('plasma-bolt', this.dir * 205, vy, false, {
          y: this.y - 6,
          bodyW: 10,
          bodyH: 6,
          lifeMs: 2000,
        });
        Fx.of(this.scene).glow(this.x + this.dir * 20, this.y - 6, 14, 0x2ce0ff, 130);
        this.shotLeft--;
        this.shotTimer += 85;
      }
    }

    this.stateTimer -= delta;
    if (this.stateTimer <= 0) {
      this.spraying = false;
      this.shotLeft = 0;
      this.aiState = 'idle';
      body.setVelocityX(0);
      this.attackCooldown = this.attackCooldownAfter;
      this.dir = playerX < this.x ? -1 : 1;
      this.setFlipX(this.dir > 0);
      this.play(MiniBoss.tex(this.scene, this.variant, 'walk'), true);
    }
  }

  /** Bog Mother / Mortimer heavy landing: shake, ring, gore, explosion and toxic waves both ways. */
  private onWorld2Landing(): void {
    const scene = this.scene;
    const fx = Fx.of(scene);
    const x = this.x;
    const y = this.y;
    const isSlime = this.variant === 7;
    InputManager.rumble(220, 0.8, 0.5);
    scene.cameras.main.shake(260, 0.016);
    SoundEngine.playBigImpact();
    fx.shockRing(x, y + 12, 78, isSlime ? 0xa8ff3e : 0x9ff6ff, 420);
    fx.explosion(x, y + 8, isSlime ? 0.7 : 0.8, isSlime ? 'toxic' : 'plasma');
    fx.gore(x, y + 8, 1, isSlime ? 'slime' : 'oil', 1.4);
    fx.gore(x, y + 8, -1, isSlime ? 'slime' : 'oil', 1.4);
    const wy = y + 14;
    this.fireProjectile('toxic-wave', -140, 0, false, { x: x - 16, y: wy, bodyW: 14, bodyH: 10, lifeMs: 1700 });
    this.fireProjectile('toxic-wave', 140, 0, false, { x: x + 16, y: wy, bodyW: 14, bodyH: 10, lifeMs: 1700 });
  }

  /** Where Dr. Spritz reappears: flanking Dave, inside the arena and world bounds. */
  private blinkTargetX(playerX: number): number {
    const lo = this.homeX - 158;
    const hi = this.homeX + 158;
    const a = playerX - 96;
    const b = playerX + 96;
    const aOk = a >= lo && a <= hi;
    const bOk = b >= lo && b <= hi;
    let nx: number;
    if (aOk && bOk) nx = Math.abs(a - this.x) >= Math.abs(b - this.x) ? a : b;
    else if (aOk) nx = a;
    else if (bOk) nx = b;
    else nx = this.x < playerX ? b : a;
    nx = Phaser.Math.Clamp(nx, lo, hi);
    const bounds = this.scene.physics.world.bounds;
    if (bounds && bounds.width > 0) nx = Phaser.Math.Clamp(nx, bounds.left + 26, bounds.right - 26);
    return nx;
  }

  private fireThornFan(): void {
    const dir = this.dir;
    const ox = this.x + dir * 18;
    const oy = this.y - 6;
    const shots: Array<[number, number]> = [
      [120, -215],
      [165, -190],
      [205, -235],
    ];
    for (const [vx, vy] of shots) {
      this.fireProjectile('thorn', dir * vx, vy, true, { x: ox, y: oy, bodyW: 8, bodyH: 6, lifeMs: 2400 });
    }
    Fx.of(this.scene).glow(ox, oy, 14, 0xb5ff4d, 160);
  }

  private fireSyringeFan(): void {
    SoundEngine.playPlasmaShot();
    const dir = this.dir;
    const ox = this.x + dir * 14;
    const oy = this.y - 6;
    const shots: Array<[number, number]> = [
      [195, -58],
      [215, 0],
      [195, 58],
    ];
    for (const [vx, vy] of shots) {
      this.fireProjectile('syringe', dir * vx, vy, false, {
        x: ox,
        y: oy,
        bodyW: 10,
        bodyH: 6,
        lifeMs: 2200,
      });
    }
    Fx.of(this.scene).glow(ox, oy, 14, 0xb86bff, 160);
  }

  private fireFlameBurst(): void {
    const dir = this.dir;
    const vx = dir * (150 + Phaser.Math.Between(0, 45));
    const vy = Phaser.Math.Between(-24, 20);
    const p = this.fireProjectile('flame-burst', vx, vy, false, {
      x: this.x + dir * 18,
      y: this.y - 2 + Phaser.Math.Between(-5, 5),
      bodyW: 10,
      bodyH: 12,
      lifeMs: 440,
      depth: 21,
    });
    SoundEngine.playFlame();
    if (p) {
      p.setScale(0.65);
      this.scene.tweens.add({
        targets: p,
        scale: 1.3,
        alpha: 0,
        duration: 440,
        ease: 'Quad.easeOut',
      });
    }
  }

  private fireProjectile(
    key: ProjectileKey,
    vx: number,
    vy: number,
    gravity: boolean,
    opts: ProjectileOpts = {},
  ): Phaser.Physics.Arcade.Sprite | null {
    if (!this.scene || !this.enemyBullets) return null;
    const dir = opts.dir ?? this.dir;
    const isToxicWave = key === 'toxic-wave';
    const groundWave = key === 'shockwave' || isToxicWave;
    const x = opts.x ?? this.x + dir * (opts.offsetX ?? 18);
    const y = opts.y ?? (groundWave ? this.y + 14 : this.y - 4);
    const fallback = MiniBoss.PROJECTILE_FALLBACK[key];
    const tex = this.scene.textures.exists(key)
      ? key
      : fallback && this.scene.textures.exists(fallback)
        ? fallback
        : null;
    if (!tex) return null;
    const p = this.enemyBullets.create(x, y, tex, 0) as Phaser.Physics.Arcade.Sprite | null;
    if (!p || !p.body) return null;
    p.setDepth(opts.depth ?? 20);
    p.setFlipX(vx < 0);
    if (this.scene.anims.exists(key)) p.play(key);
    else if (tex !== key && this.scene.anims.exists(tex)) p.play(tex);
    const b = p.body as Phaser.Physics.Arcade.Body;
    b.setSize(opts.bodyW ?? (isToxicWave ? 14 : 12), opts.bodyH ?? (isToxicWave ? 10 : 12));
    b.setAllowGravity(gravity);
    if (gravity) b.setGravityY(-420);
    b.setVelocity(vx, vy);
    const life = opts.lifeMs ?? 2400;
    this.scene.time.delayedCall(life, () => {
      if (p.active) p.destroy();
    });
    return p;
  }

  // =====================================================================
  // Damage & death (big WOW for every mini-boss)
  // =====================================================================

  public takeHit(damage: number, hitDir: number): boolean {
    if (this.dead) return false;
    this.activeFight = true;
    this.hp = Math.max(0, this.hp - damage);
    SoundEngine.playHit();

    this.setTintFill(0xff1e38);
    this.scene.time.delayedCall(60, () => {
      if (this.active && !this.dead) this.clearTint();
    });

    const isSlime = this.variant === 7;
    const colors = isSlime ? [0xd4ff6b, 0xa8ff3e, 0x5fd12a, 0x2f7a1a] : [0xff1e38, 0xffbe3b, 0xff1e38, 0xffbe3b];
    for (let i = 0; i < 5; i++) {
      const drop = this.scene.add.rectangle(
        this.x,
        this.y + Phaser.Math.Between(-10, 8),
        3,
        3,
        colors[i % colors.length],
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

    // WOW FX: gore burst from Fx (slime for Bog Mother, blood/oil for the others)
    if (this.scene && this.scene.sys) {
      const fx = Fx.of(this.scene);
      const dir: 1 | -1 = hitDir >= 0 ? 1 : -1;
      const gore: GoreKind = isSlime ? 'slime' : 'blood';
      fx.gore(this.x, this.y - 4, dir, gore, 1);
      if (this.variant === 9 || this.variant === 10) fx.gore(this.x, this.y - 6, dir, 'oil', 0.7);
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
    this.airborne = false;
    this.spraying = false;
    this.clearTint();
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;

    const scene = this.scene;
    const x = this.x;
    const y = this.y;
    const isW2 = this.variant >= 6;
    const gore: GoreKind = this.variant === 7 ? 'slime' : this.variant === 10 ? 'oil' : 'blood';
    const palette: FxPalette =
      this.variant === 8 ? 'fire' : this.variant === 9 || this.variant === 10 ? 'plasma' : 'toxic';
    const fx = Fx.of(scene);

    SoundEngine.playExplosion(true);
    InputManager.rumble(320, 0.85, 0.55);
    scene.cameras.main.shake(isW2 ? 460 : 380, isW2 ? 0.018 : 0.015);

    if (isW2) {
      // --- World 2 mini-boss death: big WOW (explosion + kill bursts + slow-mo + flash + kick) ---
      SoundEngine.playBigImpact();
      fx.explosion(x, y, 1.6, palette);
      fx.killBurst(x, y, 1, gore, true);
      fx.killBurst(x, y, -1, gore, true);
      fx.killBurst(x, y, 1, gore === 'blood' ? 'blood' : gore === 'oil' ? 'oil' : 'slime', true);
      if (this.variant === 7) {
        fx.killBurst(x, y, -1, 'slime', true);
        fx.explosion(x - 18, y + 4, 0.9, 'toxic');
        fx.explosion(x + 18, y - 6, 0.9, 'toxic');
      }
      if (this.variant === 9) fx.killBurst(x, y, -1, 'oil', false);
      fx.flash(palette === 'fire' ? 0xffbe3b : palette === 'plasma' ? 0x9ff6ff : 0xa8ff3e, 0.45, 150);
      fx.slowMo(0.35, 500);
      fx.cameraKick(0.1, 220);
      scene.time.delayedCall(170, () => {
        if (!this.scene) return;
        fx.explosion(x - 16, y - 6, 0.8, palette);
      });
      scene.time.delayedCall(340, () => {
        if (!this.scene) return;
        fx.explosion(x + 16, y + 4, 0.85, palette);
        fx.shockRing(x, y, 96, palette === 'fire' ? 0xffbe3b : palette === 'plasma' ? 0x9ff6ff : 0xa8ff3e, 520);
      });
    } else {
      fx.killBurst(x, y, this.dir, 'blood', true);
      fx.explosion(x, y, 1.2, 'fire');
    }

    // Big gore + explosion burst sprites!
    for (let i = 0; i < (isW2 ? 4 : 3); i++) {
      scene.time.delayedCall(i * 140, () => {
        if (!this.scene) return;
        const ex = this.scene.add.sprite(
          x + ((i % 3) - 1) * 16 + (i === 3 ? 12 : 0),
          y + Phaser.Math.Between(-12, 8),
          'explosion',
          0,
        );
        ex.setScale(i === 3 ? 1.6 : 1.3);
        ex.setDepth(32);
        ex.play('explosion');
        ex.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ex.destroy());
      });
    }

    // Persistent gore pool (green slime for Bog Mother) + flying skulls!
    const decal = scene.add.image(x, y + 20, 'blood-decal').setDepth(9).setScale(2);
    if (this.variant === 7) decal.setTint(0x7cff3e);
    for (let k = 0; k < 2; k++) {
      const sk = scene.add.image(x, y - 10, 'gib-skull').setDepth(26);
      scene.tweens.add({
        targets: sk,
        x: x + (k === 0 ? -42 : 42),
        y: y + 18,
        angle: k === 0 ? -540 : 540,
        duration: 600,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          if (!sk.scene) return;
          sk.scene.tweens.add({ targets: sk, alpha: 0, delay: 1400, duration: 400, onComplete: () => sk.destroy() });
        },
      });
    }
    for (let b = 0; b < 4; b++) {
      const bone = scene.add.image(x, y - 4, 'gib-bone').setDepth(25);
      scene.tweens.add({
        targets: bone,
        x: x + Phaser.Math.Between(-52, 52),
        y: y + 18,
        angle: Phaser.Math.Between(-540, 540),
        duration: 520 + b * 60,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          if (!bone.scene) return;
          bone.scene.tweens.add({ targets: bone, alpha: 0, delay: 1100, duration: 400, onComplete: () => bone.destroy() });
        },
      });
    }

    scene.tweens.add({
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
