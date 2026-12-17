import Phaser from 'phaser';
import { CutsceneMode, DialogueLine, cutsceneWorld, getStory } from '../data/story';
import { SoundEngine } from '../audio/SoundEngine';
import { InputManager } from '../systems/InputManager';
import { SaveManager } from '../systems/SaveManager';

const UI_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono", "Fira Code", "Courier New", monospace';

// Speaker name colours: Dave = amber, villains = red, Rosa = radio cyan.
const ALLY_COLOR = '#ffbe3b';
const VILLAIN_COLOR = '#ff385c';
const ROSA_COLOR = '#38e8ff';

export interface CutsceneData {
  mode: CutsceneMode;
  overlay?: boolean;
  nextScene?: string;
  nextData?: Record<string, unknown>;
  onComplete?: () => void;
}

export class CutsceneScene extends Phaser.Scene {
  private lines: DialogueLine[] = [];
  private index = 0;
  private charIndex = 0;
  private fullText = '';
  private typeTimer = 0;
  private finishedLine = false;
  private closing = false;
  private readyAt = 0;
  private sceneData!: CutsceneData;

  private portrait!: Phaser.GameObjects.Sprite;
  private speakerText!: Phaser.GameObjects.Text;
  private bodyText!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;

  constructor() {
    super('CutsceneScene');
  }

  init(data: CutsceneData): void {
    this.sceneData = data;
    this.index = 0;
    this.charIndex = 0;
    this.finishedLine = false;
    this.closing = false;
    this.readyAt = performance.now() + 260; // prevents held Shoot/Jump key from instantly double-skipping!
    this.lines = getStory(SaveManager.getLang(), data.mode);
  }

  create(): void {
    const W = 960;
    const H = 540;
    const t = SaveManager.t();
    const mode = this.sceneData.mode;
    const world = cutsceneWorld(mode);

    if (!this.sceneData.overlay) {
      if (world === 2) {
        this.buildWorld2Backdrop(W, H, mode);
      } else {
        this.add.image(W / 2, H / 2, 'bg-sky-bloodmoon').setScale(2);
        this.add.image(W / 2, H / 2, 'bg-far').setScale(2);
        this.add.image(W / 2, H / 2, 'bg-mid').setScale(2);

        if (mode === 'preboss') {
          const davePrev = this.add.sprite(240, 250, 'dave-idle', 0).setScale(3.5);
          davePrev.play('dave-idle');
          const mechPrev = this.add.sprite(690, 224, 'mech-charge', 0).setScale(2.5);
          mechPrev.play('mech-charge');
        } else {
          const preview = this.add.sprite(W / 2, 232, 'dave-idle', 0).setScale(4);
          preview.play('dave-idle');
        }
      }

      this.add
        .text(W / 2, 54, 'NO COFFEE, NO MERCY', {
          fontFamily: UI_FONT,
          fontSize: '30px',
          fontStyle: 'bold',
          color: '#ffbe3b',
          stroke: '#0d0914',
          strokeThickness: 7,
        })
        .setResolution(2)
        .setOrigin(0.5);

      if (world === 2) {
        this.add
          .text(W / 2, 88, `${t.worldShort} 2  •  ${t.world2Name}`, {
            fontFamily: UI_FONT,
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#a8ff3e',
            stroke: '#0d0914',
            strokeThickness: 5,
          })
          .setResolution(2)
          .setOrigin(0.5);
      }
    } else {
      this.add.rectangle(W / 2, H / 2, W, H, 0x0d0914, 0.42);
      if (world === 2) {
        // Subtle toxic haze + floating spores over the paused boss arena.
        this.add.rectangle(W / 2, H / 2, W, H, 0x0f3a22, 0.14);
        this.spawnSpores(W, H, 0xa8ff3e, 10);
      }
    }

    const boxY = H - 102;
    this.add
      .rectangle(W / 2, boxY, W - 40, 160, 0x140d1a, 0.96)
      .setStrokeStyle(3, 0xff1e38);

    this.add
      .rectangle(94, boxY, 108, 108, 0x251a2e, 1)
      .setStrokeStyle(3, 0xfff7e8);
    this.portrait = this.add.sprite(94, boxY, 'portrait-dave', 0).setScale(2);

    this.speakerText = this.add
      .text(168, boxY - 62, '', {
        fontFamily: UI_FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: ALLY_COLOR,
      })
      .setResolution(2);

    this.bodyText = this.add
      .text(168, boxY - 30, '', {
        fontFamily: UI_FONT,
        fontSize: '22px',
        color: '#fff7e8',
        wordWrap: { width: W - 216 },
        lineSpacing: 8,
      })
      .setResolution(2);

    this.promptText = this.add
      .text(W - 44, boxY + 56, t.tapAdvance, {
        fontFamily: MONO_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#a8ff3e',
      })
      .setResolution(2)
      .setOrigin(1, 0.5);

    this.tweens.add({
      targets: this.promptText,
      alpha: 0.25,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    const skipBtn = this.add
      .rectangle(W - 104, 36, 180, 38, 0x251a2e, 0.92)
      .setStrokeStyle(2, 0x9598ad)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(W - 104, 36, t.skip, {
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fff7e8',
      })
      .setResolution(2)
      .setOrigin(0.5);

    skipBtn.on(
      'pointerdown',
      (
        _p: Phaser.Input.Pointer,
        _lx: number,
        _ly: number,
        ev: Phaser.Types.Input.EventData,
      ) => {
        ev.stopPropagation();
        SoundEngine.playMenuClick();
        this.finishCutscene();
      },
    );

    this.input.on('pointerdown', () => this.advance());
    this.input.keyboard?.on('keydown-SPACE', () => this.advance());
    this.input.keyboard?.on('keydown-ENTER', () => this.advance());
    this.input.keyboard?.on('keydown-J', () => this.advance());
    this.input.keyboard?.on('keydown-X', () => this.advance());

    this.showLine(0);
  }

  /** World 2 backdrops + preview sprites. Every texture lookup falls back to World 1 art if missing. */
  private buildWorld2Backdrop(W: number, H: number, mode: CutsceneMode): void {
    const pre = mode === 'w2preboss';
    const post = mode === 'w2postboss';

    const sky = pre || post ? 'bg-sky-hydra' : 'bg-sky-jungle';
    const far = pre ? 'bg-far-lab' : 'bg-far-jungle';
    const mid = pre || post ? 'bg-mid-lab' : 'bg-mid-jungle';

    this.addBackdrop(sky, ['bg-sky-bloodmoon', 'bg-sky']);
    this.addBackdrop(far, ['bg-far']);
    this.addBackdrop(mid, ['bg-mid']);

    // Toxic jungle / lab haze + drifting spores behind the dialogue box.
    this.add.rectangle(W / 2, H / 2, W, H, pre ? 0x241238 : 0x0f3a22, pre ? 0.2 : 0.16);
    this.spawnSpores(W, H, pre ? 0xc8a8ff : 0xa8ff3e, 16);

    if (mode === 'w2intro') {
      // Dave with the decaf cup, a pack of sporelings lurking in the jungle.
      const dave = this.add.sprite(240, 268, 'dave-idle', 0).setScale(3.5);
      if (this.anims.exists('dave-idle')) dave.play('dave-idle');

      if (this.textures.exists('sporeling-move')) {
        const spots: Array<[number, number, number]> = [
          [628, 262, 2.4],
          [704, 286, 2.0],
          [772, 248, 2.2],
          [838, 274, 2.6],
        ];
        spots.forEach(([x, y, scale], i) => {
          const sp = this.add.sprite(x, y, 'sporeling-move', 0).setScale(scale).setFlipX(i % 2 === 1);
          if (this.anims.exists('sporeling-move')) sp.play('sporeling-move', true);
          this.tweens.add({
            targets: sp,
            y: y - 6,
            duration: 620 + i * 110,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
          });
        });
      }
    } else if (mode === 'w2preboss') {
      // Dave vs. the VitaBean Hydra (falls back to the Doom-Mech if Hydra art is missing).
      const aura = this.add.circle(704, 236, 108, 0xa8ff3e, 0.1);
      this.tweens.add({ targets: aura, scale: 1.12, alpha: 0.18, duration: 900, yoyo: true, repeat: -1 });

      const dave = this.add.sprite(236, 272, 'dave-idle', 0).setScale(3.5);
      if (this.anims.exists('dave-idle')) dave.play('dave-idle');

      const hydraKey = this.textures.exists('hydra-idle') ? 'hydra-idle' : 'mech-charge';
      if (this.textures.exists(hydraKey)) {
        const hydra = this.add.sprite(708, 232, hydraKey, 0).setScale(2.4);
        if (this.anims.exists(hydraKey)) hydra.play(hydraKey, true);
        this.tweens.add({
          targets: hydra,
          y: 238,
          duration: 1300,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut',
        });
      }
    } else {
      // w2postboss: Dave's victory pose in a warm golden glow — the last real bean is saved.
      const sun = this.add.circle(W / 2, 240, 124, 0xffbe3b, 0.12);
      this.tweens.add({ targets: sun, scale: 1.1, alpha: 0.2, duration: 1100, yoyo: true, repeat: -1 });

      const dave = this.add.sprite(W / 2, 250, 'dave-idle', 0).setScale(4);
      if (this.anims.exists('dave-victory')) dave.play('dave-victory', true);
      else if (this.anims.exists('dave-idle')) dave.play('dave-idle');
    }
  }

  /** Adds a 960x540 backdrop image with a list of fallback texture keys. */
  private addBackdrop(key: string, fallbacks: string[]): void {
    for (const k of [key, ...fallbacks]) {
      if (this.textures.exists(k)) {
        this.add.image(480, 270, k).setScale(2);
        return;
      }
    }
  }

  /** Slow drifting spores for World 2 cutscenes (cheap tweened dots, no particle manager needed). */
  private spawnSpores(W: number, H: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const x = Phaser.Math.Between(40, W - 40);
      const y = Phaser.Math.Between(60, H - 170);
      const dot = this.add.circle(x, y, Phaser.Math.FloatBetween(1, 2.6), color, Phaser.Math.FloatBetween(0.18, 0.5));
      this.tweens.add({
        targets: dot,
        x: x + Phaser.Math.Between(-110, -40),
        y: y + Phaser.Math.Between(-46, 24),
        alpha: 0.06,
        duration: Phaser.Math.Between(5000, 9000),
        delay: Phaser.Math.Between(0, 1800),
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
  }

  private showLine(idx: number): void {
    const line = this.lines[idx];
    if (!line) {
      this.finishCutscene();
      return;
    }
    this.fullText = line.text;
    this.charIndex = 0;
    this.finishedLine = false;
    this.typeTimer = 0;

    // Fall back to Dave's portrait if a World 2 portrait texture has not been generated.
    const portraitKey = this.textures.exists(line.portrait) ? line.portrait : 'portrait-dave';
    this.portrait.setTexture(portraitKey, 0);
    this.speakerText.setText(line.speaker);
    this.speakerText.setColor(CutsceneScene.speakerColor(line));
    this.bodyText.setText('');
  }

  private static speakerColor(line: DialogueLine): string {
    if (line.portrait === 'portrait-rosa') return ROSA_COLOR;
    return line.side === 'right' ? VILLAIN_COLOR : ALLY_COLOR;
  }

  update(_time: number, delta: number): void {
    if (this.closing) return;

    InputManager.update();
    if (InputManager.confirmJustPressed) {
      this.advance();
      return;
    }

    if (this.finishedLine) {
      this.portrait.setFrame(0);
      return;
    }

    this.typeTimer += delta;
    const speedMs = 20;
    while (this.typeTimer >= speedMs && !this.finishedLine) {
      this.typeTimer -= speedMs;
      this.charIndex++;
      this.bodyText.setText(this.fullText.slice(0, this.charIndex));

      this.portrait.setFrame(Math.floor(this.charIndex / 2) % 2);
      if (this.charIndex % 3 === 0) {
        const line = this.lines[this.index];
        if (line) SoundEngine.playTypeBlip(line.side === 'right');
      }

      if (this.charIndex >= this.fullText.length) {
        this.finishedLine = true;
        this.portrait.setFrame(0);
      }
    }
  }

  private advance(): void {
    if (this.closing || performance.now() < this.readyAt) return;
    SoundEngine.unlock();

    if (!this.finishedLine) {
      this.charIndex = this.fullText.length;
      this.bodyText.setText(this.fullText);
      this.finishedLine = true;
      this.portrait.setFrame(0);
      return;
    }

    this.index++;
    if (this.index < this.lines.length) {
      this.showLine(this.index);
    } else {
      this.finishCutscene();
    }
  }

  private finishCutscene(): void {
    if (this.closing) return;
    this.closing = true;
    const cb = this.sceneData.onComplete;

    if (this.sceneData.overlay) {
      this.scene.stop();
      if (cb) cb();
    } else if (this.sceneData.nextScene) {
      this.scene.start(this.sceneData.nextScene, this.sceneData.nextData ?? {});
    } else {
      this.scene.start('TitleScene');
    }
  }
}
