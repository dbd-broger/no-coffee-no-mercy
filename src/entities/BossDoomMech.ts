import Phaser from 'phaser';
import { SoundEngine } from '../audio/SoundEngine';
import { SaveManager } from '../systems/SaveManager';
import { InputManager } from '../systems/InputManager';
import { Fx, FX_TEX } from '../fx/Fx';

type MechState =
  | 'waiting'
  | 'idle'
  | 'charge_windup'
  | 'charge'
  | 'mortar'
  | 'sawblades'
  | 'hover_rise'
  | 'hover_bomb'
  | 'laser_aim'
  | 'laser_fire'
  | 'hover_land'
  | 'stomp'
  | 'phase_transition'
  | 'defeated';

export class BossDoomMech extends Phaser.Physics.Arcade.Sprite {
  public readonly uid = 999999;
  public readonly maxHp = 135;
  public hp = 135;
  public phase: 1 | 2 | 3 = 1;
  public state: MechState = 'waiting';
  public dead = false;

  private stateTimer = 0;
  private facing: -1 | 1 = -1;
  private arenaLeftPx: number;
  private arenaRightPx: number;
  private floorY: number;
  private enemyBullets: Phaser.Physics.Arcade.Group;
  private onSummonMinion: (x: number, y: number, kind: 'shambler' | 'spitter') => void;
  private onDefeated: () => void;
  private onLaserHitCheck: (beamY: number, beamHalfH: number) => void;

  private attackCounter = 0;
  private warnIcon: Phaser.GameObjects.Text | null = null;
  private laserBeam: Phaser.GameObjects.Rectangle | null = null;
  private laserCore: Phaser.GameObjects.Rectangle | null = null;
  private laserTargetY = 192;
  private hoverTargetX = 240;
  private bombCooldown = 0;
  private trailTimer = 0;
  private laserGlow: Phaser.GameObjects.Image | null = null;
  private dmgFxTimer = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaLeftPx: number,
    arenaRightPx: number,
    enemyBullets: Phaser.Physics.Arcade.Group,
    onSummonMinion: (x: number, y: number, kind: 'shambler' | 'spitter') => void,
    onLaserHitCheck: (beamY: number, beamHalfH: number) => void,
    onDefeated: () => void,
  ) {
    super(scene, x, y, 'mech-idle', 0);
    this.arenaLeftPx = arenaLeftPx;
    this.arenaRightPx = arenaRightPx;
    this.floorY = y;
    this.enemyBullets = enemyBullets;
    this.onSummonMinion = onSummonMinion;
    this.onLaserHitCheck = onLaserHitCheck;
    this.onDefeated = onDefeated;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(68, 56);
    body.setOffset(14, 14);
    body.setCollideWorldBounds(true);

    this.setDepth(18);
    this.play('mech-idle');
  }

  public startFight(): void {
    this.dead = false;
    this.phase = 1;
    this.hp = this.maxHp;
    this.state = 'idle';
    this.stateTimer = 700;
    this.attackCounter = 0;
    this.clearLaser();
    this.clearWarn();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(true);
    body.setVelocity(0, 0);
  }

  public takeHit(damage: number): void {
    if (this.dead || this.state === 'waiting' || this.state === 'phase_transition') return;

    this.hp = Math.max(0, this.hp - damage);
    SoundEngine.playHit();

    this.setTintFill(0xffffff);
    this.scene?.time.delayedCall(60, () => {
      if (this.active && !this.dead) this.clearTint();
    });

    // Metal armor sparks + crimson coolant droplets
    for (let i = 0; i < 4; i++) {
      const sp = this.scene.add.rectangle(
        this.x + Phaser.Math.Between(-28, 28),
        this.y + Phaser.Math.Between(-20, 16),
        3,
        3,
        i % 2 === 0 ? 0xffbe3b : 0xff1e38,
      );
      sp.setDepth(26);
      this.scene.tweens.add({
        targets: sp,
        x: sp.x + Phaser.Math.Between(-20, 20),
        y: sp.y - Phaser.Math.Between(6, 18),
        alpha: 0,
        duration: 210,
        onComplete: () => sp.destroy(),
      });
    }
    if (this.scene) {
      const fx = Fx.of(this.scene);
      fx.sparkle(this.x + Phaser.Math.Between(-12, 12), this.y - 6, this.phase === 3 ? 0xff1e38 : 0xffbe3b, 5);
      if (this.phase === 3) {
        fx.smokePuff(this.x + Phaser.Math.Between(-18, 18), this.y - 12, 0x3a3440, 2, 0.9);
      }
    }

    // Phase Transitions: 66% -> Phase 2 (Jet Hover & Death Laser), 33% -> Phase 3 (Skull Core Overdrive!)
    if (this.phase === 1 && this.hp <= this.maxHp * 0.66 && this.hp > 0) {
      this.enterPhase(2);
      return;
    }
    if (this.phase === 2 && this.hp <= this.maxHp * 0.33 && this.hp > 0) {
      this.enterPhase(3);
      return;
    }
    if (this.hp <= 0) {
      this.triggerDefeat();
    }
  }

  private enterPhase(nextPhase: 2 | 3): void {
    this.phase = nextPhase;
    this.state = 'phase_transition';
    this.stateTimer = 1350;
    this.clearLaser();
    this.clearWarn();

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAllowGravity(true);

    SoundEngine.playBossRev();
    SoundEngine.playExplosion(true);
    InputManager.rumble(320, 0.9, 0.6);
    this.scene.cameras.main.shake(480, 0.016);

    const t = SaveManager.t();
    const bannerTxt = nextPhase === 2 ? t.bossPhase2 : t.bossPhase3;
    const banner = this.scene.add
      .text(this.x, this.y - 46, bannerTxt, {
        fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: nextPhase === 3 ? '#ff1e38' : '#ffbe3b',
        stroke: '#0d0914',
        strokeThickness: 8,
      })
      .setResolution(2)
      .setScale(0.5)
      .setOrigin(0.5)
      .setDepth(40);

    this.scene.tweens.add({
      targets: banner,
      y: banner.y - 28,
      alpha: 0,
      duration: 1500,
      onComplete: () => banner.destroy(),
    });

    // Blow off armor plates in an explosion ring!
    const fx = this.scene ? Fx.of(this.scene) : null;
    for (let i = 0; i < 3; i++) {
      const ex = this.scene.add.sprite(
        this.x + (i - 1) * 24,
        this.y + Phaser.Math.Between(-14, 10),
        'explosion',
        0,
      );
      ex.setDepth(34);
      ex.play('explosion');
      ex.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ex.destroy());
      if (fx) {
        fx.explosion(this.x + (i - 1) * 26, this.y + Phaser.Math.Between(-12, 8), 0.95, nextPhase === 3 ? 'fire' : 'plasma');
      }
    }
    if (fx) {
      fx.slowMo(0.4, 360);
      fx.cameraKick(0.05, 240);
      fx.flash(nextPhase === 3 ? 0xff1e38 : 0xffbe3b, 0.22, 200);
    }

    this.play(nextPhase === 3 ? 'mech-core' : 'mech-hover', true);

    // Summon zombie reinforcements!
    const midX = (this.arenaLeftPx + this.arenaRightPx) / 2;
    const spawnX = this.x > midX ? this.arenaLeftPx + 42 : this.arenaRightPx - 42;
    this.onSummonMinion(spawnX, this.floorY - 12, nextPhase === 3 ? 'spitter' : 'shambler');
  }

  private triggerDefeat(): void {
    this.dead = true;
    this.state = 'defeated';
    this.clearLaser();
    this.clearWarn();

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAllowGravity(true);
    body.enable = false;

    this.play('mech-defeat', true);
    this.scene.cameras.main.shake(900, 0.02);
    InputManager.rumble(500, 1, 0.8);
    if (this.scene) {
      const fx = Fx.of(this.scene);
      fx.flash(0xffffff, 0.4, 200);
      fx.shockRing(this.x, this.y, 90, 0xffbe3b, 600);
    }
    const fxOut = this.scene ? Fx.of(this.scene) : null;

    // Massive 9-stage chain detonation with flying steel, skulls & fire!
    for (let i = 0; i < 9; i++) {
      this.scene.time.delayedCall(i * 200, () => {
        if (!this.scene || !this.active || !fxOut) return;
        SoundEngine.playExplosion(i === 8 || i % 3 === 0);
        const ox = Phaser.Math.Between(-42, 42);
        const oy = Phaser.Math.Between(-28, 22);
        const ex = this.scene.add.sprite(
          this.x + ox,
          this.y + oy,
          'explosion',
          0,
        );
        ex.setScale(i === 8 ? 2.2 : 1.3);
        ex.setDepth(35);
        ex.play('explosion');
        ex.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ex.destroy());
        fxOut.explosion(
          this.x + ox,
          this.y + oy,
          i === 8 ? 2.2 : 1.15 + (i % 3) * 0.2,
          i % 3 === 0 ? 'plasma' : 'fire',
        );
        if (i === 8) fxOut.shockRing(this.x, this.y, 120, 0xffffff, 700);

        const colors = [0xff1e38, 0xffbe3b, 0xf7631b, 0xf2e8d5, 0x93a6b8];
        for (let k = 0; k < 10; k++) {
          const p = this.scene.add.rectangle(
            this.x,
            this.y,
            Phaser.Math.Between(3, 5),
            Phaser.Math.Between(3, 5),
            colors[k % colors.length],
          );
          p.setDepth(36);
          this.scene.tweens.add({
            targets: p,
            x: this.x + Phaser.Math.Between(-80, 80),
            y: this.y + Phaser.Math.Between(-75, 25),
            angle: Phaser.Math.Between(-360, 360),
            alpha: 0,
            duration: 680,
            onComplete: () => p.destroy(),
          });
        }
      });
    }

    this.scene.time.delayedCall(1950, () => {
      if (this.scene) this.onDefeated();
    });
  }

  private showWarn(label: string): void {
    this.clearWarn();
    if (!this.scene) return;
    this.warnIcon = this.scene.add
      .text(this.x, this.y - 46, label, {
        fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ff1e38',
        stroke: '#0d0914',
        strokeThickness: 7,
      })
      .setResolution(2)
      .setScale(0.5)
      .setOrigin(0.5)
      .setDepth(35);
  }

  private clearWarn(): void {
    if (this.warnIcon) {
      this.warnIcon.destroy();
      this.warnIcon = null;
    }
  }

  private clearLaser(): void {
    if (this.laserBeam) {
      this.laserBeam.destroy();
      this.laserBeam = null;
    }
    if (this.laserCore) {
      this.laserCore.destroy();
      this.laserCore = null;
    }
    if (this.laserGlow) {
      this.laserGlow.destroy();
      this.laserGlow = null;
    }
  }

  public destroy(fromScene?: boolean): void {
    this.clearLaser();
    this.clearWarn();
    super.destroy(fromScene);
  }

  public updateBoss(delta: number, playerX: number, playerY: number): void {
    if (this.dead || !this.active || this.state === 'waiting') return;

    const body = this.body as Phaser.Physics.Arcade.Body;
    this.stateTimer -= delta;

    if (this.warnIcon) {
      this.warnIcon.setPosition(this.x, this.y - 46);
    }

    // Phase 3 Overdrive: damaged mech constantly trails sparks and smoke!
    if (this.phase === 3 && this.scene) {
      this.dmgFxTimer -= delta;
      if (this.dmgFxTimer <= 0) {
        this.dmgFxTimer = Phaser.Math.Between(120, 230);
        const fx = Fx.of(this.scene);
        if (Math.random() < 0.55) {
          fx.smokePuff(this.x + Phaser.Math.Between(-28, 28), this.y + Phaser.Math.Between(-22, 12), 0x3a3440, 1, 0.8);
        } else {
          fx.sparkle(
            this.x + Phaser.Math.Between(-30, 30),
            this.y + Phaser.Math.Between(-20, 14),
            Math.random() < 0.5 ? 0xffbe3b : 0xff1e38,
            3,
          );
        }
      }
    }

    if (this.state === 'phase_transition') {
      if (this.stateTimer <= 0) {
        if (this.phase === 2) {
          this.startHoverSequence();
        } else {
          this.startStomp();
        }
      }
      return;
    }

    if (this.state === 'idle') {
      body.setAllowGravity(true);
      body.setVelocityX(0);
      this.facing = playerX < this.x ? -1 : 1;
      this.setFlipX(this.facing > 0);
      this.play(this.phase === 3 ? 'mech-core' : 'mech-idle', true);

      if (this.stateTimer <= 0) {
        this.pickNextAttack(playerX);
      }
    } else if (this.state === 'charge_windup') {
      body.setVelocityX(0);
      if (this.stateTimer <= 0) {
        this.clearWarn();
        this.state = 'charge';
        this.stateTimer = this.phase === 3 ? 1650 : 1850;
        const speed = this.phase === 3 ? 195 : 155;
        body.setVelocityX(this.facing * speed);
        this.play(this.phase === 3 ? 'mech-core' : 'mech-charge', true);
      }
    } else if (this.state === 'charge') {
      this.trailTimer += delta;
      if (Math.random() < 0.65) {
        const sp = this.scene.add.rectangle(
          this.x - this.facing * 32,
          this.y + 26,
          3,
          3,
          this.phase === 3 ? 0xff1e38 : 0xffbe3b,
        );
        sp.setDepth(17);
        this.scene.tweens.add({
          targets: sp,
          x: sp.x - this.facing * 18,
          y: sp.y - Phaser.Math.Between(6, 16),
          alpha: 0,
          duration: 210,
          onComplete: () => sp.destroy(),
        });
      }

      if (this.phase === 3 && this.trailTimer >= 270) {
        this.trailTimer = 0;
        const flame = this.enemyBullets.create(
          this.x - this.facing * 34,
          this.y + 22,
          'shockwave',
          0,
        ) as Phaser.Physics.Arcade.Sprite;
        if (flame) {
          flame.setScale(0.8);
          flame.setDepth(17);
          flame.play('shockwave');
          const fb = flame.body as Phaser.Physics.Arcade.Body;
          fb.setAllowGravity(false);
          fb.setVelocity(0, 0);
          this.scene.time.delayedCall(950, () => {
            if (flame.active) flame.destroy();
          });
        }
      }

      const hitLeft = this.facing < 0 && this.x <= this.arenaLeftPx + 54;
      const hitRight = this.facing > 0 && this.x >= this.arenaRightPx - 54;
      if (hitLeft || hitRight || this.stateTimer <= 0) {
        body.setVelocityX(0);
        this.scene.cameras.main.shake(140, 0.008);
        this.state = 'idle';
        this.stateTimer = this.phase === 3 ? 520 : 760;
      }
    } else if (this.state === 'mortar' || this.state === 'sawblades') {
      body.setVelocityX(0);
      if (this.stateTimer <= 0) {
        this.clearWarn();
        this.state = 'idle';
        this.stateTimer = this.phase === 3 ? 560 : 800;
      }
    } else if (this.state === 'stomp') {
      if (body.blocked.down && this.stateTimer < 460) {
        this.spawnTwinShockwaves();
        this.state = 'idle';
        this.stateTimer = 640;
      } else if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 600;
      }
    } else if (this.state === 'hover_rise') {
      // Phase 2 & 3: Jet boosters lift the Doom-Mech into the sky!
      body.setAllowGravity(false);
      body.setVelocity(0, -110);
      this.play('mech-hover', true);
      if (this.y <= 78 || this.stateTimer <= 0) {
        body.setVelocity(0, 0);
        this.y = 78;
        this.state = 'hover_bomb';
        this.stateTimer = 2600;
        this.bombCooldown = 250;
        this.hoverTargetX =
          this.x > (this.arenaLeftPx + this.arenaRightPx) / 2
            ? this.arenaLeftPx + 66
            : this.arenaRightPx - 66;
      }
    } else if (this.state === 'hover_bomb') {
      body.setAllowGravity(false);
      const dx = this.hoverTargetX - this.x;
      const speed = this.phase === 3 ? 115 : 88;
      body.setVelocity(Math.sign(dx) * speed, Math.sin(this.stateTimer * 0.008) * 20);
      this.facing = playerX < this.x ? -1 : 1;
      this.setFlipX(this.facing > 0);
      this.play('mech-hover', true);

      // Drop Napalm Coffee Bombs onto the helipad!
      this.bombCooldown -= delta;
      if (this.bombCooldown <= 0) {
        this.bombCooldown = this.phase === 3 ? 420 : 540;
        this.dropNapalmBomb();
      }

      if (Math.abs(dx) < 16 || this.stateTimer <= 0) {
        body.setVelocity(0, 0);
        this.startDeathLaserAim(playerY);
      }
    } else if (this.state === 'laser_aim') {
      body.setAllowGravity(false);
      body.setVelocity(0, 0);
      this.facing = playerX < this.x ? -1 : 1;
      this.setFlipX(this.facing > 0);
      this.play('mech-laser', true);

      // Telegraph thin blinking crimson targeting sightline!
      if (this.laserBeam) {
        this.laserBeam.setAlpha(Math.floor(this.stateTimer / 55) % 2 === 0 ? 0.75 : 0.25);
      }
      if (this.laserGlow) {
        const charge = 1 - Math.max(0, this.stateTimer) / 760;
        this.laserGlow.setPosition(this.x, this.laserTargetY);
        this.laserGlow.setScale(0.35 + charge * 0.85);
        this.laserGlow.setAlpha(0.35 + 0.35 * Math.abs(Math.sin(this.stateTimer * 0.022)) + charge * 0.2);
      }

      if (this.stateTimer <= 0) {
        this.fireDeathLaser();
      }
    } else if (this.state === 'laser_fire') {
      body.setAllowGravity(false);
      body.setVelocity(0, 0);
      this.play('mech-laser', true);

      // Scorching beam pulse + damage check!
      if (this.laserBeam && this.laserCore) {
        const pulse = 1 + Math.sin(this.stateTimer * 0.04) * 0.2;
        this.laserBeam.setScale(1, pulse);
        this.onLaserHitCheck(this.laserTargetY, 10);
      }
      if (this.laserGlow) {
        const pulse = 1 + Math.sin(this.stateTimer * 0.04) * 0.2;
        this.laserGlow.setPosition(this.x, this.laserTargetY);
        this.laserGlow.setScale(1.5 * pulse);
        this.laserGlow.setAlpha(0.75 + 0.2 * Math.sin(this.stateTimer * 0.05));
      }

      if (this.stateTimer <= 0) {
        this.clearLaser();
        this.clearWarn();
        this.state = 'hover_land';
        this.stateTimer = 900;
      }
    } else if (this.state === 'hover_land') {
      body.setAllowGravity(true);
      body.setVelocityX(0);
      this.play(this.phase === 3 ? 'mech-core' : 'mech-idle', true);
      if (body.blocked.down || this.stateTimer <= 0) {
        this.spawnTwinShockwaves();
        this.state = 'idle';
        this.stateTimer = this.phase === 3 ? 520 : 780;
      }
    }
  }

  private pickNextAttack(playerX: number): void {
    this.facing = playerX < this.x ? -1 : 1;
    this.setFlipX(this.facing > 0);
    this.attackCounter++;
    const t = SaveManager.t();

    if (this.phase === 1) {
      const cycle = this.attackCounter % 3;
      if (cycle === 1) {
        this.startChainsawCharge();
      } else if (cycle === 2) {
        this.startGnomeMortar(playerX);
      } else {
        this.startSawbladeBoomerangs();
      }
    } else if (this.phase === 2) {
      const cycle = this.attackCounter % 3;
      if (cycle === 1) {
        this.startHoverSequence();
      } else if (cycle === 2) {
        this.startChainsawCharge();
      } else {
        this.startSawbladeBoomerangs();
      }
    } else {
      // Phase 3 Overdrive — rotates ALL creative attacks relentlessly!
      const cycle = this.attackCounter % 4;
      if (cycle === 1) this.startStomp();
      else if (cycle === 2) this.startHoverSequence();
      else if (cycle === 3) this.startSawbladeBoomerangs();
      else {
        this.showWarn(t.warnCharge);
        this.startChainsawCharge();
      }
    }
  }

  private startChainsawCharge(): void {
    this.state = 'charge_windup';
    this.stateTimer = this.phase === 3 ? 540 : 700;
    this.play(this.phase === 3 ? 'mech-core' : 'mech-charge', true);
    SoundEngine.playBossRev();
    this.showWarn(SaveManager.t().warnCharge);
  }

  private startGnomeMortar(playerX: number): void {
    this.state = 'mortar';
    this.stateTimer = 1150;
    this.showWarn(SaveManager.t().warnMortar);
    SoundEngine.playBossThrow();

    // Target 3 spots across the helipad (including near Dave!) with blinking red floor crosshairs!
    const targets = [
      Phaser.Math.Clamp(playerX, this.arenaLeftPx + 36, this.arenaRightPx - 36),
      Phaser.Math.Clamp(playerX - 95, this.arenaLeftPx + 36, this.arenaRightPx - 36),
      Phaser.Math.Clamp(playerX + 95, this.arenaLeftPx + 36, this.arenaRightPx - 36),
    ];

    targets.forEach((tx, idx) => {
      const marker = this.scene.add
        .rectangle(tx, 221, 24, 5, 0xff1e38, 0.85)
        .setDepth(15);
      this.scene.tweens.add({
        targets: marker,
        alpha: 0.15,
        duration: 130,
        yoyo: true,
        repeat: 4,
      });

      this.scene.time.delayedCall(580 + idx * 140, () => {
        marker.destroy();
        if (this.dead || !this.active || !this.scene) return;
        SoundEngine.playBossThrow();
        const gnome = this.enemyBullets.create(tx, -12, 'lawn-gnome', 0) as Phaser.Physics.Arcade.Sprite;
        if (!gnome) return;
        gnome.setDepth(20);
        gnome.play('lawn-gnome');
        const b = gnome.body as Phaser.Physics.Arcade.Body;
        b.setSize(12, 12);
        b.setAllowGravity(true);
        b.setGravityY(-480);
        b.setVelocity(0, 155);
        this.scene.time.delayedCall(2600, () => {
          if (gnome.active) gnome.destroy();
        });
      });
    });
  }

  private startSawbladeBoomerangs(): void {
    this.state = 'sawblades';
    this.stateTimer = 950;
    this.showWarn(SaveManager.t().warnSaw);

    const count = this.phase === 3 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * 260, () => {
        if (this.dead || !this.active || !this.scene) return;
        SoundEngine.playBossRev();
        const saw = this.enemyBullets.create(
          this.x + this.facing * 32,
          this.y + (i === 0 ? 12 : -18),
          'sawblade',
          0,
        ) as Phaser.Physics.Arcade.Sprite;
        if (!saw) return;
        saw.setDepth(21);
        saw.play('sawblade');
        const b = saw.body as Phaser.Physics.Arcade.Body;
        b.setSize(14, 14);
        b.setAllowGravity(false);
        const dir = this.facing;
        b.setVelocity(dir * 190, 0);

        // Boomerang curves back after 750ms!
        this.scene.time.delayedCall(750, () => {
          if (saw.active && saw.body) {
            (saw.body as Phaser.Physics.Arcade.Body).setVelocity(-dir * 175, 0);
          }
        });
        this.scene.time.delayedCall(2100, () => {
          if (saw.active) saw.destroy();
        });
      });
    }
  }

  private startHoverSequence(): void {
    this.state = 'hover_rise';
    this.stateTimer = 1100;
    SoundEngine.playBossRev();
    this.play('mech-hover', true);
  }

  private dropNapalmBomb(): void {
    if (!this.scene) return;
    SoundEngine.playBossThrow();
    const bomb = this.enemyBullets.create(this.x, this.y + 24, 'napalm', 0) as Phaser.Physics.Arcade.Sprite;
    if (!bomb) return;
    bomb.setDepth(20);
    bomb.play('napalm');
    const b = bomb.body as Phaser.Physics.Arcade.Body;
    b.setSize(10, 12);
    b.setAllowGravity(true);
    b.setGravityY(-480);
    b.setVelocity(Phaser.Math.Between(-20, 20), 95);
    this.scene.time.delayedCall(2500, () => {
      if (bomb.active) bomb.destroy();
    });
  }

  private startDeathLaserAim(playerY: number): void {
    this.state = 'laser_aim';
    this.stateTimer = 760;
    this.showWarn(SaveManager.t().warnLaser);
    SoundEngine.playBossRev();

    // Aim horizontal scorching beam across either upper catwalk or ground lane!
    this.laserTargetY = playerY < 160 ? 136 : 202;
    this.y = this.laserTargetY - 4;
    this.clearLaser();

    const midX = (this.arenaLeftPx + this.arenaRightPx) / 2;
    const width = this.arenaRightPx - this.arenaLeftPx;
    this.laserBeam = this.scene.add
      .rectangle(midX, this.laserTargetY, width, 4, 0xff1e38, 0.65)
      .setDepth(24);
    this.laserGlow = this.scene.add
      .image(this.x, this.laserTargetY, FX_TEX.glow)
      .setDepth(26)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xff1e38)
      .setScale(0.35)
      .setAlpha(0.45);
    if (this.scene) Fx.of(this.scene).sparkle(this.x, this.laserTargetY, 0xff1e38, 6);
  }

  private fireDeathLaser(): void {
    this.state = 'laser_fire';
    this.stateTimer = 850;
    this.clearLaser();

    SoundEngine.playBossLaser();
    InputManager.rumble(260, 0.75, 0.5);
    this.scene.cameras.main.shake(300, 0.012);
    const fx = Fx.of(this.scene);
    fx.flash(0xff1e38, 0.22, 180);
    fx.cameraKick(0.05, 220);
    fx.shockRing(this.x, this.laserTargetY, 70, 0xff1e38, 420);

    const midX = (this.arenaLeftPx + this.arenaRightPx) / 2;
    const width = this.arenaRightPx - this.arenaLeftPx;
    this.laserBeam = this.scene.add
      .rectangle(midX, this.laserTargetY, width, 20, 0xff1e38, 0.88)
      .setDepth(24);
    this.laserCore = this.scene.add
      .rectangle(midX, this.laserTargetY, width, 8, 0xfff7e8, 0.96)
      .setDepth(25);
    this.laserGlow = this.scene.add
      .image(this.x, this.laserTargetY, FX_TEX.glow)
      .setDepth(26)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xff5a6e)
      .setScale(1.5)
      .setAlpha(0.85);
  }

  private startStomp(): void {
    this.state = 'stomp';
    this.stateTimer = 880;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.setVelocity(0, -240);
    this.showWarn(SaveManager.t().warnJump);
    SoundEngine.playJump();
    this.scene.time.delayedCall(380, () => this.clearWarn());
  }

  private spawnTwinShockwaves(): void {
    if (!this.scene) return;
    SoundEngine.playShockwave();
    InputManager.rumble(180, 0.65, 0.4);
    this.scene.cameras.main.shake(220, 0.013);
    const fx = Fx.of(this.scene);
    fx.shockRing(this.x, 218, 74, 0xffbe3b, 480);
    fx.shockRing(this.x, 218, 46, 0xffffff, 320);
    fx.landDust(this.x, 222, 1.5);
    fx.sparkle(this.x, 214, 0xffbe3b, 8);
    fx.cameraKick(0.045, 190);
    [-1, 1].forEach((dir) => {
      const wave = this.enemyBullets.create(
        this.x + dir * 28,
        216,
        'shockwave',
        0,
      ) as Phaser.Physics.Arcade.Sprite;
      if (!wave) return;
      wave.setDepth(20);
      wave.setFlipX(dir < 0);
      wave.play('shockwave');
      const b = wave.body as Phaser.Physics.Arcade.Body;
      b.setSize(14, 10);
      b.setAllowGravity(false);
      b.setVelocityX(dir * 145);
      this.scene.time.delayedCall(2500, () => {
        if (wave.active) wave.destroy();
      });
    });
  }
}
