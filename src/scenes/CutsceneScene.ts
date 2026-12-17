import Phaser from 'phaser';
import { CutsceneMode, DialogueLine, getStory } from '../data/story';
import { SoundEngine } from '../audio/SoundEngine';
import { InputManager } from '../systems/InputManager';
import { SaveManager } from '../systems/SaveManager';

const UI_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono", "Fira Code", "Courier New", monospace';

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

    if (!this.sceneData.overlay) {
      this.add.image(W / 2, H / 2, 'bg-sky-bloodmoon').setScale(2);
      this.add.image(W / 2, H / 2, 'bg-far').setScale(2);
      this.add.image(W / 2, H / 2, 'bg-mid').setScale(2);

      if (this.sceneData.mode === 'preboss') {
        const davePrev = this.add.sprite(240, 250, 'dave-idle', 0).setScale(3.5);
        davePrev.play('dave-idle');
        const mechPrev = this.add.sprite(690, 224, 'mech-charge', 0).setScale(2.5);
        mechPrev.play('mech-charge');
      } else {
        const preview = this.add.sprite(W / 2, 232, 'dave-idle', 0).setScale(4);
        preview.play('dave-idle');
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
    } else {
      this.add.rectangle(W / 2, H / 2, W, H, 0x0d0914, 0.42);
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
        color: '#ffbe3b',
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
      .rectangle(W - 92, 36, 146, 38, 0x251a2e, 0.92)
      .setStrokeStyle(2, 0x9598ad)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(W - 92, 36, t.skip, {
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

    this.portrait.setTexture(line.portrait, 0);
    this.speakerText.setText(line.speaker);
    this.speakerText.setColor(line.side === 'right' ? '#ff385c' : '#ffbe3b');
    this.bodyText.setText('');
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
