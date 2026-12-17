import Phaser from 'phaser';

export interface VirtualState {
  left: boolean;
  right: boolean;
  jump: boolean;
  shoot: boolean;
}

class InputManagerImpl {
  private virtual: VirtualState = {
    left: false,
    right: false,
    jump: false,
    shoot: false,
  };

  private prevJump = false;
  private prevShoot = false;
  private prevPause = false;
  private prevConfirm = false;

  private keys: {
    left: Phaser.Input.Keyboard.Key[];
    right: Phaser.Input.Keyboard.Key[];
    jump: Phaser.Input.Keyboard.Key[];
    shoot: Phaser.Input.Keyboard.Key[];
    pause: Phaser.Input.Keyboard.Key[];
  } | null = null;

  public left = false;
  public right = false;
  public jump = false;
  public jumpJustPressed = false;
  public shoot = false;
  public shootJustPressed = false;
  public pauseJustPressed = false;
  public confirmJustPressed = false;

  private _isTouchDevice: boolean;
  private _gamepadConnected = false;

  constructor() {
    this._isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches);

    if (typeof window !== 'undefined') {
      window.addEventListener('gamepadconnected', () => {
        this._gamepadConnected = true;
      });
      window.addEventListener('gamepaddisconnected', () => {
        this._gamepadConnected = this.getActiveGamepad() !== null;
      });
    }
  }

  isTouchDevice(): boolean {
    return this._isTouchDevice;
  }

  isGamepadConnected(): boolean {
    return this._gamepadConnected || this.getActiveGamepad() !== null;
  }

  private getActiveGamepad(): Gamepad | null {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (const p of pads) {
      if (p && p.connected) {
        this._gamepadConnected = true;
        return p;
      }
    }
    return null;
  }

  public rumble(durationMs = 120, strong = 0.4, weak = 0.25): void {
    const pad = this.getActiveGamepad() as
      | (Gamepad & {
          vibrationActuator?: {
            playEffect?: (
              type: string,
              params: {
                duration: number;
                strongMagnitude: number;
                weakMagnitude: number;
              },
            ) => Promise<void>;
          };
        })
      | null;
    try {
      pad?.vibrationActuator?.playEffect?.('dual-rumble', {
        duration: durationMs,
        strongMagnitude: strong,
        weakMagnitude: weak,
      });
    } catch {
      // Unsupported browser/controller
    }
  }

  bindScene(scene: Phaser.Scene): void {
    if (!scene.input.keyboard) return;
    const kb = scene.input.keyboard;
    const KC = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: [kb.addKey(KC.LEFT), kb.addKey(KC.A)],
      right: [kb.addKey(KC.RIGHT), kb.addKey(KC.D)],
      jump: [kb.addKey(KC.SPACE), kb.addKey(KC.UP), kb.addKey(KC.W), kb.addKey(KC.Z)],
      shoot: [kb.addKey(KC.X), kb.addKey(KC.J), kb.addKey(KC.K), kb.addKey(KC.ENTER)],
      pause: [kb.addKey(KC.ESC), kb.addKey(KC.P)],
    };
    this.resetVirtual();
  }

  setVirtual(control: keyof VirtualState, active: boolean): void {
    this.virtual[control] = active;
  }

  resetVirtual(): void {
    this.virtual.left = false;
    this.virtual.right = false;
    this.virtual.jump = false;
    this.virtual.shoot = false;
  }

  update(): void {
    const anyDown = (arr?: Phaser.Input.Keyboard.Key[]) =>
      arr ? arr.some((k) => k.isDown) : false;

    // Poll standard Gamepad (Xbox / PS / 8BitDo / Android Bluetooth)
    let gpLeft = false;
    let gpRight = false;
    let gpJump = false;
    let gpShoot = false;
    let gpPause = false;
    let gpConfirm = false;

    const pad = this.getActiveGamepad();
    if (pad) {
      const btn = (i: number) => Boolean(pad.buttons[i]?.pressed || (pad.buttons[i]?.value ?? 0) > 0.45);
      const axisX = pad.axes[0] ?? 0;

      gpLeft = axisX < -0.28 || btn(14); // Left stick or D-Pad Left
      gpRight = axisX > 0.28 || btn(15); // Left stick or D-Pad Right
      gpJump = btn(0) || btn(4) || btn(12); // A, LB, or D-Pad Up
      gpShoot = btn(2) || btn(1) || btn(5) || btn(7); // X, B, RB, or RT
      gpPause = btn(9); // Start / Menu
      gpConfirm = btn(0) || btn(2) || btn(9); // A, X, Start for menus/cutscenes
    }

    this.left = this.virtual.left || anyDown(this.keys?.left) || gpLeft;
    this.right = this.virtual.right || anyDown(this.keys?.right) || gpRight;
    this.jump = this.virtual.jump || anyDown(this.keys?.jump) || gpJump;
    this.shoot = this.virtual.shoot || anyDown(this.keys?.shoot) || gpShoot;
    const pauseDown = anyDown(this.keys?.pause) || gpPause;

    this.jumpJustPressed = this.jump && !this.prevJump;
    this.shootJustPressed = this.shoot && !this.prevShoot;
    this.pauseJustPressed = pauseDown && !this.prevPause;
    this.confirmJustPressed = gpConfirm && !this.prevConfirm;

    this.prevJump = this.jump;
    this.prevShoot = this.shoot;
    this.prevPause = pauseDown;
    this.prevConfirm = gpConfirm;
  }
}

export const InputManager = new InputManagerImpl();
