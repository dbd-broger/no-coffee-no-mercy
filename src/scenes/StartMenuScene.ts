import Phaser from 'phaser';
import { MAX_LEVEL } from '../data/levels';
import { MUGS_PER_LEVEL, SaveManager } from '../systems/SaveManager';
import { SoundEngine } from '../audio/SoundEngine';
import { InputManager } from '../systems/InputManager';
import { enterFullscreen, isFullscreen, toggleFullscreen } from '../systems/Fullscreen';

const UI_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono", "Fira Code", "Courier New", monospace';

interface DemoZombie {
  sprite: Phaser.GameObjects.Sprite;
  kind: 'shambler' | 'jogger' | 'brute';
  speed: number;
  hp: number;
  dead: boolean;
}

interface DemoBullet {
  sprite: Phaser.GameObjects.Sprite;
  speed: number;
}

interface DemoBarrel {
  sprite: Phaser.GameObjects.Sprite;
  hp: number;
  dead: boolean;
}

export class StartMenuScene extends Phaser.Scene {
  private bgFar!: Phaser.GameObjects.TileSprite;
  private bgMid!: Phaser.GameObjects.TileSprite;
  private lightningFlash!: Phaser.GameObjects.Rectangle;
  private dave!: Phaser.GameObjects.Sprite;
  private mech!: Phaser.GameObjects.Sprite;

  private demoZombies: DemoZombie[] = [];
  private demoBullets: DemoBullet[] = [];
  private demoBarrels: DemoBarrel[] = [];

  private shootTimer = 0;
  private spawnTimer = 400;
  private barrelTimer = 2600;
  private lightningTimer = 2400;
  private dripTimer = 260;
  private mechLaserTimer = 3800;
  private daveJumpY = 0;
  private daveVy = 0;

  private sfxLbl!: Phaser.GameObjects.Text;
  private musLbl!: Phaser.GameObjects.Text;
  private fsLbl!: Phaser.GameObjects.Text;

  constructor() {
    super('StartMenuScene');
  }

  create(): void {
    const W = 960;
    const H = 540;
    const t = SaveManager.t();
    const save = SaveManager.getData();

    this.demoZombies = [];
    this.demoBullets = [];
    this.demoBarrels = [];
    this.daveJumpY = 0;
    this.daveVy = 0;

    // Sync rotate overlay text
    const h2 = document.querySelector('#rotate-overlay h2');
    const p = document.querySelector('#rotate-overlay p');
    if (h2) h2.textContent = t.rotateTitle;
    if (p) p.textContent = t.rotateSub;

    // Unlock audio on first gesture & play heavy metal theme
    const startAudio = () => {
      SoundEngine.unlock();
      SoundEngine.playMusic('map');
    };
    this.input.once('pointerdown', startAudio);
    this.input.keyboard?.once('keydown', startAudio);

    // === BLOOD-MOON APOCALYPSE PARALLAX BACKGROUND ===
    this.add.image(W / 2, H / 2, 'bg-sky-bloodmoon').setScale(2).setDepth(0);
    this.bgFar = this.add.tileSprite(W / 2, H / 2, 480, 270, 'bg-far').setScale(2).setDepth(1);
    this.bgMid = this.add.tileSprite(W / 2, H / 2, 480, 270, 'bg-mid').setScale(2).setDepth(2);

    this.lightningFlash = this.add
      .rectangle(W / 2, H / 2, W, H, 0xffd0d8, 0)
      .setDepth(3);

    // Flying embers rising across the dark skyline!
    for (let i = 0; i < 22; i++) {
      const ember = this.add
        .rectangle(
          Phaser.Math.Between(0, W),
          Phaser.Math.Between(120, H - 60),
          Phaser.Math.Between(2, 4),
          Phaser.Math.Between(2, 4),
          i % 3 === 0 ? 0xff1e38 : i % 3 === 1 ? 0xf7631b : 0xffbe3b,
          0.75,
        )
        .setDepth(4);
      this.tweens.add({
        targets: ember,
        y: ember.y - Phaser.Math.Between(140, 260),
        x: ember.x - Phaser.Math.Between(40, 120),
        alpha: 0,
        duration: Phaser.Math.Between(1600, 3200),
        delay: Phaser.Math.Between(0, 2200),
        repeat: -1,
      });
    }

    // Hovering Doom-Harvester Mech stalking the background skyline!
    this.mech = this.add
      .sprite(W - 150, 220, 'mech-hover', 0)
      .setScale(1.8)
      .setAlpha(0.88)
      .setDepth(5);
    this.mech.play('mech-hover');
    this.tweens.add({
      targets: this.mech,
      y: 202,
      x: W - 185,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Blood-stained asphalt street along bottom
    for (let x = 0; x < W; x += 32) {
      this.add.image(x + 16, H - 48, 'tile-road-top').setScale(2).setDepth(6);
      this.add.image(x + 16, H - 16, 'tile-road-fill').setScale(2).setDepth(6);
    }

    // Animated Dave blasting zombies on the left!
    this.dave = this.add.sprite(195, H - 94, 'dave-run', 0).setScale(2.3).setDepth(14);
    this.dave.play('dave-run');

    // Pre-seed a couple zombies + an explosive barrel so action starts INSTANTLY on frame 1!
    this.spawnDemoZombie(540);
    this.spawnDemoZombie(720);
    this.spawnDemoBarrel(630);

    // === MINIMAL CLEAN UI (LOGO + ONE BIG START BUTTON + DISCREET TOP-RIGHT AUDIO/LANG PILLS) ===
    const logo = this.add
      .text(W / 2, 118, 'NO COFFEE, NO MERCY', {
        fontFamily: UI_FONT,
        fontSize: '58px',
        fontStyle: 'bold',
        color: '#ffbe3b',
        stroke: '#6e0717',
        strokeThickness: 12,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(25);

    this.tweens.add({
      targets: logo,
      scale: 1.03,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Hidden tester unlock: tap/click the logo 5 times within 3 s → all 12 levels open.
    let logoTaps = 0;
    let firstTapAt = 0;
    let unlocking = false;
    logo.setInteractive();
    logo.on('pointerdown', () => {
      if (unlocking) return;
      const now = this.time.now;
      if (now - firstTapAt > 3000) {
        logoTaps = 0;
        firstTapAt = now;
      }
      logoTaps += 1;
      if (logoTaps < 5) return;
      unlocking = true;
      SoundEngine.unlock();
      SaveManager.unlockAllLevels();
      SoundEngine.playUnlockFanfare();
      this.cameras.main.flash(260, 168, 255, 62);
      this.add
        .text(W / 2, 208, t.devUnlockAll, {
          fontFamily: MONO_FONT,
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#a8ff3e',
          stroke: '#0d0914',
          strokeThickness: 5,
          backgroundColor: '#0b2419',
          padding: { x: 10, y: 5 },
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(40);
      this.time.delayedCall(1400, () => this.scene.restart());
    });

    this.add
      .text(W / 2, 174, t.subtitle, {
        fontFamily: MONO_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ff4d6a',
        stroke: '#0d0914',
        strokeThickness: 5,
        letterSpacing: 3,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(25);

    // Small toxic badge once World 2 is unlocked (keeps the start screen minimal)
    if (SaveManager.isWorldUnlocked(2)) {
      const badge = this.add
        .rectangle(W / 2, 208, 420, 28, 0x0b2419, 0.92)
        .setStrokeStyle(2, 0xa8ff3e)
        .setDepth(25);
      const badgeText = this.add
        .text(W / 2, 208, `◆ ${t.world2Unlocked}`, {
          fontFamily: MONO_FONT,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#a8ff3e',
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(26);
      const glow = this.add.rectangle(W / 2, 227, 360, 3, 0xa8ff3e, 0.45).setDepth(25);
      this.tweens.add({
        targets: [badge, badgeText, glow],
        alpha: 0.72,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // ONE bold centerpiece START button (clean & minimal!)
    const startLabel = save.introSeen ? t.continueGame : t.startGame;
    const startBtn = this.add
      .rectangle(W / 2, 268, 300, 64, 0xcc182b, 0.96)
      .setStrokeStyle(4, 0xffbe3b)
      .setInteractive({ useHandCursor: true })
      .setDepth(25);

    const startText = this.add
      .text(W / 2, 268, startLabel, {
        fontFamily: UI_FONT,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#fff7e8',
        stroke: '#0d0914',
        strokeThickness: 4,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(26);

    this.tweens.add({
      targets: [startBtn, startText],
      scale: 1.04,
      duration: 750,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    startBtn.on('pointerover', () => startBtn.setFillStyle(0xff1e38, 1));
    startBtn.on('pointerout', () => startBtn.setFillStyle(0xcc182b, 0.96));
    startBtn.on('pointerdown', () => this.enterGame());

    // Minimal progress line under the start button: lives + total Golden Mugs
    this.buildStartStats(W, 326);

    // Discreet minimal corner pills: EN/DE, SFX mute, MUSIC mute, FULLSCREEN
    const pillY = 26;
    this.makeCornerPill(W - 252, pillY, 44, t.langLabel, 0xffbe3b, () => {
      SoundEngine.unlock();
      SoundEngine.playMenuClick();
      SaveManager.toggleLang();
      this.scene.restart();
    });

    const sfxPill = this.makeCornerPill(
      W - 186,
      pillY,
      78,
      SoundEngine.isSfxMuted() ? t.sfxOff : t.sfxOn,
      SoundEngine.isSfxMuted() ? 0x9e2835 : 0xa8ff3e,
      () => {
        SoundEngine.unlock();
        const muted = SoundEngine.toggleSfxMute();
        this.sfxLbl.setText(muted ? t.sfxOff : t.sfxOn);
        sfxPill.rect.setStrokeStyle(2, muted ? 0x9e2835 : 0xa8ff3e);
        if (!muted) SoundEngine.playMenuClick();
      },
    );
    this.sfxLbl = sfxPill.label;

    const musPill = this.makeCornerPill(
      W - 96,
      pillY,
      90,
      SoundEngine.isMusicMuted() ? t.musicOff : t.musicOn,
      SoundEngine.isMusicMuted() ? 0x9e2835 : 0xa8ff3e,
      () => {
        SoundEngine.unlock();
        const muted = SoundEngine.toggleMusicMute();
        this.musLbl.setText(muted ? t.musicOff : t.musicOn);
        musPill.rect.setStrokeStyle(2, muted ? 0x9e2835 : 0xa8ff3e);
        if (!muted) SoundEngine.playMusic('map');
      },
    );
    this.musLbl = musPill.label;

    const fsPill = this.makeCornerPill(
      W - 26,
      pillY,
      38,
      isFullscreen() ? '✕' : '⛶',
      0x56c2ff,
      async () => {
        SoundEngine.unlock();
        SoundEngine.playMenuClick();
        await toggleFullscreen();
        this.fsLbl.setText(isFullscreen() ? '✕' : '⛶');
      },
    );
    this.fsLbl = fsPill.label;

    // Keyboard / Gamepad quick start
    this.input.keyboard?.on('keydown-SPACE', () => this.enterGame());
    this.input.keyboard?.on('keydown-ENTER', () => this.enterGame());
  }

  private buildStartStats(W: number, y: number): void {
    const lives = SaveManager.getLives();
    const mugs = SaveManager.countMugs();
    const totalMugs = MAX_LEVEL * MUGS_PER_LEVEL;

    let lifeIcon: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
    if (this.textures.exists('icon-life')) {
      lifeIcon = this.add.image(0, 0, 'icon-life').setScale(1.35);
    } else {
      lifeIcon = this.add
        .text(0, 0, '♥', {
          fontFamily: UI_FONT,
          fontSize: '17px',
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
        stroke: '#0d0914',
        strokeThickness: 3,
      })
      .setResolution(2)
      .setOrigin(0, 0.5);

    const dot = this.add.circle(0, 0, 2.5, 0x6e6a87, 1);

    let mugIcon: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
    if (this.textures.exists('icon-mug')) {
      mugIcon = this.add.image(0, 0, 'icon-mug', 1).setScale(1.35);
    } else {
      mugIcon = this.add
        .text(0, 0, '★', {
          fontFamily: UI_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#ffbe3b',
        })
        .setResolution(2)
        .setOrigin(0.5);
    }
    const mugTxt = this.add
      .text(0, 0, `${mugs}/${totalMugs}`, {
        fontFamily: MONO_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffbe3b',
        stroke: '#0d0914',
        strokeThickness: 3,
      })
      .setResolution(2)
      .setOrigin(0, 0.5);

    const lw = lifeIcon.displayWidth;
    const mw = mugIcon.displayWidth;
    const totalW = lw + 5 + lifeTxt.width + 14 + 5 + 14 + mw + 5 + mugTxt.width;
    let x = -totalW / 2;
    lifeIcon.setPosition(x + lw / 2, 0);
    x += lw + 5;
    lifeTxt.setPosition(x, 0);
    x += lifeTxt.width + 14;
    dot.setPosition(x, 0);
    x += 5 + 14;
    mugIcon.setPosition(x + mw / 2, 0);
    x += mw + 5;
    mugTxt.setPosition(x, 0);

    const bg = this.add
      .rectangle(0, 0, totalW + 28, 26, 0x0d0914, 0.72)
      .setStrokeStyle(1, 0x5e5b78, 0.95);
    const c = this.add.container(W / 2, y).setDepth(26);
    c.add([bg, lifeIcon, lifeTxt, dot, mugIcon, mugTxt]);
  }

  private enterGame(): void {
    SoundEngine.unlock();
    SoundEngine.playMenuClick();
    if (InputManager.isTouchDevice()) {
      enterFullscreen();
    }
    const save = SaveManager.getData();
    if (!save.introSeen) {
      SaveManager.markIntroSeen();
      this.scene.start('CutsceneScene', {
        mode: 'intro',
        nextScene: 'TitleScene',
      });
    } else {
      this.scene.start('TitleScene');
    }
  }

  private makeCornerPill(
    x: number,
    y: number,
    w: number,
    text: string,
    strokeColor: number,
    onClick: () => void,
  ): { rect: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text } {
    const rect = this.add
      .rectangle(x, y, w, 28, 0x0d0914, 0.8)
      .setStrokeStyle(2, strokeColor)
      .setInteractive({ useHandCursor: true })
      .setDepth(30);
    const label = this.add
      .text(x, y, text, {
        fontFamily: MONO_FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fff7e8',
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(31);
    rect.on('pointerdown', onClick);
    return { rect, label };
  }

  private spawnDemoZombie(startX = 990): void {
    const H = 540;
    const roll = Math.random();
    const kind: 'shambler' | 'jogger' | 'brute' =
      roll < 0.5 ? 'shambler' : roll < 0.82 ? 'jogger' : 'brute';
    const anim =
      kind === 'shambler' ? 'shambler-walk' : kind === 'jogger' ? 'jogger-run' : 'brute-walk';
    const y = kind === 'brute' ? H - 102 : H - 94;
    const sp = this.add.sprite(startX, y, anim, 0).setScale(2.2).setDepth(13);
    sp.play(anim);
    this.demoZombies.push({
      sprite: sp,
      kind,
      speed: kind === 'jogger' ? 115 : kind === 'brute' ? 52 : 68,
      hp: kind === 'brute' ? 4 : 2,
      dead: false,
    });
  }

  private spawnDemoBarrel(startX = 980): void {
    const H = 540;
    const sp = this.add.sprite(startX, H - 86, 'barrel', 0).setScale(2.1).setDepth(12);
    sp.play('barrel-idle');
    this.demoBarrels.push({ sprite: sp, hp: 2, dead: false });
  }

  private triggerDemoExplosion(x: number, y: number): void {
    this.cameras.main.shake(220, 0.011);

    for (let i = 0; i < 3; i++) {
      const ex = this.add
        .sprite(x + (i - 1) * 28, y - (i === 1 ? 18 : 0), 'explosion', 0)
        .setScale(i === 1 ? 3.2 : 2.3)
        .setDepth(19);
      ex.play('explosion');
      ex.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => ex.destroy());
    }

    // Fiery shrapnel & sparks
    for (let k = 0; k < 18; k++) {
      const p = this.add
        .rectangle(
          x,
          y,
          Phaser.Math.Between(4, 8),
          Phaser.Math.Between(4, 8),
          k % 3 === 0 ? 0xfff08a : k % 3 === 1 ? 0xf7631b : 0xff1e38,
        )
        .setDepth(20);
      this.tweens.add({
        targets: p,
        x: x + Phaser.Math.Between(-120, 120),
        y: y + Phaser.Math.Between(-130, 30),
        angle: Phaser.Math.Between(-360, 360),
        alpha: 0,
        duration: 560,
        onComplete: () => p.destroy(),
      });
    }

    // Blast all nearby demo zombies into bloody gibs!
    for (const z of this.demoZombies) {
      if (!z.dead && Math.abs(z.sprite.x - x) < 170) {
        this.killDemoZombie(z);
      }
    }
  }

  private killDemoZombie(z: DemoZombie): void {
    if (z.dead) return;
    z.dead = true;
    const zx = z.sprite.x;
    const zy = z.sprite.y;
    const deathAnim =
      z.kind === 'shambler'
        ? 'shambler-death'
        : z.kind === 'jogger'
          ? 'jogger-death'
          : 'brute-death';
    z.sprite.play(deathAnim);

    // Persistent blood pool sliding along the road
    const decal = this.add
      .image(zx, 540 - 66, 'blood-decal')
      .setScale(2.4)
      .setDepth(8);
    this.tweens.add({
      targets: decal,
      x: zx - 260,
      alpha: 0,
      duration: 2400,
      onComplete: () => decal.destroy(),
    });

    // Flying pixel skull + bouncing bones!
    const skull = this.add.image(zx, zy - 18, 'gib-skull').setScale(2.2).setDepth(18);
    this.tweens.add({
      targets: skull,
      x: zx + Phaser.Math.Between(40, 110),
      y: 540 - 70,
      angle: Phaser.Math.Between(360, 720),
      duration: 620,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        this.tweens.add({ targets: skull, alpha: 0, delay: 400, duration: 300, onComplete: () => skull.destroy() });
      },
    });

    for (let b = 0; b < 3; b++) {
      const bone = this.add.image(zx, zy - 8, 'gib-bone').setScale(2).setDepth(17);
      this.tweens.add({
        targets: bone,
        x: zx + Phaser.Math.Between(-60, 90),
        y: 540 - 68,
        angle: Phaser.Math.Between(-540, 540),
        duration: 500 + b * 60,
        ease: 'Bounce.easeOut',
        onComplete: () => bone.destroy(),
      });
    }

    // Massive crimson blood fountain!
    const colors = [0xff1e38, 0xc7122a, 0x6e0717, 0xf2e8d5];
    for (let i = 0; i < 16; i++) {
      const drop = this.add
        .rectangle(zx, zy - 6, Phaser.Math.Between(4, 7), Phaser.Math.Between(4, 7), colors[i % colors.length])
        .setDepth(18);
      this.tweens.add({
        targets: drop,
        x: zx + Phaser.Math.Between(-45, 95),
        y: zy + Phaser.Math.Between(-85, 25),
        alpha: 0,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => drop.destroy(),
      });
    }

    z.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.tweens.add({
        targets: z.sprite,
        x: z.sprite.x - 100,
        alpha: 0,
        duration: 450,
        onComplete: () => z.sprite.destroy(),
      });
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 40);
    const sec = dt / 1000;
    const H = 540;

    // Fast dramatic parallax scroll
    this.bgFar.tilePositionX += dt * 0.03;
    this.bgMid.tilePositionX += dt * 0.11;

    // Gamepad start support
    InputManager.update();
    if (InputManager.confirmJustPressed) {
      this.enterGame();
      return;
    }

    // Dripping crimson blood drops off the NO COFFEE, NO MERCY logo!
    this.dripTimer -= dt;
    if (this.dripTimer <= 0) {
      this.dripTimer = Phaser.Math.Between(180, 420);
      const drop = this.add
        .rectangle(Phaser.Math.Between(215, 745), 146, 4, 8, 0xff1e38)
        .setDepth(24);
      this.tweens.add({
        targets: drop,
        y: 235,
        alpha: 0,
        duration: 750,
        ease: 'Quad.easeIn',
        onComplete: () => drop.destroy(),
      });
    }

    // Periodic crimson storm lightning!
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = Phaser.Math.Between(2600, 5200);
      this.lightningFlash.setFillStyle(0xffd0d8, 0.34);
      this.tweens.add({ targets: this.lightningFlash, fillAlpha: 0, duration: 220 });
    }

    // Periodic background Doom-Mech laser sweep!
    this.mechLaserTimer -= dt;
    if (this.mechLaserTimer <= 0) {
      this.mechLaserTimer = Phaser.Math.Between(4000, 6200);
      const beam = this.add
        .rectangle(this.mech.x - 360, this.mech.y + 8, 680, 12, 0xff1e38, 0.78)
        .setDepth(6);
      const core = this.add
        .rectangle(this.mech.x - 360, this.mech.y + 8, 680, 4, 0xfff7e8, 0.9)
        .setDepth(7);
      this.tweens.add({
        targets: [beam, core],
        alpha: 0,
        duration: 420,
        onComplete: () => {
          beam.destroy();
          core.destroy();
        },
      });
    }

    // Dave occasional dramatic jump
    if (this.daveJumpY < 0 || this.daveVy !== 0) {
      this.daveVy += 1100 * sec;
      this.daveJumpY += this.daveVy * sec;
      if (this.daveJumpY >= 0) {
        this.daveJumpY = 0;
        this.daveVy = 0;
        this.dave.play('dave-run', true);
      }
    }
    this.dave.y = H - 94 + this.daveJumpY;

    // Dave auto-fires glowing bolts + muzzle flash + ejecting casings!
    this.shootTimer -= dt;
    if (this.shootTimer <= 0) {
      this.shootTimer = 260;
      const mx = this.dave.x + 28;
      const my = this.dave.y + 4;
      const bKey = Math.random() < 0.2 ? 'bullet-laser' : 'bullet-staple';
      const bul = this.add.sprite(mx, my, bKey, 0).setScale(2.1).setDepth(15);
      bul.play(bKey);
      this.demoBullets.push({ sprite: bul, speed: 620 });

      const flash = this.add.sprite(mx + 6, my, 'muzzle-flash', 0).setScale(2.2).setDepth(16);
      flash.play('muzzle-flash');
      flash.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => flash.destroy());

      const casing = this.add.rectangle(this.dave.x + 8, this.dave.y, 5, 3, 0xffbe3b).setDepth(15);
      this.tweens.add({
        targets: casing,
        x: casing.x - Phaser.Math.Between(35, 70),
        y: H - 72,
        angle: 360,
        alpha: 0,
        duration: 420,
        onComplete: () => casing.destroy(),
      });
    }

    // Spawn incoming zombie horde + red barrels!
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Phaser.Math.Between(650, 1200);
      if (this.demoZombies.length < 10) this.spawnDemoZombie();
    }
    this.barrelTimer -= dt;
    if (this.barrelTimer <= 0) {
      this.barrelTimer = Phaser.Math.Between(2800, 4400);
      if (this.demoBarrels.length < 2) this.spawnDemoBarrel();
    }

    // Advance demo barrels
    for (let i = this.demoBarrels.length - 1; i >= 0; i--) {
      const bar = this.demoBarrels[i];
      if (bar.dead) {
        this.demoBarrels.splice(i, 1);
        continue;
      }
      bar.sprite.x -= 95 * sec;
      if (bar.sprite.x < 290 && this.daveJumpY === 0) {
        // Dave hops heroically if a barrel gets close!
        this.daveVy = -390;
        this.dave.play('dave-jump', true);
      }
      if (bar.sprite.x < -40) {
        bar.sprite.destroy();
        this.demoBarrels.splice(i, 1);
      }
    }

    // Advance demo zombies
    for (let i = this.demoZombies.length - 1; i >= 0; i--) {
      const z = this.demoZombies[i];
      if (z.dead) {
        this.demoZombies.splice(i, 1);
        continue;
      }
      z.sprite.x -= z.speed * sec;
      if (z.sprite.x < 280) {
        this.killDemoZombie(z);
        this.demoZombies.splice(i, 1);
      }
    }

    // Advance bullets & check hits on barrels & zombies!
    for (let i = this.demoBullets.length - 1; i >= 0; i--) {
      const bul = this.demoBullets[i];
      bul.sprite.x += bul.speed * sec;
      let hit = false;

      for (const bar of this.demoBarrels) {
        if (!bar.dead && Math.abs(bul.sprite.x - bar.sprite.x) < 26) {
          bar.hp--;
          bar.sprite.play('barrel-warn', true);
          hit = true;
          if (bar.hp <= 0) {
            bar.dead = true;
            const bx = bar.sprite.x;
            const by = bar.sprite.y;
            bar.sprite.destroy();
            this.triggerDemoExplosion(bx, by);
          }
          break;
        }
      }

      if (!hit) {
        for (const z of this.demoZombies) {
          if (!z.dead && Math.abs(bul.sprite.x - z.sprite.x) < 28) {
            z.hp--;
            hit = true;
            z.sprite.setTintFill(0xff1e38);
            this.time.delayedCall(60, () => {
              if (z.sprite.active && !z.dead) z.sprite.clearTint();
            });
            // Blood hit spray!
            for (let s = 0; s < 4; s++) {
              const sp = this.add.rectangle(z.sprite.x, z.sprite.y, 4, 4, 0xff1e38).setDepth(17);
              this.tweens.add({
                targets: sp,
                x: sp.x + Phaser.Math.Between(18, 46),
                y: sp.y + Phaser.Math.Between(-24, 18),
                alpha: 0,
                duration: 240,
                onComplete: () => sp.destroy(),
              });
            }
            if (z.hp <= 0) {
              this.killDemoZombie(z);
            }
            break;
          }
        }
      }

      if (hit || bul.sprite.x > 990) {
        bul.sprite.destroy();
        this.demoBullets.splice(i, 1);
      }
    }
  }
}
