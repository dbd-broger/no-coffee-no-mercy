export type Lang = 'en' | 'de';

export interface Translations {
  subtitle: string;
  startGame: string;
  continueGame: string;
  mapHeader: string;
  mapLocked: string;
  mapUnlockHint: string;
  playLevel: string;
  watchIntro: string;
  levelShort: string;
  bossBadge: string;
  miniBossPrefix: string;
  cleared: string;
  locked: string;
  sfxOn: string;
  sfxOff: string;
  musicOn: string;
  musicOff: string;
  touch: string;
  fullscreen: string;
  exitFull: string;
  resetSave: string;
  confirmReset: string;
  langLabel: string;
  controlsDesktop: string;
  controlsGamepad: string;
  saveReady: string;
  splats: string;
  pauseTitle: string;
  resume: string;
  restartCheckpoint: string;
  quitMap: string;
  skip: string;
  tapAdvance: string;
  levelCleared: string;
  bossCleared: string;
  bossClearedSub: string;
  nextLevel: string;
  replayLevel: string;
  backToMap: string;
  savedToBrowser: string;
  unlockedNext: string;
  timeLabel: string;
  deathsLabel: string;
  maxComboLabel: string;
  checkpointSaved: string;
  outOfCaffeine: string;
  controllerConnected: string;
  coffeeHeal: string;
  miniBossAlert: string;
  miniBossDefeated: string;
  rotateTitle: string;
  rotateSub: string;
  weapons: {
    stapler: string;
    spread: string;
    rapid: string;
    laser: string;
  };
  combos: {
    tier1: string;
    tier2: string;
    tier3: string;
  };
  comicWords: string[];
  kaboom: string;
  bossName: string;
  bossPhase1: string;
  bossPhase2: string;
  bossPhase3: string;
  warnCharge: string;
  warnLaser: string;
  warnMortar: string;
  warnJump: string;
  warnSaw: string;
  barrelDrop: string;
  supplyDrop: string;
}

export const TEXT: Record<Lang, Translations> = {
  en: {
    subtitle: 'BRUTAL ZOMBIE COMMUTE RUN & GUN',
    startGame: '▶ START GAME',
    continueGame: '▶ CONTINUE',
    mapHeader: 'COMMUTE WORLD MAP',
    mapLocked: 'LOCKED — BEAT PREVIOUS LEVEL!',
    mapUnlockHint: 'Select an unlocked stop on the map — defeat each mini-boss to advance!',
    playLevel: 'PLAY LEVEL',
    watchIntro: 'INTRO',
    levelShort: 'LVL',
    bossBadge: 'FINAL BOSS',
    miniBossPrefix: 'MINI-BOSS',
    cleared: 'CLEARED',
    locked: 'LOCKED',
    sfxOn: 'SFX: ON',
    sfxOff: 'SFX: OFF',
    musicOn: 'MUSIC: ON',
    musicOff: 'MUSIC: OFF',
    touch: 'TOUCH',
    fullscreen: 'FULLSCREEN',
    exitFull: 'EXIT FULL',
    resetSave: 'RESET',
    confirmReset: 'SURE?',
    langLabel: 'EN',
    controlsDesktop: 'A/D Move • Space Jump • J/X Shoot  |  XBOX / GAMEPAD OK',
    controlsGamepad: 'GAMEPAD: Stick/D-Pad Move • A Jump/Play • X/B/RT Shoot',
    saveReady: 'SAVED IN BROWSER',
    splats: 'KILLS',
    pauseTitle: 'BLOOD BREAK (PAUSED)',
    resume: 'RESUME CARNAGE',
    restartCheckpoint: 'RESTART CHECKPOINT',
    quitMap: 'WORLD MAP',
    skip: 'SKIP >>',
    tapAdvance: 'TAP / SPACE / A ▶',
    levelCleared: 'LEVEL CLEARED!',
    bossCleared: 'BOSS OBLITERATED!',
    bossClearedSub: 'THE DOOM-MECH IS SCRAP. ESPRESSO IS YOURS.',
    nextLevel: 'NEXT LEVEL ▶',
    replayLevel: 'REPLAY',
    backToMap: 'WORLD MAP',
    savedToBrowser: 'SAVED TO BROWSER',
    unlockedNext: 'NEW LEVEL UNLOCKED ON MAP!',
    timeLabel: 'TIME',
    deathsLabel: 'DEATHS',
    maxComboLabel: 'MAX COMBO',
    checkpointSaved: 'CHECKPOINT SAVED',
    outOfCaffeine: 'SHREDDED... RESPAWNING!',
    controllerConnected: 'CONTROLLER CONNECTED! (A: Jump • X/B/RT: Shoot)',
    coffeeHeal: 'BLOOD-DARK ESPRESSO! +2 HP',
    miniBossAlert: 'MINI-BOSS BLOCKING THE EXIT!',
    miniBossDefeated: 'MINI-BOSS SHREDDED! ENTER THE PORTAL ▶',
    rotateTitle: 'ROTATE YOUR PHONE',
    rotateSub: 'Play in landscape mode for brutal zombie carnage.',
    weapons: {
      stapler: 'HEAVY STAPLE-CANNON',
      spread: '4-BARREL HOLE RIPPER',
      rapid: 'SHREDDER FAX-MINIGUN',
      laser: 'EXEC DEATH-LASER',
    },
    combos: {
      tier1: 'BRUTAL!',
      tier2: 'MASSACRE!',
      tier3: 'BLOODBATH!',
    },
    comicWords: [
      'BRUTAL!',
      'SPLAT!',
      'SHREDDED!',
      'FIRED!',
      'GUTTED!',
      'HEADSHOT!',
      'NO PTO!',
      'TERMINATED!',
    ],
    kaboom: 'KABOOM!',
    bossName: 'HOA DOOM-HARVESTER MECH',
    bossPhase1: 'PHASE 1: MOWING THE PAYROLL',
    bossPhase2: 'PHASE 2: HOSTILE TAKEOVER',
    bossPhase3: 'PHASE 3: OVERTIME INFERNO!',
    warnCharge: '! CHAINSAW RUSH !',
    warnLaser: '! DEATH LASER !',
    warnMortar: '! GNOME MORTAR !',
    warnJump: '! SHOCKWAVE !',
    warnSaw: '! SAWBLADES !',
    barrelDrop: 'EXPLOSIVE BARREL! SHOOT IT!',
    supplyDrop: 'WEAPON & COFFEE DROP!',
  },
  de: {
    subtitle: 'BRUTALES ZOMBIE-ARBEITSWEG-GEMETZEL',
    startGame: '▶ SPIEL STARTEN',
    continueGame: '▶ WEITERSPIELEN',
    mapHeader: 'ARBEITSWEG-WELTKARTE',
    mapLocked: 'GESPERRT — SCHAFFE ERST DAS VORHERIGE LEVEL!',
    mapUnlockHint: 'Wähle ein freigeschaltetes Level — besiege jeden Mini-Boss zum Freischalten!',
    playLevel: 'LEVEL STARTEN',
    watchIntro: 'INTRO',
    levelShort: 'LVL',
    bossBadge: 'ENDBOSS',
    miniBossPrefix: 'MINI-BOSS',
    cleared: 'GESCHAFFT',
    locked: 'GESPERRT',
    sfxOn: 'SFX: AN',
    sfxOff: 'SFX: AUS',
    musicOn: 'MUSIK: AN',
    musicOff: 'MUSIK: AUS',
    touch: 'TOUCH',
    fullscreen: 'VOLLBILD',
    exitFull: 'BEENDEN',
    resetSave: 'RESET',
    confirmReset: 'SICHER?',
    langLabel: 'DE',
    controlsDesktop: 'A/D Laufen • Space Springen • J/X Ballern  |  XBOX-CONTROLLER OK',
    controlsGamepad: 'CONTROLLER: Stick/Kreuz • A Springen/Start • X/B/RT Ballern',
    saveReady: 'IM BROWSER GESPEICHERT',
    splats: 'KILLS',
    pauseTitle: 'BLUTPAUSE (PAUSIERT)',
    resume: 'WEITERMETZELN',
    restartCheckpoint: 'AB CHECKPOINT NEU',
    quitMap: 'WELTKARTE',
    skip: 'ÜBERSPRINGEN >>',
    tapAdvance: 'TIPPEN / SPACE / A ▶',
    levelCleared: 'LEVEL GESCHAFFT!',
    bossCleared: 'ENDBOSS ZERFETZT!',
    bossClearedSub: 'DER DOOM-MECH IST SCHROTT. DER ESPRESSO GEHÖRT DIR.',
    nextLevel: 'NÄCHSTES LEVEL ▶',
    replayLevel: 'NOCHMAL',
    backToMap: 'WELTKARTE',
    savedToBrowser: 'IM BROWSER GESPEICHERT',
    unlockedNext: 'NEUES LEVEL AUF DER KARTE FREIGESCHALTET!',
    timeLabel: 'ZEIT',
    deathsLabel: 'TODE',
    maxComboLabel: 'MAX KOMBO',
    checkpointSaved: 'CHECKPOINT GESPEICHERT',
    outOfCaffeine: 'ZERFETZT... NEUSTART!',
    controllerConnected: 'CONTROLLER VERBUNDEN! (A: Springen • X/B/RT: Ballern)',
    coffeeHeal: 'PECHSCHWARZER ESPRESSO! +2 LP',
    miniBossAlert: 'MINI-BOSS BLOCKIERT DEN AUSGANG!',
    miniBossDefeated: 'MINI-BOSS ZERFETZT! AB INS PORTAL ▶',
    rotateTitle: 'HANDY DREHEN',
    rotateSub: 'Im Querformat spielen für maximales Zombie-Gemetzel.',
    weapons: {
      stapler: 'SCHWERER TACKER-BLASTER',
      spread: '4-FACH LOCHER-SCHROTFLINTE',
      rapid: 'SCHREDDER-FAX-MINIGUN',
      laser: 'CHEF-TODESLASER',
    },
    combos: {
      tier1: 'BRUTAL!',
      tier2: 'GEMETZEL!',
      tier3: 'BLUTBAD!',
    },
    comicWords: [
      'BRUTAL!',
      'MATSCH!',
      'ZERFETZT!',
      'GEFEUERT!',
      'ENTHAUPTET!',
      'KOPFSCHUSS!',
      'KEIN URLAUB!',
      'KÜNDIGUNG!',
    ],
    kaboom: 'KAWUMM!',
    bossName: 'HOA DOOM-MÄHER MECH',
    bossPhase1: 'PHASE 1: GEHALTS-HÄCKSLER',
    bossPhase2: 'PHASE 2: FEINDLICHE ÜBERNAHME',
    bossPhase3: 'PHASE 3: ÜBERSTUNDEN-INFERNO!',
    warnCharge: '! KETTENSÄGEN-STURM !',
    warnLaser: '! TODESLASER !',
    warnMortar: '! GARTENZWERG-MÖRSER !',
    warnJump: '! SCHOCKWELLE !',
    warnSaw: '! SÄGEBLÄTTER !',
    barrelDrop: 'SPRENGFASS! DRAUFSCHIESSEN!',
    supplyDrop: 'WAFFEN- & KAFFEE-NACHSCHUB!',
  },
};
