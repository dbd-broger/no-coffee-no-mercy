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
  activeLevel: number;
  activeCheckpoint: number;
  levelStats: Record<number, LevelStats>;
  settings: {
    sfxMuted: boolean;
    musicMuted: boolean;
    touchControls: 'auto' | 'always' | 'off';
    lang: Lang;
  };
}

const STORAGE_KEY = 'no_coffee_no_mercy_save_v3';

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
    activeLevel: 1,
    activeCheckpoint: 0,
    levelStats: {},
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
        levelStats: { ...def.levelStats, ...(parsed.levelStats ?? {}) },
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
