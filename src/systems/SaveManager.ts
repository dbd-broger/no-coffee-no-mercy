import { Lang, TEXT, Translations } from '../i18n/translations';

export interface LevelStats {
  cleared: boolean;
  bestTimeMs: number | null;
  deaths: number;
  zombiesSplatted: number;
  maxCombo: number;
}

export interface SaveData {
  version: number;
  introSeen: boolean;
  unlockedLevel: number; // Super Mario progression: starts at 1, unlocks up to 12 (7-12 = World 2)!
  lastSelectedLevel: number;
  justUnlockedLevel: number | null; // triggers unlock animation on WorldMap!
  world2IntroSeen: boolean; // World 2 intro cutscene plays once
  lastSelectedWorld: 1 | 2; // overworld map remembers the last viewed world
  activeLevel: number;
  activeCheckpoint: number;
  levelStats: Record<number, LevelStats>;
  /** Lives left (game starts with START_LIVES). 0 lives on death = GAME OVER → world restarts. */
  lives: number;
  /** Coffee beans collected towards the next extra life (BEANS_PER_LIFE beans = +1 life). */
  beans: number;
  /** Golden Mugs (3 per level, Mario-star style achievements), saved when the level is cleared. */
  levelMugs: Record<number, boolean[]>;
  settings: {
    sfxMuted: boolean;
    musicMuted: boolean;
    touchControls: 'auto' | 'always' | 'off';
    lang: Lang;
  };
}

const STORAGE_KEY = 'no_coffee_no_mercy_save_v3';

export const START_LIVES = 5;
export const MAX_LIVES = 99;
export const BEANS_PER_LIFE = 100;
export const MUGS_PER_LEVEL = 3;

function detectDefaultLang(): Lang {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('de')) {
    return 'de';
  }
  return 'en';
}

function createDefaultSave(): SaveData {
  return {
    version: 3,
    introSeen: false,
    unlockedLevel: 1,
    lastSelectedLevel: 1,
    justUnlockedLevel: null,
    world2IntroSeen: false,
    lastSelectedWorld: 1,
    activeLevel: 1,
    activeCheckpoint: 0,
    levelStats: {},
    lives: START_LIVES,
    beans: 0,
    levelMugs: {},
    settings: {
      sfxMuted: false,
      musicMuted: false,
      touchControls: 'auto',
      lang: detectDefaultLang(),
    },
  };
}

class SaveManagerImpl {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (parsed.version !== 3) return createDefaultSave();
      const def = createDefaultSave();
      return {
        ...def,
        ...parsed,
        world2IntroSeen: Boolean(parsed.world2IntroSeen),
        lastSelectedWorld: parsed.lastSelectedWorld === 2 ? 2 : 1,
        levelStats: { ...def.levelStats, ...(parsed.levelStats ?? {}) },
        lives:
          typeof parsed.lives === 'number' && parsed.lives > 0
            ? Math.min(MAX_LIVES, Math.floor(parsed.lives))
            : START_LIVES,
        beans:
          typeof parsed.beans === 'number' && parsed.beans >= 0
            ? Math.floor(parsed.beans) % BEANS_PER_LIFE
            : 0,
        levelMugs: { ...(parsed.levelMugs ?? {}) },
        settings: { ...def.settings, ...(parsed.settings ?? {}) },
      };
    } catch {
      return createDefaultSave();
    }
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota / private browsing errors
    }
  }

  getData(): SaveData {
    return this.data;
  }

  getLang(): Lang {
    return this.data.settings.lang;
  }

  t(): Translations {
    return TEXT[this.data.settings.lang];
  }

  toggleLang(): Lang {
    this.data.settings.lang = this.data.settings.lang === 'en' ? 'de' : 'en';
    this.persist();
    return this.data.settings.lang;
  }

  markIntroSeen(): void {
    this.data.introSeen = true;
    this.persist();
  }

  markWorld2IntroSeen(): void {
    this.data.world2IntroSeen = true;
    this.persist();
  }

  setLastSelectedWorld(world: 1 | 2): void {
    if (this.data.lastSelectedWorld === world) return;
    this.data.lastSelectedWorld = world;
    this.persist();
  }

  setLastSelectedLevel(level: number): void {
    this.data.lastSelectedLevel = level;
    this.persist();
  }

  consumeJustUnlocked(): number | null {
    const val = this.data.justUnlockedLevel;
    if (val !== null) {
      this.data.justUnlockedLevel = null;
      this.persist();
    }
    return val;
  }

  isLevelUnlocked(level: number): boolean {
    return level <= this.data.unlockedLevel;
  }

  /** World 1 is always open; World 2 unlocks once level 6 (the Doom-Mech) is cleared. */
  isWorldUnlocked(world: 1 | 2): boolean {
    if (world === 1) return true;
    return this.data.unlockedLevel >= 7;
  }

  /** Hidden tester unlock (5 taps on the start-screen logo): opens all 12 levels of both worlds. */
  unlockAllLevels(): void {
    this.data.unlockedLevel = 12;
    this.data.introSeen = true;
    this.data.justUnlockedLevel = null;
    this.data.lives = MAX_LIVES; // tester mode: plenty of lives
    this.persist();
  }

  // ===================================================================
  // LIVES, BEANS (extra-life currency) & GOLDEN MUGS (3 per level)
  // ===================================================================

  getLives(): number {
    return this.data.lives;
  }

  getBeans(): number {
    return this.data.beans;
  }

  /** +n lives (capped at MAX_LIVES). Returns the new total. */
  addLives(n = 1): number {
    this.data.lives = Math.min(MAX_LIVES, this.data.lives + n);
    this.persist();
    return this.data.lives;
  }

  /** Called once per player death. Returns lives LEFT (0 = game over). Persists immediately. */
  loseLife(): number {
    this.data.lives = Math.max(0, this.data.lives - 1);
    this.persist();
    return this.data.lives;
  }

  /** Add collected beans; every BEANS_PER_LIFE beans converts into +1 life. Returns lives gained. */
  addBeans(n = 1): number {
    this.data.beans += n;
    let gained = 0;
    while (this.data.beans >= BEANS_PER_LIFE) {
      this.data.beans -= BEANS_PER_LIFE;
      gained++;
    }
    if (gained > 0) this.data.lives = Math.min(MAX_LIVES, this.data.lives + gained);
    this.persist();
    return gained;
  }

  /** Golden Mugs saved for a level (always length MUGS_PER_LEVEL). */
  getLevelMugs(level: number): boolean[] {
    const saved = this.data.levelMugs[level] ?? [];
    return Array.from({ length: MUGS_PER_LEVEL }, (_, i) => Boolean(saved[i]));
  }

  /** Number of mugs saved for a level / for a whole world (levels of that world) / overall. */
  countMugs(levels?: number[]): number {
    const ids = levels ?? Object.keys(this.data.levelMugs).map(Number);
    return ids.reduce((sum, id) => sum + this.getLevelMugs(id).filter(Boolean).length, 0);
  }

  /** Merge mugs collected during a run (OR). Called on level clear. */
  saveLevelMugs(level: number, collected: boolean[]): void {
    const prev = this.getLevelMugs(level);
    this.data.levelMugs[level] = prev.map((v, i) => v || Boolean(collected[i]));
    this.persist();
  }

  /**
   * GAME OVER: lives ran out. The player is sent back to the start of that world:
   * progress inside the world is reset (unlockedLevel = first level of the world),
   * lives refill to START_LIVES, beans reset. Golden Mugs (achievements) and stats are kept.
   */
  gameOverResetWorld(world: 1 | 2): void {
    const first = world === 2 ? 7 : 1;
    const last = world === 2 ? 12 : 6;
    // Only reset progress INSIDE an unfinished world. A world whose final boss was already
    // beaten stays completed (e.g. game over while replaying World 1 keeps World 2 open).
    if (!this.data.levelStats[last]?.cleared) {
      this.data.unlockedLevel = Math.min(this.data.unlockedLevel, first);
    }
    this.data.lastSelectedLevel = first;
    this.data.lastSelectedWorld = world;
    this.data.justUnlockedLevel = null;
    this.data.activeLevel = first;
    this.data.activeCheckpoint = 0;
    this.data.lives = START_LIVES;
    this.data.beans = 0;
    this.persist();
  }

  saveCheckpoint(level: number, checkpointIndex: number): void {
    this.data.activeLevel = level;
    this.data.activeCheckpoint = checkpointIndex;
    this.persist();
  }

  recordLevelClear(
    level: number,
    timeMs: number,
    deaths: number,
    zombiesSplatted: number,
    maxCombo: number,
  ): boolean {
    const prev = this.data.levelStats[level];
    const bestTimeMs =
      prev?.bestTimeMs != null ? Math.min(prev.bestTimeMs, timeMs) : timeMs;

    this.data.levelStats[level] = {
      cleared: true,
      bestTimeMs,
      deaths: prev ? Math.min(prev.deaths, deaths) : deaths,
      zombiesSplatted: Math.max(prev?.zombiesSplatted ?? 0, zombiesSplatted),
      maxCombo: Math.max(prev?.maxCombo ?? 0, maxCombo),
    };

    let unlockedNew = false;
    // 12 = last level of World 2 (keep in sync with MAX_LEVEL in data/levels.ts)
    if (level < 12 && this.data.unlockedLevel < level + 1) {
      this.data.unlockedLevel = level + 1;
      this.data.justUnlockedLevel = level + 1;
      this.data.lastSelectedLevel = level + 1;
      this.data.lastSelectedWorld = level + 1 >= 7 ? 2 : 1;
      unlockedNew = true;
    }

    this.data.activeCheckpoint = 0;
    this.persist();
    return unlockedNew;
  }

  setSfxMuted(muted: boolean): void {
    this.data.settings.sfxMuted = muted;
    this.persist();
  }

  isSfxMuted(): boolean {
    return Boolean(this.data.settings.sfxMuted);
  }

  setMusicMuted(muted: boolean): void {
    this.data.settings.musicMuted = muted;
    this.persist();
  }

  isMusicMuted(): boolean {
    return Boolean(this.data.settings.musicMuted);
  }

  setTouchControls(mode: 'auto' | 'always' | 'off'): void {
    this.data.settings.touchControls = mode;
    this.persist();
  }

  resetAll(): void {
    const lang = this.data.settings.lang;
    this.data = createDefaultSave();
    this.data.settings.lang = lang;
    this.persist();
  }
}

export const SaveManager = new SaveManagerImpl();
