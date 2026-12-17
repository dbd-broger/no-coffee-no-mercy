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
      .text(W / 2, 108, '', {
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

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameScene.events.off('hud-update', this.applySnapshot, this);
      gameScene.events.off('hud-toast', this.showToast, this);
      gameScene.events.off('hud-hurt-flash', this.flashBlood, this);
      gameScene.events.off('hud-toggle-pause', this.togglePauseModal, this);
      gameScene.events.off('hud-level-clear', this.showLevelClearCard, this);
      InputManager.resetVirtual();
    });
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
      if (!this.touchContainer.visible || this.pauseModal || this.clearModal) {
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
    this.toastText.setText(msg).setAlpha(1).setY(108);
    this.tweens.add({
      targets: this.toastText,
      alpha: 0,
      delay: duration,
      duration: 450,
    });
  }

  private showLevelClearCard(payload: LevelClearPayload): void {
    if (this.clearModal) return;
    const W = 960;
    const H = 540;
    const t = SaveManager.t();
    const c = this.add.container(0, 0).setDepth(80);

    const world = worldOfLevel(payload.levelId);
    const numInWorld = levelNumberInWorld(payload.levelId);
    const lvlTag = world === 2 ? `${t.levelShort} 2-${numInWorld}` : `${t.levelShort} ${numInWorld}`;
    const isGameComplete = payload.isBoss && payload.levelId === 12;
    const isWorld1Final = payload.isBoss && payload.levelId === 6;

    const cardH = isGameComplete ? 392 : 368;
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
      .text(W / 2, isGameComplete ? 114 : 130, headingText, {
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
        .text(W / 2, 160, t.gameCompleteSub, {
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
        .text(W / 2, 208, t.boss2ClearedSub, {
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
        .text(W / 2, 176, subText, {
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
        isGameComplete ? 272 : 250,
        `${t.timeLabel}: ${secs}s   •   ${t.splats}: ${payload.splats}\n${t.maxComboLabel}: ${payload.maxCombo}x   •   ${t.deathsLabel}: ${payload.deaths}\n${t.savedToBrowser}`,
        {
          fontFamily: MONO_FONT,
          fontSize: '17px',
          color: '#fff7e8',
          align: 'center',
          lineSpacing: 12,
        },
      )
      .setResolution(2)
      .setOrigin(0.5);

    c.add(stats);

    const btnY = isGameComplete ? 402 : 374;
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

  private togglePauseModal(): void {
    if (this.clearModal) return;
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
