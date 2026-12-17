import Phaser from 'phaser';
// TEMP: World 1 only until the map agent adds the World 1 / World 2 switch.
import { WORLD1_LEVELS as LEVELS, getLevelName } from '../data/levels';
import { SaveManager } from '../systems/SaveManager';
import { SoundEngine } from '../audio/SoundEngine';
import { InputManager } from '../systems/InputManager';
import { enterFullscreen, isFullscreen, toggleFullscreen } from '../systems/Fullscreen';

const UI_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono", "Fira Code", "Courier New", monospace';

export class TitleScene extends Phaser.Scene {
  private bgFar!: Phaser.GameObjects.TileSprite;
  private bgMid!: Phaser.GameObjects.TileSprite;
  private lightningFlash!: Phaser.GameObjects.Rectangle;
  private lightningTimer = 3200;

  private daveMarker!: Phaser.GameObjects.Sprite;
  private selectRing!: Phaser.GameObjects.Arc;
  private isWalking = false;

  private selectedIdx = 0; // 0..5
  private navCooldown = 0;
  private resetConfirm = false;

  private infoTitle!: Phaser.GameObjects.Text;
  private infoSub!: Phaser.GameObjects.Text;
  private playBtnLabel!: Phaser.GameObjects.Text;
  private playBtnRect!: Phaser.GameObjects.Rectangle;
  private toastText!: Phaser.GameObjects.Text;
  private fsBtnLabel!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private lastPadState = false;

  private roadDots: Array<{ dot: Phaser.GameObjects.Arc; from: { x: number; y: number }; to: { x: number; y: number }; t: number }> = [];

  constructor() {
    super('TitleScene');
  }

  private syncRotateOverlayText(): void {
    const t = SaveManager.t();
    const h2 = document.querySelector('#rotate-overlay h2');
    const p = document.querySelector('#rotate-overlay p');
    if (h2) h2.textContent = t.rotateTitle;
    if (p) p.textContent = t.rotateSub;
  }

  create(): void {
    const W = 960;
    const H = 540;
    const t = SaveManager.t();
    const lang = SaveManager.getLang();
    const save = SaveManager.getData();

    this.syncRotateOverlayText();
    this.isWalking = false;
    this.roadDots = [];

    const unlockedMax = Math.max(1, Math.min(6, save.unlockedLevel));
    const justUnlocked = SaveManager.consumeJustUnlocked();
    const startLevel = justUnlocked
      ? Math.max(1, justUnlocked - 1)
      : Math.min(unlockedMax, Math.max(1, save.lastSelectedLevel));
    this.selectedIdx = startLevel - 1;

    // Unlock audio on first interaction & play Map Metal/Rock theme
    const startAudio = () => {
      SoundEngine.unlock();
      SoundEngine.playMusic('map');
    };
    this.input.once('pointerdown', startAudio);
    this.input.keyboard?.once('keydown', startAudio);
    SoundEngine.playMusic('map');

    // === ANIMATED APOCALYPTIC OVERWORLD MAP BACKDROP ===
    this.add.image(W / 2, H / 2, 'bg-sky-bloodmoon').setScale(2).setDepth(0);
    this.bgFar = this.add.tileSprite(W / 2, H / 2 - 42, 480, 270, 'bg-far').setScale(2).setAlpha(0.75).setDepth(1);
    this.bgMid = this.add.tileSprite(W / 2, H / 2 - 20, 480, 270, 'bg-mid').setScale(2).setAlpha(0.55).setDepth(2);

    // Dark topographic map board ground
    this.add.rectangle(W / 2, 286, W - 36, 294, 0x161022, 0.86).setStrokeStyle(3, 0x5e5b78).setDepth(3);

    // Subtle pixel map grid lines
    const grid = this.add.graphics().setDepth(4);
    grid.lineStyle(1, 0x2c2340, 0.55);
    for (let gx = 48; gx < W - 24; gx += 40) {
      grid.lineBetween(gx, 140, gx, 430);
    }
    for (let gy = 160; gy < 430; gy += 36) {
      grid.lineBetween(20, gy, W - 20, gy);
    }

    // Animated storm lightning overlay over right side (Levels 5 & 6)
    this.lightningFlash = this.add.rectangle(W - 180, 250, 340, 240, 0xffd0d8, 0).setDepth(5);

    // === WINDING SUPER MARIO-STYLE ROADS BETWEEN NODES ===
    const roadGfx = this.add.graphics().setDepth(6);
    for (let i = 0; i < LEVELS.length - 1; i++) {
      const a = LEVELS[i];
      const b = LEVELS[i + 1];
      const unlocked = i + 2 <= unlockedMax;

      // Dark outer road border
      roadGfx.lineStyle(14, 0x0d0914, 1);
      roadGfx.lineBetween(a.mapX, a.mapY, b.mapX, b.mapY);

      // Road asphalt fill
      roadGfx.lineStyle(9, unlocked ? 0x5c1828 : 0x282338, 1);
      roadGfx.lineBetween(a.mapX, a.mapY, b.mapX, b.mapY);

      // Dashed highway center line
      const steps = 10;
      for (let s = 0; s < steps; s += 2) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        roadGfx.lineStyle(2, unlocked ? 0xffbe3b : 0x4b4666, unlocked ? 0.9 : 0.45);
        roadGfx.lineBetween(
          Phaser.Math.Linear(a.mapX, b.mapX, t0),
          Phaser.Math.Linear(a.mapY, b.mapY, t0),
          Phaser.Math.Linear(a.mapX, b.mapX, t1),
          Phaser.Math.Linear(a.mapY, b.mapY, t1),
        );
      }

      // Animated travelling energy spark along unlocked roads!
      if (unlocked) {
        const dot = this.add.circle(a.mapX, a.mapY, 3.5, 0xffbe3b, 0.95).setDepth(7);
        this.roadDots.push({
          dot,
          from: { x: a.mapX, y: a.mapY },
          to: { x: b.mapX, y: b.mapY },
          t: (i * 0.25) % 1,
        });
      }
    }

    // === ANIMATED MAP LANDMARKS (smoke, zombies, neon, hovering final boss!) ===
    // Patrol shambler near LVL 1 Suburbs
    const mapZ1 = this.add.sprite(74, 372, 'shambler-walk', 0).setScale(1.3).setDepth(8);
    mapZ1.play('shambler-walk');
    this.tweens.add({ targets: mapZ1, x: 146, duration: 3600, yoyo: true, repeat: -1, onYoyo: () => mapZ1.setFlipX(true), onRepeat: () => mapZ1.setFlipX(false) });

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
    const mapBrute = this.add.sprite(572, 174, 'brute-walk', 0).setScale(1.2).setDepth(8);
    mapBrute.play('brute-walk');
    this.tweens.add({ targets: mapBrute, x: 616, duration: 2800, yoyo: true, repeat: -1, onYoyo: () => mapBrute.setFlipX(true), onRepeat: () => mapBrute.setFlipX(false) });

    // Giant animated Doom-Harvester Mech hovering over LVL 6 Final Boss Helipad!
    const mapMech = this.add.sprite(858, 160, 'mech-hover', 0).setScale(1.15).setDepth(9);
    mapMech.play('mech-hover');
    this.tweens.add({ targets: mapMech, y: 150, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // === 6 INTERACTIVE SUPER MARIO MAP NODES ===
    this.selectRing = this.add
      .circle(LEVELS[this.selectedIdx].mapX, LEVELS[this.selectedIdx].mapY, 30, 0xffbe3b, 0)
      .setStrokeStyle(4, 0xffbe3b)
      .setDepth(11);
    this.tweens.add({
      targets: this.selectRing,
      scale: 1.18,
      alpha: 0.55,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    LEVELS.forEach((lvl, idx) => {
      const unlocked = SaveManager.isLevelUnlocked(lvl.id);
      const cleared = Boolean(save.levelStats[lvl.id]?.cleared);
      const radius = lvl.isBossLevel ? 26 : 21;

      const fill = !unlocked
        ? 0x262133
        : lvl.isBossLevel
          ? 0x8a1422
          : cleared
            ? 0x2a6636
            : 0xcc182b;
      const stroke = !unlocked ? 0x524d6b : cleared ? 0xa8ff3e : 0xffbe3b;

      const node = this.add
        .circle(lvl.mapX, lvl.mapY, radius, fill, 1)
        .setStrokeStyle(3, stroke)
        .setInteractive({ useHandCursor: true })
        .setDepth(10);

      // Node number or boss star
      this.add
        .text(lvl.mapX, lvl.mapY, lvl.isBossLevel ? '★' : `${lvl.id}`, {
          fontFamily: UI_FONT,
          fontSize: lvl.isBossLevel ? '24px' : '19px',
          fontStyle: 'bold',
          color: unlocked ? '#fff7e8' : '#7b7794',
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(12);

      // Short Biome label underneath each node
      this.add
        .text(lvl.mapX, lvl.mapY + radius + 14, lang === 'de' ? lvl.shortDe : lvl.shortEn, {
          fontFamily: MONO_FONT,
          fontSize: '11px',
          fontStyle: 'bold',
          color: unlocked ? (lvl.isBossLevel ? '#ff4d6a' : '#fff7e8') : '#6e6a87',
          backgroundColor: '#0d0914cc',
          padding: { x: 5, y: 2 },
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(12);

      // Padlock on locked nodes OR animated victory coffee flag on cleared nodes!
      if (!unlocked) {
        this.add.image(lvl.mapX + 16, lvl.mapY - 14, 'map-lock').setScale(1.25).setDepth(13);
      } else if (cleared) {
        const flag = this.add.sprite(lvl.mapX + 18, lvl.mapY - 22, 'map-flag', 0).setScale(1.3).setDepth(13);
        flag.play('map-flag');
      }

      node.on('pointerdown', () => {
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
    const curNode = LEVELS[this.selectedIdx];
    this.daveMarker = this.add
      .sprite(curNode.mapX, curNode.mapY - 26, 'dave-idle', 0)
      .setScale(1.65)
      .setDepth(16);
    this.daveMarker.play('dave-idle');

    // === TOP BAR: TITLE + UTILITY BUTTONS ===
    this.add.rectangle(W / 2, 42, W, 84, 0x0d0914, 0.94).setDepth(20);
    this.add.rectangle(W / 2, 84, W, 3, 0xff1e38, 1).setDepth(20);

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

    this.add
      .text(24, 52, `${t.mapHeader}  •  ${unlockedMax}/6`, {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ff4d6a',
      })
      .setResolution(2)
      .setDepth(21);

    // Compact top-right utility buttons (with 2 separate SFX & MUSIC mute buttons!)
    const utilY = 42;
    this.makeSmallBtn(418, utilY, 64, t.watchIntro, 0x36304a, 0xffbe3b, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      this.scene.start('CutsceneScene', { mode: 'intro', nextScene: 'TitleScene' });
    });

    this.makeSmallBtn(478, utilY, 44, t.langLabel, 0x3b2a54, 0xffbe3b, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      SaveManager.toggleLang();
      this.scene.restart();
    });

    const sfxBtn = this.makeSmallBtn(
      546,
      utilY,
      80,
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
      638,
      utilY,
      92,
      SoundEngine.isMusicMuted() ? t.musicOff : t.musicOn,
      0x252138,
      SoundEngine.isMusicMuted() ? 0x9e2835 : 0xa8ff3e,
      () => {
        SoundEngine.unlock();
        const muted = SoundEngine.toggleMusicMute();
        musBtn.label.setText(muted ? t.musicOff : t.musicOn);
        musBtn.rect.setStrokeStyle(2, muted ? 0x9e2835 : 0xa8ff3e);
        if (!muted) SoundEngine.playMusic('map');
      },
    );

    const touchLbl = () => `${t.touch}:${SaveManager.getData().settings.touchControls.toUpperCase()}`;
    const touchBtn = this.makeSmallBtn(736, utilY, 90, touchLbl(), 0x252138, 0x646282, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      const order: Array<'auto' | 'always' | 'off'> = ['auto', 'always', 'off'];
      const cur = SaveManager.getData().settings.touchControls;
      SaveManager.setTouchControls(order[(order.indexOf(cur) + 1) % order.length]);
      touchBtn.label.setText(touchLbl());
    });

    const fsBtn = this.makeSmallBtn(
      826,
      utilY,
      78,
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

    const resetBtn = this.makeSmallBtn(910, utilY, 74, t.resetSave, 0x3d141e, 0x9e2835, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      if (!this.resetConfirm) {
        this.resetConfirm = true;
        resetBtn.label.setText(t.confirmReset);
        this.time.delayedCall(2500, () => {
          if (this.scene.isActive()) {
            this.resetConfirm = false;
            resetBtn.label.setText(t.resetSave);
          }
        });
      } else {
        SaveManager.resetAll();
        this.scene.restart();
      }
    });

    // === BOTTOM LEVEL INFO & PLAY DOCK ===
    this.add.rectangle(W / 2, 486, W, 108, 0x0d0914, 0.95).setDepth(20);
    this.add.rectangle(W / 2, 432, W, 3, 0xffbe3b, 0.85).setDepth(20);

    this.infoTitle = this.add
      .text(26, 444, '', {
        fontFamily: UI_FONT,
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#ffbe3b',
      })
      .setResolution(2)
      .setDepth(21);

    this.infoSub = this.add
      .text(26, 474, '', {
        fontFamily: MONO_FONT,
        fontSize: '13px',
        color: '#e6ecf2',
      })
      .setResolution(2)
      .setDepth(21);

    this.lastPadState = InputManager.isGamepadConnected();
    this.hintText = this.add
      .text(26, 504, this.lastPadState ? t.controlsGamepad : t.controlsDesktop, {
        fontFamily: UI_FONT,
        fontSize: '12px',
        color: this.lastPadState ? '#a8ff3e' : '#a3a2bd',
      })
      .setResolution(2)
      .setDepth(21);

    // Big PLAY LEVEL button bottom-right
    this.playBtnRect = this.add
      .rectangle(W - 142, 484, 240, 56, 0xcc182b, 1)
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

    this.playBtnRect.on('pointerover', () => this.playBtnRect.setFillStyle(0xff1e38, 1));
    this.playBtnRect.on('pointerout', () => this.playBtnRect.setFillStyle(0xcc182b, 1));
    this.playBtnRect.on('pointerdown', () => this.launchSelectedLevel());

    // Floating Toast on map
    this.toastText = this.add
      .text(W / 2, 112, '', {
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

    // Super Mario Unlock Animation when returning from a newly cleared level!
    if (justUnlocked && justUnlocked >= 2 && justUnlocked <= 6) {
      this.time.delayedCall(350, () => {
        if (!this.scene.isActive()) return;
        SoundEngine.playUnlockFanfare();
        this.showToast(t.unlockedNext, 2800);
        this.walkDaveToNode(justUnlocked - 1);
      });
    }
  }

  private walkDaveToNode(targetIdx: number): void {
    if (this.isWalking || targetIdx === this.selectedIdx) return;
    if (!SaveManager.isLevelUnlocked(LEVELS[targetIdx].id)) return;

    this.isWalking = true;
    SoundEngine.playMenuClick();

    // Build step-by-step path along adjacent road nodes (just like Super Mario World!)
    const step = targetIdx > this.selectedIdx ? 1 : -1;
    const waypoints: number[] = [];
    for (let i = this.selectedIdx + step; step > 0 ? i <= targetIdx : i >= targetIdx; i += step) {
      waypoints.push(i);
    }

    const walkNext = () => {
      const nextIdx = waypoints.shift();
      if (nextIdx === undefined) {
        this.isWalking = false;
        this.daveMarker.play('dave-idle');
        this.daveMarker.setFlipX(false);
        return;
      }
      const dest = LEVELS[nextIdx];
      this.daveMarker.setFlipX(dest.mapX < this.daveMarker.x);
      this.daveMarker.play('dave-run', true);

      this.tweens.add({
        targets: this.daveMarker,
        x: dest.mapX,
        y: dest.mapY - 26,
        duration: 360,
        ease: 'Linear',
        onComplete: () => {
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

  private refreshInfoDock(): void {
    const lvl = LEVELS[this.selectedIdx];
    const t = SaveManager.t();
    const lang = SaveManager.getLang();
    const stats = SaveManager.getData().levelStats[lvl.id];

    const titleStr = lvl.isBossLevel
      ? `★ ${t.levelShort} 6: ${getLevelName(lvl, lang)}`
      : `${t.levelShort} ${lvl.id}: ${getLevelName(lvl, lang)}`;
    this.infoTitle.setText(titleStr);

    const bossLabel = lvl.miniBoss
      ? `${t.miniBossPrefix}: ${lang === 'de' ? lvl.miniBoss.nameDe : lvl.miniBoss.nameEn}`
      : `${t.bossBadge}: ${t.bossName} (3 PHASES)`;

    const statStr = stats?.cleared
      ? `✓ ${t.cleared} • ${(stats.bestTimeMs! / 1000).toFixed(1)}s • ${stats.zombiesSplatted} ${t.splats}   |   ${bossLabel}`
      : bossLabel;
    this.infoSub.setText(statStr);

    this.playBtnLabel.setText(
      lvl.isBossLevel ? `▶ ${t.bossBadge}` : `▶ ${t.playLevel} ${lvl.id}`,
    );
  }

  private launchSelectedLevel(): void {
    if (this.isWalking) return;
    const lvl = LEVELS[this.selectedIdx];
    if (!SaveManager.isLevelUnlocked(lvl.id)) return;

    SoundEngine.unlock();
    SoundEngine.playMenuClick();
    if (InputManager.isTouchDevice()) {
      enterFullscreen();
    }
    SaveManager.setLastSelectedLevel(lvl.id);

    if (lvl.id === 6) {
      this.scene.start('CutsceneScene', {
        mode: 'preboss',
        nextScene: 'GameScene',
        nextData: { level: 6, checkpoint: 0 },
      });
    } else {
      const save = SaveManager.getData();
      const cp = save.activeLevel === lvl.id ? save.activeCheckpoint : 0;
      this.scene.start('GameScene', { level: lvl.id, checkpoint: cp });
    }
  }

  private showToast(msg: string, duration = 2000): void {
    this.tweens.killTweensOf(this.toastText);
    this.toastText.setText(msg).setAlpha(1);
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: duration, duration: 400 });
  }

  update(_time: number, delta: number): void {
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

    // Periodic lightning flash over Level 5 & Final Boss Helipad
    this.lightningTimer -= delta;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = Phaser.Math.Between(3400, 6600);
      this.lightningFlash.setFillStyle(0xffd0d8, 0.3);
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

    // Keyboard & Gamepad Super Mario Map Walking!
    if (!this.isWalking) {
      if (this.navCooldown > 0) {
        this.navCooldown -= delta;
      } else {
        const maxUnlockedIdx = Math.min(LEVELS.length, SaveManager.getData().unlockedLevel) - 1;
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
