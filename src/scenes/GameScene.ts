import Phaser from 'phaser';
import {
  getLevel,
  getLevelName,
  levelNumberInWorld,
  BarrelSpawn,
  EnemySpawn,
  LevelConfig,
  PickupKind,
  PickupSpawn,
  TileSetId,
  WORLD_WEAPON_DROPS,
  ZombieKind,
} from '../data/levels';
import { Player, PlayerBullet } from '../entities/Player';
import { Zombie } from '../entities/Zombie';
import { MiniBoss } from '../entities/MiniBoss';
import { BossDoomMech } from '../entities/BossDoomMech';
import { BossHydra } from '../entities/BossHydra';
import type { FinalBoss } from '../entities/FinalBoss';
import { Fx, FxPalette, GoreKind } from '../fx/Fx';
import { InputManager } from '../systems/InputManager';
import { SaveManager } from '../systems/SaveManager';
import { SoundEngine } from '../audio/SoundEngine';
import { HudSnapshot, GameOverPayload } from './HudScene';

interface PickupSprite extends Phaser.Physics.Arcade.Sprite {
  pickupKind: PickupKind;
  collected?: boolean;
}

type CollectKind = 'bean' | 'mug' | 'oneup' | 'drop';

/** Level collectible (bean-coin / golden-mug / oneup) or a runtime bean drop. */
interface CollectibleSprite extends Phaser.Physics.Arcade.Sprite {
  collectKind: CollectKind;
  mugIndex?: number;
  /** Already saved from an earlier clear: shown translucent, toast differs. */
  ghost?: boolean;
  collected?: boolean;
  /** Bean drops: when they despawn (scene clock ms) and whether they already float. */
  expireAt?: number;
  settled?: boolean;
}

interface BarrelSprite extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  detonated: boolean;
}

/** Enemy projectiles that are NOT destroyed when they hit the player or a wall. */
const PERSISTENT_ENEMY_PROJECTILES = new Set<string>([
  'sawblade',
  'shockwave',
  'toxic-wave',
  'spore-cloud',
  'flame-burst',
]);

/** Tile texture keys per tile set. 'city' = original World 1 art; others come from World2Tiles.ts. */
const TILESET_KEYS: Record<TileSetId, { top: string; grassTop: string; fill: string; crate: string; platform: string; hazard: string }> = {
  city: {
    top: 'tile-road-top',
    grassTop: 'tile-grass-top',
    fill: 'tile-road-fill',
    crate: 'tile-crate',
    platform: 'tile-platform',
    hazard: 'tile-hazard',
  },
  jungle: {
    top: 'tile-jungle-top',
    grassTop: 'tile-jungle-top',
    fill: 'tile-jungle-fill',
    crate: 'tile-jungle-crate',
    platform: 'tile-jungle-platform',
    hazard: 'tile-jungle-hazard',
  },
  factory: {
    top: 'tile-factory-top',
    grassTop: 'tile-factory-top',
    fill: 'tile-factory-fill',
    crate: 'tile-factory-crate',
    platform: 'tile-factory-platform',
    hazard: 'tile-factory-hazard',
  },
  lab: {
    top: 'tile-lab-top',
    grassTop: 'tile-lab-top',
    fill: 'tile-lab-fill',
    crate: 'tile-lab-crate',
    platform: 'tile-lab-platform',
    hazard: 'tile-lab-hazard',
  },
};

interface CheckpointObj {
  id: number;
  x: number;
  y: number;
  label: string;
  activated: boolean;
  sprite: Phaser.GameObjects.Sprite;
}

/** Gore style per zombie kind (World 1 = blood, World 2 = slime/spore/sap/oil). */
function goreKindFor(kind: ZombieKind): GoreKind {
  switch (kind) {
    case 'slimer':
    case 'slimelet':
      return 'slime';
    case 'sporeling':
      return 'spore';
    case 'vinelasher':
      return 'sap';
    case 'labtrooper':
      return 'oil';
    default:
      return 'blood';
  }
}

/** Hit-impact colour palette per zombie kind. */
function impactPaletteFor(kind: ZombieKind): FxPalette {
  switch (kind) {
    case 'slimer':
    case 'slimelet':
      return 'toxic';
    case 'sporeling':
      return 'spore';
    case 'vinelasher':
      return 'fire';
    case 'labtrooper':
      return 'plasma';
    default:
      return 'blood';
  }
}

/** Glow colour for pickups. */
function pickupGlowColor(kind: PickupKind): number {
  switch (kind) {
    case 'coffee':
      return 0xffbe3b;
    case 'flame':
      return 0xff8a1e;
    case 'rail':
      return 0x9ff6ff;
    case 'grenade':
      return 0xa8ff3e;
    case 'laser':
      return 0xff3bd0;
    case 'rapid':
      return 0xfff08a;
    case 'spread':
      return 0xff9c3b;
    default:
      return 0xffe14a;
  }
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
  private collectibles!: Phaser.Physics.Arcade.Group;
  private beanDrops!: Phaser.Physics.Arcade.Group;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private oneways!: Phaser.Physics.Arcade.StaticGroup;
  private hazards!: Phaser.Physics.Arcade.StaticGroup;
  private exitPortal: Phaser.GameObjects.Sprite | null = null;

  private miniBoss: MiniBoss | null = null;
  private miniBossAlerted = false;

  private boss: FinalBoss | null = null;
  private bossActive = false;
  private levelCleared = false;
  private bossBarrelTimer = 0;
  private bossSupplyTimer = 0;
  private lastBossPhase: 1 | 2 | 3 = 1;
  private lastFxTime = 0;
  private playerWasOnFloor = true;
  private prevPlayerVy = 0;
  private exitGlowDetach: (() => void) | null = null;

  private checkpoints: CheckpointObj[] = [];
  private respawnPos = { x: 64, y: 204 };
  private triggeredQuips = new Set<number>();

  private bgFar!: Phaser.GameObjects.TileSprite;
  private bgMid!: Phaser.GameObjects.TileSprite;
  private bgFg: Phaser.GameObjects.TileSprite | null = null;
  private fx!: Fx;

  private startTimeMs = 0;
  private deaths = 0;
  /** True once the last life is lost; freezes the level while the HUD shows GAME OVER. */
  private gameOver = false;
  /** A death is being processed (prevents double life loss from overlapping hazards). */
  private deathPending = false;
  /** Golden Mugs collected in this run (kept across deaths inside the run; saved on clear). */
  private runMugs: boolean[] = [false, false, false];
  /** Beans picked up in this run (for the clear card). */
  private runBeans = 0;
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
    this.lastBossPhase = 1;
    this.lastFxTime = 0;
    this.playerWasOnFloor = true;
    this.prevPlayerVy = 0;
    this.exitGlowDetach = null;
    this.bgFg = null;
    this.checkpoints = [];
    this.triggeredQuips.clear();
    this.deaths = 0;
    this.gameOver = false;
    this.deathPending = false;
    this.runMugs = [false, false, false];
    this.runBeans = 0;
    this.splats = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.hitstopTimer = 0;
  }

  /** Texture key if it exists, else the fallback (keeps the game running while art is missing). */
  private texOr(key: string | undefined, fallback: string): string {
    return key && this.textures.exists(key) ? key : fallback;
  }

  private weaponDrops(): PickupKind[] {
    return WORLD_WEAPON_DROPS[this.levelCfg.world];
  }

  private randomWeaponDrop(): PickupKind {
    const list = this.weaponDrops();
    return list[Phaser.Math.Between(0, list.length - 1)];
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
    this.fx = Fx.attach(this);
    this.add.image(480, 270, this.texOr(map.skyKey, 'bg-sky')).setScrollFactor(0).setDepth(0);
    this.bgFar = this.add
      .tileSprite(480, 270, 480, 270, this.texOr(map.bgFarKey, 'bg-far'))
      .setScrollFactor(0)
      .setDepth(1);
    this.bgMid = this.add
      .tileSprite(480, 270, 480, 270, this.texOr(map.bgMidKey, 'bg-mid'))
      .setScrollFactor(0)
      .setDepth(2);
    if (map.fgKey && this.textures.exists(map.fgKey)) {
      // Foreground silhouettes (vines, pipes...) in FRONT of the action for depth.
      this.bgFg = this.add.tileSprite(480, 270, 480, 270, map.fgKey).setScrollFactor(0).setDepth(45);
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
    this.collectibles = this.physics.add.group({ allowGravity: false });
    this.beanDrops = this.physics.add.group();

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
      const portalColor = map.world === 2 ? 0x9ff6ff : 0xff3bd0;
      this.exitGlowDetach = this.fx.attachGlow(this.exitPortal, portalColor, map.miniBoss ? 12 : 32, true);
    }

    this.player = new Player(
      this,
      this.respawnPos.x,
      this.respawnPos.y,
      this.playerBullets,
    );

    map.enemies.forEach((e) => {
      this.spawnEnemy(e);
    });

    map.barrels.forEach((b) => {
      this.spawnLevelBarrel(b);
    });

    map.pickups.forEach((p) => {
      this.spawnLevelPickup(p);
    });

    this.spawnLevelCollectibles();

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
        (sx, sy, kind?: ZombieKind) => {
          const helperKind: ZombieKind = kind ?? (map.world === 2 ? 'sporeling' : 'shambler');
          const h = new Zombie(this, sx, sy, helperKind, 80, this.enemyBullets);
          this.zombies.add(h);
        },
        () => {
          this.splats++;
          const mx = this.miniBoss?.x ?? this.player.x;
          const my = (this.miniBoss?.y ?? this.player.y) - 8;
          // Mini-boss death: dramatic slow-mo + big layered explosion + portal unlock burst
          this.fx.slowMo(0.38, 420);
          this.fx.explosion(mx, my, 1.9, map.world === 2 ? 'toxic' : 'fire');
          this.fx.explosion(mx + Phaser.Math.Between(-18, 18), my - 10, 1.2, 'fire');
          this.fx.shockRing(mx, my, 76, 0xffffff, 500);
          this.fx.flash(0xffffff, 0.34, 180);
          this.fx.cameraKick(0.05, 220);
          // Mini-boss drops a jackpot of 10 beans.
          this.spawnBeanDrop(mx, my, 10, true);
          if (this.exitPortal) {
            this.exitGlowDetach?.();
            const portalColor = map.world === 2 ? 0x9ff6ff : 0xff3bd0;
            this.exitGlowDetach = this.fx.attachGlow(this.exitPortal, portalColor, 34, true);
            this.fx.shockRing(this.exitPortal.x, this.exitPortal.y, 46, portalColor, 540);
            this.fx.sparkle(this.exitPortal.x, this.exitPortal.y, portalColor, 16);
            this.exitPortal.clearTint().setAlpha(1).play('exit-portal');
          }
          SoundEngine.playCheckpoint();
          this.events.emit('hud-toast', SaveManager.t().miniBossDefeated, 2800);
        },
      );
      this.physics.add.collider(this.miniBoss, this.solids);
    }

    // === WORLD 2 FINAL BOSS: VITABEAN HYDRA (level 12) ===
    if (map.isBossLevel && map.bossSpawn && map.world === 2) {
      this.boss = new BossHydra(this, map.bossSpawn.x * T, map.bossSpawn.y * T, 0, worldW, this.enemyBullets, {
        summon: (sx, sy, kind) => {
          const helper = new Zombie(this, sx, sy, kind, 90, this.enemyBullets);
          this.zombies.add(helper);
        },
        beamHit: (beamY, halfH) => {
          if (Math.abs(this.player.y - beamY) <= halfH + 10) {
            this.damagePlayer(1, this.boss?.x ?? this.player.x);
          }
        },
        areaHit: (cx, cy, halfW, halfH) => {
          if (Math.abs(this.player.x - cx) <= halfW + 6 && Math.abs(this.player.y - cy) <= halfH + 12) {
            this.damagePlayer(1, cx);
          }
        },
        defeated: () => this.onBossDefeated(),
      });
      this.physics.add.collider(this.boss, this.solids);
    }

    // === DEDICATED LEVEL 6 FINAL BOSS MECH ===
    if (map.isBossLevel && map.bossSpawn && map.world === 1) {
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
      if (!b.active) return;
      if (b.explosive) {
        this.detonateBullet(b);
      } else if (!b.piercing) {
        const vx = b.body ? (b.body as Phaser.Physics.Arcade.Body).velocity.x : 1;
        this.fx.impact(b.x, b.y, vx >= 0 ? 1 : -1, 'electric');
        this.safeRemove(b);
      }
    });

    this.physics.add.overlap(this.playerBullets, this.barrels, (bulletObj, barrelObj) => {
      const b = bulletObj as PlayerBullet;
      const bar = barrelObj as BarrelSprite;
      if (!b.active || !b.body || !bar.active || !bar.body || bar.detonated) return;
      if (b.explosive) {
        this.detonateBullet(b);
        return;
      }
      const vx = (b.body as Phaser.Physics.Arcade.Body).velocity.x;
      this.fx.impact(b.x, b.y, vx >= 0 ? 1 : -1, 'fire');
      if (!b.piercing) this.safeRemove(b);
      this.hitBarrel(bar, b.damage);
    });

    this.physics.add.overlap(this.playerBullets, this.zombies, (bulletObj, zombieObj) => {
      const b = bulletObj as PlayerBullet;
      const z = zombieObj as Zombie;
      if (!b.active || !b.body || !z.active || z.dead) return;
      if (b.hitIds.has(z.uid)) return;
      b.hitIds.add(z.uid);
      if (b.explosive) {
        this.detonateBullet(b);
        return;
      }

      const dir = (b.body as Phaser.Physics.Arcade.Body).velocity.x >= 0 ? 1 : -1;
      const killed = z.takeHit(b.damage, dir, this.combo + 1);
      this.fx.impact(b.x, b.y, dir, impactPaletteFor(z.kind));
      if (!killed) this.fx.gore(z.x, z.y - 6, dir, goreKindFor(z.kind), 0.65);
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
        if (b.explosive) {
          this.detonateBullet(b);
          return;
        }
        const dir = (b.body as Phaser.Physics.Arcade.Body).velocity.x >= 0 ? 1 : -1;
        this.fx.impact(b.x, b.y, dir, 'plasma');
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
        if (b.explosive) {
          this.detonateBullet(b);
          return;
        }
        const bvx = (b.body as Phaser.Physics.Arcade.Body).velocity.x;
        this.fx.impact(b.x, b.y, bvx >= 0 ? 1 : -1, 'plasma');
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
      const key = eb.texture.key;
      const mortarLike = key === 'lawn-gnome' || key === 'napalm' || key === 'bean-bomb';
      if (mortarLike) {
        this.fx.explosion(eb.x, eb.y, 0.7, 'fire');
      }
      if (!PERSISTENT_ENEMY_PROJECTILES.has(key) && key !== 'shockwave') {
        this.safeRemove(eb);
      }
      this.damagePlayer(1, x);
    });

    this.physics.add.collider(this.enemyBullets, this.solids, (bulletObj) => {
      const eb = bulletObj as Phaser.Physics.Arcade.Sprite;
      if (!eb.active) return;
      const key = eb.texture.key;
      if (key === 'lawn-gnome' || key === 'napalm' || key === 'bean-bomb') {
        // Mortar / lobbed bombs detonate visually on impact
        this.fx.explosion(eb.x, eb.y, 0.85, 'fire');
        SoundEngine.playExplosion(false);
      }
      if (!PERSISTENT_ENEMY_PROJECTILES.has(key)) {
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

    this.physics.add.collider(this.beanDrops, this.solids);
    this.physics.add.overlap(this.player, this.collectibles, (objA, objB) => {
      const c = ('collectKind' in objA ? objA : objB) as CollectibleSprite;
      this.collectCollectible(c);
    });
    this.physics.add.overlap(this.player, this.beanDrops, (objA, objB) => {
      const c = ('collectKind' in objA ? objA : objB) as CollectibleSprite;
      this.collectCollectible(c);
    });

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    if (map.isBossLevel) {
      this.cameras.main.centerOn(worldW / 2, worldH / 2);
    } else {
      this.cameras.main.startFollow(this.player, true, 0.14, 0.14, -35, 18);
    }

    this.events.off('force-respawn');
    this.events.off('spawn-zombie');
    this.events.on('force-respawn', () => this.respawnPlayer());
    // Enemies can spawn more enemies (slimer split, summons): scene.events.emit('spawn-zombie', x, y, kind)
    this.events.on('spawn-zombie', (sx: number, sy: number, kind: ZombieKind) => {
      if (this.levelCleared) return;
      const z = new Zombie(this, sx, sy, kind, 40, this.enemyBullets);
      this.zombies.add(z);
    });

    // === WOW FX: camera post-processing + weather/ambient for this level ===
    this.fx.setupCamera(map.world);
    this.fx.startAmbient(map.ambient ?? [], worldW, worldH);

    SoundEngine.unlock();
    SoundEngine.playMusic(map.music);

    if (map.isBossLevel) {
      this.player.frozen = false;
      this.bossActive = true;
      this.boss?.startFight();
      const bossName = map.world === 2 ? t.boss2Name : t.bossName;
      const phase1 = map.world === 2 ? t.boss2Phase1 : t.bossPhase1;
      this.fx.bossIntro(bossName, phase1);
      this.events.emit('hud-toast', phase1, 2400);
    } else {
      const levelLabel = this.levelLabel();
      this.fx.titleCard(`${levelLabel}: ${getLevelName(map, lang).toUpperCase()}`, lang === 'de' ? map.shortDe : map.shortEn);
      this.events.emit('hud-toast', `${levelLabel}: ${getLevelName(map, lang).toUpperCase()}`, 2600);
    }
  }

  /** "LVL 3" in World 1, "LVL 2-3" in World 2. */
  private levelLabel(): string {
    const t = SaveManager.t();
    const n = levelNumberInWorld(this.levelCfg.id);
    return this.levelCfg.world === 1 ? `${t.levelShort} ${n}` : `${t.levelShort} ${this.levelCfg.world}-${n}`;
  }

  private buildLevel(): void {
    const map = this.levelCfg;
    const T = map.tileSize;
    const ts = TILESET_KEYS[map.tileSet ?? 'city'];
    const city = TILESET_KEYS.city;
    const tk = {
      top: this.texOr(ts.top, city.top),
      grassTop: this.texOr(ts.grassTop, city.grassTop),
      fill: this.texOr(ts.fill, city.fill),
      crate: this.texOr(ts.crate, city.crate),
      platform: this.texOr(ts.platform, city.platform),
      hazard: this.texOr(ts.hazard, city.hazard),
    };

    map.props.forEach((pr) => {
      if (!this.textures.exists(pr.texture)) return;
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
            const tile = this.oneways.create(px, py, tk.platform) as Phaser.Physics.Arcade.Sprite;
            tile.setDepth(9);
            const body = tile.body as Phaser.Physics.Arcade.StaticBody;
            body.setSize(T, 6);
            body.setOffset(0, 1);
            body.updateFromGameObject();
          } else if (p.kind === 'hazard') {
            const tile = this.hazards.create(px, py, tk.hazard) as Phaser.Physics.Arcade.Sprite;
            tile.setDepth(9);
            const body = tile.body as Phaser.Physics.Arcade.StaticBody;
            body.setSize(12, 8);
            body.setOffset(2, 8);
            body.updateFromGameObject();
          } else {
            let key = tk.fill;
            if (p.kind === 'crate') key = tk.crate;
            else if (p.kind === 'solid-grass') key = ty === 0 ? tk.grassTop : tk.fill;
            else if (p.kind === 'solid-road') key = ty === 0 ? tk.top : tk.fill;

            const tile = this.solids.create(px, py, key) as Phaser.Physics.Arcade.Sprite;
            tile.setDepth(8);
          }
        }
      }
    });
  }

  private spawnEnemy(e: EnemySpawn): void {
    const T = this.levelCfg.tileSize;
    const yOffset = Zombie.isHeavy(e.kind) ? -4 : 0;
    const z = new Zombie(
      this,
      e.x * T,
      e.y * T + yOffset,
      e.kind,
      e.patrolRadius ?? 48,
      this.enemyBullets,
    );
    this.zombies.add(z);
  }

  private spawnLevelBarrel(b: BarrelSpawn): void {
    const T = this.levelCfg.tileSize;
    this.spawnBarrel(b.x * T, b.y * T - 12);
  }

  private spawnLevelPickup(p: PickupSpawn): void {
    const T = this.levelCfg.tileSize;
    this.spawnPickup(p.x * T, p.y * T, p.kind);
  }

  // ===================================================================
  // COLLECTIBLES: coffee beans, Golden Mugs, 1-UP Triple Espresso
  // ===================================================================

  private spawnLevelCollectibles(): void {
    const map = this.levelCfg;
    const T = map.tileSize;
    const savedMugs = SaveManager.getLevelMugs(map.id);

    (map.beans ?? []).forEach((b) => {
      this.spawnCollectible('bean', b.x * T, b.y * T);
    });
    (map.mugs ?? []).forEach((m, i) => {
      if (i >= 3) return;
      this.spawnCollectible('mug', m.x * T, m.y * T, i, Boolean(savedMugs[i]));
    });
    (map.extraLives ?? []).forEach((e) => {
      this.spawnCollectible('oneup', e.x * T, e.y * T);
    });
  }

  private spawnCollectible(
    kind: 'bean' | 'mug' | 'oneup',
    x: number,
    y: number,
    mugIndex = 0,
    ghost = false,
  ): CollectibleSprite {
    const key = kind === 'bean' ? 'bean-coin' : kind === 'mug' ? 'golden-mug' : 'oneup';
    const c = this.collectibles.create(x, y, key, 0) as CollectibleSprite;
    c.collectKind = kind;
    c.mugIndex = kind === 'mug' ? mugIndex : 0;
    c.ghost = kind === 'mug' && ghost;
    c.collected = false;
    if (this.anims.exists(key)) c.play(key);
    c.setDepth(kind === 'bean' ? 14 : 16);

    const body = c.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    if (kind === 'bean') body.setSize(8, 8, true);
    else body.setSize(kind === 'mug' ? 12 : 10, kind === 'mug' ? 12 : 10, true);

    if (c.ghost) {
      // Already saved from an earlier clear: translucent ghost mug (still collectible).
      c.setAlpha(0.4).setTint(0x9fb8d8);
    } else if (kind === 'mug') {
      this.fx.attachGlow(c, 0xffbe3b, 22, true);
    } else if (kind === 'oneup') {
      this.fx.attachGlow(c, 0x38e8ff, 24, true);
    }

    this.tweens.add({
      targets: c,
      y: y - (kind === 'bean' ? 2.5 : 4),
      duration: kind === 'bean' ? 620 : 840,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: kind === 'bean' ? Phaser.Math.Between(0, 260) : 0,
    });
    return c;
  }

  private collectCollectible(c: CollectibleSprite): void {
    if (!c || !c.active || c.collected) return;
    if (this.levelCleared || this.gameOver || this.player.dead) return;
    c.collected = true;
    const x = c.x;
    const y = c.y;
    const kind = c.collectKind ?? 'bean';
    const mugIndex = c.mugIndex ?? 0;
    const ghost = Boolean(c.ghost);
    const t = SaveManager.t();
    this.safeRemove(c);

    if (kind === 'bean' || kind === 'drop') {
      const gained = SaveManager.addBeans(1);
      this.runBeans++;
      SoundEngine.playBean();
      this.fx.sparkle(x, y, 0xffd36b, 5, 0.55);
      if (gained > 0) this.grantExtraLifeFx(x, y);
      return;
    }

    if (kind === 'mug') {
      const wasNewInRun = !this.runMugs[mugIndex];
      this.runMugs[mugIndex] = true;
      SoundEngine.playMug();
      InputManager.rumble(90, 0.35, 0.25);
      this.hitstopTimer = Math.max(this.hitstopTimer, 46);
      this.fx.sparkle(x, y, 0xffe14a, 16);
      this.fx.sparkle(x, y, 0xffffff, 8, 0.7);
      this.fx.shockRing(x, y, 46, 0xffbe3b, 440);
      this.fx.shockRing(x, y, 26, 0xffffff, 260);
      this.fx.glow(x, y, 60, 0xffe066, 420);
      this.fx.flash(0xffe14a, 0.12, 170);
      this.fx.cameraKick(0.03, 200);
      this.events.emit('hud-toast', ghost ? t.mugAlreadyFound : t.mugCollected, 1900);
      if (wasNewInRun && this.runMugs.every(Boolean)) {
        this.time.delayedCall(1250, () => {
          if (!this.scene.isActive() || this.levelCleared || this.gameOver) return;
          this.events.emit('hud-toast', t.allMugsFound, 2600);
          this.fx.confetti(this.player.x, this.player.y - 12, 26);
          this.fx.sparkle(this.player.x, this.player.y, 0xffe14a, 20);
          this.fx.shockRing(this.player.x, this.player.y, 54, 0xffe14a, 480);
        });
      }
      return;
    }

    // 1-UP Triple Espresso
    SaveManager.addLives(1);
    this.events.emit('hud-toast', t.extraLife, 2300);
    SoundEngine.playOneUp();
    InputManager.rumble(140, 0.5, 0.35);
    this.fx.flash(0x38e8ff, 0.14, 220);
    this.fx.shockRing(x, y, 66, 0x38e8ff, 560);
    this.fx.shockRing(x, y, 40, 0xa8ff3e, 380);
    this.fx.glow(x, y, 78, 0x38e8ff, 500);
    this.fx.sparkle(x, y, 0xa8ff3e, 20);
    this.fx.confetti(x, y - 6, 18);
  }

  /** 100th bean or a 1-UP item: toast + fanfare + golden burst. */
  private grantExtraLifeFx(x: number, y: number): void {
    const t = SaveManager.t();
    this.events.emit('hud-toast', t.extraLife, 2300);
    SoundEngine.playOneUp();
    InputManager.rumble(140, 0.5, 0.35);
    this.fx.flash(0xffe14a, 0.14, 220);
    this.fx.shockRing(x, y, 62, 0xffe14a, 560);
    this.fx.shockRing(x, y, 36, 0xffffff, 340);
    this.fx.glow(x, y, 70, 0xffe066, 460);
    this.fx.sparkle(x, y, 0xffe14a, 16);
  }

  /** Loosed bean(s) that pop out of a dead zombie / mini-boss and settle into a float. */
  private spawnBeanDrop(x: number, y: number, count = 1, burst = false): void {
    if (this.gameOver || this.levelCleared) return;
    const spreadX = burst ? 11 : 0;
    for (let i = 0; i < count; i++) {
      const sp = this.beanDrops.create(
        x + (spreadX ? Phaser.Math.Between(-spreadX, spreadX) : 0),
        y + (burst ? Phaser.Math.Between(-8, 4) : 0),
        'bean-coin',
        0,
      ) as CollectibleSprite;
      sp.collectKind = 'drop';
      sp.collected = false;
      sp.settled = false;
      sp.expireAt = this.time.now + 10000;
      sp.setDepth(15);
      if (this.anims.exists('bean-coin')) sp.play('bean-coin');
      const body = sp.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setSize(8, 8, true);
      body.setBounce(0.5, 0.35);
      body.setDrag(80, 0);
      const vx = burst ? Phaser.Math.Between(-118, 118) : Phaser.Math.Between(-42, 42);
      const vy = -Phaser.Math.Between(170, 235) - (burst ? 25 : 0);
      body.setVelocity(vx, vy);
      this.time.delayedCall(720, () => this.settleBeanDrop(sp));
    }
  }

  private settleBeanDrop(sp: CollectibleSprite): void {
    if (!sp || !sp.active || sp.collected) return;
    if (sp.settled) return;
    sp.settled = true;
    const body = sp.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.setAllowGravity(false);
      body.setVelocity(0, 0);
      body.setAcceleration(0, 0);
    }
    const baseY = sp.y;
    this.tweens.add({
      targets: sp,
      y: baseY - 2.5,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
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

    this.fx.explosion(bx, by, 1.45, 'fire');
    this.fx.shockRing(bx, by, 74, 0xffbe3b, 460);
    this.applyBlast(bx, by, 86, 12, true);
  }

  /**
   * Area damage used by barrels and explosive player bullets (Mocha Grenade Launcher).
   * Damages zombies, mini-boss, final boss and chain-detonates barrels in range.
   */
  private applyBlast(bx: number, by: number, blastRadius: number, damage: number, chainBarrels: boolean): void {
    // Blast nearby zombies (snapshot array first to avoid Set mutation while iterating!)
    const zList = this.zombies.getChildren().slice() as Zombie[];
    for (const z of zList) {
      if (z.active && !z.dead && Phaser.Math.Distance.Between(bx, by, z.x, z.y) <= blastRadius) {
        const dir = z.x >= bx ? 1 : -1;
        const killed = z.takeHit(damage, dir, this.combo + 1);
        if (killed) this.registerKill(z);
        else this.fx.gore(z.x, z.y - 6, dir, goreKindFor(z.kind), 1.1);
      }
    }

    if (
      this.miniBoss &&
      this.miniBoss.active &&
      !this.miniBoss.dead &&
      Phaser.Math.Distance.Between(bx, by, this.miniBoss.x, this.miniBoss.y) <= blastRadius + 18
    ) {
      this.miniBoss.takeHit(damage, this.miniBoss.x >= bx ? 1 : -1);
    }

    if (
      this.boss &&
      this.bossActive &&
      !this.boss.dead &&
      Phaser.Math.Distance.Between(bx, by, this.boss.x, this.boss.y) <= blastRadius + 24
    ) {
      this.boss.takeHit(damage + 2);
    }

    if (!chainBarrels) return;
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

  /** Explosive player bullet (grenade) detonation. Safe to call from collision callbacks. */
  private detonateBullet(b: PlayerBullet): void {
    if (b.exploded || !b.active) return;
    b.exploded = true;
    const x = b.x;
    const y = b.y;
    const radius = b.aoeRadius ?? 60;
    const damage = b.damage;
    this.safeRemove(b);
    SoundEngine.playExplosion(false);
    InputManager.rumble(150, 0.6, 0.4);
    this.cameras.main.shake(160, 0.009);
    this.hitstopTimer = Math.max(this.hitstopTimer, 30);
    this.fx.explosion(x, y, radius / 66, 'fire');
    // Defer blast damage out of the physics step (zombie deaths disable bodies).
    this.time.delayedCall(0, () => this.applyBlast(x, y, radius, damage, true));
  }

  private registerKill(z: Zombie): void {
    this.splats++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = this.comboMaxMs;
    const heavy = Zombie.isHeavy(z.kind);
    const dir: 1 | -1 = z.x >= this.player.x ? 1 : -1;
    this.fx.killBurst(z.x, z.y - 6, dir, goreKindFor(z.kind), heavy);
    this.hitstopTimer = heavy ? 46 : 26;
    this.cameras.main.shake(heavy ? 150 : 80, heavy ? 0.01 : 0.005);
    if (this.combo === 5 || this.combo === 10 || this.combo === 20) {
      const t = SaveManager.t();
      const tier: 1 | 2 | 3 = this.combo >= 20 ? 3 : this.combo >= 10 ? 2 : 1;
      const label = tier === 3 ? t.combos.tier3 : tier === 2 ? t.combos.tier2 : t.combos.tier1;
      this.fx.comboTier(tier, label);
      SoundEngine.playComboSting(tier);
    }

    if (heavy) {
      const drop: PickupKind = this.player.hp <= 3 ? 'coffee' : this.randomWeaponDrop();
      this.spawnPickup(z.x, z.y - 8, drop);
      // Heavy zombies (brute / beanhulk) burst into a little shower of beans.
      this.spawnBeanDrop(z.x, z.y - 8, 5, true);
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
    this.fx.attachGlow(sp, pickupGlowColor(kind), 15, true);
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
    // 12% chance for any killed zombie to cough up a coffee bean.
    if (Math.random() < 0.12) this.spawnBeanDrop(x, y, 1);
    const r = Math.random();
    const comboBonus = this.combo >= 3 ? 0.08 : 0;
    if (this.player.hp < this.player.maxHp && r < 0.28) {
      this.spawnPickup(x, y, 'coffee');
    } else if (r > 0.84 - comboBonus) {
      this.spawnPickup(x, y, this.randomWeaponDrop());
    }
  }

  private collectPickup(pk: PickupSprite): void {
    if (pk.collected) return;
    if (this.gameOver || this.levelCleared || this.player.dead) return;
    pk.collected = true;
    const kind = pk.pickupKind;
    const gx = pk.x;
    const gy = pk.y;
    this.safeRemove(pk);
    const t = SaveManager.t();
    const glowColor = pickupGlowColor(kind);
    this.fx.sparkle(gx, gy, glowColor, 12);
    this.fx.shockRing(gx, gy, 24, glowColor, 320);

    if (kind === 'coffee') {
      this.player.heal(2);
      SoundEngine.playPickup(false);
      this.events.emit('hud-toast', t.coffeeHeal, 1400);
    } else {
      this.player.grantWeapon(kind);
      SoundEngine.playPickup(true);
      this.fx.shockRing(this.player.x, this.player.y, 28, 0x38e8ff, 340);
      this.events.emit('hud-toast', `${t.weapons[kind]}!`, 1800);
    }
  }

  private damagePlayer(amount: number, fromX: number): void {
    if (this.gameOver || this.levelCleared) return;
    const took = this.player.takeDamage(amount, fromX);
    if (took) {
      this.events.emit('hud-hurt-flash');
      this.fx.hurtPulse();
      this.fx.flash(0xff1e38, 0.16, 140);
      this.combo = 0;
      this.comboTimer = 0;
    }
    if (took && this.player.dead) {
      this.handlePlayerDeath();
    }
  }

  /**
   * Single funnel for every death path (HP reaches 0, hazard, fall).
   * Costs 1 life immediately; at 0 lives triggers GAME OVER instead of respawning.
   */
  private handlePlayerDeath(): void {
    if (this.levelCleared || this.gameOver || this.deathPending) return;
    this.deathPending = true;
    this.deaths++;
    const livesLeft = SaveManager.loseLife();
    const t = SaveManager.t();
    if (livesLeft <= 0) {
      this.triggerGameOver();
      return;
    }

    // Nasty end: gore pop, red flash, brief slow-mo and the descending doom chord.
    this.events.emit('hud-toast', t.outOfCaffeine, 1100);
    SoundEngine.playLifeLost();
    InputManager.rumble(220, 0.7, 0.45);
    this.fx.flash(0xff1e38, 0.24, 220);
    this.fx.slowMo(0.45, 340);
    this.fx.gore(this.player.x, this.player.y, this.player.facing, 'blood', 1.2);

    this.time.delayedCall(950, () => {
      if (!this.scene.isActive() || this.gameOver || this.levelCleared) return;
      if (!this.deathPending) return; // already force-respawned from the pause menu
      this.respawnPlayer();
      const t2 = SaveManager.t();
      this.events.emit('hud-toast', livesLeft <= 1 ? t2.lastLife : t2.lifeLost, 1700);
      this.time.delayedCall(1750, () => {
        if (!this.scene.isActive() || this.gameOver || this.levelCleared) return;
        this.events.emit('hud-toast', SaveManager.t().enemiesRespawn, 1600);
      });
    });
  }

  /** Last life lost: freeze, doom sting, dark slow-mo, reset the world save, tell the HUD. */
  private triggerGameOver(): void {
    this.gameOver = true;
    this.player.frozen = true;
    this.enemyBullets.clear(true, true);
    this.combo = 0;
    this.comboTimer = 0;
    const world = this.levelCfg.world;

    SoundEngine.stopMusic();
    SoundEngine.playGameOver();
    InputManager.rumble(420, 0.9, 0.6);
    this.fx.setLowHp(false);
    this.fx.slowMo(0.25, 520);
    this.fx.flash(0xff1e38, 0.45, 300);
    this.cameras.main.shake(460, 0.02);
    this.fx.cameraKick(0.09, 420);
    this.player.play('dave-hurt', true);

    SaveManager.gameOverResetWorld(world);
    const payload: GameOverPayload = {
      levelId: this.levelCfg.id,
      world,
      restartLevel: world === 2 ? 7 : 1,
    };
    // Let the death register for a beat, then slam the GAME OVER card in.
    this.time.delayedCall(520, () => {
      if (!this.scene.isActive()) return;
      if (this.physics?.world) this.physics.pause();
      this.events.emit('hud-game-over', payload);
    });
  }

  /**
   * Respawn at the checkpoint (or level start): weapon reset, bullets cleared,
   * every living zombie removed, level enemies / barrels / pickups after the
   * respawn point rebuilt from the level data, undefeated mini-boss reset.
   */
  private respawnPlayer(): void {
    if (this.gameOver || this.levelCleared) return;
    this.deathPending = false;
    const T = this.levelCfg.tileSize;
    const respawnX = this.respawnPos.x;
    const afterRespawn = (tileX: number): boolean => tileX * T > respawnX - 8;

    this.player.respawnAt(this.respawnPos.x, this.respawnPos.y);
    this.enemyBullets.clear(true, true);
    this.playerBullets.clear(true, true);
    this.combo = 0;
    this.comboTimer = 0;
    this.fx.setLowHp(false);
    this.playerWasOnFloor = true;
    this.prevPlayerVy = 0;

    // 1) Remove ALL living zombies (includes summoned helpers / slimelets).
    const zList = this.zombies.getChildren().slice() as Zombie[];
    for (const z of zList) {
      if (z.active) this.safeRemove(z);
    }
    // 2) Runtime bean drops vanish with the death.
    const dList = this.beanDrops.getChildren().slice() as CollectibleSprite[];
    for (const d of dList) {
      if (d.active) this.safeRemove(d);
    }
    // 3) Old barrels + pickups (including runtime drops) are cleared...
    const bList = this.barrels.getChildren().slice() as BarrelSprite[];
    for (const b of bList) {
      if (b.active) this.safeRemove(b);
    }
    const pList = this.pickups.getChildren().slice() as PickupSprite[];
    for (const p of pList) {
      if (p.active) this.safeRemove(p);
    }

    // 4) ...and every level entry after the respawn point is rebuilt fresh.
    this.levelCfg.enemies.forEach((e) => {
      if (afterRespawn(e.x)) this.spawnEnemy(e);
    });
    this.levelCfg.barrels.forEach((b) => {
      if (afterRespawn(b.x)) this.spawnLevelBarrel(b);
    });
    this.levelCfg.pickups.forEach((p) => {
      if (afterRespawn(p.x)) this.spawnLevelPickup(p);
    });

    // 5) Undefeated mini-boss resets (full HP, asleep, at spawn); a defeated one stays dead.
    //    Level collectibles (beans / mugs / 1-UPs) are NOT touched: collected ones stay gone.
    if (this.miniBoss && this.miniBoss.active && !this.miniBoss.dead) {
      this.miniBoss.resetToSpawn();
      this.miniBossAlerted = false;
    }

    // 6) Boss arenas keep their existing behaviour: the boss restarts the fight at its spawn.
    if (this.bossActive && this.boss && !this.levelCleared) {
      this.boss.setPosition(
        (this.levelCfg.bossSpawn?.x ?? 24) * T,
        (this.levelCfg.bossSpawn?.y ?? 11) * T,
      );
      this.boss.startFight();
      this.lastBossPhase = this.boss.phase;
    }

    // Respawn burst so Dave is easy to spot on a busy screen.
    this.fx.shockRing(this.player.x, this.player.y, 40, 0xffe14a, 420);
    this.fx.glow(this.player.x, this.player.y, 60, 0xffe14a, 380);
    this.fx.sparkle(this.player.x, this.player.y, 0xffe14a, 10);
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
    this.fx.setLowHp(this.player.hp <= 1 && !this.player.dead && !this.levelCleared);
    this.fx.update(dt);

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
    if (this.bgFg) this.bgFg.tilePositionX = camX * 1.35;

    this.player.updatePlayer(time, dt);

    // Landing dust ring (uses body state; avoids editing Player.ts)
    const pBody = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (pBody) {
      const onFloor = pBody.blocked.down || pBody.touching.down;
      if (onFloor && !this.playerWasOnFloor && this.prevPlayerVy > 150) {
        const strength = Phaser.Math.Clamp(this.prevPlayerVy / 320, 0.5, 1.4);
        this.fx.landDust(this.player.x, this.player.y + 13, strength);
      }
      this.playerWasOnFloor = onFloor;
      this.prevPlayerVy = onFloor ? 0 : pBody.velocity.y;
    }

    // Pit death: Dave fell out of the world below the hazards.
    const worldBottom = this.levelCfg.heightTiles * this.levelCfg.tileSize;
    if (!this.levelCleared && !this.gameOver && !this.player.dead && this.player.y > worldBottom + 10) {
      if (this.player.kill()) {
        this.events.emit('hud-hurt-flash');
        this.fx.hurtPulse();
        this.fx.flash(0xff1e38, 0.16, 140);
        this.combo = 0;
        this.comboTimer = 0;
        this.handlePlayerDeath();
      }
    }

    let firedThisFrame = false;
    const bullets = this.playerBullets.getChildren().slice() as PlayerBullet[];
    for (const b of bullets) {
      if (b.active && b.bornAt > this.lastFxTime && b.bornAt <= time + 1) firedThisFrame = true;
      if (b.active && (time - b.bornAt > (b.lifeMs ?? 1200) || Math.abs(b.x - this.player.x) > 480)) {
        if (b.explosive) this.detonateBullet(b);
        else this.safeRemove(b);
      }
    }
    if (firedThisFrame && !this.player.dead && !this.player.frozen) {
      this.fx.muzzle(this.player.x + this.player.facing * 13, this.player.y + 2, this.player.facing, this.player.weapon);
    }
    this.lastFxTime = time;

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
        this.fx.shockRing(cp.x, cp.sprite.y, 32, 0xffbe3b, 460);
        this.fx.glow(cp.x, cp.sprite.y, 38, 0xffbe3b, 480);
        this.fx.sparkle(cp.x, cp.sprite.y, 0xffe14a, 14);
        this.fx.flash(0xffe14a, 0.1, 170);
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

    // Bean drops: blink during the last 2 s and despawn after ~10 s.
    const nowMs = this.time.now;
    const drops = this.beanDrops.getChildren().slice() as CollectibleSprite[];
    for (const d of drops) {
      if (!d.active || d.collected) continue;
      const exp = d.expireAt ?? 0;
      if (nowMs >= exp) {
        this.safeRemove(d);
        continue;
      }
      if (exp - nowMs < 2000) {
        d.setAlpha(Math.floor(nowMs / 110) % 2 === 0 ? 1 : 0.3);
      }
    }

    // Update End-of-Level Mini-Boss (Levels 1-5)
    if (this.miniBoss && this.miniBoss.active && !this.miniBoss.dead) {
      this.miniBoss.updateMiniBoss(dt, this.player.x);
      if (this.miniBoss.activeFight && !this.miniBossAlerted) {
        this.miniBossAlerted = true;
        const mbName = lang === 'de' ? this.levelCfg.miniBoss!.nameDe : this.levelCfg.miniBoss!.nameEn;
        this.fx.bossIntro(mbName, `${t.miniBossPrefix} — ${this.levelLabel()}`);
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

      // Boss phase transition feedback (works for both final bosses)
      if (this.boss.phase !== this.lastBossPhase) {
        if (this.boss.phase > this.lastBossPhase) {
          const phaseCol = this.boss.phase === 3 ? 0xff1e38 : 0xffbe3b;
          this.fx.flash(phaseCol, 0.34, 230);
          this.fx.shockRing(this.boss.x, this.boss.y, 100, phaseCol, 540);
          this.fx.shockRing(this.boss.x, this.boss.y, 60, 0xffffff, 360);
          this.fx.cameraKick(0.07, 250);
        }
        this.lastBossPhase = this.boss.phase;
      }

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
          // World 2 arena: Hydra body covers tiles ~21-27, catwalks are at x 3-8 / 12-16 (y 10) and 9-15 (y 7).
          const spots =
            this.levelCfg.world === 2
              ? [
                  { x: 6 * T, y: 8.5 * T },
                  { x: 14 * T, y: 8.5 * T },
                  { x: 12 * T, y: 5.5 * T },
                ]
              : [
                  { x: 6 * T, y: 8.5 * T },
                  { x: 15 * T, y: 5.5 * T },
                  { x: 24 * T, y: 8.5 * T },
                ];
          const spot = spots[Phaser.Math.Between(0, spots.length - 1)];
          const kind: PickupKind = this.player.hp <= 3 ? 'coffee' : this.randomWeaponDrop();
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
      if (this.levelCfg.world === 2) {
        bossLabel = bossPhase === 3 ? t.boss2Phase3 : bossPhase === 2 ? t.boss2Phase2 : t.boss2Phase1;
      } else {
        bossLabel = bossPhase === 3 ? t.bossPhase3 : bossPhase === 2 ? t.bossPhase2 : t.bossPhase1;
      }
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
      lives: SaveManager.getLives(),
      beans: SaveManager.getBeans(),
      mugs: this.runMugs.slice(),
      mugsSaved: SaveManager.getLevelMugs(this.levelCfg.id),
    };
    this.events.emit('hud-update', snap);
  }

  private onRegularLevelCleared(): void {
    this.levelCleared = true;
    this.player.frozen = true;
    this.player.play('dave-victory', true);
    SoundEngine.stopMusic();
    SoundEngine.playVictory();
    // Golden celebration burst + confetti-gore
    this.fx.setLowHp(false);
    this.fx.confetti(this.player.x, this.player.y - 10, 30);
    this.fx.sparkle(this.player.x, this.player.y, 0xffe14a, 22);
    this.fx.shockRing(this.player.x, this.player.y, 64, 0xffe14a, 540);
    this.fx.flash(0xffe14a, 0.16, 280);
    this.fx.cameraKick(0.04, 220);

    const elapsedMs = Math.round(performance.now() - this.startTimeMs);
    const unlockedNew = SaveManager.recordLevelClear(
      this.levelCfg.id,
      elapsedMs,
      this.deaths,
      this.splats,
      this.maxCombo,
    );
    // Golden Mugs collected this run are persisted when the level is cleared
    // (BEFORE the clear card reads them back).
    SaveManager.saveLevelMugs(this.levelCfg.id, this.runMugs);

    this.time.delayedCall(950, () => {
      this.events.emit('hud-level-clear', {
        levelId: this.levelCfg.id,
        isBoss: false,
        unlockedNew,
        elapsedMs,
        splats: this.splats,
        deaths: this.deaths,
        maxCombo: this.maxCombo,
        mugs: this.runMugs.slice(),
        mugsSaved: SaveManager.getLevelMugs(this.levelCfg.id),
        beansCollected: this.runBeans,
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
    this.fx.setLowHp(false);
    if (this.boss) this.fx.bossDeath(this.boss.x, this.boss.y);
    this.fx.confetti(this.player.x, this.player.y - 10, 26);

    const elapsedMs = Math.round(performance.now() - this.startTimeMs);
    const unlockedNewWorld = SaveManager.recordLevelClear(
      this.levelCfg.id,
      elapsedMs,
      this.deaths,
      this.splats,
      this.maxCombo,
    );
    SaveManager.saveLevelMugs(this.levelCfg.id, this.runMugs);

    this.time.delayedCall(1750, () => {
      if (!this.scene.isActive()) return;
      this.scene.pause();
      this.scene.launch('CutsceneScene', {
        mode: this.levelCfg.world === 2 ? 'w2postboss' : 'postboss',
        overlay: true,
        onComplete: () => {
          this.scene.resume('GameScene');
          this.events.emit('hud-level-clear', {
            levelId: this.levelCfg.id,
            isBoss: true,
            unlockedNew: unlockedNewWorld,
            elapsedMs,
            splats: this.splats,
            deaths: this.deaths,
            maxCombo: this.maxCombo,
            mugs: this.runMugs.slice(),
            mugsSaved: SaveManager.getLevelMugs(this.levelCfg.id),
            beansCollected: this.runBeans,
          });
        },
      });
      this.scene.bringToTop('CutsceneScene');
    });
  }
}
