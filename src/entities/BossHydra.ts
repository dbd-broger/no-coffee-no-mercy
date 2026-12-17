import Phaser from 'phaser';
import { SoundEngine } from '../audio/SoundEngine';
import { Fx, FX_TEX } from '../fx/Fx';
import { InputManager } from '../systems/InputManager';
import { SaveManager } from '../systems/SaveManager';
import type { BossHooks, FinalBoss } from './FinalBoss';

// =====================================================================
// WORLD 2 FINAL BOSS — THE VITABEAN HYDRA (Dr. Valentina Kross fused with
// the Mother Plant). Three phases, see docs/world2-spec.md §3.
//
//  Phase 1 (100-66 %): ROOT OF ALL EVIL — slime-glob head volleys, ROOT SLAM
//                      (vine-tentacle erupts under Dave), sporeling summons.
//  Phase 2 (66-33 %):  HOSTILE PHOTOSYNTHESIS — ACID RAIN (floor shadows),
//                      HEAD LUNGE (head sweeps across at Dave's height),
//                      SPORE STORM (drifting spore-clouds).
//  Phase 3 (33-0 %):   DECAF DOOMSDAY — flower opens (hydra-core), CAFFEINE
//                      BEAM sweeps the arena, fast rotation of every attack.
//
// The Hydra is rooted on the right side of the arena (does not walk). Its
// physics hitbox stays on the body; the three heads on stalks are visuals.
// =====================================================================

type HydraState =
  | 'waiting'
  | 'idle'
  | 'phase'
  | 'spit'
  | 'root_windup'
  | 'root_slam'
  | 'summon'
  | 'rain_windup'
  | 'rain'
  | 'lunge_windup'
  | 'lunge'
  | 'spore'
  | 'beam_aim'
  | 'beam_fire'
  | 'defeat';

type HydraBodyAnim = 'hydra-idle' | 'hydra-attack' | 'hydra-enrage' | 'hydra-core' | 'hydra-defeat';

interface VineHazard {
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  hitTimer: number;
  totalTimer: number;
  sprite: Phaser.GameObjects.Sprite | null;
  segs: Phaser.GameObjects.Rectangle[];
}

const BODY_FALLBACK: Record<HydraBodyAnim, string> = {
  'hydra-idle': 'mech-idle',
  'hydra-attack': 'mech-charge',
  'hydra-enrage': 'mech-hover',
  'hydra-core': 'mech-core',
  'hydra-defeat': 'mech-defeat',
};

// Head rest offsets relative to the body anchor (world px).
const HEAD_REST = [
  { x: -54, y: -24 },
  { x: -8, y: -62 },
  { x: 42, y: -34 },
];

// Stalk roots on the body (world px offsets from the anchor).
const STALK_ROOT = [
  { x: -22, y: -26 },
  { x: -2, y: -34 },
  { x: 18, y: -26 },
];

const SEG_SIZES = [8, 7, 7, 6, 6, 5, 5];
const STALK_COLORS = [0x2f6b22, 0x3f8a28, 0x2f6b22, 0x4a9a2e, 0x3f8a28, 0x5fd12a, 0x7ed957];

const BEAM_LANES = [98, 146, 202];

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

  // Fight / state machine
  private fighting = false;
  private invuln = false;
  private mode: HydraState = 'waiting';
  private stateTimer = 0;
  private fightGen = 0;
  private attackSeq = 0;
  private attackCounter = 0;
  private timeMs = 0;
  private summonTimer = 0;
  private pulseTimer = 0;

  // Arena / anchor
  private homeX: number;
  private homeY: number;
  private floorY: number;
  private lastPlayerX = 0;
  private lastPlayerY = 0;

  // Visual (persistent) parts
  private heads: Phaser.GameObjects.Sprite[] = [];
  private headPos: { x: number; y: number }[] = [];
  private stalks: Phaser.GameObjects.Rectangle[][] = [];
  private headAnimKey = '';
  private currentBodyAnim: HydraBodyAnim | '' = '';
  private headBiteTimer: number[] = [0, 0, 0];

  // Hit feedback / enrage tint
  private hitFlashTimer = 0;

  // Attack scratch state
  private rootTargets: number[] = [];
  private summonXs: number[] = [];
  private rainXs: number[] = [];
  private rainShadowObjs: {
    x: number;
    shadow: Phaser.GameObjects.Rectangle;
    inner: Phaser.GameObjects.Rectangle;
    column: Phaser.GameObjects.Rectangle;
  }[] = [];
  private lungeHead = -1;
  private lungeX = 0;
  private lungeY = 202;
  private lungeReturnTimer = 0;
  private lungeReturnX = 0;
  private lungeLine: Phaser.GameObjects.Rectangle | null = null;
  private beamY = 202;
  private beamAimLine: Phaser.GameObjects.Rectangle | null = null;
  private beamRects: Phaser.GameObjects.Rectangle[] = [];

  // Hazards / cleanup
  private warnIcon: Phaser.GameObjects.Text | null = null;
  private transient: Phaser.GameObjects.GameObject[] = [];
  private trackedBullets: Phaser.Physics.Arcade.Sprite[] = [];
  private activeVines: VineHazard[] = [];

  // Defeat sequence
  private deathTimer = 0;
  private deathBaseX = 0;
  private deathBaseY = 0;
  private defeatFired = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaLeftPx: number,
    arenaRightPx: number,
    enemyBullets: Phaser.Physics.Arcade.Group,
    hooks: BossHooks,
  ) {
    const initialTex = scene.textures.exists('hydra-idle')
      ? 'hydra-idle'
      : scene.textures.exists('mech-idle')
        ? 'mech-idle'
        : '__DEFAULT';
    super(scene, x, y, initialTex, 0);
    this.arenaLeftPx = arenaLeftPx;
    this.arenaRightPx = arenaRightPx;
    this.enemyBullets = enemyBullets;
    this.hooks = hooks;

    this.homeX = x;
    this.homeY = y;
    this.floorY = Math.round(y + 48); // level 12: spawn y = 11 tiles, floor top = 14 tiles
    this.lastPlayerX = x - 150;
    this.lastPlayerY = this.floorY - 16;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    const hitW = Math.min(78, Math.max(48, Math.round(this.width * 0.68)));
    const hitH = Math.min(79, Math.max(48, Math.round(this.height * 0.8)));
    body.setSize(hitW, hitH);
    body.setOffset(
      Math.round((this.width - hitW) / 2),
      Math.max(0, Math.round(this.height - hitH - 8)),
    );
    body.setCollideWorldBounds(true);
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setVelocity(0, 0);

    this.setDepth(18);
    this.playBody('hydra-idle');

    // Three heads on swaying stalks (visuals only; damage stays on the body).
    const headTex = this.pickTex(['hydra-head', 'spitter-idle', 'boss-idle', 'dave-idle']) ?? '__DEFAULT';
    this.headAnimKey = scene.anims.exists(headTex) ? headTex : '';
    for (let i = 0; i < 3; i++) {
      const hx = this.homeX + HEAD_REST[i].x;
      const hy = this.homeY + HEAD_REST[i].y;
      const head = scene.add.sprite(hx, hy, headTex, 0).setDepth(19);
      if (this.headAnimKey) head.play(this.headAnimKey, true);
      this.heads.push(head);
      this.headPos.push({ x: hx, y: hy });

      const segs: Phaser.GameObjects.Rectangle[] = [];
      for (let s = 0; s < SEG_SIZES.length; s++) {
        const size = SEG_SIZES[s];
        const seg = scene.add.rectangle(hx, hy, size, size, STALK_COLORS[s]).setDepth(17);
        seg.setStrokeStyle(1, 0x0d0914, 1);
        segs.push(seg);
      }
      this.stalks.push(segs);
    }
    this.drawStalks();
  }

  // ------------------------------------------------------------------
  // FinalBoss API
  // ------------------------------------------------------------------

  public startFight(): void {
    this.fightGen++;
    this.clearAllHazards();
    this.clearWarn();

    this.dead = false;
    this.phase = 1;
    this.hp = this.maxHp;
    this.fighting = true;
    this.invuln = false;
    this.hitFlashTimer = 0;
    this.mode = 'idle';
    this.stateTimer = 1600;
    this.attackCounter = 0;
    this.summonTimer = 6500;
    this.pulseTimer = 0;
    this.timeMs = 0;
    this.headBiteTimer = [0, 0, 0];
    this.lungeHead = -1;
    this.lungeReturnTimer = 0;
    this.beamRects = [];
    this.beamAimLine = null;
    this.lungeLine = null;
    this.rootTargets = [];
    this.summonXs = [];
    this.rainXs = [];
    this.rainShadowObjs = [];
    this.activeVines = [];
    this.defeatFired = false;
    this.deathTimer = 0;

    this.homeX = this.x;
    this.homeY = this.y;
    this.floorY = Math.round(this.homeY + 48);
    this.lastPlayerX = this.homeX - 150;
    this.lastPlayerY = this.floorY - 16;

    this.setPosition(this.homeX, this.homeY);
    this.setAlpha(1);
    this.clearTint();
    this.currentBodyAnim = '';
    this.playBody('hydra-idle');

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setVelocity(0, 0);

    for (const h of this.heads) {
      h.setVisible(true).setAlpha(1).clearTint();
      if (this.headAnimKey) {
        if (!h.anims.isPlaying) h.play(this.headAnimKey, true);
      } else {
        h.setFrame(0);
      }
    }
    for (const row of this.stalks) {
      for (const seg of row) {
        seg.setVisible(true).setAlpha(1);
      }
    }
    // Put heads in a neutral pose relative to the (possibly respawned) anchor.
    for (let i = 0; i < 3; i++) {
      const hp = this.headPos[i];
      if (hp) {
        hp.x = this.homeX + HEAD_REST[i].x;
        hp.y = this.homeY + HEAD_REST[i].y;
      }
    }
    this.drawStalks();
  }

  public takeHit(damage: number): void {
    if (
      this.dead ||
      !this.fighting ||
      this.invuln ||
      this.mode === 'waiting' ||
      this.mode === 'phase' ||
      this.mode === 'defeat'
    ) {
      return;
    }

    this.hp = Math.max(0, this.hp - damage);
    SoundEngine.playHit();

    this.hitFlashTimer = 70;
    this.applyBodyTint();

    const dir: -1 | 1 = this.lastPlayerX <= this.x ? -1 : 1;
    Fx.of(this.scene).gore(
      this.x + Phaser.Math.Between(-24, 14),
      this.y - 8 + Phaser.Math.Between(-16, 24),
      dir,
      'slime',
      0.6,
    );

    if (this.hp <= 0) {
      this.triggerDefeat();
      return;
    }
    if (this.phase === 1 && this.hp <= this.maxHp * 0.66) {
      this.enterPhase(2);
      return;
    }
    if (this.phase === 2 && this.hp <= this.maxHp * 0.33) {
      this.enterPhase(3);
    }
  }

  public updateBoss(delta: number, playerX: number, playerY: number): void {
    if (!this.active || !this.scene) return;
    const dt = Math.min(delta, 50);
    this.timeMs += dt;
    this.lastPlayerX = playerX;
    this.lastPlayerY = playerY;
    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
    this.applyBodyTint();

    if (this.mode === 'defeat') {
      this.updateDefeatVisuals(dt);
      this.updateHeads();
      this.drawStalks();
      return;
    }
    if (this.dead || !this.fighting) {
      this.updateHeads();
      this.drawStalks();
      return;
    }

    this.stateTimer -= dt;
    if (this.summonTimer > 0) this.summonTimer -= dt;
    if (this.lungeReturnTimer > 0) this.lungeReturnTimer -= dt;
    for (let i = 0; i < 3; i++) {
      if (this.headBiteTimer[i] > 0) this.headBiteTimer[i] -= dt;
    }

    this.updateHazards(dt);

    switch (this.mode) {
      case 'idle':
        if (this.stateTimer <= 0) this.pickNextAttack();
        break;
      case 'phase':
        if (this.stateTimer <= 0) {
          this.invuln = false;
          this.mode = 'idle';
          this.stateTimer = 600;
          this.playBody(this.idleAnim());
        }
        break;
      case 'spit':
        if (this.stateTimer <= 0) this.goIdle();
        break;
      case 'root_windup':
        if (this.stateTimer <= 0) this.fireRootSlam();
        break;
      case 'root_slam':
        if (this.stateTimer <= 0) this.goIdle();
        break;
      case 'summon':
        if (this.stateTimer <= 0) this.completeSummon();
        break;
      case 'rain_windup':
        if (this.stateTimer <= 0) this.fireRain();
        break;
      case 'rain':
        if (this.stateTimer <= 0) this.goIdle();
        break;
      case 'lunge_windup':
        if (this.stateTimer <= 0) this.fireLunge();
        break;
      case 'lunge': {
        const speed = 880;
        this.lungeX -= speed * (dt / 1000);
        if (this.lungeX > this.arenaLeftPx - 20) {
          this.hooks.areaHit(this.lungeX, this.lungeY, 15, 14);
        }
        if (this.lungeX <= this.arenaLeftPx - 34 || this.stateTimer <= 0) {
          this.endLunge();
        }
        break;
      }
      case 'spore':
        if (this.stateTimer <= 0) this.goIdle();
        break;
      case 'beam_aim':
        if (this.stateTimer <= 0) this.fireBeam();
        break;
      case 'beam_fire': {
        if (this.beamRects.length >= 3) {
          const pulse = 1 + Math.sin(this.timeMs * 0.035) * 0.22;
          this.beamRects[0].setScale(1, pulse);
          this.beamRects[1].setScale(1, 1 + Math.sin(this.timeMs * 0.05) * 0.12);
          this.beamRects[2].setScale(1, 1 + Math.cos(this.timeMs * 0.04) * 0.25);
          this.beamRects[0].setAlpha(0.32 + 0.12 * Math.sin(this.timeMs * 0.03));
        }
        this.hooks.beamHit(this.beamY, 10);
        if (this.stateTimer <= 0) this.endBeam();
        break;
      }
      default:
        break;
    }

    if (this.phase === 3) {
      this.pulseTimer -= dt;
      if (this.pulseTimer <= 0) {
        this.pulseTimer = 460;
        Fx.of(this.scene).glow(this.x - 8, this.y - 12, 22, 0xffbe3b, 300);
      }
    }

    this.updateHeads();
    this.drawStalks();
  }

  public destroy(fromScene?: boolean): void {
    this.fightGen++;
    this.clearAllHazards();
    this.clearWarn();
    for (const h of this.heads) this.removeObj(h);
    for (const row of this.stalks) {
      for (const seg of row) this.removeObj(seg);
    }
    this.heads = [];
    this.stalks = [];
    this.headPos = [];
    super.destroy(fromScene);
  }

  // ------------------------------------------------------------------
  // Phase handling
  // ------------------------------------------------------------------

  private idleAnim(): HydraBodyAnim {
    if (this.phase === 3) return 'hydra-core';
    if (this.phase === 2) return 'hydra-enrage';
    return 'hydra-idle';
  }

  private attackAnim(): HydraBodyAnim {
    return this.phase === 3 ? 'hydra-core' : 'hydra-attack';
  }

  private idleDelay(): number {
    if (this.phase === 3) return 460;
    if (this.phase === 2) return 640;
    return 800;
  }

  private enterPhase(next: 2 | 3): void {
    this.phase = next;
    this.mode = 'phase';
    this.stateTimer = 1250;
    this.invuln = true;
    this.hitFlashTimer = 0;
    this.attackCounter = 0;
    this.lungeHead = -1;
    this.lungeReturnTimer = 0;
    this.summonTimer = next === 3 ? 5200 : 0;
    this.pulseTimer = 300;
    this.clearAllHazards();
    this.clearWarn();
    this.playBody('hydra-enrage');

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);

    SoundEngine.playHydraRoar();
    SoundEngine.playBigImpact();
    InputManager.rumble(380, 0.95, 0.65);
    this.scene.cameras.main.shake(640, 0.018);

    const fx = Fx.of(this.scene);
    const accent = next === 3 ? 0xffbe3b : 0xa8ff3e;
    fx.flash(accent, 0.55, 240);
    fx.shockRing(this.x, this.y - 10, next === 3 ? 130 : 105, accent, 620);
    fx.cameraKick(0.06, 200);

    // Shed goo + sap + leaves as the plant bursts into its next form.
    for (let i = 0; i < 10; i++) {
      const ex = this.x + Phaser.Math.Between(-48, 42);
      const ey = this.y + Phaser.Math.Between(-34, 34);
      fx.gore(ex, ey, i % 2 === 0 ? -1 : 1, i % 3 === 0 ? 'sap' : 'slime', 1.4);
    }
    if (this.scene.textures.exists(FX_TEX.leaf)) {
      for (let i = 0; i < 8; i++) {
        const leaf = this.scene.add
          .image(
            this.x + Phaser.Math.Between(-44, 40),
            this.y + Phaser.Math.Between(-32, 22),
            FX_TEX.leaf,
          )
          .setDepth(22)
          .setTint(i % 2 === 0 ? 0x5fd12a : 0xffd36b)
          .setScale(Phaser.Math.FloatBetween(1, 2));
        this.track(leaf);
        this.scene.tweens.add({
          targets: leaf,
          x: leaf.x + Phaser.Math.Between(-70, 30),
          y: leaf.y + Phaser.Math.Between(42, 92),
          angle: Phaser.Math.Between(-240, 240),
          alpha: 0,
          duration: Phaser.Math.Between(700, 1100),
          ease: 'Quad.easeIn',
          onComplete: () => {
            if (leaf.active) leaf.destroy();
          },
        });
      }
    }

    // Phase banner (localized).
    const t = SaveManager.t();
    const bannerTxt = next === 2 ? t.boss2Phase2 : t.boss2Phase3;
    const banner = this.scene.add
      .text(this.x - 50, this.y - 66, bannerTxt, {
        fontFamily: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: next === 3 ? '#ffbe3b' : '#a8ff3e',
        stroke: '#0d0914',
        strokeThickness: 8,
      })
      .setResolution(2)
      .setScale(0.5)
      .setOrigin(0.5)
      .setDepth(40);
    this.track(banner);
    this.scene.tweens.add({
      targets: banner,
      y: banner.y - 26,
      alpha: 0,
      duration: 1450,
      onComplete: () => {
        if (banner.active) banner.destroy();
      },
    });
  }

  private applyBodyTint(): void {
    if (this.dead) return;
    if (this.hitFlashTimer > 0) {
      this.setTintFill(0xf2ffd8);
      return;
    }
    if (this.phase === 3) {
      const flick = Math.floor(this.timeMs / 150) % 2 === 0;
      if (flick) this.setTint(0xffc8a8);
      else this.clearTint();
    } else {
      this.clearTint();
    }
  }

  // ------------------------------------------------------------------
  // Attack selection
  // ------------------------------------------------------------------

  private pickNextAttack(): void {
    this.attackCounter++;
    if (this.phase === 1) {
      const c = (this.attackCounter - 1) % 4;
      if (c === 0 || c === 2) {
        this.startRootSlam();
      } else if (c === 1) {
        this.startSpitVolley();
      } else if (this.summonTimer <= 0) {
        this.startSummon();
      } else {
        this.startSpitVolley();
      }
      return;
    }
    if (this.phase === 2) {
      const c = (this.attackCounter - 1) % 3;
      if (c === 0) this.startRain();
      else if (c === 1) this.startLunge();
      else this.startSporeStorm();
      return;
    }
    // Phase 3: fast rotation that mixes every attack, led by the caffeine beam.
    const c = (this.attackCounter - 1) % 8;
    switch (c) {
      case 0:
      case 4:
        this.startBeamAim();
        break;
      case 1:
        this.startRootSlam();
        break;
      case 2:
        this.startRain();
        break;
      case 3:
        this.startLunge();
        break;
      case 5:
        this.startSporeStorm();
        break;
      case 6:
        if (this.summonTimer <= 0) this.startSummon();
        else this.startSpitVolley();
        break;
      default:
        this.startSpitVolley();
        break;
    }
  }

  private goIdle(): void {
    this.clearWarn();
    this.mode = 'idle';
    this.stateTimer = this.idleDelay();
    this.playBody(this.idleAnim());
  }

  // ------------------------------------------------------------------
  // Phase 1: head spit volley + ROOT SLAM + summon
  // ------------------------------------------------------------------

  private startSpitVolley(): void {
    this.clearAttackMarks();
    this.mode = 'spit';
    const shots = this.phase === 3 ? 4 : 3;
    const step = this.phase === 3 ? 185 : 230;
    const first = 430;
    this.stateTimer = first + (shots - 1) * step + 240;
    this.playBody(this.attackAnim());

    const fx = Fx.of(this.scene);
    for (let i = 0; i < 3; i++) {
      const hp = this.headPos[i];
      if (hp) fx.glow(hp.x, hp.y, 16, 0xa8ff3e, 320);
      this.biteHead(i, 420);
    }

    for (let i = 0; i < shots; i++) {
      this.schedule(first + i * step, () => {
        const idx = i % 3;
        this.biteHead(idx, 200);
        const hp = this.headPos[idx];
        if (!hp) return;
        Fx.of(this.scene).glow(hp.x, hp.y, 12, 0xa8ff3e, 180);
        const tx = this.lastPlayerX + Phaser.Math.Between(-14, 14);
        const ty = this.lastPlayerY + Phaser.Math.Between(-6, 4);
        this.fireGlob(hp.x, hp.y + 4, tx, ty);
        SoundEngine.playSpit();
      });
    }
  }

  private biteHead(index: number, ms: number): void {
    if (index >= 0 && index < 3) this.headBiteTimer[index] = Math.max(this.headBiteTimer[index], ms);
  }

  private startRootSlam(): void {
    this.clearAttackMarks();
    this.mode = 'root_windup';
    this.stateTimer = this.phase === 3 ? 620 : 700;
    this.playBody(this.attackAnim());
    this.showWarn(SaveManager.t().warnRootSlam);
    SoundEngine.playBossRev();

    const minX = this.arenaLeftPx + 18;
    const maxX = this.arenaRightPx - 26;
    const px = Phaser.Math.Clamp(this.lastPlayerX, minX, maxX);
    this.rootTargets = [px];
    if (this.phase === 3) {
      const mid = (this.arenaLeftPx + this.arenaRightPx) / 2;
      const second = Phaser.Math.Clamp(px + (px < mid ? 78 : -78), minX, maxX);
      this.rootTargets.push(second);
    }
    for (const x of this.rootTargets) this.createFloorMarker(x);
  }

  private createFloorMarker(x: number): void {
    const outer = this.scene.add
      .rectangle(x, this.floorY - 3, 40, 9, 0xff1e38, 0.8)
      .setDepth(15);
    outer.setStrokeStyle(1, 0x0d0914, 1);
    const inner = this.scene.add
      .rectangle(x, this.floorY - 3, 28, 5, 0xa8ff3e, 0.95)
      .setDepth(16);
    this.track(outer);
    this.track(inner);
    this.scene.tweens.add({ targets: outer, alpha: 0.2, duration: 110, yoyo: true, repeat: -1 });
    this.scene.tweens.add({ targets: inner, alpha: 0.35, duration: 110, yoyo: true, repeat: -1 });
  }

  private fireRootSlam(): void {
    this.clearWarn();
    this.clearTransient();
    this.mode = 'root_slam';
    this.stateTimer = 720;
    this.playBody(this.attackAnim());
    SoundEngine.playVineWhip();
    InputManager.rumble(140, 0.55, 0.35);
    this.scene.cameras.main.shake(200, 0.01);

    const fx = Fx.of(this.scene);
    for (const cx of this.rootTargets) {
      this.spawnVine(cx);
      fx.shockRing(cx, this.floorY - 2, 26, 0x5fd12a, 340);
      fx.gore(cx, this.floorY - 8, -1, 'sap', 1.2);
    }
    this.rootTargets = [];
  }

  private spawnVine(cx: number): void {
    let sprite: Phaser.GameObjects.Sprite | null = null;
    const segs: Phaser.GameObjects.Rectangle[] = [];
    const tex = this.pickTex(['vine-tentacle']);
    if (tex) {
      sprite = this.scene.add.sprite(cx, this.floorY + 2, tex, 0).setOrigin(0.5, 1).setDepth(19);
      if (this.hasAnim('vine-tentacle')) {
        sprite.play('vine-tentacle');
      } else if (this.scene.textures.get(tex).has('3')) {
        sprite.setFrame(3);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const seg = this.scene.add
          .rectangle(cx, this.floorY - 8 - i * 16, 14, 16, i === 3 ? 0x5fd12a : 0x3f8a28)
          .setDepth(19);
        seg.setStrokeStyle(1, 0x0d0914, 1);
        segs.push(seg);
      }
    }
    this.activeVines.push({
      cx,
      cy: this.floorY - 26,
      halfW: 12,
      halfH: 28,
      hitTimer: 480,
      totalTimer: 720,
      sprite,
      segs,
    });
  }

  private startSummon(): void {
    this.clearAttackMarks();
    this.mode = 'summon';
    this.stateTimer = 620;
    this.summonTimer = this.phase === 3 ? 15000 : 14000;
    this.playBody(this.attackAnim());
    SoundEngine.playSporeBurst();

    const baseX = this.arenaLeftPx + 44;
    this.summonXs = [
      baseX + Phaser.Math.Between(0, 14),
      baseX + 52 + Phaser.Math.Between(0, 14),
    ];
    for (const x of this.summonXs) {
      const ring = this.scene.add
        .rectangle(x, this.floorY - 4, 22, 7, 0xa8ff3e, 0.75)
        .setDepth(15);
      ring.setStrokeStyle(1, 0x0d0914, 1);
      this.track(ring);
      this.scene.tweens.add({
        targets: ring,
        scaleX: 1.4,
        scaleY: 1.4,
        alpha: 0.25,
        duration: 150,
        yoyo: true,
        repeat: -1,
      });
      Fx.of(this.scene).glow(x, this.floorY - 8, 16, 0xa8ff3e, 420);
    }
  }

  private completeSummon(): void {
    this.clearTransient();
    for (const rawX of this.summonXs) {
      const x = Phaser.Math.Clamp(rawX, this.arenaLeftPx + 16, this.arenaRightPx - 16);
      this.hooks.summon(x, this.floorY - 16, 'sporeling');
      Fx.of(this.scene).gore(x, this.floorY - 14, -1, 'spore', 1.1);
      Fx.of(this.scene).shockRing(x, this.floorY - 10, 18, 0xa8ff3e, 260);
    }
    SoundEngine.playSporeBurst();
    this.summonXs = [];
    this.goIdle();
  }

  // ------------------------------------------------------------------
  // Phase 2: ACID RAIN
  // ------------------------------------------------------------------

  private startRain(): void {
    this.clearAttackMarks();
    this.mode = 'rain_windup';
    this.stateTimer = this.phase === 3 ? 640 : 700;
    this.playBody(this.attackAnim());
    this.showWarn(SaveManager.t().warnAcidRain);
    SoundEngine.playBossRev();

    const count = this.phase === 3 ? 9 : 8;
    const slots = count + 2; // two guaranteed safe lanes
    const minX = this.arenaLeftPx + 22;
    const maxX = this.arenaRightPx - 26;
    const slotW = (maxX - minX) / slots;
    const skip = new Set<number>();
    while (skip.size < 2) skip.add(Phaser.Math.Between(0, slots - 1));

    this.rainXs = [];
    for (let i = 0; i < slots; i++) {
      if (skip.has(i)) continue;
      const x = minX + (i + 0.5) * slotW + Phaser.Math.Between(-5, 5);
      this.rainXs.push(Phaser.Math.Clamp(x, minX, maxX));
    }
    Phaser.Utils.Array.Shuffle(this.rainXs);

    for (const x of this.rainXs) {
      const shadow = this.scene.add
        .rectangle(x, this.floorY - 2, 22, 5, 0xff1e38, 0.8)
        .setDepth(15);
      const inner = this.scene.add
        .rectangle(x, this.floorY - 2, 12, 3, 0xa8ff3e, 0.9)
        .setDepth(16);
      const column = this.scene.add
        .rectangle(x, this.floorY / 2, 2, this.floorY, 0xff6a3c, 0.13)
        .setDepth(14);
      this.track(shadow);
      this.track(inner);
      this.track(column);
      this.scene.tweens.add({ targets: shadow, alpha: 0.25, duration: 120, yoyo: true, repeat: -1 });
      this.scene.tweens.add({ targets: inner, alpha: 0.35, duration: 120, yoyo: true, repeat: -1 });
      this.rainShadowObjs.push({ x, shadow, inner, column });
    }
  }

  private fireRain(): void {
    this.mode = 'rain';
    const objs = this.rainShadowObjs.slice();
    const step = 95;
    this.stateTimer = objs.length * step + 560;
    SoundEngine.playSpit();

    for (let i = 0; i < objs.length; i++) {
      this.schedule(40 + i * step, () => {
        const o = objs[i];
        this.removeObj(o.shadow);
        this.removeObj(o.inner);
        this.removeObj(o.column);
        this.spawnDrop(o.x);
      });
    }
  }

  private spawnDrop(x: number): void {
    const tex = this.pickTex(['slime-glob', 'acid-glob']);
    if (!tex) return;
    const b = this.enemyBullets.create(x, -10, tex, 0) as Phaser.Physics.Arcade.Sprite | null;
    if (!b || !b.body) return;
    b.setDepth(19);
    const anim = this.hasAnim(tex) ? tex : this.hasAnim('acid-glob') ? 'acid-glob' : '';
    if (anim) b.play(anim);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setSize(9, 9);
    body.setAllowGravity(true);
    body.setGravityY(-400); // net 340 px/s^2 with world gravity 740
    body.setVelocity(0, Phaser.Math.Between(150, 185));
    this.trackedBullets.push(b);
    this.expireBullet(b, 4000);
  }

  // ------------------------------------------------------------------
  // Phase 2: HEAD LUNGE
  // ------------------------------------------------------------------

  private startLunge(): void {
    this.clearAttackMarks();
    this.mode = 'lunge_windup';
    this.stateTimer = this.phase === 3 ? 640 : 700;
    this.playBody(this.attackAnim());
    this.showWarn(SaveManager.t().warnHeadLunge);
    SoundEngine.playBossRev();

    const minY = 64;
    const maxY = Math.min(this.floorY - 18, 206);
    this.lungeY = Phaser.Math.Clamp(this.lastPlayerY, minY, maxY);
    this.lungeHead = Phaser.Math.Between(0, 2);
    this.lungeReturnTimer = 0;

    const midX = (this.arenaLeftPx + this.arenaRightPx) / 2;
    const width = this.arenaRightPx - this.arenaLeftPx;
    const line = this.scene.add
      .rectangle(midX, this.lungeY, width, 3, 0xa8ff3e, 0.5)
      .setDepth(23);
    line.setBlendMode(Phaser.BlendModes.ADD);
    this.track(line);
    this.lungeLine = line;
    this.scene.tweens.add({ targets: line, alpha: 0.12, duration: 90, yoyo: true, repeat: -1 });

    Fx.of(this.scene).glow(this.x + 20, this.lungeY, 18, 0xa8ff3e, 360);
  }

  private fireLunge(): void {
    this.mode = 'lunge';
    this.stateTimer = 620;
    this.lungeX = this.homeX + 28;
    this.clearWarn();
    if (this.lungeLine) {
      this.removeObj(this.lungeLine);
      this.lungeLine = null;
    }
    SoundEngine.playWhoosh();
    InputManager.rumble(260, 0.75, 0.5);
    this.scene.cameras.main.shake(220, 0.008);
    Fx.of(this.scene).glow(this.lungeX, this.lungeY, 24, 0xa8ff3e, 260);
  }

  private endLunge(): void {
    this.lungeReturnTimer = 260;
    this.lungeReturnX = this.lungeX;
    SoundEngine.playSlimeSplat(1);
    this.scene.cameras.main.shake(160, 0.009);
    Fx.of(this.scene).shockRing(
      Phaser.Math.Clamp(this.lungeX, this.arenaLeftPx, this.arenaRightPx),
      this.lungeY,
      30,
      0xa8ff3e,
      300,
    );
    this.mode = 'idle';
    this.stateTimer = this.idleDelay();
    this.playBody(this.idleAnim());
  }

  // ------------------------------------------------------------------
  // Phase 2: SPORE STORM
  // ------------------------------------------------------------------

  private startSporeStorm(): void {
    this.clearAttackMarks();
    this.mode = 'spore';
    const count = this.phase === 3 ? 6 : 5;
    const first = 300;
    const step = 150;
    this.stateTimer = first + (count - 1) * step + 320;
    this.playBody(this.attackAnim());
    this.showWarn(SaveManager.t().warnSporeStorm);
    SoundEngine.playBossRev();

    const lanes = [98, 132, 164, 190, 204];
    const order = Phaser.Utils.Array.Shuffle(lanes.slice());
    if (this.phase === 3) order.push(Phaser.Math.Between(112, 198));

    for (let i = 0; i < count; i++) {
      this.schedule(first + i * step, () => {
        const y = Phaser.Math.Clamp(
          order[i % order.length] + Phaser.Math.Between(-5, 5),
          56,
          this.floorY - 16,
        );
        const x = this.homeX - 18 + Phaser.Math.Between(-8, 8);
        this.biteHead(i % 3, 180);
        Fx.of(this.scene).glow(x - 10, y, 14, 0xd4ff6b, 220);
        this.spawnSporeCloud(x, y);
        SoundEngine.playSporeBurst();
      });
    }
  }

  private spawnSporeCloud(x: number, y: number): void {
    const tex = this.pickTex(['spore-cloud', 'slime-glob', 'acid-glob']);
    if (!tex) return;
    const b = this.enemyBullets.create(x, y, tex, 0) as Phaser.Physics.Arcade.Sprite | null;
    if (!b || !b.body) return;
    b.setDepth(19);
    b.setScale(1.25);
    if (this.hasAnim(tex)) b.play(tex);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setSize(12, 12);
    body.setAllowGravity(false);
    body.setVelocity(-Phaser.Math.Between(44, 64), Phaser.Math.Between(-5, 5));
    this.trackedBullets.push(b);
    this.expireBullet(b, 8500);
  }

  // ------------------------------------------------------------------
  // Phase 3: CAFFEINE BEAM
  // ------------------------------------------------------------------

  private startBeamAim(): void {
    this.clearAttackMarks();
    this.mode = 'beam_aim';
    this.stateTimer = 800;
    this.playBody('hydra-core');
    this.showWarn(SaveManager.t().warnCaffeineBeam);
    SoundEngine.playBossRev();

    const py = this.lastPlayerY;
    let best = BEAM_LANES[0];
    let bestD = Infinity;
    for (const lane of BEAM_LANES) {
      const d = Math.abs(py - lane);
      if (d < bestD) {
        bestD = d;
        best = lane;
      }
    }
    this.beamY = best;

    const midX = (this.arenaLeftPx + this.arenaRightPx) / 2;
    const width = this.arenaRightPx - this.arenaLeftPx;
    const line = this.scene.add
      .rectangle(midX, this.beamY, width, 3, 0xffbe3b, 0.6)
      .setDepth(24);
    line.setBlendMode(Phaser.BlendModes.ADD);
    this.track(line);
    this.beamAimLine = line;
    this.scene.tweens.add({ targets: line, alpha: 0.15, duration: 85, yoyo: true, repeat: -1 });

    Fx.of(this.scene).glow(this.x - 10, this.y - 16, 28, 0xffbe3b, 420);
    for (let i = 0; i < 3; i++) this.biteHead(i, 820);
  }

  private fireBeam(): void {
    if (this.beamAimLine) {
      this.removeObj(this.beamAimLine);
      this.beamAimLine = null;
    }
    this.mode = 'beam_fire';
    this.stateTimer = 900;
    this.clearWarn();
    this.playBody('hydra-core');

    const midX = (this.arenaLeftPx + this.arenaRightPx) / 2;
    const width = this.arenaRightPx - this.arenaLeftPx;
    const outer = this.scene.add
      .rectangle(midX, this.beamY, width, 34, 0xff8a1e, 0.38)
      .setDepth(24);
    const mid = this.scene.add
      .rectangle(midX, this.beamY, width, 18, 0xffbe3b, 0.88)
      .setDepth(25);
    const core = this.scene.add
      .rectangle(midX, this.beamY, width, 7, 0xfff7e8, 0.98)
      .setDepth(26);
    for (const rect of [outer, mid, core]) {
      rect.setBlendMode(Phaser.BlendModes.ADD);
      this.track(rect);
    }
    this.beamRects = [outer, mid, core];

    SoundEngine.playBossLaser();
    InputManager.rumble(320, 0.8, 0.55);
    this.scene.cameras.main.shake(340, 0.014);
    const fx = Fx.of(this.scene);
    fx.flash(0xffbe3b, 0.4, 160);
    fx.cameraKick(0.05, 180);
    fx.shockRing(this.x - 20, this.beamY, 44, 0xffbe3b, 320);
    fx.glow(this.x - 24, this.beamY, 40, 0xfff2a0, 420);
  }

  private endBeam(): void {
    for (const rect of this.beamRects) this.removeObj(rect);
    this.beamRects = [];
    Fx.of(this.scene).shockRing(this.arenaLeftPx + 20, this.beamY, 36, 0xfff2a0, 300);
    this.mode = 'idle';
    this.stateTimer = this.idleDelay();
    this.playBody(this.idleAnim());
  }

  // ------------------------------------------------------------------
  // Defeat
  // ------------------------------------------------------------------

  private triggerDefeat(): void {
    this.dead = true;
    this.fighting = false;
    this.invuln = true;
    this.hp = 0;
    this.hitFlashTimer = 0;
    this.mode = 'defeat';
    this.stateTimer = 0;
    this.deathTimer = 0;
    this.defeatFired = false;
    this.clearAllHazards();
    this.clearWarn();
    this.clearTint();

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;

    this.deathBaseX = this.x;
    this.deathBaseY = this.y;

    const gen = this.fightGen;
    this.playBody('hydra-defeat');
    SoundEngine.playHydraRoar();
    SoundEngine.playBigImpact();
    InputManager.rumble(600, 1, 0.8);
    this.scene.cameras.main.shake(900, 0.018);

    const fx = Fx.of(this.scene);
    fx.flash(0xf2ffd8, 0.55, 220);
    fx.shockRing(this.x, this.y - 10, 110, 0xa8ff3e, 700);
    fx.cameraKick(0.07, 220);

    // 9-stage chain detonation over ~1.7 s, then the final blow via hooks.defeated().
    for (let i = 0; i < 9; i++) {
      this.scene.time.delayedCall(i * 190, () => {
        if (!this.scene || !this.active) return;
        if (gen !== this.fightGen || this.mode !== 'defeat') return;
        const ex = this.x + Phaser.Math.Between(-42, 42);
        const ey = this.y + Phaser.Math.Between(-34, 26);
        SoundEngine.playExplosion(i === 8 || i % 3 === 0);
        Fx.of(this.scene).explosion(ex, ey, i === 8 ? 2.0 : 1.1, i % 2 === 0 ? 'fire' : 'toxic');
        Fx.of(this.scene).gore(ex, ey, i % 2 === 0 ? -1 : 1, i % 3 === 0 ? 'sap' : 'slime', 1.2);
        this.scene.cameras.main.shake(140, 0.009);
      });
    }

    this.scene.time.delayedCall(1850, () => {
      if (!this.scene || !this.active) return;
      if (gen !== this.fightGen || this.mode !== 'defeat' || this.defeatFired) return;
      this.defeatFired = true;
      this.setPosition(this.deathBaseX, this.deathBaseY);
      const f = Fx.of(this.scene);
      f.explosion(this.x, this.y - 6, 2.4, 'fire');
      f.explosion(this.x, this.y - 10, 1.8, 'toxic');
      f.flash(0xffffff, 0.6, 260);
      f.shockRing(this.x, this.y, 150, 0xfff2a0, 700);
      SoundEngine.playBigImpact();
      InputManager.rumble(420, 1, 0.7);
      this.scene.cameras.main.shake(520, 0.02);
      this.hooks.defeated();
    });
  }

  private updateDefeatVisuals(dt: number): void {
    this.deathTimer += dt;
    if (this.defeatFired) {
      this.setPosition(this.deathBaseX, this.deathBaseY);
      return;
    }
    if (this.deathTimer >= 1850) {
      this.setPosition(this.deathBaseX, this.deathBaseY);
      return;
    }
    this.setPosition(
      this.deathBaseX + Phaser.Math.Between(-3, 3),
      this.deathBaseY + Phaser.Math.Between(-2, 2),
    );
  }

  // ------------------------------------------------------------------
  // Projectiles
  // ------------------------------------------------------------------

  private fireGlob(startX: number, startY: number, targetX: number, targetY: number): void {
    const tex = this.pickTex(['slime-glob', 'acid-glob']);
    if (!tex) return;
    const b = this.enemyBullets.create(startX, startY, tex, 0) as Phaser.Physics.Arcade.Sprite | null;
    if (!b || !b.body) return;
    b.setDepth(19);
    const anim = this.hasAnim(tex) ? tex : this.hasAnim('acid-glob') ? 'acid-glob' : '';
    if (anim) b.play(anim);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setSize(8, 8);
    body.setAllowGravity(true);
    body.setGravityY(-420);
    const g = 320; // world gravity 740 + body gravity -420
    const dx = targetX - startX;
    const dy = targetY - startY;
    const flight = Phaser.Math.Clamp(Math.abs(dx) / 300, 0.62, 1.05);
    const vx = dx / flight;
    const vy = (dy - 0.5 * g * flight * flight) / flight;
    body.setVelocity(vx, vy);
    this.trackedBullets.push(b);
    this.expireBullet(b, 3600);
  }

  private expireBullet(b: Phaser.Physics.Arcade.Sprite, ms: number): void {
    this.scene.time.delayedCall(ms, () => {
      if (b && b.active && b.scene) b.destroy();
    });
  }

  // ------------------------------------------------------------------
  // Hazards & cleanup
  // ------------------------------------------------------------------

  private updateHazards(delta: number): void {
    for (let i = this.activeVines.length - 1; i >= 0; i--) {
      const v = this.activeVines[i];
      v.totalTimer -= delta;
      if (v.hitTimer > 0) {
        v.hitTimer -= delta;
        if (v.hitTimer > 0) this.hooks.areaHit(v.cx, v.cy, v.halfW, v.halfH);
      }
      if (v.totalTimer < 170) {
        const k = Math.max(0.05, v.totalTimer / 170);
        if (v.sprite) {
          if (v.sprite.anims.isPlaying) v.sprite.anims.stop();
          v.sprite.setScale(1, k);
        } else {
          for (let s = 0; s < v.segs.length; s++) {
            if (s >= Math.ceil(k * v.segs.length)) v.segs[s].setVisible(false);
          }
        }
      }
      if (v.totalTimer <= 0) {
        this.removeObj(v.sprite);
        for (const seg of v.segs) this.removeObj(seg);
        this.activeVines.splice(i, 1);
      }
    }
  }

  private showWarn(label: string): void {
    this.clearWarn();
    if (!this.scene) return;
    this.warnIcon = this.scene.add
      .text(this.x - 44, this.y - 88, label, {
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
      this.removeObj(this.warnIcon);
      this.warnIcon = null;
    }
  }

  private track<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    this.transient.push(obj);
    return obj;
  }

  /** Kills pending scheduled spawns and clears all attack telegraphs/visuals. */
  private clearAttackMarks(): void {
    this.attackSeq++;
    this.clearWarn();
    this.clearTransient();
  }

  private clearTransient(): void {
    for (const obj of this.transient) this.removeObj(obj);
    this.transient = [];
    this.rainShadowObjs = [];
    this.beamRects = [];
    this.beamAimLine = null;
    this.lungeLine = null;
  }

  private clearAllHazards(): void {
    this.attackSeq++;
    this.clearWarn();
    this.clearTransient();
    for (const v of this.activeVines) {
      this.removeObj(v.sprite);
      for (const seg of v.segs) this.removeObj(seg);
    }
    this.activeVines = [];
    this.clearOwnBullets();
    this.rootTargets = [];
    this.summonXs = [];
    this.rainXs = [];
    this.lungeHead = -1;
    this.lungeReturnTimer = 0;
  }

  private clearOwnBullets(): void {
    for (const b of this.trackedBullets) {
      if (b && b.active) {
        if (this.scene && this.scene.tweens) this.scene.tweens.killTweensOf(b);
        b.destroy();
      }
    }
    this.trackedBullets = [];
  }

  private removeObj(obj: Phaser.GameObjects.GameObject | null | undefined): void {
    if (!obj) return;
    if (!obj.active) return;
    if (this.scene && this.scene.tweens) this.scene.tweens.killTweensOf(obj);
    obj.destroy();
  }

  private schedule(delay: number, fn: () => void): void {
    const gen = this.fightGen;
    const seq = this.attackSeq;
    this.scene.time.delayedCall(delay, () => {
      if (!this.scene || !this.active) return;
      if (gen !== this.fightGen) return;
      if (this.dead || !this.fighting || seq !== this.attackSeq) return;
      fn();
    });
  }

  // ------------------------------------------------------------------
  // Visuals: body anim, heads, stalks
  // ------------------------------------------------------------------

  private pickTex(keys: string[]): string | null {
    if (!this.scene) return null;
    for (const k of keys) {
      if (this.scene.textures.exists(k)) return k;
    }
    return null;
  }

  private hasAnim(key: string): boolean {
    return Boolean(this.scene && this.scene.anims.exists(key));
  }

  private playBody(base: HydraBodyAnim): void {
    if (this.currentBodyAnim === base) return;
    this.currentBodyAnim = base;
    if (!this.scene) return;
    if (this.hasAnim(base)) {
      this.play(base, true);
      return;
    }
    if (this.scene.textures.exists(base)) {
      this.anims.stop();
      this.setTexture(base, 0);
      return;
    }
    const fb = BODY_FALLBACK[base];
    if (fb && this.hasAnim(fb)) this.play(fb, true);
  }

  private updateHeads(): void {
    if (!this.scene) return;
    const t = this.timeMs;
    const anchorX = this.homeX;
    const anchorY = this.homeY;

    for (let i = 0; i < 3; i++) {
      const restX = anchorX + HEAD_REST[i].x + Math.sin(t * 0.0016 + i * 2.1) * 6;
      const restY = anchorY + HEAD_REST[i].y + Math.sin(t * 0.0024 + i * 1.3) * 4;
      let x = restX;
      let y = restY;
      let frameOverride = -1;
      let tint: number | null = null;

      if (this.mode === 'defeat') {
        const droop = Math.min(66, this.deathTimer * 0.045);
        x = restX + Math.sin(t * 0.02 + i * 2) * 3;
        y = restY + droop + Math.sin(t * 0.025 + i) * 2;
        frameOverride = 3;
        tint = i % 2 === 0 ? 0xd8d8c8 : null;
      } else if (i === this.lungeHead && this.mode === 'lunge_windup') {
        x = anchorX + 28 + Math.sin(t * 0.06) * 2;
        y = this.lungeY + Math.cos(t * 0.05) * 1.5;
        frameOverride = 3;
        tint = Math.floor(t / 70) % 2 === 0 ? 0xfff2a0 : 0xffffff;
      } else if (i === this.lungeHead && this.mode === 'lunge') {
        x = this.lungeX;
        y = this.lungeY;
        frameOverride = 2 + (Math.floor(t / 55) % 2);
        tint = 0xd8ffb0;
      } else if (i === this.lungeHead && this.lungeReturnTimer > 0) {
        const k = 1 - this.lungeReturnTimer / 260;
        const e = k * k * (3 - 2 * k);
        x = Phaser.Math.Linear(this.lungeReturnX, restX, e);
        y = Phaser.Math.Linear(this.lungeY, restY, e);
        frameOverride = 2;
      } else if (i === this.lungeHead) {
        this.lungeHead = -1;
      }

      if (this.mode === 'phase') {
        frameOverride = Math.floor(t / 90 + i) % 2 === 0 ? 2 : 3;
      } else if (this.headBiteTimer[i] > 0) {
        frameOverride = 3;
      }

      x = Phaser.Math.Clamp(x, this.arenaLeftPx + 14, this.arenaRightPx - 14);
      y = Phaser.Math.Clamp(y, 26, this.floorY - 4);

      const hp = this.headPos[i];
      if (hp) {
        hp.x = x;
        hp.y = y;
      }
      const head = this.heads[i];
      if (!head) continue;
      head.setPosition(x, y);

      if (frameOverride >= 0) {
        if (head.anims.isPlaying) head.anims.stop();
        const maxFrame = Math.max(0, head.texture.frameTotal - 2);
        head.setFrame(Math.min(frameOverride, maxFrame));
      } else if (this.headAnimKey) {
        if (!head.anims.isPlaying) head.play(this.headAnimKey, true);
      } else {
        const maxFrame = Math.max(0, head.texture.frameTotal - 2);
        head.setFrame(Math.floor(t / 150 + i) % (maxFrame + 1));
      }

      if (tint !== null) head.setTint(tint);
      else head.clearTint();
    }
  }

  private drawStalks(): void {
    const t = this.timeMs;
    const anchorX = this.homeX;
    const anchorY = this.homeY;
    for (let i = 0; i < 3; i++) {
      const segs = this.stalks[i];
      if (!segs || segs.length === 0) continue;
      const rx = anchorX + STALK_ROOT[i].x;
      const droop = this.mode === 'defeat' ? Math.min(24, this.deathTimer * 0.02) : 0;
      const ry = anchorY + STALK_ROOT[i].y + droop;
      const tip = this.headPos[i];
      const tx = tip ? tip.x : rx;
      const ty = tip ? tip.y : ry;
      const mx = (rx + tx) / 2;
      const my = (ry + ty) / 2;
      const bend = (i - 1) * 10 + Math.sin(t * 0.002 + i * 1.7) * 8;
      const cx = mx + bend * 0.5;
      const cy = my - 8 + Math.cos(t * 0.0017 + i) * 5;
      for (let s = 0; s < segs.length; s++) {
        const u = (s + 0.5) / segs.length;
        const inv = 1 - u;
        const px = inv * inv * rx + 2 * inv * u * cx + u * u * tx;
        const py = inv * inv * ry + 2 * inv * u * cy + u * u * ty;
        segs[s].setPosition(Math.round(px), Math.round(py));
      }
    }
  }
}
