import Phaser from 'phaser';
import {
  LevelConfig,
  WorldId,
  getWorldLevels,
  getLevelName,
  levelNumberInWorld,
  worldOfLevel,
} from '../data/levels';
import { MUGS_PER_LEVEL, SaveManager } from '../systems/SaveManager';
import { SoundEngine, MusicTrack } from '../audio/SoundEngine';
import { InputManager } from '../systems/InputManager';
import { enterFullscreen, isFullscreen, toggleFullscreen } from '../systems/Fullscreen';

const UI_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono", "Fira Code", "Courier New", monospace';

const MAX_LEVEL_ID = 12;
const WORLD2_FIRST_LEVEL = 7;

interface TitleSceneData {
  world?: WorldId;
  reveal?: boolean;
}

export class TitleScene extends Phaser.Scene {
  private sceneData: TitleSceneData = {};
  private world: WorldId = 1;
  private levels: LevelConfig[] = [];

  private bgFar!: Phaser.GameObjects.TileSprite;
  private bgMid!: Phaser.GameObjects.TileSprite;
  private lightningFlash!: Phaser.GameObjects.Rectangle;
  private lightningColor = 0xffd0d8;
  private lightningTimer = 3200;

  private daveMarker!: Phaser.GameObjects.Sprite;
  private selectRing!: Phaser.GameObjects.Arc;
  private isWalking = false;
  private switching = false;
  private ready = false;
  private revealUntil = 0;

  private selectedIdx = 0; // index within the current world's 6 levels
  private navCooldown = 0;
  private resetConfirm = false;
  private prevPadLb = false;
  private prevPadRb = false;

  private infoTitle!: Phaser.GameObjects.Text;
  private infoSub!: Phaser.GameObjects.Text;
  private dockMugIcons: Array<Phaser.GameObjects.Image | Phaser.GameObjects.Text> = [];
  private dockMugSlots: Phaser.GameObjects.Rectangle[] = [];
  private dockMugIconIsImage = false;
  private dockMugCountText!: Phaser.GameObjects.Text;
  private dockWorldMugsText!: Phaser.GameObjects.Text;
  private playBtnLabel!: Phaser.GameObjects.Text;
  private playBtnRect!: Phaser.GameObjects.Rectangle;
  private toastText!: Phaser.GameObjects.Text;
  private fsBtnLabel!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private lastPadState = false;

  private roadGraphics: Phaser.GameObjects.Graphics | null = null;
  private roadDots: Array<{ dot: Phaser.GameObjects.Arc; from: { x: number; y: number }; to: { x: number; y: number }; t: number }> = [];
  private nodeContainers: Phaser.GameObjects.Container[] = [];

  constructor() {
    super('TitleScene');
  }

  init(data: TitleSceneData): void {
    this.sceneData = data ?? {};
  }

  private syncRotateOverlayText(): void {
    const t = SaveManager.t();
    const h2 = document.querySelector('#rotate-overlay h2');
    const p = document.querySelector('#rotate-overlay p');
    if (h2) h2.textContent = t.rotateTitle;
    if (p) p.textContent = t.rotateSub;
  }

  private hasAnim(key: string): boolean {
    return this.anims.exists(key);
  }

  private playAnimSafe(sprite: Phaser.GameObjects.Sprite, key: string, ignoreIfPlaying = true): void {
    if (this.anims.exists(key)) {
      sprite.play(key, ignoreIfPlaying);
    }
  }

  create(): void {
    const W = 960;
    const H = 540;
    const t = SaveManager.t();
    const lang = SaveManager.getLang();
    const save = SaveManager.getData();

    this.syncRotateOverlayText();
    this.isWalking = false;
    this.switching = false;
    this.ready = false;
    this.revealUntil = 0;
    this.navCooldown = 0;
    this.resetConfirm = false;
    this.roadDots = [];
    this.nodeContainers = [];
    this.roadGraphics = null;
    this.selectedIdx = 0;
    this.lightningTimer = 3200;
    this.dockMugIcons = [];
    this.dockMugSlots = [];

    const justUnlocked = SaveManager.consumeJustUnlocked();

    // === RESOLVE WHICH WORLD THE MAP SHOWS ===
    let world: WorldId = 1;
    let reveal = false;
    if (this.sceneData.world === 2 && SaveManager.isWorldUnlocked(2)) {
      world = 2;
      reveal = Boolean(this.sceneData.reveal);
    } else if (this.sceneData.world === 1) {
      world = 1;
    } else if (justUnlocked === WORLD2_FIRST_LEVEL) {
      world = 2;
      reveal = true;
    } else if (justUnlocked !== null && justUnlocked > WORLD2_FIRST_LEVEL) {
      world = 2;
    } else if (justUnlocked !== null && justUnlocked >= 2) {
      world = 1;
    } else if (SaveManager.isWorldUnlocked(2) && save.lastSelectedWorld === 2) {
      world = 2;
    }
    if (world === 2 && !SaveManager.isWorldUnlocked(2)) world = 1;

    this.world = world;
    this.levels = getWorldLevels(world);
    SaveManager.setLastSelectedWorld(world);

    const mapMusic: MusicTrack = world === 2 ? 'map2' : 'map';

    // First time the player opens World 2: play the intro cutscene once, then return to the map.
    if (world === 2 && !save.world2IntroSeen) {
      SaveManager.markWorld2IntroSeen();
      this.cameras.main.setBackgroundColor('#0d0914');
      SoundEngine.unlock();
      SoundEngine.playMusic(mapMusic);
      this.time.delayedCall(60, () => {
        if (!this.scene.isActive()) return;
        this.scene.start('CutsceneScene', {
          mode: 'w2intro',
          nextScene: 'TitleScene',
          nextData: { world: 2, reveal },
        });
      });
      return;
    }

    // === PICK STARTING NODE (index within this world) ===
    let startIdx = 0;
    let pendingWalkIdx = -1;
    if (reveal) {
      startIdx = 0;
    } else {
      let targetIdx = -1;
      if (justUnlocked !== null && justUnlocked >= 2 && worldOfLevel(justUnlocked) === world) {
        targetIdx = this.levels.findIndex((l) => l.id === justUnlocked);
      }
      if (targetIdx > 0) {
        startIdx = targetIdx - 1;
        pendingWalkIdx = targetIdx;
      } else if (targetIdx === 0) {
        startIdx = 0;
      } else {
        const savedIdx = this.levels.findIndex((l) => l.id === save.lastSelectedLevel);
        if (savedIdx >= 0) {
          startIdx = savedIdx;
        } else {
          for (let i = this.levels.length - 1; i >= 0; i--) {
            if (SaveManager.isLevelUnlocked(this.levels[i].id)) {
              startIdx = i;
              break;
            }
          }
        }
      }
    }
    startIdx = Phaser.Math.Clamp(startIdx, 0, this.levels.length - 1);
    if (!SaveManager.isLevelUnlocked(this.levels[startIdx].id)) startIdx = 0;
    this.selectedIdx = startIdx;

    // Unlock audio on first interaction & play the map theme for this world
    const startAudio = () => {
      SoundEngine.unlock();
      SoundEngine.playMusic(mapMusic);
    };
    this.input.once('pointerdown', startAudio);
    this.input.keyboard?.once('keydown', startAudio);
    SoundEngine.playMusic(mapMusic);

    // Keyboard/gamepad navigation bindings for the map
    InputManager.bindScene(this);
    this.input.keyboard?.on('keydown-Q', () => this.toggleWorld());
    this.input.keyboard?.on('keydown-E', () => this.toggleWorld());
    this.input.keyboard?.on('keydown-PAGE_UP', () => this.toggleWorld());
    this.input.keyboard?.on('keydown-PAGE_DOWN', () => this.toggleWorld());

    // === ANIMATED APOCALYPTIC / JUNGLE OVERWORLD MAP BACKDROP ===
    this.buildBackdrop(W, H);

    // Dark topographic map board ground
    const boardFill = world === 1 ? 0x161022 : 0x0b1e19;
    const boardStroke = world === 1 ? 0x5e5b78 : 0x2f8f6a;
    this.add.rectangle(W / 2, 286, W - 36, 294, boardFill, 0.88).setStrokeStyle(3, boardStroke).setDepth(3);

    // Subtle pixel map grid lines
    const grid = this.add.graphics().setDepth(4);
    grid.lineStyle(1, world === 1 ? 0x2c2340 : 0x1b3d35, 0.6);
    for (let gx = 48; gx < W - 24; gx += 40) {
      grid.lineBetween(gx, 140, gx, 430);
    }
    for (let gy = 160; gy < 430; gy += 36) {
      grid.lineBetween(20, gy, W - 20, gy);
    }

    // World 2 jungle decor sits under the roads
    if (world === 2) {
      this.buildWorld2BaseDecor();
    }

    // Animated storm lightning overlay over the dangerous side of the map
    this.lightningColor = world === 1 ? 0xffd0d8 : 0xa8ff3e;
    this.lightningFlash = this.add
      .rectangle(W - 180, world === 1 ? 250 : 232, 340, 240, this.lightningColor, 0)
      .setDepth(5);

    // === WINDING SUPER MARIO-STYLE ROADS BETWEEN NODES ===
    const roadGfx = this.add.graphics().setDepth(6);
    this.roadGraphics = roadGfx;
    for (let i = 0; i < this.levels.length - 1; i++) {
      const a = this.levels[i];
      const b = this.levels[i + 1];
      const unlocked = SaveManager.isLevelUnlocked(b.id);

      // Dark outer road border
      roadGfx.lineStyle(14, world === 1 ? 0x0d0914 : 0x06120e, 1);
      roadGfx.lineBetween(a.mapX, a.mapY, b.mapX, b.mapY);

      // Road fill
      const fill = world === 1
        ? unlocked ? 0x5c1828 : 0x282338
        : unlocked ? 0x1f6b4a : 0x17322c;
      roadGfx.lineStyle(9, fill, 1);
      roadGfx.lineBetween(a.mapX, a.mapY, b.mapX, b.mapY);

      // Dashed center line
      const steps = 10;
      const dashColor = world === 1
        ? unlocked ? 0xffbe3b : 0x4b4666
        : unlocked ? 0xa8ff3e : 0x2f5348;
      for (let s = 0; s < steps; s += 2) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        roadGfx.lineStyle(2, dashColor, unlocked ? 0.9 : 0.45);
        roadGfx.lineBetween(
          Phaser.Math.Linear(a.mapX, b.mapX, t0),
          Phaser.Math.Linear(a.mapY, b.mapY, t0),
          Phaser.Math.Linear(a.mapX, b.mapX, t1),
          Phaser.Math.Linear(a.mapY, b.mapY, t1),
        );
      }

      // Animated travelling energy spark along unlocked roads!
      if (unlocked) {
        const dot = this.add
          .circle(a.mapX, a.mapY, 3.5, world === 1 ? 0xffbe3b : 0xa8ff3e, reveal ? 0 : 0.95)
          .setDepth(7);
        this.roadDots.push({
          dot,
          from: { x: a.mapX, y: a.mapY },
          to: { x: b.mapX, y: b.mapY },
          t: (i * 0.25) % 1,
        });
      }
    }
    if (reveal) roadGfx.setAlpha(0);

    // === ANIMATED MAP LANDMARKS ===
    if (world === 1) {
      this.buildWorld1Landmarks();
    } else {
      this.buildWorld2Landmarks();
    }

    // === 6 INTERACTIVE SUPER MARIO MAP NODES ===
    const accent = world === 1 ? 0xffbe3b : 0xa8ff3e;
    const curNode = this.levels[this.selectedIdx];
    this.selectRing = this.add
      .circle(curNode.mapX, curNode.mapY, 30, accent, 0)
      .setStrokeStyle(4, accent)
      .setDepth(11);
    this.tweens.add({
      targets: this.selectRing,
      scale: 1.18,
      alpha: 0.55,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    this.levels.forEach((lvl, idx) => {
      const unlocked = SaveManager.isLevelUnlocked(lvl.id);
      const cleared = Boolean(save.levelStats[lvl.id]?.cleared);
      const radius = lvl.isBossLevel ? 26 : 21;

      const fill = !unlocked
        ? (world === 1 ? 0x262133 : 0x16302a)
        : lvl.isBossLevel
          ? 0x8a1422
          : cleared
            ? 0x2a6636
            : world === 1 ? 0xcc182b : 0x1f8a63;
      const stroke = !unlocked ? (world === 1 ? 0x524d6b : 0x3c5a52) : cleared ? 0xa8ff3e : 0xffbe3b;

      const container = this.add.container(lvl.mapX, lvl.mapY).setDepth(10);
      const circle = this.add.circle(0, 0, radius, fill, 1).setStrokeStyle(3, stroke);
      const numLabel = levelNumberInWorld(lvl.id);
      const numText = this.add
        .text(0, 0, lvl.isBossLevel ? '★' : `${numLabel}`, {
          fontFamily: UI_FONT,
          fontSize: lvl.isBossLevel ? '24px' : '19px',
          fontStyle: 'bold',
          color: unlocked ? '#fff7e8' : (world === 1 ? '#7b7794' : '#67847c'),
        })
        .setResolution(2)
        .setOrigin(0.5);

      // Short Biome label underneath each node
      const biome = this.add
        .text(0, radius + 14, lang === 'de' ? lvl.shortDe : lvl.shortEn, {
          fontFamily: MONO_FONT,
          fontSize: '11px',
          fontStyle: 'bold',
          color: unlocked ? (lvl.isBossLevel ? '#ff4d6a' : '#fff7e8') : '#6e6a87',
          backgroundColor: '#0d0914cc',
          padding: { x: 5, y: 2 },
        })
        .setResolution(2)
        .setOrigin(0.5);

      container.add([circle, numText, biome]);

      // 3 tiny Golden Mug icons under each node (gold = saved, dark = still missing)
      const nodeMugs = SaveManager.getLevelMugs(lvl.id);
      const mugRowY = radius + 31;
      const mugTexOk = this.textures.exists('icon-mug');
      for (let mi = 0; mi < 3; mi++) {
        const mx = (mi - 1) * 19;
        const hasMug = nodeMugs[mi];
        const slot = this.add
          .rectangle(mx, mugRowY, 18, 18, 0x0d0914, unlocked ? 0.8 : 0.5)
          .setStrokeStyle(
            1,
            hasMug ? 0xffbe3b : 0x5a5575,
            hasMug ? (unlocked ? 0.95 : 0.5) : unlocked ? 0.7 : 0.4,
          );
        container.add(slot);
        if (mugTexOk) {
          const mugIcon = this.add
            .image(mx, mugRowY, 'icon-mug', hasMug ? 1 : 0)
            .setScale(1.15)
            .setAlpha(hasMug ? (unlocked ? 1 : 0.55) : unlocked ? 1 : 0.5);
          container.add(mugIcon);
        } else {
          const mugTxt = this.add
            .text(mx, mugRowY, hasMug ? '★' : '☆', {
              fontFamily: UI_FONT,
              fontSize: '13px',
              fontStyle: 'bold',
              color: hasMug ? '#ffbe3b' : unlocked ? '#8a86a0' : '#3f3a55',
            })
            .setResolution(2)
            .setOrigin(0.5);
          container.add(mugTxt);
        }
      }

      // Padlock on locked nodes OR animated victory coffee flag on cleared nodes!
      if (!unlocked) {
        const lock = this.add.image(16, -14, 'map-lock').setScale(1.25);
        container.add(lock);
      } else if (cleared) {
        const flag = this.add.sprite(18, -22, 'map-flag', 0).setScale(1.3);
        this.playAnimSafe(flag, 'map-flag');
        container.add(flag);
      }

      if (reveal) container.setScale(0).setAlpha(0);
      this.nodeContainers.push(container);

      // Transparent hit circle on top so clicks work even while the node container pops in
      const hit = this.add
        .circle(lvl.mapX, lvl.mapY, radius + 6, 0x000000, 0)
        .setInteractive({ useHandCursor: true })
        .setDepth(14);
      hit.on('pointerdown', () => {
        SoundEngine.unlock();
        if (!unlocked) {
          SoundEngine.playHit();
          this.showToast(t.mapLocked);
          return;
        }
        if (idx === this.selectedIdx && !this.isWalking) {
          this.launchSelectedLevel();
        } else {
          this.walkDaveToNode(idx);
        }
      });
    });

    // === ANIMATED WALKING DAVE MARKER ON THE MAP! ===
    this.daveMarker = this.add
      .sprite(curNode.mapX, curNode.mapY - 26, 'dave-idle', 0)
      .setScale(1.65)
      .setDepth(16);
    this.playAnimSafe(this.daveMarker, 'dave-idle', true);
    if (reveal) this.daveMarker.setScale(0.2).setAlpha(0);

    // === TOP BAR: TITLE + UTILITY BUTTONS ===
    this.add.rectangle(W / 2, 42, W, 84, 0x0d0914, 0.94).setDepth(20);
    this.add.rectangle(W / 2, 84, W, 3, world === 1 ? 0xff1e38 : 0xa8ff3e, 1).setDepth(20);

    this.add
      .text(22, 14, 'NO COFFEE, NO MERCY', {
        fontFamily: UI_FONT,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffbe3b',
        stroke: '#6e0717',
        strokeThickness: 5,
      })
      .setResolution(2)
      .setDepth(21);

    const unlockedInWorld = this.levels.filter((l) => SaveManager.isLevelUnlocked(l.id)).length;
    this.add
      .text(24, 52, `${world === 1 ? t.mapHeader : t.map2Header}  •  ${unlockedInWorld}/${this.levels.length}`, {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: world === 1 ? '#ff4d6a' : '#a8ff3e',
      })
      .setResolution(2)
      .setDepth(21);

    // === WORLD 1 / WORLD 2 TABS (under the title bar, clear of utility buttons) ===
    this.buildWorldTabs(t);
    this.buildMapStatsPill(world);

    // Compact top-right utility buttons (with 2 separate SFX & MUSIC mute buttons!)
    const utilY = 42;
    this.makeSmallBtn(417, utilY, 62, t.watchIntro, 0x36304a, 0xffbe3b, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      if (this.world === 2) {
        SaveManager.markWorld2IntroSeen();
        this.scene.start('CutsceneScene', {
          mode: 'w2intro',
          nextScene: 'TitleScene',
          nextData: { world: 2 },
        });
      } else {
        this.scene.start('CutsceneScene', { mode: 'intro', nextScene: 'TitleScene' });
      }
    });

    this.makeSmallBtn(476, utilY, 42, t.langLabel, 0x3b2a54, 0xffbe3b, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      SaveManager.toggleLang();
      this.scene.restart({ world: this.world });
    });

    const sfxBtn = this.makeSmallBtn(
      543,
      utilY,
      78,
      SoundEngine.isSfxMuted() ? t.sfxOff : t.sfxOn,
      0x252138,
      SoundEngine.isSfxMuted() ? 0x9e2835 : 0xa8ff3e,
      () => {
        SoundEngine.unlock();
        const muted = SoundEngine.toggleSfxMute();
        sfxBtn.label.setText(muted ? t.sfxOff : t.sfxOn);
        sfxBtn.rect.setStrokeStyle(2, muted ? 0x9e2835 : 0xa8ff3e);
        if (!muted) SoundEngine.playMenuClick();
      },
    );

    const musBtn = this.makeSmallBtn(
      634,
      utilY,
      90,
      SoundEngine.isMusicMuted() ? t.musicOff : t.musicOn,
      0x252138,
      SoundEngine.isMusicMuted() ? 0x9e2835 : 0xa8ff3e,
      () => {
        SoundEngine.unlock();
        const muted = SoundEngine.toggleMusicMute();
        musBtn.label.setText(muted ? t.musicOff : t.musicOn);
        musBtn.rect.setStrokeStyle(2, muted ? 0x9e2835 : 0xa8ff3e);
        if (!muted) SoundEngine.playMusic(mapMusic);
      },
    );

    const touchLbl = () => `${t.touch}:${SaveManager.getData().settings.touchControls.toUpperCase()}`;
    const touchBtn = this.makeSmallBtn(736, utilY, 100, touchLbl(), 0x252138, 0x646282, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      const order: Array<'auto' | 'always' | 'off'> = ['auto', 'always', 'off'];
      const cur = SaveManager.getData().settings.touchControls;
      SaveManager.setTouchControls(order[(order.indexOf(cur) + 1) % order.length]);
      touchBtn.label.setText(touchLbl());
    });

    const fsBtn = this.makeSmallBtn(
      833,
      utilY,
      80,
      isFullscreen() ? t.exitFull : t.fullscreen,
      0x244859,
      0x56c2ff,
      async () => {
        SoundEngine.unlock();
        SoundEngine.playMenuClick();
        await toggleFullscreen();
        this.fsBtnLabel.setText(isFullscreen() ? t.exitFull : t.fullscreen);
      },
    );
    this.fsBtnLabel = fsBtn.label;

    const resetBtn = this.makeSmallBtn(915, utilY, 70, t.resetSave, 0x3d141e, 0x9e2835, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      if (!this.resetConfirm) {
        this.resetConfirm = true;
        resetBtn.label.setText(t.confirmReset);
        this.time.delayedCall(2500, () => {
          if (!this.scene.isActive()) return;
          this.resetConfirm = false;
          resetBtn.label.setText(t.resetSave);
        });
      } else {
        SaveManager.resetAll();
        this.scene.restart({ world: 1 });
      }
    });

    // === BOTTOM LEVEL INFO & PLAY DOCK ===
    this.add.rectangle(W / 2, 486, W, 108, 0x0d0914, 0.95).setDepth(20);
    this.add.rectangle(W / 2, 432, W, 3, accent, 0.85).setDepth(20);

    this.infoTitle = this.add
      .text(26, 446, '', {
        fontFamily: UI_FONT,
        fontSize: '23px',
        fontStyle: 'bold',
        color: world === 1 ? '#ffbe3b' : '#a8ff3e',
      })
      .setResolution(2)
      .setDepth(21);

    this.infoSub = this.add
      .text(26, 472, '', {
        fontFamily: MONO_FONT,
        fontSize: '13px',
        color: '#e6ecf2',
      })
      .setResolution(2)
      .setDepth(21);

    // Selected level Golden Mugs (3 icons + count) and world total
    this.dockMugIcons = [];
    this.dockMugSlots = [];
    const dockMugY = 497;
    const dockMugTexOk = this.textures.exists('icon-mug');
    this.dockMugIconIsImage = dockMugTexOk;
    for (let i = 0; i < 3; i++) {
      const mx = 35 + i * 23;
      this.dockMugSlots.push(
        this.add
          .rectangle(mx, dockMugY, 21, 21, 0x0d0914, 0.85)
          .setStrokeStyle(1, 0x5a5575, 0.8)
          .setDepth(21),
      );
      if (dockMugTexOk) {
        this.dockMugIcons.push(
          this.add.image(mx, dockMugY, 'icon-mug', 0).setScale(1.4).setDepth(21),
        );
      } else {
        this.dockMugIcons.push(
          this.add
            .text(mx, dockMugY, '☆', {
              fontFamily: UI_FONT,
              fontSize: '18px',
              fontStyle: 'bold',
              color: '#4a445e',
            })
            .setResolution(2)
            .setOrigin(0.5)
            .setDepth(21),
        );
      }
    }
    this.dockMugCountText = this.add
      .text(98, dockMugY, '0/3', {
        fontFamily: MONO_FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff7e8',
      })
      .setResolution(2)
      .setOrigin(0, 0.5)
      .setDepth(21);
    this.add
      .text(130, dockMugY, '•', {
        fontFamily: MONO_FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#6e6a87',
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(21);
    this.dockWorldMugsText = this.add
      .text(142, dockMugY, '', {
        fontFamily: MONO_FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffbe3b',
      })
      .setResolution(2)
      .setOrigin(0, 0.5)
      .setDepth(21);

    this.lastPadState = InputManager.isGamepadConnected();
    this.hintText = this.add
      .text(26, 521, this.lastPadState ? t.controlsGamepad : t.controlsDesktop, {
        fontFamily: UI_FONT,
        fontSize: '12px',
        color: this.lastPadState ? '#a8ff3e' : '#a3a2bd',
      })
      .setResolution(2)
      .setDepth(21);

    // Big PLAY LEVEL button bottom-right
    const playFill = world === 1 ? 0xcc182b : 0x1a8a5a;
    const playFillHover = world === 1 ? 0xff1e38 : 0x24b578;
    this.playBtnRect = this.add
      .rectangle(W - 142, 484, 240, 56, playFill, 1)
      .setStrokeStyle(3, 0xffbe3b)
      .setInteractive({ useHandCursor: true })
      .setDepth(21);
    this.playBtnLabel = this.add
      .text(W - 142, 484, '', {
        fontFamily: UI_FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#fff7e8',
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(22);

    this.playBtnRect.on('pointerover', () => this.playBtnRect.setFillStyle(playFillHover, 1));
    this.playBtnRect.on('pointerout', () => this.playBtnRect.setFillStyle(playFill, 1));
    this.playBtnRect.on('pointerdown', () => this.launchSelectedLevel());

    // Floating Toast on map (below the world tabs)
    this.toastText = this.add
      .text(W / 2, 136, '', {
        fontFamily: UI_FONT,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fff08a',
        backgroundColor: '#0d0914ee',
        padding: { x: 14, y: 6 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(30)
      .setAlpha(0);

    this.refreshInfoDock();
    this.ready = true;

    if (reveal) {
      this.revealUntil = performance.now() + 1900;
      this.playWorld2Reveal();
    } else {
      this.cameras.main.fadeIn(150, 13, 9, 20);
      // Super Mario Unlock Animation when returning from a newly cleared level!
      if (justUnlocked !== null && justUnlocked >= 2 && justUnlocked <= MAX_LEVEL_ID) {
        if (worldOfLevel(justUnlocked) === world) {
          const newIdx = this.levels.findIndex((l) => l.id === justUnlocked);
          if (newIdx > 0) {
            this.time.delayedCall(350, () => {
              if (!this.scene.isActive()) return;
              SoundEngine.playUnlockFanfare();
              this.showToast(t.unlockedNext, 2800);
              this.walkDaveToNode(newIdx);
            });
          }
        }
      }
    }
  }

  private buildBackdrop(W: number, H: number): void {
    const world = this.world;
    if (world === 1) {
      this.add.image(W / 2, H / 2, 'bg-sky-bloodmoon').setScale(2).setDepth(0);
      this.bgFar = this.add.tileSprite(W / 2, H / 2 - 42, 480, 270, 'bg-far').setScale(2).setAlpha(0.75).setDepth(1);
      this.bgMid = this.add.tileSprite(W / 2, H / 2 - 20, 480, 270, 'bg-mid').setScale(2).setAlpha(0.55).setDepth(2);
      return;
    }

    const skyKey = this.textures.exists('bg-sky-jungle') ? 'bg-sky-jungle' : 'bg-sky-bloodmoon';
    const farKey = this.textures.exists('bg-far-jungle') ? 'bg-far-jungle' : 'bg-far';
    const midKey = this.textures.exists('bg-mid-jungle') ? 'bg-mid-jungle' : 'bg-mid';
    this.add.image(W / 2, H / 2, skyKey).setScale(2).setDepth(0);
    this.bgFar = this.add.tileSprite(W / 2, H / 2 - 42, 480, 270, farKey).setScale(2).setAlpha(0.8).setDepth(1);
    this.bgMid = this.add.tileSprite(W / 2, H / 2 - 20, 480, 270, midKey).setScale(2).setAlpha(0.62).setDepth(2);
    // Toxic green atmospheric wash over the jungle skyline
    this.add.rectangle(W / 2, H / 2, W, H, 0x0a3a2a, 0.22).setDepth(2.5);
  }

  private buildMapStatsPill(world: WorldId): void {
    const lives = SaveManager.getLives();
    const beans = SaveManager.getBeans();
    const accent = world === 1 ? 0xffbe3b : 0xa8ff3e;
    const c = this.add.container(634, 102).setDepth(21);

    let lifeIcon: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
    if (this.textures.exists('icon-life')) {
      lifeIcon = this.add.image(0, 0, 'icon-life').setScale(1.3);
    } else {
      lifeIcon = this.add
        .text(0, 0, '♥', {
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#ff4d6a',
        })
        .setResolution(2)
        .setOrigin(0.5);
    }
    const lifeTxt = this.add
      .text(0, 0, `x${lives}`, {
        fontFamily: MONO_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff7e8',
      })
      .setResolution(2)
      .setOrigin(0, 0.5);

    let beanIcon: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
    if (this.textures.exists('icon-bean')) {
      beanIcon = this.add.image(0, 0, 'icon-bean').setScale(1.4);
    } else {
      beanIcon = this.add
        .text(0, 0, '●', {
          fontFamily: UI_FONT,
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#c98a2b',
        })
        .setResolution(2)
        .setOrigin(0.5);
    }
    const beanTxt = this.add
      .text(0, 0, `${beans}/100`, {
        fontFamily: MONO_FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffd36b',
      })
      .setResolution(2)
      .setOrigin(0, 0.5);

    const lw = lifeIcon.displayWidth;
    const bw = beanIcon.displayWidth;
    const totalW = lw + 5 + lifeTxt.width + 16 + bw + 5 + beanTxt.width;
    let x = -totalW / 2;
    lifeIcon.setPosition(x + lw / 2, 0);
    x += lw + 5;
    lifeTxt.setPosition(x, 0);
    x += lifeTxt.width + 16;
    beanIcon.setPosition(x + bw / 2, 0);
    x += bw + 5;
    beanTxt.setPosition(x, 0);

    const bg = this.add
      .rectangle(0, 0, totalW + 30, 30, 0x0d0914, 0.94)
      .setStrokeStyle(2, accent, 0.75);
    c.add([bg, lifeIcon, lifeTxt, beanIcon, beanTxt]);
  }

  private buildWorldTabs(t: ReturnType<typeof SaveManager.t>): void {
    const tabY = 102;
    const tabW = 250;
    const tabH = 30;
    const world2Unlocked = SaveManager.isWorldUnlocked(2);
    const label1 = `${t.worldShort} 1: ${t.world1Name}`;
    const label2 = `${t.worldShort} 2: ${t.world2Name}`;

    this.createWorldTab(18 + tabW / 2, tabY, tabW, tabH, 1, label1, false, this.world === 1);
    this.createWorldTab(18 + tabW + 8 + tabW / 2, tabY, tabW, tabH, 2, label2, !world2Unlocked, this.world === 2);

    this.add
      .text(942, tabY, t.switchWorldHint, {
        fontFamily: MONO_FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#8f8baa',
      })
      .setResolution(2)
      .setOrigin(1, 0.5)
      .setDepth(22);
  }

  private createWorldTab(
    x: number,
    y: number,
    w: number,
    h: number,
    world: WorldId,
    label: string,
    locked: boolean,
    selected: boolean,
  ): void {
    const baseFill = locked ? 0x15121f : selected ? (world === 1 ? 0xb01628 : 0x1a7a4d) : 0x1d1830;
    const stroke = locked ? 0x39344c : selected ? 0xffbe3b : 0x4a4560;
    const rect = this.add
      .rectangle(x, y, w, h, baseFill, 0.97)
      .setStrokeStyle(2, stroke)
      .setInteractive({ useHandCursor: true })
      .setDepth(21);

    const textColor = locked ? '#6e6a87' : selected ? '#fff7e8' : '#c9c4de';
    this.add
      .text(x + (locked ? -7 : 0), y, label, {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: textColor,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(22);

    if (locked) {
      this.add.image(x + w / 2 - 13, y, 'map-lock').setScale(1.1).setDepth(22);
    }

    rect.on('pointerover', () => {
      if (!selected) rect.setFillStyle(locked ? 0x221c2e : world === 1 ? 0x3a1a26 : 0x1f4034, 1);
    });
    rect.on('pointerout', () => rect.setFillStyle(baseFill, 0.97));
    rect.on('pointerdown', () => {
      SoundEngine.unlock();
      if (locked) {
        SoundEngine.playHit();
        this.showToast(SaveManager.t().world2Locked, 2400);
        return;
      }
      this.switchWorld(world);
    });
  }

  private toggleWorld(): void {
    if (this.switching) return;
    if (performance.now() < this.revealUntil) return;
    this.switchWorld(this.world === 1 ? 2 : 1);
  }

  private switchWorld(target: WorldId): void {
    if (this.switching || this.isWalking) return;
    if (target === this.world) return;
    if (performance.now() < this.revealUntil) return;
    const t = SaveManager.t();
    if (target === 2 && !SaveManager.isWorldUnlocked(2)) {
      SoundEngine.unlock();
      SoundEngine.playHit();
      this.showToast(t.world2Locked, 2400);
      return;
    }
    SoundEngine.unlock();
    SoundEngine.playMenuClick();
    this.switching = true;
    SaveManager.setLastSelectedWorld(target);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (!this.scene.isActive()) return;
      this.scene.restart({ world: target });
    });
    this.cameras.main.fadeOut(140, 13, 9, 20);
  }

  private buildWorld1Landmarks(): void {
    // Patrol shambler near LVL 1 Suburbs
    if (this.textures.exists('shambler-walk')) {
      const mapZ1 = this.add.sprite(74, 372, 'shambler-walk', 0).setScale(1.3).setDepth(8);
      this.playAnimSafe(mapZ1, 'shambler-walk');
      this.tweens.add({ targets: mapZ1, x: 146, duration: 3600, yoyo: true, repeat: -1, onYoyo: () => mapZ1.setFlipX(true), onRepeat: () => mapZ1.setFlipX(false) });
    }

    // Burning highway smoke puffs near LVL 2
    for (let i = 0; i < 3; i++) {
      const puff = this.add.circle(236 + i * 16, 200, 5, 0xf7631b, 0.6).setDepth(7);
      this.tweens.add({
        targets: puff,
        y: 168,
        alpha: 0,
        scale: 1.9,
        duration: 1300,
        delay: i * 420,
        repeat: -1,
      });
    }

    // Blinking neon café sign near LVL 3
    const neonGlow = this.add.circle(416, 326, 36, 0xff3884, 0.18).setDepth(5);
    this.tweens.add({ targets: neonGlow, alpha: 0.42, scale: 1.15, duration: 750, yoyo: true, repeat: -1 });

    // Brute patrolling near LVL 4 Office Park
    if (this.textures.exists('brute-walk')) {
      const mapBrute = this.add.sprite(572, 174, 'brute-walk', 0).setScale(1.2).setDepth(8);
      this.playAnimSafe(mapBrute, 'brute-walk');
      this.tweens.add({ targets: mapBrute, x: 616, duration: 2800, yoyo: true, repeat: -1, onYoyo: () => mapBrute.setFlipX(true), onRepeat: () => mapBrute.setFlipX(false) });
    }

    // Giant animated Doom-Harvester Mech hovering over LVL 6 Final Boss Helipad!
    if (this.textures.exists('mech-hover')) {
      const mapMech = this.add.sprite(858, 160, 'mech-hover', 0).setScale(1.15).setDepth(9);
      this.playAnimSafe(mapMech, 'mech-hover');
      this.tweens.add({ targets: mapMech, y: 150, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  // Jungle river + hanging vines drawn behind the roads
  private buildWorld2BaseDecor(): void {
    const g = this.add.graphics().setDepth(5);

    // Hanging vines along the top edge of the board
    const vineXs = [56, 168, 296, 452, 604, 742, 884];
    vineXs.forEach((vx, i) => {
      const len = 24 + ((i * 11) % 26);
      g.lineStyle(3, 0x1d6b3d, 0.9);
      g.beginPath();
      g.moveTo(vx, 141);
      for (let s = 0; s <= 6; s++) {
        const yy = 141 + (len * s) / 6;
        const xx = vx + Math.sin(s * 1.3 + i) * 4;
        g.lineTo(xx, yy);
      }
      g.strokePath();
      g.fillStyle(0x3fbf6a, 0.85);
      g.fillEllipse(vx + 4, 141 + len * 0.55, 7, 4);
      g.fillEllipse(vx - 4, 141 + len * 0.9, 6, 4);
    });

    // Toxic river winding along the bottom of the board
    const riverPath = (width: number, color: number, alpha: number) => {
      g.lineStyle(width, color, alpha);
      g.beginPath();
      for (let x = 6; x <= 954; x += 12) {
        const y = 420 + Math.sin(x * 0.055) * 3;
        if (x === 6) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    };
    riverPath(20, 0x04120d, 0.95);
    riverPath(14, 0x0e5a3f, 0.95);
    riverPath(5, 0x2bd16a, 0.55);
  }

  private buildWorld2Landmarks(): void {
    // Fireflies drifting across the jungle canopy
    for (let i = 0; i < 10; i++) {
      const fx = Phaser.Math.Between(60, 900);
      const fy = Phaser.Math.Between(170, 390);
      const fly = this.add.circle(fx, fy, 2, 0xd8ff5c, 0.35).setDepth(8);
      this.tweens.add({
        targets: fly,
        x: fx + Phaser.Math.Between(-22, 22),
        y: fy + Phaser.Math.Between(-16, 16),
        alpha: { from: 0.15, to: 0.9 },
        duration: Phaser.Math.Between(1300, 2600),
        delay: Phaser.Math.Between(0, 1200),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Bubbling toxic slime pool near LVL 2 (Toxic Bog)
    const pool = this.add.graphics().setDepth(7);
    pool.fillStyle(0x051a14, 0.95);
    pool.fillEllipse(332, 396, 88, 26);
    pool.fillStyle(0x128a56, 0.95);
    pool.fillEllipse(332, 396, 76, 19);
    pool.fillStyle(0x4dff8a, 0.7);
    pool.fillEllipse(322, 393, 34, 8);
    pool.fillStyle(0xa8ff3e, 0.75);
    pool.fillEllipse(302, 391, 10, 4);
    pool.fillEllipse(352, 392, 8, 4);
    pool.setAlpha(0.85);
    this.tweens.add({ targets: pool, alpha: 1, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    for (let i = 0; i < 4; i++) {
      const bx = 300 + i * 20;
      const bubble = this.add.circle(bx, 390, 3 + (i % 2), 0x9dffbf, 0.75).setDepth(8);
      this.tweens.add({
        targets: bubble,
        y: 372,
        alpha: 0,
        scale: 1.5,
        duration: 900 + i * 140,
        delay: i * 320,
        repeat: -1,
        ease: 'Quad.easeOut',
      });
    }

    // Patrolling sporeling near LVL 1 (Plantation) — falls back to a green-tinted shambler
    const sporeTex = this.textures.exists('sporeling-move')
      ? 'sporeling-move'
      : this.textures.exists('shambler-walk')
        ? 'shambler-walk'
        : null;
    if (sporeTex) {
      const patrol = this.add.sprite(174, 306, sporeTex, 0).setScale(1.35).setDepth(8);
      this.playAnimSafe(patrol, 'sporeling-move');
      if (sporeTex === 'shambler-walk') patrol.setTint(0x8cff6a);
      this.tweens.add({
        targets: patrol,
        x: 236,
        duration: 3200,
        yoyo: true,
        repeat: -1,
        onYoyo: () => patrol.setFlipX(true),
        onRepeat: () => patrol.setFlipX(false),
      });
    }

    // Smoking roastery chimney near LVL 3 (The Roastery)
    const roastery = this.add.graphics().setDepth(7);
    roastery.fillStyle(0x2a1b22, 1);
    roastery.fillRect(486, 306, 46, 34);
    roastery.lineStyle(2, 0x140c10, 1);
    roastery.strokeRect(486, 306, 46, 34);
    roastery.fillStyle(0x3d2a30, 1);
    roastery.fillRect(464, 276, 24, 64);
    roastery.lineStyle(2, 0x1a0f14, 1);
    roastery.strokeRect(464, 276, 24, 64);
    roastery.fillStyle(0xff8a1e, 0.95);
    roastery.fillRect(472, 310, 8, 12);
    roastery.fillStyle(0x5a3a40, 1);
    roastery.fillRect(462, 272, 28, 6);
    for (let i = 0; i < 5; i++) {
      const smoke = this.add
        .circle(476 + (i % 2) * 4, 266, 5 + i, i % 2 === 0 ? 0xb0a8a0 : 0xff9a4d, 0.55)
        .setDepth(8);
      this.tweens.add({
        targets: smoke,
        y: 214 - i * 4,
        x: smoke.x + (i % 2 === 0 ? -14 : 16),
        alpha: 0,
        scale: 2.1,
        duration: 1900,
        delay: i * 380,
        repeat: -1,
      });
    }

    // Blinking lab lights near LVL 4 (Secret Lab: Sector B)
    const lab = this.add.graphics().setDepth(7);
    lab.fillStyle(0x0d2029, 0.98);
    lab.fillRect(538, 128, 84, 42);
    lab.lineStyle(2, 0x2b7d96, 1);
    lab.strokeRect(538, 128, 84, 42);
    lab.lineStyle(2, 0x1c4b5c, 1);
    lab.lineBetween(562, 128, 562, 170);
    lab.lineBetween(594, 128, 594, 170);
    lab.lineStyle(2, 0x56c2ff, 0.8);
    lab.lineBetween(580, 128, 580, 120);
    const lightColors = [0xff2a4d, 0x56e8ff, 0xa8ff3e, 0xffbe3b];
    for (let i = 0; i < 4; i++) {
      const lx = 550 + i * 18;
      const light = this.add.rectangle(lx, 149, 9, 9, lightColors[i], 0.9).setDepth(8);
      this.tweens.add({
        targets: light,
        alpha: 0.12,
        duration: 380 + i * 90,
        delay: i * 170,
        yoyo: true,
        repeat: -1,
      });
    }
    const alarmGlow = this.add.circle(580, 149, 30, 0xff2a4d, 0.12).setDepth(6);
    this.tweens.add({ targets: alarmGlow, alpha: 0.3, scale: 1.2, duration: 900, yoyo: true, repeat: -1 });

    // Hovering VitaBean Hydra looming over LVL 6 (Final Boss) — fallback to a green-tinted mech
    const hydraTex = this.textures.exists('map2-hydra')
      ? 'map2-hydra'
      : this.textures.exists('mech-hover')
        ? 'mech-hover'
        : null;
    if (hydraTex) {
      const srcH = this.textures.get(hydraTex).getSourceImage().height || 72;
      const hydraScale = Math.min(1.1, 66 / srcH);
      const hydra = this.add.sprite(852, 154, hydraTex, 0).setScale(hydraScale).setDepth(9);
      this.playAnimSafe(hydra, hydraTex === 'map2-hydra' ? 'map2-hydra' : 'mech-hover');
      if (hydraTex !== 'map2-hydra') hydra.setTint(0x8affb0);
      this.tweens.add({
        targets: hydra,
        y: 148,
        x: 844,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private playWorld2Reveal(): void {
    const W = 960;
    const t = SaveManager.t();

    SoundEngine.playUnlockFanfare();
    this.cameras.main.flash(650, 168, 255, 190);
    this.cameras.main.shake(280, 0.007);

    // Full-screen toxic flash
    const flash = this.add.rectangle(W / 2, 270, W, 540, 0xb6ffd0, 0.82).setDepth(45);
    this.tweens.add({
      targets: flash,
      fillAlpha: 0,
      duration: 720,
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });

    // Big WORLD 2 banner
    const bannerTop = this.add
      .text(W / 2, 220, `${t.worldShort} 2`, {
        fontFamily: UI_FONT,
        fontSize: '62px',
        fontStyle: 'bold',
        color: '#a8ff3e',
        stroke: '#04200f',
        strokeThickness: 11,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(47)
      .setScale(0.5)
      .setAlpha(0);
    const bannerSub = this.add
      .text(W / 2, 284, t.world2Name, {
        fontFamily: UI_FONT,
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#fff7e8',
        stroke: '#04200f',
        strokeThickness: 8,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(47)
      .setScale(0.5)
      .setAlpha(0);

    this.tweens.add({ targets: [bannerTop, bannerSub], scale: 1, alpha: 1, duration: 320, ease: 'Back.easeOut' });
    this.time.delayedCall(1150, () => {
      if (!bannerTop.active) return;
      const topY = bannerTop.y - 18;
      const subY = bannerSub.y - 18;
      this.tweens.add({
        targets: bannerTop,
        alpha: 0,
        y: topY,
        duration: 420,
        ease: 'Quad.easeIn',
        onComplete: () => bannerTop.destroy(),
      });
      this.tweens.add({
        targets: bannerSub,
        alpha: 0,
        y: subY,
        duration: 420,
        ease: 'Quad.easeIn',
        onComplete: () => bannerSub.destroy(),
      });
    });

    // Roads fade in under the banner
    if (this.roadGraphics) {
      this.tweens.add({ targets: this.roadGraphics, alpha: 1, delay: 420, duration: 520, ease: 'Quad.easeOut' });
    }
    const dots = this.roadDots.map((rd) => rd.dot);
    if (dots.length > 0) {
      this.tweens.add({ targets: dots, alpha: 0.95, delay: 900, duration: 520 });
    }

    // Nodes pop in one by one
    this.nodeContainers.forEach((node, idx) => {
      this.tweens.add({
        targets: node,
        scale: 1,
        alpha: 1,
        delay: 780 + idx * 140,
        duration: 340,
        ease: 'Back.easeOut',
        onStart: () => SoundEngine.playMenuClick(),
      });
    });

    // Dave pops in at node 7 (World 2's first level)
    const daveDelay = 780 + this.nodeContainers.length * 140 + 80;
    this.tweens.add({
      targets: this.daveMarker,
      scale: 1.65,
      alpha: 1,
      delay: daveDelay,
      duration: 360,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (this.daveMarker.active) this.playAnimSafe(this.daveMarker, 'dave-idle', true);
      },
    });

    // Toast announcing the unlock
    this.time.delayedCall(900, () => {
      if (!this.scene.isActive()) return;
      this.showToast(t.world2Unlocked, 3400, '#a8ff3e');
    });
  }

  private walkDaveToNode(targetIdx: number): void {
    if (this.isWalking || targetIdx === this.selectedIdx) return;
    if (performance.now() < this.revealUntil) return;
    const target = this.levels[targetIdx];
    if (!target || !SaveManager.isLevelUnlocked(target.id)) return;

    this.isWalking = true;
    SoundEngine.playMenuClick();

    // Build step-by-step path along adjacent road nodes (just like Super Mario World!)
    const step = targetIdx > this.selectedIdx ? 1 : -1;
    const waypoints: number[] = [];
    for (let i = this.selectedIdx + step; step > 0 ? i <= targetIdx : i >= targetIdx; i += step) {
      waypoints.push(i);
    }

    const walkNext = () => {
      if (!this.scene.isActive()) return;
      const nextIdx = waypoints.shift();
      if (nextIdx === undefined) {
        this.isWalking = false;
        this.playAnimSafe(this.daveMarker, 'dave-idle');
        this.daveMarker.setFlipX(false);
        return;
      }
      const dest = this.levels[nextIdx];
      this.daveMarker.setFlipX(dest.mapX < this.daveMarker.x);
      this.playAnimSafe(this.daveMarker, 'dave-run', true);

      this.tweens.add({
        targets: this.daveMarker,
        x: dest.mapX,
        y: dest.mapY - 26,
        duration: 360,
        ease: 'Linear',
        onComplete: () => {
          if (!this.scene.isActive()) return;
          this.selectedIdx = nextIdx;
          SaveManager.setLastSelectedLevel(dest.id);
          this.selectRing.setPosition(dest.mapX, dest.mapY);
          this.refreshInfoDock();
          walkNext();
        },
      });
    };

    walkNext();
  }

  private levelTag(lvl: LevelConfig): string {
    const t = SaveManager.t();
    const n = levelNumberInWorld(lvl.id);
    return this.world === 1 ? `${t.levelShort} ${n}` : `${t.levelShort} 2-${n}`;
  }

  private refreshInfoDock(): void {
    const lvl = this.levels[this.selectedIdx];
    if (!lvl) return;
    const t = SaveManager.t();
    const lang = SaveManager.getLang();
    const stats = SaveManager.getData().levelStats[lvl.id];

    const tag = this.levelTag(lvl);
    const titleStr = lvl.isBossLevel
      ? `★ ${tag}: ${getLevelName(lvl, lang)}`
      : `${tag}: ${getLevelName(lvl, lang)}`;
    this.infoTitle.setText(titleStr);

    const bossLabel = lvl.miniBoss
      ? `${t.miniBossPrefix}: ${lang === 'de' ? lvl.miniBoss.nameDe : lvl.miniBoss.nameEn}`
      : `${t.bossBadge}: ${this.world === 1 ? t.bossName : t.boss2Name} (3 PHASES)`;

    const statStr = stats?.cleared
      ? `✓ ${t.cleared} • ${(stats.bestTimeMs! / 1000).toFixed(1)}s • ${stats.zombiesSplatted} ${t.splats}   |   ${bossLabel}`
      : bossLabel;
    this.infoSub.setText(statStr);

    // Golden Mugs for selected level + world total
    const mugs = SaveManager.getLevelMugs(lvl.id);
    const unlocked = SaveManager.isLevelUnlocked(lvl.id);
    for (let i = 0; i < 3; i++) {
      const icon = this.dockMugIcons[i];
      if (!icon) continue;
      const has = mugs[i];
      const slot = this.dockMugSlots[i];
      if (slot) {
        slot.setStrokeStyle(1, has ? 0xffbe3b : 0x5a5575, has ? (unlocked ? 0.95 : 0.5) : unlocked ? 0.7 : 0.4);
        slot.setAlpha(unlocked ? 1 : 0.55);
      }
      if (this.dockMugIconIsImage) {
        const img = icon as Phaser.GameObjects.Image;
        img.setFrame(has ? 1 : 0);
        img.setAlpha(has ? (unlocked ? 1 : 0.55) : unlocked ? 1 : 0.5);
      } else {
        const txt = icon as Phaser.GameObjects.Text;
        txt.setText(has ? '★' : '☆');
        txt.setColor(has ? '#ffbe3b' : '#8a86a0');
        txt.setAlpha(unlocked ? 1 : 0.5);
      }
    }
    this.dockMugCountText.setText(`${mugs.filter(Boolean).length}/3`);
    const worldIds = this.levels.map((l) => l.id);
    const worldMugs = SaveManager.countMugs(worldIds);
    const worldMugTotal = worldIds.length * MUGS_PER_LEVEL;
    this.dockWorldMugsText.setText(`${t.mugsLabel} ${worldMugs}/${worldMugTotal}`);

    const playTag = this.world === 1
      ? `${levelNumberInWorld(lvl.id)}`
      : `2-${levelNumberInWorld(lvl.id)}`;
    this.playBtnLabel.setFontSize(20);
    this.playBtnLabel.setText(
      lvl.isBossLevel ? `▶ ${t.bossBadge}` : `▶ ${t.playLevel} ${playTag}`,
    );
    if (this.playBtnLabel.width > 220) {
      this.playBtnLabel.setFontSize(Math.max(13, Math.floor((20 * 220) / this.playBtnLabel.width)));
    }
  }

  private launchSelectedLevel(): void {
    if (this.isWalking || this.switching) return;
    if (performance.now() < this.revealUntil) return;
    const lvl = this.levels[this.selectedIdx];
    if (!lvl || !SaveManager.isLevelUnlocked(lvl.id)) return;

    SoundEngine.unlock();
    SoundEngine.playMenuClick();
    if (InputManager.isTouchDevice()) {
      enterFullscreen();
    }
    SaveManager.setLastSelectedLevel(lvl.id);
    SaveManager.setLastSelectedWorld(this.world);

    if (lvl.id === 6) {
      this.scene.start('CutsceneScene', {
        mode: 'preboss',
        nextScene: 'GameScene',
        nextData: { level: 6, checkpoint: 0 },
      });
    } else if (lvl.id === 12) {
      this.scene.start('CutsceneScene', {
        mode: 'w2preboss',
        nextScene: 'GameScene',
        nextData: { level: 12, checkpoint: 0 },
      });
    } else {
      const save = SaveManager.getData();
      const cp = save.activeLevel === lvl.id ? save.activeCheckpoint : 0;
      this.scene.start('GameScene', { level: lvl.id, checkpoint: cp });
    }
  }

  private showToast(msg: string, duration = 2000, color = '#fff08a'): void {
    this.tweens.killTweensOf(this.toastText);
    this.toastText.setText(msg).setColor(color).setAlpha(1);
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: duration, duration: 400 });
  }

  private pollGamepadWorldSwitch(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    let lb = false;
    let rb = false;
    const pads = navigator.getGamepads();
    for (const p of pads) {
      if (!p || !p.connected) continue;
      if (p.buttons[4]?.pressed) lb = true;
      if (p.buttons[5]?.pressed) rb = true;
    }
    if ((lb && !this.prevPadLb) || (rb && !this.prevPadRb)) {
      this.toggleWorld();
    }
    this.prevPadLb = lb;
    this.prevPadRb = rb;
  }

  update(_time: number, delta: number): void {
    if (!this.ready) return;
    this.bgFar.tilePositionX += delta * 0.012;
    this.bgMid.tilePositionX += delta * 0.032;

    // Animate glowing sparks travelling along unlocked roads
    for (const rd of this.roadDots) {
      rd.t = (rd.t + delta * 0.00045) % 1;
      rd.dot.setPosition(
        Phaser.Math.Linear(rd.from.x, rd.to.x, rd.t),
        Phaser.Math.Linear(rd.from.y, rd.to.y, rd.t),
      );
    }

    // Periodic lightning flash over the dangerous side of the map
    this.lightningTimer -= delta;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = Phaser.Math.Between(3400, 6600);
      this.lightningFlash.setFillStyle(this.lightningColor, 0.3);
      this.tweens.add({ targets: this.lightningFlash, fillAlpha: 0, duration: 220 });
    }

    InputManager.update();
    const t = SaveManager.t();
    const padNow = InputManager.isGamepadConnected();
    if (padNow !== this.lastPadState) {
      this.lastPadState = padNow;
      this.hintText.setText(padNow ? t.controlsGamepad : t.controlsDesktop);
      this.hintText.setColor(padNow ? '#a8ff3e' : '#a3a2bd');
    }

    this.pollGamepadWorldSwitch();

    const lockedByReveal = performance.now() < this.revealUntil;

    // Keyboard & Gamepad Super Mario Map Walking!
    if (!this.isWalking && !this.switching && !lockedByReveal) {
      if (this.navCooldown > 0) {
        this.navCooldown -= delta;
      } else {
        let maxUnlockedIdx = 0;
        for (let i = this.levels.length - 1; i >= 0; i--) {
          if (SaveManager.isLevelUnlocked(this.levels[i].id)) {
            maxUnlockedIdx = i;
            break;
          }
        }
        if (InputManager.right && this.selectedIdx < maxUnlockedIdx) {
          this.navCooldown = 260;
          this.walkDaveToNode(this.selectedIdx + 1);
        } else if (InputManager.left && this.selectedIdx > 0) {
          this.navCooldown = 260;
          this.walkDaveToNode(this.selectedIdx - 1);
        }
      }

      if (InputManager.confirmJustPressed || InputManager.jumpJustPressed) {
        this.launchSelectedLevel();
      }
    }
  }

  private makeSmallBtn(
    x: number,
    y: number,
    w: number,
    text: string,
    bgColor: number,
    borderColor: number,
    onClick: () => void,
  ): { rect: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text } {
    const rect = this.add
      .rectangle(x, y, w, 34, bgColor, 0.94)
      .setStrokeStyle(2, borderColor)
      .setInteractive({ useHandCursor: true })
      .setDepth(21);
    const label = this.add
      .text(x, y, text, {
        fontFamily: UI_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fff7e8',
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(22);

    rect.on('pointerover', () => {
      rect.setFillStyle(Phaser.Display.Color.IntegerToColor(bgColor).brighten(18).color, 1);
    });
    rect.on('pointerout', () => rect.setFillStyle(bgColor, 0.94));
    rect.on('pointerdown', onClick);
    return { rect, label };
  }
}
