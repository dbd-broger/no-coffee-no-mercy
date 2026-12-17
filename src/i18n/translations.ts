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
    flame: string;
    rail: string;
    grenade: string;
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
  // === WORLD 2 + WOW FX ===
  worldShort: string;
  world1Name: string;
  world2Name: string;
  world2Locked: string;
  world2Unlocked: string;
  switchWorldHint: string;
  devUnlockAll: string;
  // === LIVES / BEANS / GOLDEN MUGS ===
  livesLabel: string;
  beansLabel: string;
  mugsLabel: string;
  mugName: string;
  mugCollected: string;
  mugAlreadyFound: string;
  allMugsFound: string;
  extraLife: string;
  oneUpName: string;
  beanLifeBonus: string;
  lifeLost: string;
  lastLife: string;
  gameOverTitle: string;
  gameOverSub: string;
  gameOverBack: string;
  enemiesRespawn: string;
  map2Header: string;
  nextWorld: string;
  boss2Name: string;
  boss2Phase1: string;
  boss2Phase2: string;
  boss2Phase3: string;
  boss2ClearedSub: string;
  warnRootSlam: string;
  warnAcidRain: string;
  warnSporeStorm: string;
  warnCaffeineBeam: string;
  warnHeadLunge: string;
  comicWords2: string[];
  comboFrenzy: string;
  bossIncoming: string;
  toxicDrop: string;
  gameCompleteTitle: string;
  gameCompleteSub: string;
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
      flame: 'ESPRESSO FLAMETHROWER',
      rail: 'BEAN RAILGUN',
      grenade: 'MOCHA GRENADE LAUNCHER',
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
    worldShort: 'WORLD',
    world1Name: 'THE COMMUTE',
    world2Name: 'VITABEAN PLANTATION',
    world2Locked: 'WORLD 2 LOCKED — DESTROY THE DOOM-MECH FIRST!',
    world2Unlocked: 'WORLD 2 UNLOCKED: THE VITABEAN PLANTATION!',
    switchWorldHint: 'Q / E: SWITCH WORLD  •  LB / RB',
    devUnlockAll: '☠ TEST MODE: ALL 12 LEVELS UNLOCKED ☠',
    livesLabel: 'LIVES',
    beansLabel: 'BEANS',
    mugsLabel: 'GOLDEN MUGS',
    mugName: 'GOLDEN MUG',
    mugCollected: 'GOLDEN MUG FOUND!',
    mugAlreadyFound: 'GOLDEN MUG (ALREADY FOUND)',
    allMugsFound: 'ALL 3 GOLDEN MUGS! FULL CAFFEINE!',
    extraLife: '1-UP! EXTRA LIFE!',
    oneUpName: 'TRIPLE ESPRESSO',
    beanLifeBonus: '100 BEANS = EXTRA LIFE!',
    lifeLost: 'LIFE LOST',
    lastLife: 'LAST LIFE! DON\'T SCREW IT UP!',
    gameOverTitle: 'GAME OVER',
    gameOverSub: 'No lives left. Back to the start of the world — no mercy.',
    gameOverBack: 'BACK TO WORLD START',
    enemiesRespawn: 'THE DEAD ARE BACK...',
    map2Header: 'VITABEAN JUNGLE MAP',
    nextWorld: 'WORLD 2 ▶',
    boss2Name: 'VITABEAN HYDRA',
    boss2Phase1: 'PHASE 1: ROOT OF ALL EVIL',
    boss2Phase2: 'PHASE 2: HOSTILE PHOTOSYNTHESIS',
    boss2Phase3: 'PHASE 3: DECAF DOOMSDAY!',
    boss2ClearedSub: 'THE HYDRA IS COMPOST. THE LAST REAL BEAN IS YOURS.',
    warnRootSlam: '! ROOT SLAM !',
    warnAcidRain: '! ACID RAIN !',
    warnSporeStorm: '! SPORE STORM !',
    warnCaffeineBeam: '! CAFFEINE BEAM !',
    warnHeadLunge: '! HEAD LUNGE !',
    comicWords2: [
      'SQUELCH!',
      'COMPOSTED!',
      "DECAF'D!",
      'UPROOTED!',
      'ROASTED!',
      'BREWED!',
      'SPLIT!',
      'GROUND UP!',
    ],
    comboFrenzy: 'CAFFEINE FRENZY!',
    bossIncoming: 'WARNING: BOSS APPROACHING',
    toxicDrop: 'TOXIC SUPPLY DROP!',
    gameCompleteTitle: 'THE LAST REAL BEAN IS SAVED!',
    gameCompleteSub: 'Dave finally gets his coffee. Monday is cancelled. Forever.',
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
      flame: 'ESPRESSO-FLAMMENWERFER',
      rail: 'BOHNEN-RAILGUN',
      grenade: 'MOKKA-GRANATWERFER',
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
    worldShort: 'WELT',
    world1Name: 'DER ARBEITSWEG',
    world2Name: 'VITABEAN-PLANTAGE',
    world2Locked: 'WELT 2 GESPERRT — ZERSTÖRE ERST DEN DOOM-MECH!',
    world2Unlocked: 'WELT 2 FREIGESCHALTET: DIE VITABEAN-PLANTAGE!',
    switchWorldHint: 'Q / E: WELT WECHSELN  •  LB / RB',
    devUnlockAll: '☠ TESTMODUS: ALLE 12 LEVEL FREIGESCHALTET ☠',
    livesLabel: 'LEBEN',
    beansLabel: 'BOHNEN',
    mugsLabel: 'GOLDENE TASSEN',
    mugName: 'GOLDENE TASSE',
    mugCollected: 'GOLDENE TASSE GEFUNDEN!',
    mugAlreadyFound: 'GOLDENE TASSE (SCHON GEFUNDEN)',
    allMugsFound: 'ALLE 3 GOLDENEN TASSEN! VOLLES KOFFEIN!',
    extraLife: '1-UP! EXTRALEBEN!',
    oneUpName: 'DREIFACH-ESPRESSO',
    beanLifeBonus: '100 BOHNEN = EXTRALEBEN!',
    lifeLost: 'LEBEN VERLOREN',
    lastLife: 'LETZTES LEBEN! JETZT NICHT VERKACKEN!',
    gameOverTitle: 'GAME OVER',
    gameOverSub: 'Keine Leben mehr. Zurück an den Anfang der Welt — keine Gnade.',
    gameOverBack: 'ZURÜCK ZUM WELTANFANG',
    enemiesRespawn: 'DIE TOTEN SIND ZURÜCK...',
    map2Header: 'VITABEAN-DSCHUNGELKARTE',
    nextWorld: 'WELT 2 ▶',
    boss2Name: 'VITABEAN-HYDRA',
    boss2Phase1: 'PHASE 1: WURZEL ALLEN ÜBELS',
    boss2Phase2: 'PHASE 2: FEINDLICHE FOTOSYNTHESE',
    boss2Phase3: 'PHASE 3: ENTKOFFEINIERTER WELTUNTERGANG!',
    boss2ClearedSub: 'DIE HYDRA IST KOMPOST. DIE LETZTE ECHTE BOHNE GEHÖRT DIR.',
    warnRootSlam: '! WURZELSCHLAG !',
    warnAcidRain: '! SÄUREREGEN !',
    warnSporeStorm: '! SPORENSTURM !',
    warnCaffeineBeam: '! KOFFEIN-STRAHL !',
    warnHeadLunge: '! KOPFSTOSS !',
    comicWords2: [
      'GLIBBER!',
      'KOMPOSTIERT!',
      'ENTKOFFEINIERT!',
      'ENTWURZELT!',
      'GERÖSTET!',
      'AUFGEBRÜHT!',
      'GESPALTEN!',
      'GEMAHLEN!',
    ],
    comboFrenzy: 'KOFFEIN-RAUSCH!',
    bossIncoming: 'WARNUNG: BOSS NÄHERT SICH',
    toxicDrop: 'GIFTIGER NACHSCHUB!',
    gameCompleteTitle: 'DIE LETZTE ECHTE BOHNE IST GERETTET!',
    gameCompleteSub: 'Dave bekommt endlich seinen Kaffee. Montag ist abgesagt. Für immer.',
  },
};
