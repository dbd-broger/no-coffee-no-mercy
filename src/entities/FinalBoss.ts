import Phaser from 'phaser';
import type { ZombieKind } from '../data/levels';

/** What GameScene needs from any world's final boss (BossDoomMech = World 1, BossHydra = World 2). */
export interface FinalBoss extends Phaser.Physics.Arcade.Sprite {
  readonly uid: number;
  readonly maxHp: number;
  hp: number;
  phase: 1 | 2 | 3;
  dead: boolean;
  /** (Re)start the fight from phase 1 at full HP (also called after the player respawns). */
  startFight(): void;
  takeHit(damage: number): void;
  updateBoss(delta: number, playerX: number, playerY: number): void;
}

/** Callbacks GameScene hands to the World 2 boss. */
export interface BossHooks {
  /** Spawn a helper enemy at world position. */
  summon: (x: number, y: number, kind: ZombieKind) => void;
  /** Horizontal beam at beamY with half-height halfH is active this frame: damage player if inside. */
  beamHit: (beamY: number, halfH: number) => void;
  /** Rectangular danger zone centred on (cx, cy) is active this frame: damage player if inside. */
  areaHit: (cx: number, cy: number, halfW: number, halfH: number) => void;
  /** Boss fully dead (after its death animation). */
  defeated: () => void;
}
