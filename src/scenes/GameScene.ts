import Phaser from 'phaser';
import { getLevel, getLevelName, LevelConfig, PickupKind } from '../data/levels';
import { Player, PlayerBullet } from '../entities/Player';
import { Zombie } from '../entities/Zombie';
import { MiniBoss } from '../entities/MiniBoss';
import { BossDoomMech } from '../entities/BossDoomMech';
import { InputManager } from '../systems/InputManager';
import { SaveManager } from '../systems/SaveManager';
import { SoundEngine } from '../audio/SoundEngine';
import { HudSnapshot } from './HudScene';

interface PickupSprite extends Phaser.Physics.Arcade.Sprite {
  pickupKind: PickupKind;
  collected?: boolean;
}

interface BarrelSprite extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  detonated: boolean;
}

interface CheckpointObj {
  id: number;
  x: number;
  y: number;
  label: string;
  activated: boolean;
  sprite: Phaser.GameObjects.Sprite;
}

export class GameScene extends Phaser.Scene {
  private levelCfg!: LevelConfig;
  private checkpointIdx = 0;

  private player!: Player;
  private zombies!: Phaser.Physics.Arcade.Group;
  private barrels!: Phaser.Physics.Arcade.StaticGroup;
  private playerBullets!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private oneways!: Phaser.Physics.Arcade.StaticGroup;
  private hazards!: Phaser.Physics.Arcade.StaticGroup;
  private exitPortal: Phaser.GameObjects.Sprite | null = null;

  private miniBoss: MiniBoss | null = null;
  private miniBossAlerted = false;

  private boss: BossDoomMech | null = null;
  private bossActive = false;
  private levelCleared = false;
  private bossBarrelTimer = 0;
  private bossSupplyTimer = 0;
  private lightningTimer = 3000;
  private lightningFlash: Phaser.GameObjects.Rectangle | null = null;

  private checkpoints: CheckpointObj[] = [];
  private respawnPos = { x: 64, y: 204 };
  private triggeredQuips = new Set<number>();

  private bgFar!: Phaser.GameObjects.TileSprite;
  private bgMid!: Phaser.GameObjects.TileSprite;

  private startTimeMs = 0;
  private deaths = 0;
  private splats = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private readonly comboMaxMs = 3400;
  private hitstopTimer = 0;

  constructor() {
    super('GameScene');
  }

  init(data: { level?: number; chapter?: number; checkpoint?: number }): void {
    const lvlId = data.level ?? data.chapter ?? 1;
    this.levelCfg = getLevel(lvlId);
    this.checkpointIdx = data.checkpoint ?? 0;
    this.miniBoss = null;
    this.miniBossAlerted = false;
    this.boss = null;
    this.exitPortal = null;
    this.bossActive = false;
    this.levelCleared = false;
    this.bossBarrelTimer = 0;
    this.bossSupplyTimer = 0;
    this.lightningTimer = 3500;
    this.lightningFlash = null;
    this.checkpoints = [];
    this.triggeredQuips.clear();
    this.deaths = 0;
    this.splats = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.hitstopTimer = 0;
  }

  // Safe deferred destruction so Arcade Physics NEVER touches a null body mid-overlap step!
  private safeRemove(obj: Phaser.Physics.Arcade.Sprite): void {
    if (!obj || !obj.active) return;
    obj.setActive(false);
    obj.setVisible(false);
    if (obj.body) {
      (obj.body as Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody).enable = false;
    }
    this.time.delayedCall(0, () => {
      if (obj && obj.scene) obj.destroy();
    });
  }

  create(): void {
    const map = this.levelCfg;
    const T = map.tileSize;
    const worldW = map.widthTiles * T;
    const worldH = map.heightTiles * T;
    const lang = SaveManager.getLang();
    const t = SaveManager.t();

    this.startTimeMs = performance.now();
    this.physics.world.setBounds(0, 0, worldW, worldH + 40);
    InputManager.bindScene(this);

    if (this.scene.isActive('HudScene')) {
      this.scene.stop('HudScene');
    }
    this.scene.launch('HudScene');
    this.scene.bringToTop('HudScene');

    this.cameras.main.setZoom(2);
    this.add.image(480, 270, map.skyKey).setScrollFactor(0).setDepth(0);
    this.bgFar = this.add.tileSprite(480, 270, 480, 270, 'bg-far').setScrollFactor(0).setDepth(1);
    this.bgMid = this.add.tileSprite(480, 270, 480, 270, 'bg-mid').setScrollFactor(0).setDepth(2);

    if (map.lightning) {
      this.lightningFlash = this.add
        .rectangle(480, 270, 480, 270, 0xffd0d8, 0)
        .setScrollFactor(0)
        .setDepth(3);
    }

    this.solids = this.physics.add.staticGroup();
    this.oneways = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.barrels = this.physics.add.staticGroup();

    this.buildLevel();

    this.playerBullets = this.physics.add.group({ allowGravity: false });
    this.enemyBullets = this.physics.add.group();
    this.zombies = this.physics.add.group();
    this.pickups = this.physics.add.group({ allowGravity: false });

    this.respawnPos = {
      x: map.playerStart.x * T,
      y: map.playerStart.y * T,
    };

    map.checkpoints.forEach((cp) => {
      const cx = cp.x * T;
      const cy = cp.y * T - 18;
      const sprite = this.add.sprite(cx, cy, 'checkpoint', 0).setDepth(10);
      const alreadyReached = cp.id <= this.checkpointIdx;
      sprite.play(alreadyReached ? 'checkpoint-active' : 'checkpoint-idle');
      if (cp.id === this.checkpointIdx) {
        this.respawnPos = { x: cx, y: cy - 8 };
      }
      this.checkpoints.push({
        id: cp.id,
        x: cx,
        y: cy,
        label: lang === 'de' ? cp.labelDe : cp.labelEn,
        activated: alreadyReached,
        sprite,
      });
    });

    // Exit Portal (Levels 1-5: dimmed & locked until that level's Mini-Boss is shredded!)
    if (!map.isBossLevel && map.exitX != null) {
      const ex = map.exitX * T;
      const ey = 14 * T - 24;
      this.exitPortal = this.add.sprite(ex, ey, 'exit-portal', 0).setDepth(11);
      if (map.miniBoss) {
        this.exitPortal.setAlpha(0.32).setTint(0x554455);
      } else {
        this.exitPortal.play('exit-portal');
      }
    }

    this.player = new Player(
      this,
      this.respawnPos.x,
      this.respawnPos.y,
      this.playerBullets,
    );

    map.enemies.forEach((e) => {
      const yOffset = e.kind === 'brute' ? -4 : 0;
      const z = new Zombie(
        this,
        e.x * T,
        e.y * T + yOffset,
        e.kind,
        e.patrolRadius ?? 48,
        this.enemyBullets,
      );
      this.zombies.add(z);
    });

    map.barrels.forEach((b) => {
      this.spawnBarrel(b.x * T, b.y * T - 12);
    });

    map.pickups.forEach((p) => {
      this.spawnPickup(p.x * T, p.y * T, p.kind);
    });

    // === END-OF-LEVEL MINI-BOSS (Levels 1-5) ===
    if (!map.isBossLevel && map.miniBoss) {
      const mb = map.miniBoss;
      this.miniBoss = new MiniBoss(
        this,
        mb.x * T,
        mb.y * T,
        mb.variant,
        mb.hp,
        this.enemyBullets,
        (sx, sy) => {
          const h = new Zombie(this, sx, sy, 'shambler', 80, this.enemyBullets);
          this.zombies.add(h);
        },
        () => {
          this.splats++;
          if (this.exitPortal) {
            this.exitPortal.clearTint().setAlpha(1).play('exit-portal');
          }
          SoundEngine.playCheckpoint();
          this.events.emit('hud-toast', SaveManager.t().miniBossDefeated, 2800);
        },
      );
      this.physics.add.collider(this.miniBoss, this.solids);
    }

    // === DEDICATED LEVEL 6 FINAL BOSS MECH ===
    if (map.isBossLevel && map.bossSpawn) {
      this.boss = new BossDoomMech(
        this,
        map.bossSpawn.x * T,
        map.bossSpawn.y * T,
        0,
        worldW,
        this.enemyBullets,
        (sx, sy, kind) => {
          const helper = new Zombie(this, sx, sy, kind, 90, this.enemyBullets);
          this.zombies.add(helper);
        },
        (beamY, halfH) => {
          if (Math.abs(this.player.y - beamY) <= halfH + 10) {
            this.damagePlayer(1, this.boss?.x ?? this.player.x);
          }
        },
        () => this.onBossDefeated(),
      );
      this.physics.add.collider(this.boss, this.solids);
    }

    // === PHYSICS COLLISIONS (All removals safely deferred — ZERO mid-step null-body crashes!) ===
    this.physics.add.collider(this.player, this.solids);
    this.physics.add.collider(this.zombies, this.solids);

    const onewayCheck: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
      obj,
      plat,
    ): boolean => {
      const oBody = (obj as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
      const pBody = (plat as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.StaticBody;
      return Boolean(oBody && pBody && oBody.velocity.y >= 0 && oBody.bottom <= pBody.top + 8);
    };
    this.physics.add.collider(this.player, this.oneways, undefined, onewayCheck);
    this.physics.add.collider(this.zombies, this.oneways, undefined, onewayCheck);

    this.physics.add.collider(this.playerBullets, this.solids, (bulletObj) => {
      const b = bulletObj as PlayerBullet;
      if (b.active && !b.piercing) this.safeRemove(b);
    });

    this.physics.add.overlap(this.playerBullets, this.barrels, (bulletObj, barrelObj) => {
      const b = bulletObj as PlayerBullet;
      const bar = barrelObj as BarrelSprite;
      if (!b.active || !b.body || !bar.active || !bar.body || bar.detonated) return;
      if (!b.piercing) this.safeRemove(b);
      this.hitBarrel(bar, b.damage);
    });

    this.physics.add.overlap(this.playerBullets, this.zombies, (bulletObj, zombieObj) => {
      const b = bulletObj as PlayerBullet;
      const z = zombieObj as Zombie;
      if (!b.active || !b.body || !z.active || z.dead) return;
      if (b.hitIds.has(z.uid)) return;
      b.hitIds.add(z.uid);

      const dir = (b.body as Phaser.Physics.Arcade.Body).velocity.x >= 0 ? 1 : -1;
      const killed = z.takeHit(b.damage, dir, this.combo + 1);
      if (!b.piercing) this.safeRemove(b);

      if (killed) this.registerKill(z);
    });

    if (this.miniBoss) {
      // NOTE: Phaser 3 passes (sprite, groupMember) when overlapping a single Sprite vs Group!
      // Resolve bullet defensively so argument order can NEVER crash!
      this.physics.add.overlap(this.miniBoss, this.playerBullets, (objA, objB) => {
        const b = ('hitIds' in objA ? objA : objB) as PlayerBullet;
        if (!b || !b.hitIds || !b.active || !b.body || !this.miniBoss || !this.miniBoss.active || this.miniBoss.dead) return;
        if (b.hitIds.has(this.miniBoss.uid)) return;
        b.hitIds.add(this.miniBoss.uid);
        const dir = (b.body as Phaser.Physics.Arcade.Body).velocity.x >= 0 ? 1 : -1;
        this.miniBoss.takeHit(b.damage, dir);
        if (!b.piercing) this.safeRemove(b);
      });

      this.physics.add.overlap(this.player, this.miniBoss, () => {
        if (!this.miniBoss || !this.miniBoss.active || this.miniBoss.dead) return;
        this.damagePlayer(1, this.miniBoss.x);
      });
    }

    if (this.boss) {
      this.physics.add.overlap(this.boss, this.playerBullets, (objA, objB) => {
        const b = ('hitIds' in objA ? objA : objB) as PlayerBullet;
        if (!b || !b.hitIds || !b.active || !b.body || !this.boss || !this.bossActive || this.boss.dead) return;
        if (b.hitIds.has(this.boss.uid)) return;
        b.hitIds.add(this.boss.uid);
        this.boss.takeHit(b.damage);
        if (!b.piercing) this.safeRemove(b);
      });

      this.physics.add.overlap(this.player, this.boss, () => {
        if (!this.boss || !this.bossActive || this.boss.dead) return;
        this.damagePlayer(1, this.boss.x);
      });
    }

    this.physics.add.overlap(this.player, this.zombies, (_p, zombieObj) => {
      const z = zombieObj as Zombie;
      if (!z.active || z.dead) return;
      this.damagePlayer(1, z.x);
    });

    this.physics.add.overlap(this.player, this.enemyBullets, (_p, bulletObj) => {
      const eb = bulletObj as Phaser.Physics.Arcade.Sprite;
      if (!eb.active) return;
      const x = eb.x;
      if (eb.texture.key !== 'sawblade') this.safeRemove(eb);
      this.damagePlayer(1, x);
    });

    this.physics.add.collider(this.enemyBullets, this.solids, (bulletObj) => {
      const eb = bulletObj as Phaser.Physics.Arcade.Sprite;
      if (eb.active && eb.texture.key !== 'shockwave' && eb.texture.key !== 'sawblade') {
        this.safeRemove(eb);
      }
    });

    this.physics.add.overlap(this.player, this.hazards, (_p, hObj) => {
      const h = hObj as Phaser.GameObjects.Sprite;
      this.damagePlayer(1, h.x);
    });

    this.physics.add.overlap(this.player, this.pickups, (_p, pickObj) => {
      const pk = pickObj as PickupSprite;
      if (!pk.active || pk.collected) return;
      this.collectPickup(pk);
    });

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    if (map.isBossLevel) {
      this.cameras.main.centerOn(worldW / 2, worldH / 2);
    } else {
      this.cameras.main.startFollow(this.player, true, 0.14, 0.14, -35, 18);
    }

    this.events.on('force-respawn', () => this.respawnPlayer());

    SoundEngine.unlock();
    SoundEngine.playMusic(map.music);

    if (map.isBossLevel) {
      this.player.frozen = false;
      this.bossActive = true;
      this.boss?.startFight();
      this.events.emit('hud-toast', t.bossPhase1, 2400);
    } else {
      this.events.emit(
        'hud-toast',
        `${t.levelShort} ${map.id}: ${getLevelName(map, lang).toUpperCase()}`,
        2600,
      );
    }
  }

  private buildLevel(): void {
    const map = this.levelCfg;
    const T = map.tileSize;

    map.props.forEach((pr) => {
      const tex = this.textures.get(pr.texture);
      const h = tex.getSourceImage().height;
      this.add.image(pr.x * T, pr.y * T - h / 2, pr.texture).setDepth(6);
    });

    map.platforms.forEach((p) => {
      const h = p.h ?? 1;
      for (let ty = 0; ty < h; ty++) {
        for (let tx = 0; tx < p.w; tx++) {
          const px = (p.x + tx) * T + T / 2;
          const py = (p.y + ty) * T + T / 2;

          if (p.kind === 'oneway') {
            const tile = this.oneways.create(px, py, 'tile-platform') as Phaser.Physics.Arcade.Sprite;
            tile.setDepth(9);
            const body = tile.body as Phaser.Physics.Arcade.StaticBody;
            body.setSize(T, 6);
            body.setOffset(0, 1);
            body.updateFromGameObject();
          } else if (p.kind === 'hazard') {
            const tile = this.hazards.create(px, py, 'tile-hazard') as Phaser.Physics.Arcade.Sprite;
            tile.setDepth(9);
            const body = tile.body as Phaser.Physics.Arcade.StaticBody;
            body.setSize(12, 8);
            body.setOffset(2, 8);
            body.updateFromGameObject();
          } else {
            let key = 'tile-road-fill';
            if (p.kind === 'crate') key = 'tile-crate';
            else if (p.kind === 'solid-grass') key = ty === 0 ? 'tile-grass-top' : 'tile-road-fill';
            else if (p.kind === 'solid-road') key = ty === 0 ? 'tile-road-top' : 'tile-road-fill';

            const tile = this.solids.create(px, py, key) as Phaser.Physics.Arcade.Sprite;
            tile.setDepth(8);
          }
        }
      }
    });
  }

  private spawnBarrel(x: number, y: number): void {
    const bar = this.barrels.create(x, y, 'barrel', 0) as BarrelSprite;
    bar.hp = 2;
    bar.detonated = false;
    bar.setDepth(14);
    bar.play('barrel-idle');
  }

  private hitBarrel(bar: BarrelSprite, damage: number): void {
    if (bar.detonated) return;
    bar.hp -= damage;
    SoundEngine.playHit();
    bar.play('barrel-warn', true);
    bar.setTintFill(0xffffff);
    this.time.delayedCall(60, () => {
      if (bar.active && !bar.detonated) bar.clearTint();
    });

    if (bar.hp <= 0) {
      this.detonateBarrel(bar);
    }
  }

  private detonateBarrel(bar: BarrelSprite): void {
    if (bar.detonated) return;
    bar.detonated = true;
    const bx = bar.x;
    const by = bar.y;
    // CRITICAL FIX: never destroy StaticGroup body synchronously inside overlap!
    this.safeRemove(bar);

    SoundEngine.playExplosion(true);
    InputManager.rumble(260, 0.9, 0.55);
    this.cameras.main.shake(290, 0.017);
    this.hitstopTimer = 44;

    for (let i = 0; i < 3; i++) {
      const ex = this.add.sprite(
        bx + (i - 1) * 14,
        by - (i === 1 ? 10 : 0),
        'explosion',
        0,
      );
      ex.setScale(i === 1 ? 1.7 : 1.2);
      ex.setDepth(32);
      ex.play('explosion');
      ex.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ex.destroy());
    }

    for (let k = 0; k < 16; k++) {
      const p = this.add.rectangle(
        bx,
        by,
        Phaser.Math.Between(2, 4),
        Phaser.Math.Between(2, 4),
        k % 3 === 0 ? 0xfff08a : k % 3 === 1 ? 0xf7631b : 0xff1e38,
      );
      p.setDepth(33);
      this.tweens.add({
        targets: p,
        x: bx + Phaser.Math.Between(-60, 60),
        y: by + Phaser.Math.Between(-60, 16),
        alpha: 0,
        duration: 500,
        onComplete: () => p.destroy(),
      });
    }

    const boom = this.add
      .text(bx, by - 22, SaveManager.t().kaboom, {
        fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#ffbe3b',
        stroke: '#0d0914',
        strokeThickness: 8,
      })
      .setResolution(2)
      .setScale(0.5)
      .setOrigin(0.5)
      .setDepth(35);
    this.tweens.add({
      targets: boom,
      y: boom.y - 26,
      alpha: 0,
      duration: 760,
      onComplete: () => boom.destroy(),
    });

    const blastRadius = 86;

    // Blast nearby zombies (snapshot array first to avoid Set mutation while iterating!)
    const zList = this.zombies.getChildren().slice() as Zombie[];
    for (const z of zList) {
      if (z.active && !z.dead && Phaser.Math.Distance.Between(bx, by, z.x, z.y) <= blastRadius) {
        const dir = z.x >= bx ? 1 : -1;
        const killed = z.takeHit(12, dir, this.combo + 1);
        if (killed) this.registerKill(z);
      }
    }

    // Blast Mini-Boss if in range
    if (
      this.miniBoss &&
      this.miniBoss.active &&
      !this.miniBoss.dead &&
      Phaser.Math.Distance.Between(bx, by, this.miniBoss.x, this.miniBoss.y) <= blastRadius + 18
    ) {
      this.miniBoss.takeHit(12, this.miniBoss.x >= bx ? 1 : -1);
    }

    // Blast Final Boss if in range
    if (
      this.boss &&
      this.bossActive &&
      !this.boss.dead &&
      Phaser.Math.Distance.Between(bx, by, this.boss.x, this.boss.y) <= blastRadius + 24
    ) {
      this.boss.takeHit(14);
    }

    // Chain-detonate nearby barrels safely!
    const bList = this.barrels.getChildren().slice() as BarrelSprite[];
    for (const other of bList) {
      if (
        other.active &&
        !other.detonated &&
        Phaser.Math.Distance.Between(bx, by, other.x, other.y) <= blastRadius
      ) {
        this.time.delayedCall(120, () => {
          if (other.active && !other.detonated) this.detonateBarrel(other);
        });
      }
    }
  }

  private registerKill(z: Zombie): void {
    this.splats++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = this.comboMaxMs;
    this.hitstopTimer = z.kind === 'brute' ? 46 : 26;
    this.cameras.main.shake(z.kind === 'brute' ? 150 : 80, z.kind === 'brute' ? 0.01 : 0.005);

    if (z.kind === 'brute') {
      const weapons: PickupKind[] = ['spread', 'rapid', 'laser'];
      const drop: PickupKind =
        this.player.hp <= 3
          ? 'coffee'
          : weapons[Phaser.Math.Between(0, weapons.length - 1)];
      this.spawnPickup(z.x, z.y - 8, drop);
      return;
    }

    this.maybeDropLoot(z.x, z.y - 6);
  }

  private spawnPickup(x: number, y: number, kind: PickupKind): void {
    const key = `pickup-${kind}`;
    const sp = this.pickups.create(x, y, key, 0) as PickupSprite;
    sp.pickupKind = kind;
    sp.collected = false;
    sp.setDepth(15);
    sp.play(key);
    this.tweens.add({
      targets: sp,
      y: y - 5,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private maybeDropLoot(x: number, y: number): void {
    const r = Math.random();
    const comboBonus = this.combo >= 3 ? 0.08 : 0;
    if (this.player.hp < this.player.maxHp && r < 0.28) {
      this.spawnPickup(x, y, 'coffee');
    } else if (r > 0.84 - comboBonus) {
      const weapons: PickupKind[] = ['spread', 'rapid', 'laser'];
      this.spawnPickup(x, y, weapons[Phaser.Math.Between(0, weapons.length - 1)]);
    }
  }

  private collectPickup(pk: PickupSprite): void {
    if (pk.collected) return;
    pk.collected = true;
    const kind = pk.pickupKind;
    this.safeRemove(pk);
    const t = SaveManager.t();

    if (kind === 'coffee') {
      this.player.heal(2);
      SoundEngine.playPickup(false);
      this.events.emit('hud-toast', t.coffeeHeal, 1400);
    } else {
      this.player.grantWeapon(kind);
      SoundEngine.playPickup(true);
      this.events.emit('hud-toast', `${t.weapons[kind]}!`, 1800);
    }
  }

  private damagePlayer(amount: number, fromX: number): void {
    const took = this.player.takeDamage(amount, fromX);
    if (took) {
      this.events.emit('hud-hurt-flash');
      this.combo = 0;
      this.comboTimer = 0;
    }
    if (took && this.player.dead) {
      this.deaths++;
      this.events.emit('hud-toast', SaveManager.t().outOfCaffeine, 1200);
      this.time.delayedCall(900, () => this.respawnPlayer());
    }
  }

  private respawnPlayer(): void {
    this.player.respawnAt(this.respawnPos.x, this.respawnPos.y);
    this.enemyBullets.clear(true, true);
    this.combo = 0;
    this.comboTimer = 0;

    if (this.bossActive && this.boss && !this.levelCleared) {
      const T = this.levelCfg.tileSize;
      this.boss.setPosition(
        (this.levelCfg.bossSpawn?.x ?? 24) * T,
        (this.levelCfg.bossSpawn?.y ?? 11) * T,
      );
      this.boss.startFight();
      const zList = this.zombies.getChildren().slice() as Zombie[];
      for (const z of zList) {
        if (z.active && !z.dead) z.destroy();
      }
    }
  }

  update(time: number, delta: number): void {
    InputManager.update();

    if (InputManager.pauseJustPressed && !this.player.frozen && !this.levelCleared) {
      this.events.emit('hud-toggle-pause');
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= delta;
      return;
    }

    const dt = Math.min(delta, 40);

    if (this.lightningFlash) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = Phaser.Math.Between(3600, 7200);
        this.lightningFlash.setFillStyle(0xffd0d8, 0.35);
        this.tweens.add({ targets: this.lightningFlash, fillAlpha: 0, duration: 240 });
      }
    }

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    const camX = this.cameras.main.scrollX;
    this.bgFar.tilePositionX = camX * 0.16;
    this.bgMid.tilePositionX = camX * 0.42;

    this.player.updatePlayer(time, dt);

    const bullets = this.playerBullets.getChildren().slice() as PlayerBullet[];
    for (const b of bullets) {
      if (b.active && (time - b.bornAt > 1200 || Math.abs(b.x - this.player.x) > 480)) {
        this.safeRemove(b);
      }
    }

    const zombies = this.zombies.getChildren().slice() as Zombie[];
    for (const z of zombies) {
      if (z.active && !z.dead) {
        z.updateZombie(dt, this.player.x, this.player.y);
      }
    }

    const t = SaveManager.t();
    const lang = SaveManager.getLang();

    for (const cp of this.checkpoints) {
      if (!cp.activated && this.player.x >= cp.x - 14) {
        cp.activated = true;
        cp.sprite.play('checkpoint-active');
        this.respawnPos = { x: cp.x, y: cp.y - 8 };
        SaveManager.saveCheckpoint(this.levelCfg.id, cp.id);
        SoundEngine.playCheckpoint();
        this.events.emit('hud-toast', `${t.checkpointSaved}: ${cp.label}`, 2000);
      }
    }

    const T = this.levelCfg.tileSize;
    this.levelCfg.quips.forEach((q, idx) => {
      if (!this.triggeredQuips.has(idx) && this.player.x >= q.x * T) {
        this.triggeredQuips.add(idx);
        this.events.emit('hud-toast', `DAVE: "${lang === 'de' ? q.de : q.en}"`, 2800);
      }
    });

    // Update End-of-Level Mini-Boss (Levels 1-5)
    if (this.miniBoss && this.miniBoss.active && !this.miniBoss.dead) {
      this.miniBoss.updateMiniBoss(dt, this.player.x);
      if (this.miniBoss.activeFight && !this.miniBossAlerted) {
        this.miniBossAlerted = true;
        const mbName = lang === 'de' ? this.levelCfg.miniBoss!.nameDe : this.levelCfg.miniBoss!.nameEn;
        this.events.emit('hud-toast', `${t.miniBossPrefix}: ${mbName}!`, 2400);
      }
    }

    // Levels 1-5 Exit Portal (only unlocks once Mini-Boss is defeated!)
    const miniBossAlive = Boolean(this.miniBoss && this.miniBoss.active && !this.miniBoss.dead);
    if (
      !this.levelCfg.isBossLevel &&
      !this.levelCleared &&
      !miniBossAlive &&
      this.exitPortal &&
      Math.abs(this.player.x - this.exitPortal.x) < 24 &&
      Math.abs(this.player.y - this.exitPortal.y) < 36
    ) {
      this.onRegularLevelCleared();
    }

    // Level 6 Final Boss + Arena Drops
    if (this.boss && this.bossActive && !this.levelCleared) {
      this.boss.updateBoss(dt, this.player.x, this.player.y);

      this.bossBarrelTimer += dt;
      if (this.bossBarrelTimer >= 8200) {
        this.bossBarrelTimer = 0;
        let activeBarrels = 0;
        for (const obj of this.barrels.getChildren()) {
          const b = obj as BarrelSprite;
          if (b.active && !b.detonated) activeBarrels++;
        }
        if (activeBarrels < 2) {
          const bx = Phaser.Math.Between(6, 24) * T;
          this.spawnBarrel(bx, 14 * T - 12);
          this.events.emit('hud-toast', t.barrelDrop, 1600);
        }
      }

      this.bossSupplyTimer += dt;
      if (this.bossSupplyTimer >= 12500) {
        this.bossSupplyTimer = 0;
        if (this.pickups.countActive(true) < 2) {
          const spots = [
            { x: 6 * T, y: 8.5 * T },
            { x: 15 * T, y: 5.5 * T },
            { x: 24 * T, y: 8.5 * T },
          ];
          const spot = spots[Phaser.Math.Between(0, spots.length - 1)];
          const weapons: PickupKind[] = ['spread', 'rapid', 'laser'];
          const kind: PickupKind =
            this.player.hp <= 3 ? 'coffee' : weapons[Phaser.Math.Between(0, weapons.length - 1)];
          this.spawnPickup(spot.x, spot.y, kind);
          this.events.emit('hud-toast', t.supplyDrop, 1400);
        }
      }
    }

    // Determine active Boss OR Mini-Boss HUD Bar!
    const showFinalBoss = this.bossActive && !this.levelCleared && Boolean(this.boss);
    const showMiniBoss =
      !this.levelCfg.isBossLevel &&
      Boolean(this.miniBoss && this.miniBoss.active && !this.miniBoss.dead && this.miniBoss.activeFight);

    let bossLabel = '';
    let bossHp = 0;
    let bossMaxHp = 1;
    let bossPhase: 1 | 2 | 3 = 1;

    if (showFinalBoss && this.boss) {
      bossPhase = this.boss.phase;
      bossLabel =
        bossPhase === 3 ? t.bossPhase3 : bossPhase === 2 ? t.bossPhase2 : t.bossPhase1;
      bossHp = this.boss.hp;
      bossMaxHp = this.boss.maxHp;
    } else if (showMiniBoss && this.miniBoss && this.levelCfg.miniBoss) {
      const mbName = lang === 'de' ? this.levelCfg.miniBoss.nameDe : this.levelCfg.miniBoss.nameEn;
      bossLabel = `${t.miniBossPrefix}: ${mbName}`;
      bossHp = this.miniBoss.hp;
      bossMaxHp = this.miniBoss.maxHp;
      bossPhase = 1;
    }

    const snap: HudSnapshot = {
      levelId: this.levelCfg.id,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      weapon: this.player.weapon,
      weaponRatio:
        this.player.weapon === 'stapler'
          ? 0
          : this.player.weaponTimer / this.player.weaponMaxTime,
      splats: this.splats,
      combo: this.combo,
      comboRatio: this.combo > 0 ? Math.max(0, this.comboTimer / this.comboMaxMs) : 0,
      bossActive: showFinalBoss || showMiniBoss,
      bossLabel,
      bossHp,
      bossMaxHp,
      bossPhase,
    };
    this.events.emit('hud-update', snap);
  }

  private onRegularLevelCleared(): void {
    this.levelCleared = true;
    this.player.frozen = true;
    this.player.play('dave-victory', true);
    SoundEngine.stopMusic();
    SoundEngine.playVictory();

    const elapsedMs = Math.round(performance.now() - this.startTimeMs);
    const unlockedNew = SaveManager.recordLevelClear(
      this.levelCfg.id,
      elapsedMs,
      this.deaths,
      this.splats,
      this.maxCombo,
    );

    this.time.delayedCall(950, () => {
      this.events.emit('hud-level-clear', {
        levelId: this.levelCfg.id,
        isBoss: false,
        unlockedNew,
        elapsedMs,
        splats: this.splats,
        deaths: this.deaths,
        maxCombo: this.maxCombo,
      });
    });
  }

  private onBossDefeated(): void {
    if (this.levelCleared) return;
    this.levelCleared = true;
    this.bossActive = false;
    this.enemyBullets.clear(true, true);
    const zList = this.zombies.getChildren().slice() as Zombie[];
    for (const z of zList) {
      if (z.active && !z.dead) z.takeHit(99, 1);
    }

    this.player.frozen = true;
    this.player.play('dave-victory', true);
    SoundEngine.stopMusic();
    SoundEngine.playVictory();

    const elapsedMs = Math.round(performance.now() - this.startTimeMs);
    SaveManager.recordLevelClear(
      this.levelCfg.id,
      elapsedMs,
      this.deaths,
      this.splats,
      this.maxCombo,
    );

    this.time.delayedCall(1200, () => {
      if (!this.scene.isActive()) return;
      this.scene.pause();
      this.scene.launch('CutsceneScene', {
        mode: 'postboss',
        overlay: true,
        onComplete: () => {
          this.scene.resume('GameScene');
          this.events.emit('hud-level-clear', {
            levelId: this.levelCfg.id,
            isBoss: true,
            unlockedNew: false,
            elapsedMs,
            splats: this.splats,
            deaths: this.deaths,
            maxCombo: this.maxCombo,
          });
        },
      });
      this.scene.bringToTop('CutsceneScene');
    });
  }
}
