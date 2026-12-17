import Phaser from 'phaser';
import { InputManager, VirtualState } from '../systems/InputManager';
import { SaveManager } from '../systems/SaveManager';
import { SoundEngine } from '../audio/SoundEngine';
import { WeaponType } from '../entities/Player';
import { isFullscreen, toggleFullscreen } from '../systems/Fullscreen';
import { MAX_LEVEL, isWorldFinalLevel, levelNumberInWorld, worldOfLevel } from '../data/levels';

const UI_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono", "Fira Code", "Courier New", monospace';

export interface HudSnapshot {
  levelId: number;
  hp: number;
  maxHp: number;
  weapon: WeaponType;
  weaponRatio: number;
  splats: number;
  combo: number;
  comboRatio: number;
  bossActive: boolean;
  bossLabel: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2 | 3;
  /** Lives left (SaveManager.getLives()). */
  lives: number;
  /** Beans towards the next extra life (0..BEANS_PER_LIFE-1). */
  beans: number;
  /** Golden Mugs collected in this run (length 3). */
  mugs: boolean[];
  /** Golden Mugs already saved for this level from earlier clears (length 3). */
  mugsSaved: boolean[];
}

/** Emitted by GameScene as 'hud-game-over' when the last life is lost (save already reset). */
export interface GameOverPayload {
  levelId: number;
  world: 1 | 2;
  /** First level of the world the player is sent back to (1 or 7). */
  restartLevel: number;
}

export interface LevelClearPayload {
  levelId: number;
  isBoss: boolean;
  unlockedNew: boolean;
  elapsedMs: number;
  splats: number;
  deaths: number;
  maxCombo: number;
  /** Golden Mugs collected in this run (length 3) and the saved total for this level after merging. */
  mugs: boolean[];
  mugsSaved: boolean[];
  /** Beans picked up in this run. */
  beansCollected: number;
}

interface TouchZone {
  control: keyof VirtualState;
  rect: Phaser.Geom.Rectangle;
  bg: Phaser.GameObjects.Rectangle;
  baseColor: number;
  activeColor: number;
}

export class HudScene extends Phaser.Scene {
  private hpIcons: Phaser.GameObjects.Sprite[] = [];
  private weaponText!: Phaser.GameObjects.Text;
  private weaponBarBg!: Phaser.GameObjects.Rectangle;
  private weaponBarFill!: Phaser.GameObjects.Rectangle;
  private splatText!: Phaser.GameObjects.Text;
  private comboContainer!: Phaser.GameObjects.Container;
  private comboText!: Phaser.GameObjects.Text;
  private comboBarFill!: Phaser.GameObjects.Rectangle;
  private lastCombo = 0;

  private toastText!: Phaser.GameObjects.Text;
  private hurtFlash!: Phaser.GameObjects.Rectangle;
  private sfxText!: Phaser.GameObjects.Text;
  private musText!: Phaser.GameObjects.Text;
  private fsText!: Phaser.GameObjects.Text;
  private lastGamepadConnected = false;

  private bossContainer!: Phaser.GameObjects.Container;
  private bossBarFill!: Phaser.GameObjects.Rectangle;
  private bossNameText!: Phaser.GameObjects.Text;

  private touchContainer!: Phaser.GameObjects.Container;
  private touchZones: TouchZone[] = [];
  private pauseModal: Phaser.GameObjects.Container | null = null;
  private clearModal: Phaser.GameObjects.Container | null = null;
  private gameOverModal: Phaser.GameObjects.Container | null = null;
  private gameOverClosing = false;
  private gameOverReadyAt = 0;
  private firstSnapDone = false;

  // Lives / beans / Golden Mug HUD row
  private livesContainer!: Phaser.GameObjects.Container;
  private lifeFlash!: Phaser.GameObjects.Rectangle;
  private lifeIcon!: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
  private lifeIconIsImage = false;
  private lifeText!: Phaser.GameObjects.Text;
  private beanIcon!: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
  private beanIconIsImage = false;
  private beanText!: Phaser.GameObjects.Text;
  private mugIcons: Array<Phaser.GameObjects.Image | Phaser.GameObjects.Text> = [];
  private mugIconIsImage = false;
  private lastLives = -1;
  private lastBeans = -1;
  private lastMugs: boolean[] = [false, false, false];
  private lastMugsSaved: boolean[] = [false, false, false];
  private readonly livesBaseX = 30;

  constructor() {
    super('HudScene');
  }

  create(): void {
    const W = 960;
    const H = 540;
    const t = SaveManager.t();

    this.input.addPointer(3);
    this.hpIcons = [];
    this.pauseModal = null;
    this.clearModal = null;
    this.gameOverModal = null;
    this.gameOverClosing = false;
    this.gameOverReadyAt = 0;
    this.firstSnapDone = false;
    this.lastLives = -1;
    this.lastBeans = -1;
    this.lastMugs = [false, false, false];
    this.lastMugsSaved = [false, false, false];

    this.hurtFlash = this.add.rectangle(W / 2, H / 2, W, H, 0xff0f2b, 0).setDepth(5);

    for (let i = 0; i < 5; i++) {
      const mug = this.add.sprite(30 + i * 32, 30, 'pickup-coffee', 0).setScale(2);
      mug.setDepth(10);
      this.hpIcons.push(mug);
    }

    this.weaponText = this.add
      .text(18, 52, t.weapons.stapler, {
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffbe3b',
        stroke: '#0d0914',
        strokeThickness: 4,
      })
      .setResolution(2);

    this.weaponBarBg = this.add
      .rectangle(18, 76, 166, 8, 0x0d0914, 0.88)
      .setStrokeStyle(1, 0x646282)
      .setOrigin(0, 0.5)
      .setVisible(false);
    this.weaponBarFill = this.add
      .rectangle(18, 76, 166, 8, 0x38e8ff, 1)
      .setOrigin(0, 0.5)
      .setVisible(false);

    this.createHudCounterRow();

    this.splatText = this.add
      .text(W - 234, 28, `${t.splats}: 0`, {
        fontFamily: MONO_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ff4d6a',
        stroke: '#0d0914',
        strokeThickness: 5,
      })
      .setResolution(2)
      .setOrigin(1, 0.5);

    const fsBtn = this.add
      .rectangle(W - 196, 28, 42, 34, 0x0d0914, 0.85)
      .setStrokeStyle(2, 0x56c2ff)
      .setInteractive({ useHandCursor: true });
    this.fsText = this.add
      .text(W - 196, 28, isFullscreen() ? 'EXIT' : 'FULL', {
        fontFamily: UI_FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#56c2ff',
      })
      .setResolution(2)
      .setOrigin(0.5);
    fsBtn.on('pointerdown', async () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      await toggleFullscreen();
      this.fsText.setText(isFullscreen() ? 'EXIT' : 'FULL');
    });

    // Separate SFX Mute Button
    const sfxBtn = this.add
      .rectangle(W - 144, 28, 48, 34, 0x0d0914, 0.85)
      .setStrokeStyle(2, SoundEngine.isSfxMuted() ? 0x9e2835 : 0xa8ff3e)
      .setInteractive({ useHandCursor: true });
    this.sfxText = this.add
      .text(W - 144, 28, SoundEngine.isSfxMuted() ? 'SFX✕' : 'SFX', {
        fontFamily: UI_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: SoundEngine.isSfxMuted() ? '#ff4d6a' : '#fff7e8',
      })
      .setResolution(2)
      .setOrigin(0.5);
    sfxBtn.on('pointerdown', () => {
      SoundEngine.unlock();
      const muted = SoundEngine.toggleSfxMute();
      this.sfxText.setText(muted ? 'SFX✕' : 'SFX').setColor(muted ? '#ff4d6a' : '#fff7e8');
      sfxBtn.setStrokeStyle(2, muted ? 0x9e2835 : 0xa8ff3e);
      if (!muted) SoundEngine.playMenuClick();
    });

    // Separate MUSIC Mute Button
    const musBtn = this.add
      .rectangle(W - 88, 28, 50, 34, 0x0d0914, 0.85)
      .setStrokeStyle(2, SoundEngine.isMusicMuted() ? 0x9e2835 : 0xa8ff3e)
      .setInteractive({ useHandCursor: true });
    this.musText = this.add
      .text(W - 88, 28, SoundEngine.isMusicMuted() ? 'MUS✕' : 'MUS', {
        fontFamily: UI_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: SoundEngine.isMusicMuted() ? '#ff4d6a' : '#fff7e8',
      })
      .setResolution(2)
      .setOrigin(0.5);
    musBtn.on('pointerdown', () => {
      SoundEngine.unlock();
      const muted = SoundEngine.toggleMusicMute();
      this.musText.setText(muted ? 'MUS✕' : 'MUS').setColor(muted ? '#ff4d6a' : '#fff7e8');
      musBtn.setStrokeStyle(2, muted ? 0x9e2835 : 0xa8ff3e);
    });

    const pauseBtn = this.add
      .rectangle(W - 34, 28, 44, 34, 0x0d0914, 0.85)
      .setStrokeStyle(2, 0xffbe3b)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(W - 34, 28, 'II', {
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffbe3b',
      })
      .setResolution(2)
      .setOrigin(0.5);
    pauseBtn.on('pointerdown', () => {
      SoundEngine.playMenuClick();
      this.togglePauseModal();
    });

    this.comboContainer = this.add.container(W - 118, 68).setVisible(false);
    this.comboText = this.add
      .text(0, 0, '2x BRUTAL!', {
        fontFamily: UI_FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffbe3b',
        stroke: '#0d0914',
        strokeThickness: 5,
      })
      .setResolution(2)
      .setOrigin(0.5);
    const comboBg = this.add.rectangle(0, 17, 130, 6, 0x0d0914, 0.85);
    this.comboBarFill = this.add.rectangle(-65, 17, 130, 6, 0xff1e38, 1).setOrigin(0, 0.5);
    this.comboContainer.add([this.comboText, comboBg, this.comboBarFill]);

    // Boss & Mini-Boss Health Bar (clean spacing with both SFX & MUS buttons!)
    this.bossContainer = this.add.container(W / 2 - 46, 42).setVisible(false);
    const bossPanel = this.add
      .rectangle(0, 0, 344, 46, 0x0d0914, 0.94)
      .setStrokeStyle(3, 0xff1e38);
    this.bossNameText = this.add
      .text(0, -12, t.bossName, {
        fontFamily: UI_FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffbe3b',
      })
      .setResolution(2)
      .setOrigin(0.5);
    const bossBarBg = this.add.rectangle(0, 11, 314, 13, 0x3b0c16, 1);
    this.bossBarFill = this.add
      .rectangle(-157, 11, 314, 13, 0xff1e38, 1)
      .setOrigin(0, 0.5);
    this.bossContainer.add([bossPanel, this.bossNameText, bossBarBg, this.bossBarFill]);

    this.toastText = this.add
      .text(W / 2, 144, '', {
        fontFamily: UI_FONT,
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#fff08a',
        backgroundColor: '#0d0914dd',
        padding: { x: 16, y: 8 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setAlpha(0);

    this.buildTouchControls(W, H);

    const gameScene = this.scene.get('GameScene');
    gameScene.events.on('hud-update', this.applySnapshot, this);
    gameScene.events.on('hud-toast', this.showToast, this);
    gameScene.events.on('hud-hurt-flash', this.flashBlood, this);
    gameScene.events.on('hud-toggle-pause', this.togglePauseModal, this);
    gameScene.events.on('hud-level-clear', this.showLevelClearCard, this);
    gameScene.events.on('hud-game-over', this.showGameOverCard, this);

    this.input.keyboard?.on('keydown-ENTER', this.onGameOverConfirmKey, this);
    this.input.keyboard?.on('keydown-SPACE', this.onGameOverConfirmKey, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameScene.events.off('hud-update', this.applySnapshot, this);
      gameScene.events.off('hud-toast', this.showToast, this);
      gameScene.events.off('hud-hurt-flash', this.flashBlood, this);
      gameScene.events.off('hud-toggle-pause', this.togglePauseModal, this);
      gameScene.events.off('hud-level-clear', this.showLevelClearCard, this);
      gameScene.events.off('hud-game-over', this.showGameOverCard, this);
      this.input.keyboard?.off('keydown-ENTER', this.onGameOverConfirmKey, this);
      this.input.keyboard?.off('keydown-SPACE', this.onGameOverConfirmKey, this);
      InputManager.resetVirtual();
    });
  }

  private createHudCounterRow(): void {
    const rowY = 104;

    this.add
      .rectangle(10, 88, 224, 32, 0x0d0914, 0.62)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x3b3350, 0.9)
      .setDepth(9);

    // Lives: icon + xN (in a container so it can pop / shake as one unit)
    this.livesContainer = this.add.container(this.livesBaseX, rowY).setDepth(12);
    this.lifeFlash = this.add.rectangle(12, 0, 66, 28, 0xa8ff3e, 0);
    this.livesContainer.add(this.lifeFlash);
    if (this.textures.exists('icon-life')) {
      this.lifeIcon = this.add.image(0, 0, 'icon-life').setScale(1.5);
      this.lifeIconIsImage = true;
    } else {
      this.lifeIcon = this.add
        .text(0, 0, '♥', {
          fontFamily: UI_FONT,
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#ff4d6a',
        })
        .setResolution(2)
        .setOrigin(0.5);
      this.lifeIconIsImage = false;
    }
    this.lifeText = this.add
      .text(13, 0, 'x5', {
        fontFamily: MONO_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff7e8',
        stroke: '#0d0914',
        strokeThickness: 3,
      })
      .setResolution(2)
      .setOrigin(0, 0.5);
    this.livesContainer.add([this.lifeIcon, this.lifeText]);

    // Beans: icon + N/100
    if (this.textures.exists('icon-bean')) {
      this.beanIcon = this.add.image(82, rowY, 'icon-bean').setScale(1.5).setDepth(12);
      this.beanIconIsImage = true;
    } else {
      this.beanIcon = this.add
        .text(82, rowY, '●', {
          fontFamily: UI_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#c98a2b',
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(12);
      this.beanIconIsImage = false;
    }
    this.beanText = this.add
      .text(93, rowY, '0/100', {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffd36b',
        stroke: '#0d0914',
        strokeThickness: 3,
      })
      .setResolution(2)
      .setOrigin(0, 0.5)
      .setDepth(12);

    // Golden Mug slots (3)
    this.mugIcons = [];
    const mugTexOk = this.textures.exists('icon-mug');
    this.mugIconIsImage = mugTexOk;
    for (let i = 0; i < 3; i++) {
      const mx = 159 + i * 25;
      if (mugTexOk) {
        this.mugIcons.push(this.add.image(mx, rowY, 'icon-mug', 0).setScale(1.55).setDepth(12));
      } else {
        this.mugIcons.push(
          this.add
            .text(mx, rowY, '☆', {
              fontFamily: UI_FONT,
              fontSize: '21px',
              fontStyle: 'bold',
              color: '#4a445e',
              stroke: '#0d0914',
              strokeThickness: 3,
            })
            .setResolution(2)
            .setOrigin(0.5)
            .setDepth(12),
        );
      }
    }

    this.updateHudCounters(SaveManager.getLives(), SaveManager.getBeans(), [false, false, false], [false, false, false], false);
  }

  private updateHudCounters(
    lives: number,
    beans: number,
    mugs: boolean[],
    mugsSaved: boolean[],
    animate: boolean,
  ): void {
    this.lifeText.setText(`x${lives}`);
    this.beanText.setText(`${beans}/100`);

    if (animate) {
      if (this.lastLives >= 0 && lives > this.lastLives) {
        // Life gained: pop + green flash
        this.tweens.killTweensOf(this.livesContainer);
        this.livesContainer.setScale(1.4);
        this.tweens.add({ targets: this.livesContainer, scale: 1, duration: 360, ease: 'Back.easeOut' });
        this.tweens.killTweensOf(this.lifeFlash);
        this.lifeFlash.setFillStyle(0xa8ff3e, 1).setAlpha(0.75);
        this.tweens.add({ targets: this.lifeFlash, alpha: 0, duration: 520, ease: 'Quad.easeOut' });
        this.lifeText.setColor('#a8ff3e');
        this.time.delayedCall(360, () => {
          if (this.lifeText.active) this.lifeText.setColor('#fff7e8');
        });
      } else if (this.lastLives >= 0 && lives < this.lastLives) {
        // Life lost: red shake
        this.tweens.killTweensOf(this.livesContainer);
        this.livesContainer.setX(this.livesBaseX);
        this.tweens.add({
          targets: this.livesContainer,
          x: this.livesBaseX + 5,
          duration: 45,
          yoyo: true,
          repeat: 5,
          onComplete: () => {
            if (this.livesContainer.active) this.livesContainer.setX(this.livesBaseX);
          },
        });
        this.tweens.killTweensOf(this.lifeFlash);
        this.lifeFlash.setFillStyle(0xff1e38, 1).setAlpha(0.85);
        this.tweens.add({ targets: this.lifeFlash, alpha: 0, duration: 480, ease: 'Quad.easeOut' });
        this.lifeText.setColor('#ff4d6a');
        this.time.delayedCall(420, () => {
          if (this.lifeText.active) this.lifeText.setColor('#fff7e8');
        });
      }

      if (this.lastBeans >= 0 && beans > this.lastBeans) {
        // Bean counter tick bump
        this.tweens.killTweensOf(this.beanText);
        this.beanText.setScale(1.32);
        this.tweens.add({ targets: this.beanText, scale: 1, duration: 260, ease: 'Back.easeOut' });
        this.beanText.setColor('#fff08a');
        this.time.delayedCall(240, () => {
          if (this.beanText.active) this.beanText.setColor('#ffd36b');
        });
        const beanBase = this.beanIconIsImage ? 1.5 : 1;
        this.tweens.killTweensOf(this.beanIcon);
        this.tweens.add({
          targets: this.beanIcon,
          scale: { from: beanBase * 1.35, to: beanBase },
          duration: 240,
          ease: 'Back.easeOut',
        });
      }
    }

    for (let i = 0; i < 3; i++) {
      const icon = this.mugIcons[i];
      if (!icon) continue;
      const run = Boolean(mugs[i]);
      const saved = Boolean(mugsSaved[i]);
      if (this.mugIconIsImage) {
        const img = icon as Phaser.GameObjects.Image;
        if (run) {
          img.setFrame(1).clearTint().setAlpha(1);
        } else if (saved) {
          img.setFrame(1).setTint(0xcf9a45).setAlpha(0.88);
        } else {
          img.setFrame(0).clearTint().setAlpha(0.6);
        }
      } else {
        const txt = icon as Phaser.GameObjects.Text;
        txt.setText(run || saved ? '★' : '☆');
        txt.setColor(run ? '#ffbe3b' : saved ? '#c49a4f' : '#4a445e');
        txt.setAlpha(run ? 1 : saved ? 0.9 : 0.7);
      }

      const prevRun = Boolean(this.lastMugs[i]);
      const prevSaved = Boolean(this.lastMugsSaved[i]);
      const newlyFilled = animate && ((run && !prevRun) || (!run && saved && !prevSaved && !prevRun));
      if (newlyFilled) {
        const base = this.mugIconIsImage ? 1.55 : 1;
        this.tweens.killTweensOf(icon);
        icon.setScale(base * 1.8);
        this.tweens.add({ targets: icon, scale: base, duration: 420, ease: 'Back.easeOut' });
        this.goldBurst(icon.x, icon.y);
      }
    }

    this.lastLives = lives;
    this.lastBeans = beans;
    this.lastMugs = [Boolean(mugs[0]), Boolean(mugs[1]), Boolean(mugs[2])];
    this.lastMugsSaved = [Boolean(mugsSaved[0]), Boolean(mugsSaved[1]), Boolean(mugsSaved[2])];
  }

  private goldBurst(x: number, y: number): void {
    const flash = this.add.circle(x, y, 12, 0xffe14a, 0.75).setDepth(11);
    this.tweens.add({
      targets: flash,
      scale: 2.3,
      alpha: 0,
      duration: 380,
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });
    const ring = this.add.circle(x, y, 12, 0x000000, 0).setStrokeStyle(2, 0xffd36b, 0.95).setDepth(11);
    this.tweens.add({
      targets: ring,
      scale: 2.6,
      alpha: 0,
      duration: 440,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
    for (let i = 0; i < 7; i++) {
      const ang = (Math.PI * 2 * i) / 7 + Phaser.Math.FloatBetween(-0.25, 0.25);
      const dist = Phaser.Math.Between(24, 44);
      const p = this.add.rectangle(x, y, 4, 4, i % 2 === 0 ? 0xffe14a : 0xfff7e8).setDepth(11);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        angle: Phaser.Math.Between(-200, 200),
        alpha: 0,
        duration: 460,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private flashBlood(): void {
    this.tweens.killTweensOf(this.hurtFlash);
    this.hurtFlash.setFillStyle(0xff0f2b, 0.38);
    this.tweens.add({
      targets: this.hurtFlash,
      fillAlpha: 0,
      duration: 340,
      ease: 'Quad.easeOut',
    });
  }

  private buildTouchControls(W: number, H: number): void {
    this.touchContainer = this.add.container(0, 0).setDepth(30);
    this.touchZones = [];

    this.lastGamepadConnected = InputManager.isGamepadConnected();
    const mode = SaveManager.getData().settings.touchControls;
    const showTouch =
      mode === 'always' ||
      (mode === 'auto' && InputManager.isTouchDevice() && !this.lastGamepadConnected);
    this.touchContainer.setVisible(showTouch);

    const lang = SaveManager.getLang();
    const addTouchBtn = (
      control: keyof VirtualState,
      x: number,
      y: number,
      w: number,
      h: number,
      label: string,
      baseColor: number,
      activeColor: number,
    ) => {
      const bg = this.add
        .rectangle(x, y, w, h, baseColor, 0.42)
        .setStrokeStyle(3, 0xfff7e8, 0.72);
      const txt = this.add
        .text(x, y, label, {
          fontFamily: UI_FONT,
          fontSize: label.length > 2 ? '18px' : '30px',
          fontStyle: 'bold',
          color: '#fff7e8',
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setAlpha(0.92);
      this.touchContainer.add([bg, txt]);
      this.touchZones.push({
        control,
        rect: new Phaser.Geom.Rectangle(x - w / 2, y - h / 2, w, h),
        bg,
        baseColor,
        activeColor,
      });
    };

    addTouchBtn('left', 74, H - 68, 108, 92, '◀', 0x252138, 0x5a6988);
    addTouchBtn('right', 196, H - 68, 108, 92, '▶', 0x252138, 0x5a6988);
    addTouchBtn('jump', W - 200, H - 68, 114, 92, lang === 'de' ? 'SPRING' : 'JUMP', 0x2a6f4e, 0x5ca946);
    addTouchBtn('shoot', W - 74, H - 68, 114, 92, lang === 'de' ? 'FEUER' : 'SHOOT', 0x8a1422, 0xff1e38);

    const refreshPointers = () => {
      if (!this.touchContainer.visible || this.pauseModal || this.clearModal || this.gameOverModal) {
        InputManager.resetVirtual();
        return;
      }
      const next: VirtualState = { left: false, right: false, jump: false, shoot: false };
      const pointers = [
        this.input.pointer1,
        this.input.pointer2,
        this.input.pointer3,
        this.input.pointer4,
        this.input.activePointer,
      ];
      for (const p of pointers) {
        if (!p || !p.isDown) continue;
        for (const z of this.touchZones) {
          if (z.rect.contains(p.x, p.y)) {
            next[z.control] = true;
          }
        }
      }
      for (const z of this.touchZones) {
        const active = next[z.control];
        InputManager.setVirtual(z.control, active);
        z.bg.setFillStyle(active ? z.activeColor : z.baseColor, active ? 0.78 : 0.42);
      }
    };

    this.input.on('pointerdown', () => {
      SoundEngine.unlock();
      refreshPointers();
    });
    this.input.on('pointermove', refreshPointers);
    this.input.on('pointerup', refreshPointers);
    this.input.on('pointerupoutside', refreshPointers);
  }

  private applySnapshot(snap: HudSnapshot): void {
    const t = SaveManager.t();
    this.fsText.setText(isFullscreen() ? 'EXIT' : 'FULL');

    const animateCounters = this.firstSnapDone;
    this.firstSnapDone = true;
    this.updateHudCounters(
      typeof snap.lives === 'number' ? snap.lives : SaveManager.getLives(),
      typeof snap.beans === 'number' ? snap.beans : SaveManager.getBeans(),
      [Boolean(snap.mugs?.[0]), Boolean(snap.mugs?.[1]), Boolean(snap.mugs?.[2])],
      [Boolean(snap.mugsSaved?.[0]), Boolean(snap.mugsSaved?.[1]), Boolean(snap.mugsSaved?.[2])],
      animateCounters,
    );

    const padNow = InputManager.isGamepadConnected();
    if (padNow !== this.lastGamepadConnected) {
      this.lastGamepadConnected = padNow;
      const mode = SaveManager.getData().settings.touchControls;
      if (mode === 'auto') {
        this.touchContainer.setVisible(InputManager.isTouchDevice() && !padNow);
        if (padNow) InputManager.resetVirtual();
      }
      if (padNow) {
        this.showToast(t.controllerConnected, 2400);
      }
    }

    for (let i = 0; i < this.hpIcons.length; i++) {
      const filled = i < snap.hp;
      this.hpIcons[i].setAlpha(filled ? 1 : 0.2);
      this.hpIcons[i].setTint(filled ? 0xffffff : 0x554444);
    }

    const wColors: Record<WeaponType, string> = {
      stapler: '#ffbe3b',
      spread: '#f7631b',
      rapid: '#2ce0ff',
      laser: '#ff1e38',
      flame: '#ff8a1e',
      rail: '#9ff6ff',
      grenade: '#a8ff3e',
    };
    this.weaponText.setText(t.weapons[snap.weapon]);
    this.weaponText.setColor(wColors[snap.weapon]);

    if (snap.weapon !== 'stapler') {
      this.weaponBarBg.setVisible(true);
      this.weaponBarFill.setVisible(true);
      this.weaponBarFill.setDisplaySize(Math.max(2, 166 * snap.weaponRatio), 8);
      this.weaponBarFill.setFillStyle(Phaser.Display.Color.HexStringToColor(wColors[snap.weapon]).color);
    } else {
      this.weaponBarBg.setVisible(false);
      this.weaponBarFill.setVisible(false);
    }

    this.splatText.setText(`${t.splats}: ${snap.splats}`);

    if (snap.combo >= 2) {
      this.comboContainer.setVisible(true);
      const tier =
        snap.combo >= 6
          ? t.combos.tier3
          : snap.combo >= 4
            ? t.combos.tier2
            : t.combos.tier1;
      this.comboText.setText(`${snap.combo}x ${tier}`);
      this.comboText.setColor(snap.combo >= 4 ? '#ff1e38' : '#ffbe3b');
      this.comboBarFill.setFillStyle(snap.combo >= 4 ? 0xff1e38 : 0xffbe3b);
      this.comboBarFill.setDisplaySize(Math.max(2, 130 * snap.comboRatio), 6);

      if (snap.combo > this.lastCombo) {
        this.tweens.killTweensOf(this.comboContainer);
        this.comboContainer.setScale(1.28);
        this.tweens.add({
          targets: this.comboContainer,
          scale: 1,
          duration: 180,
          ease: 'Back.easeOut',
        });
      }
    } else {
      this.comboContainer.setVisible(false);
    }
    this.lastCombo = snap.combo;

    this.bossContainer.setVisible(snap.bossActive);
    if (snap.bossActive) {
      const ratio = Phaser.Math.Clamp(snap.bossHp / snap.bossMaxHp, 0, 1);
      this.bossBarFill.setDisplaySize(Math.max(0, 314 * ratio), 13);
      this.bossBarFill.setFillStyle(
        snap.bossPhase === 3 ? 0xff1e38 : snap.bossPhase === 2 ? 0xf7631b : 0xcc182b,
      );
      this.bossNameText.setText(snap.bossLabel);
      this.bossNameText.setFontSize(snap.bossLabel.length > 34 ? 11 : 13);
    }
  }

  private showToast(msg: string, duration = 2200): void {
    this.tweens.killTweensOf(this.toastText);
    this.toastText.setText(msg).setAlpha(1).setY(144);
    this.tweens.add({
      targets: this.toastText,
      alpha: 0,
      delay: duration,
      duration: 450,
    });
  }

  private showLevelClearCard(payload: LevelClearPayload): void {
    if (this.clearModal || this.gameOverModal) return;
    const W = 960;
    const H = 540;
    const t = SaveManager.t();
    const c = this.add.container(0, 0).setDepth(80);

    const world = worldOfLevel(payload.levelId);
    const numInWorld = levelNumberInWorld(payload.levelId);
    const lvlTag = world === 2 ? `${t.levelShort} 2-${numInWorld}` : `${t.levelShort} ${numInWorld}`;
    const isGameComplete = payload.isBoss && payload.levelId === 12;
    const isWorld1Final = payload.isBoss && payload.levelId === 6;

    const runMugs = [Boolean(payload.mugs?.[0]), Boolean(payload.mugs?.[1]), Boolean(payload.mugs?.[2])];
    const savedPrev = payload.mugsSaved ?? [];
    const mergedSaved = [0, 1, 2].map((i) => runMugs[i] || Boolean(savedPrev[i]));
    const savedCount = mergedSaved.filter(Boolean).length;
    const beansCollected = Math.max(0, Math.floor(payload.beansCollected ?? 0));
    const allMugs = savedCount >= 3;

    const cardH = isGameComplete ? 452 : 430;
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x0d0914, 0.84).setInteractive();
    const card = this.add
      .rectangle(W / 2, H / 2, 650, cardH, isGameComplete ? 0x0b1c15 : 0x160e1f, 1)
      .setStrokeStyle(3, isGameComplete ? 0xa8ff3e : payload.isBoss ? 0xff1e38 : world === 2 ? 0xa8ff3e : 0xffbe3b);

    const headingText = isGameComplete
      ? t.gameCompleteTitle
      : payload.isBoss
        ? `${lvlTag}: ${t.bossCleared}`
        : `${lvlTag} — ${t.levelCleared}`;
    const headingSize = isGameComplete ? 26 : headingText.length > 30 ? 24 : headingText.length > 24 ? 28 : 34;
    const title = this.add
      .text(W / 2, isGameComplete ? 86 : 94, headingText, {
        fontFamily: UI_FONT,
        fontSize: `${headingSize}px`,
        fontStyle: 'bold',
        color: isGameComplete ? '#a8ff3e' : payload.isBoss ? '#ffbe3b' : '#a8ff3e',
        stroke: '#0d0914',
        strokeThickness: 7,
        align: 'center',
      })
      .setResolution(2)
      .setOrigin(0.5);
    // Shrink long headings (e.g. German) so they stay on one line inside the card
    let titleSize = headingSize;
    while (title.width > 600 && titleSize > 16) {
      titleSize -= 1;
      title.setFontSize(titleSize);
    }

    c.add([dim, card, title]);

    if (isGameComplete) {
      const sub = this.add
        .text(W / 2, 122, t.gameCompleteSub, {
          fontFamily: UI_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#fff7e8',
          align: 'center',
          wordWrap: { width: 580 },
        })
        .setResolution(2)
        .setOrigin(0.5);
      const sub2 = this.add
        .text(W / 2, 152, t.boss2ClearedSub, {
          fontFamily: UI_FONT,
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#a8ff3e',
          align: 'center',
          wordWrap: { width: 580 },
        })
        .setResolution(2)
        .setOrigin(0.5);
      c.add([sub, sub2]);
    } else {
      const subText = isWorld1Final
        ? t.world2Unlocked
        : payload.isBoss
          ? t.bossClearedSub
          : payload.unlockedNew
            ? t.unlockedNext
            : t.savedToBrowser;
      const sub = this.add
        .text(W / 2, 136, subText, {
          fontFamily: UI_FONT,
          fontSize: isWorld1Final ? '17px' : '18px',
          fontStyle: 'bold',
          color: isWorld1Final ? '#a8ff3e' : '#ffbe3b',
          align: 'center',
          wordWrap: { width: 590 },
        })
        .setResolution(2)
        .setOrigin(0.5);
      c.add(sub);
    }

    const secs = (payload.elapsedMs / 1000).toFixed(1);
    const stats = this.add
      .text(
        W / 2,
        isGameComplete ? 202 : 196,
        `${t.timeLabel}: ${secs}s   •   ${t.splats}: ${payload.splats}\n${t.maxComboLabel}: ${payload.maxCombo}x   •   ${t.deathsLabel}: ${payload.deaths}\n${t.savedToBrowser}`,
        {
          fontFamily: MONO_FONT,
          fontSize: '16px',
          color: '#fff7e8',
          align: 'center',
          lineSpacing: 5,
        },
      )
      .setResolution(2)
      .setOrigin(0.5);

    c.add(stats);

    // === GOLDEN MUG RESULTS ROW ===
    const sepY = isGameComplete ? 242 : 238;
    const sep = this.add.rectangle(W / 2, sepY, 560, 2, isGameComplete ? 0x2f6b3a : 0x3b3350, 0.95);
    c.add(sep);

    const mugY = isGameComplete ? 278 : 274;
    const mugTexOk = this.textures.exists('icon-mug');
    const slotXs = [W / 2 - 146, W / 2 - 104, W / 2 - 62];
    for (let i = 0; i < 3; i++) {
      const run = runMugs[i];
      const saved = mergedSaved[i];
      const sx = slotXs[i];
      const slot = this.add
        .rectangle(sx, mugY, 44, 44, 0x0d0914, 0.85)
        .setStrokeStyle(2, run ? 0xffbe3b : saved ? 0x8a6a3a : 0x2f2842);
      c.add(slot);
      if (mugTexOk) {
        const icon = this.add.image(sx, mugY, 'icon-mug', run || saved ? 1 : 0).setScale(2.3);
        if (run) icon.clearTint().setAlpha(1);
        else if (saved) icon.setTint(0xcf9a45).setAlpha(0.9);
        else icon.clearTint().setAlpha(0.55);
        c.add(icon);
      } else {
        const icon = this.add
          .text(sx, mugY, run || saved ? '★' : '☆', {
            fontFamily: UI_FONT,
            fontSize: '28px',
            fontStyle: 'bold',
            color: run ? '#ffbe3b' : saved ? '#c49a4f' : '#4a445e',
          })
          .setResolution(2)
          .setOrigin(0.5);
        c.add(icon);
      }
    }
    const mugLabel = this.add
      .text(W / 2 - 26, mugY, `${t.mugsLabel} ${savedCount}/3`, {
        fontFamily: UI_FONT,
        fontSize: '19px',
        fontStyle: 'bold',
        color: allMugs ? '#ffe14a' : '#ffbe3b',
        stroke: '#0d0914',
        strokeThickness: 5,
      })
      .setResolution(2)
      .setOrigin(0, 0.5);
    let mugLabelSize = 19;
    while (mugLabel.width > 300 && mugLabelSize > 12) {
      mugLabelSize -= 1;
      mugLabel.setFontSize(mugLabelSize);
    }
    c.add(mugLabel);

    const beansY = isGameComplete ? 316 : 312;
    const beanStr = `${t.beansLabel}: +${beansCollected}`;
    const beanText = this.add
      .text(W / 2 + 8, beansY, beanStr, {
        fontFamily: MONO_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffd36b',
      })
      .setResolution(2)
      .setOrigin(0.5);
    c.add(beanText);
    if (this.textures.exists('icon-bean')) {
      const beanIcon = this.add.image(beanText.x - beanText.width / 2 - 12, beansY, 'icon-bean').setScale(1.5);
      c.add(beanIcon);
    }

    if (allMugs) {
      const allTxt = this.add
        .text(W / 2, isGameComplete ? 346 : 342, t.allMugsFound, {
          fontFamily: UI_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#a8ff3e',
          stroke: '#0d0914',
          strokeThickness: 4,
          align: 'center',
          wordWrap: { width: 580 },
        })
        .setResolution(2)
        .setOrigin(0.5);
      c.add(allTxt);
      this.tweens.add({
        targets: allTxt,
        scale: 1.06,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    const btnY = isGameComplete ? 458 : 446;
    const makeEndBtn = (x: number, w: number, text: string, color: number, cb: () => void) => {
      const b = this.add
        .rectangle(x, btnY, w, 48, color, 1)
        .setStrokeStyle(3, 0xffbe3b)
        .setInteractive({ useHandCursor: true });
      const lbl = this.add
        .text(x, btnY, text, {
          fontFamily: UI_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#fff7e8',
        })
        .setResolution(2)
        .setOrigin(0.5);
      b.on('pointerdown', () => {
        SoundEngine.playMenuClick();
        cb();
      });
      c.add([b, lbl]);
    };

    const gotoTitle = () => {
      c.destroy();
      this.clearModal = null;
      this.scene.stop('GameScene');
      this.scene.stop('HudScene');
      this.scene.start('TitleScene');
    };

    if (isGameComplete) {
      // GAME COMPLETE presentation after the VitaBean Hydra
      makeEndBtn(W / 2 - 134, 236, t.backToMap, 0xcc182b, gotoTitle);
      makeEndBtn(W / 2 + 134, 236, t.replayLevel, 0x36304a, () => {
        c.destroy();
        this.clearModal = null;
        this.scene.stop('GameScene');
        this.scene.stop('HudScene');
        this.scene.start('GameScene', { level: payload.levelId, checkpoint: 0 });
      });
    } else if (isWorld1Final) {
      // World 1 cleared: send the player back to the map, where World 2 gets revealed
      makeEndBtn(W / 2 - 118, 224, t.nextWorld, 0x1a7a4d, gotoTitle);
      makeEndBtn(W / 2 + 128, 180, t.replayLevel, 0x36304a, () => {
        c.destroy();
        this.clearModal = null;
        this.scene.stop('GameScene');
        this.scene.stop('HudScene');
        this.scene.start('GameScene', { level: payload.levelId, checkpoint: 0 });
      });
    } else {
      const hasNext = payload.levelId < MAX_LEVEL;
      if (hasNext) {
        // Primary button goes to World Map so you see the Super Mario road unlock animation!
        makeEndBtn(W / 2 - 180, 210, t.backToMap, 0xcc182b, gotoTitle);
        makeEndBtn(W / 2 + 40, 195, t.nextLevel, 0x2d5e34, () => {
          c.destroy();
          this.clearModal = null;
          this.scene.stop('GameScene');
          this.scene.stop('HudScene');
          const nextId = payload.levelId + 1;
          if (isWorldFinalLevel(nextId)) {
            this.scene.start('CutsceneScene', {
              mode: nextId === 12 ? 'w2preboss' : 'preboss',
              nextScene: 'GameScene',
              nextData: { level: nextId, checkpoint: 0 },
            });
          } else {
            this.scene.start('GameScene', { level: nextId, checkpoint: 0 });
          }
        });
        makeEndBtn(W / 2 + 225, 145, t.replayLevel, 0x36304a, () => {
          c.destroy();
          this.clearModal = null;
          this.scene.stop('GameScene');
          this.scene.stop('HudScene');
          this.scene.start('GameScene', { level: payload.levelId, checkpoint: 0 });
        });
      } else {
        makeEndBtn(W / 2 - 134, 236, t.backToMap, 0xcc182b, gotoTitle);
        makeEndBtn(W / 2 + 134, 236, t.replayLevel, 0x36304a, () => {
          c.destroy();
          this.clearModal = null;
          this.scene.stop('GameScene');
          this.scene.stop('HudScene');
          this.scene.start('GameScene', { level: payload.levelId, checkpoint: 0 });
        });
      }
    }

    this.clearModal = c;
  }

  private onGameOverConfirmKey(event: KeyboardEvent): void {
    if (event?.repeat) return;
    if (!this.gameOverModal || this.gameOverClosing) return;
    if (this.time.now < this.gameOverReadyAt) return;
    this.confirmGameOver();
  }

  private confirmGameOver(): void {
    if (!this.gameOverModal || this.gameOverClosing) return;
    this.gameOverClosing = true;
    const modal = this.gameOverModal;
    this.gameOverModal = null;
    SoundEngine.unlock();
    SoundEngine.playMenuClick();
    modal.destroy();
    SoundEngine.stopMusic();
    this.scene.stop('GameScene');
    this.scene.stop('HudScene');
    this.scene.start('TitleScene');
  }

  private showGameOverCard(payload: GameOverPayload): void {
    if (this.gameOverModal || this.clearModal) return;
    const W = 960;
    const H = 540;
    const t = SaveManager.t();
    const world: 1 | 2 = payload.world === 2 ? 2 : 1;
    const restartLevel = payload.restartLevel ?? (world === 2 ? 7 : 1);

    this.gameOverClosing = false;
    this.gameOverReadyAt = this.time.now + 650;
    SoundEngine.unlock();
    SoundEngine.playGameOver();
    this.cameras.main.shake(340, 0.012);
    this.cameras.main.flash(260, 120, 0, 10);

    const c = this.add.container(0, 0).setDepth(96);
    this.gameOverModal = c;
    this.touchContainer.setVisible(false);
    InputManager.resetVirtual();

    // Blood-red overlay + splatters
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x100108, 0.9).setInteractive();
    c.add(dim);
    const blood = this.add.graphics();
    blood.fillStyle(0x6e0717, 0.55);
    blood.fillEllipse(110, 480, 260, 150);
    blood.fillEllipse(860, 70, 300, 160);
    blood.fillEllipse(480, 522, 560, 110);
    blood.fillStyle(0x3d0208, 0.65);
    blood.fillEllipse(60, 80, 180, 140);
    blood.fillEllipse(900, 470, 220, 160);
    c.add(blood);

    // Crimson title band with dripping blood
    const band = this.add.rectangle(W / 2, 172, W, 128, 0x2a0308, 0.95);
    const bandTop = this.add.rectangle(W / 2, 108, W, 4, 0xff1e38, 0.95);
    const bandBot = this.add.rectangle(W / 2, 236, W, 4, 0xff1e38, 0.95);
    c.add([band, bandTop, bandBot]);
    for (let i = 0; i < 12; i++) {
      const dx = 40 + i * 80 + (i % 3) * 11;
      const dh = 10 + ((i * 37) % 20);
      const drip = this.add.rectangle(dx, 238 + dh / 2, 8, dh, 0xb01022, 0.95);
      const tip = this.add.circle(dx, 238 + dh, 5.5, 0xb01022, 0.95);
      c.add([drip, tip]);
    }

    // Skulls flanking the title (with bristling animation)
    const skullTex = this.textures.exists('gib-skull');
    [150, 810].forEach((sx, idx) => {
      let skull: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
      if (skullTex) {
        skull = this.add.image(sx, 172, 'gib-skull').setScale(idx === 0 ? -6.0 : 6.0, 6.0).setAngle(idx === 0 ? -14 : 14);
      } else {
        skull = this.add
          .text(sx, 172, '☠', {
            fontFamily: UI_FONT,
            fontSize: '66px',
            fontStyle: 'bold',
            color: '#f2e8d5',
            stroke: '#0d0914',
            strokeThickness: 6,
          })
          .setResolution(2)
          .setOrigin(0.5);
      }
      c.add(skull);
      this.tweens.add({
        targets: skull,
        y: 164,
        angle: idx === 0 ? 6 : -6,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    const title = this.add
      .text(W / 2, 172, t.gameOverTitle, {
        fontFamily: UI_FONT,
        fontSize: '86px',
        fontStyle: 'bold',
        color: '#ff1e38',
        stroke: '#2a0308',
        strokeThickness: 14,
      })
      .setResolution(2)
      .setOrigin(0.5);
    c.add(title);
    title.setScale(0.2).setAlpha(0);
    this.tweens.add({
      targets: title,
      scale: 1,
      alpha: 1,
      duration: 460,
      delay: 110,
      ease: 'Back.easeOut',
    });

    const sub = this.add
      .text(W / 2, 300, t.gameOverSub, {
        fontFamily: UI_FONT,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fff7e8',
        stroke: '#0d0914',
        strokeThickness: 5,
        align: 'center',
        wordWrap: { width: 760 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setAlpha(0);
    c.add(sub);
    this.tweens.add({ targets: sub, alpha: 1, duration: 320, delay: 300 });

    // Info line: which world start the player returns to
    const num = levelNumberInWorld(restartLevel);
    const lvlTag = world === 2 ? `${t.levelShort} 2-${num}` : `${t.levelShort} ${num}`;
    const infoStr = `${t.worldShort} ${world}  →  ${lvlTag}`;
    const infoBg = this.add
      .rectangle(W / 2, 362, 330, 40, 0x0d0914, 0.92)
      .setStrokeStyle(2, 0xffbe3b, 0.9);
    const infoTxt = this.add
      .text(W / 2, 362, infoStr, {
        fontFamily: MONO_FONT,
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#ffbe3b',
      })
      .setResolution(2)
      .setOrigin(0.5);
    c.add([infoBg, infoTxt]);

    const btn = this.add
      .rectangle(W / 2, 440, 400, 60, 0xcc182b, 1)
      .setStrokeStyle(3, 0xffbe3b)
      .setInteractive({ useHandCursor: true });
    const btnLbl = this.add
      .text(W / 2, 440, t.gameOverBack, {
        fontFamily: UI_FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#fff7e8',
        stroke: '#0d0914',
        strokeThickness: 4,
      })
      .setResolution(2)
      .setOrigin(0.5);
    c.add([btn, btnLbl]);
    btn.setScale(0);
    btnLbl.setScale(0);
    this.tweens.add({
      targets: [btn, btnLbl],
      scale: 1,
      duration: 320,
      delay: 420,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: [btn, btnLbl],
      scale: 1.035,
      duration: 720,
      delay: 780,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    btn.on('pointerover', () => btn.setFillStyle(0xff1e38, 1));
    btn.on('pointerout', () => btn.setFillStyle(0xcc182b, 1));
    btn.on('pointerdown', () => {
      SoundEngine.unlock();
      this.confirmGameOver();
    });
  }

  update(): void {
    if (!this.gameOverModal || this.gameOverClosing) return;
    if (!this.scene.isActive('GameScene')) InputManager.update();
    if (this.time.now < this.gameOverReadyAt) return;
    if (
      InputManager.confirmJustPressed ||
      InputManager.jumpJustPressed ||
      InputManager.shootJustPressed
    ) {
      this.confirmGameOver();
    }
  }

  private togglePauseModal(): void {
    if (this.clearModal || this.gameOverModal) return;
    const gameScene = this.scene.get('GameScene');
    if (this.pauseModal) {
      this.pauseModal.destroy();
      this.pauseModal = null;
      this.scene.resume('GameScene');
      return;
    }

    if (!this.scene.isActive('GameScene')) return;
    this.scene.pause('GameScene');
    InputManager.resetVirtual();

    const W = 960;
    const H = 540;
    const t = SaveManager.t();
    const c = this.add.container(0, 0).setDepth(60);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x0d0914, 0.78).setInteractive();
    const panel = this.add
      .rectangle(W / 2, H / 2, 430, 300, 0x160e1f, 1)
      .setStrokeStyle(3, 0xff1e38);
    const title = this.add
      .text(W / 2, 160, t.pauseTitle, {
        fontFamily: UI_FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffbe3b',
      })
      .setResolution(2)
      .setOrigin(0.5);

    c.add([dim, panel, title]);

    const addModalBtn = (y: number, text: string, color: number, cb: () => void) => {
      const b = this.add
        .rectangle(W / 2, y, 320, 44, color, 1)
        .setStrokeStyle(2, 0xfff7e8)
        .setInteractive({ useHandCursor: true });
      const lbl = this.add
        .text(W / 2, y, text, {
          fontFamily: UI_FONT,
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#fff7e8',
        })
        .setResolution(2)
        .setOrigin(0.5);
      b.on('pointerdown', () => {
        SoundEngine.playMenuClick();
        cb();
      });
      c.add([b, lbl]);
    };

    addModalBtn(220, t.resume, 0x2d5e34, () => this.togglePauseModal());
    addModalBtn(276, t.restartCheckpoint, 0x36304a, () => {
      this.pauseModal?.destroy();
      this.pauseModal = null;
      this.scene.resume('GameScene');
      gameScene.events.emit('force-respawn');
    });
    addModalBtn(332, t.quitMap, 0x8a1422, () => {
      this.pauseModal?.destroy();
      this.pauseModal = null;
      SoundEngine.stopMusic();
      this.scene.stop('GameScene');
      this.scene.stop('HudScene');
      this.scene.start('TitleScene');
    });

    this.pauseModal = c;
  }
}
