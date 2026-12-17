# Lives, Checkpoints & Collectibles — Spec ("No Coffee, No Mercy")

Binding contract for the "Mario-style" progression upgrade. Applies to BOTH worlds (levels 1-12).
Read `AGENTS.md` first. Names below are already referenced in code — do not rename them.

## 1. Rules (owner's requirements)

1. **One checkpoint per level.** Every normal level (1-5, 7-11) has exactly ONE checkpoint (`id: 1`),
   placed roughly in the middle (40-55 % of the level width) on flat ground. Boss arenas (6, 12) have none.
2. **Death (HP reaches 0 or falling into a pit/hazard kills):**
   - costs **1 life** (`SaveManager.loseLife()`, persists immediately),
   - the **weapon resets** to the stapler (`Player.respawnAt` already does this),
   - player respawns at the level start, or at the checkpoint if it was reached,
   - **all enemies after the respawn point respawn** fresh from the level data (every `enemies[]` entry with
     `x * tileSize > respawnX`); all living zombies (incl. summoned helpers / slimelets) are removed first,
   - barrels and weapon/coffee pickups from level data after the respawn point are restored too (drops spawned at runtime are cleared),
   - an undefeated **mini-boss is reset** (full HP, asleep, back at its spawn); a defeated one stays dead,
   - enemy bullets cleared, combo reset; toast `t.lifeLost` (or `t.lastLife` when 1 life is left) + `t.enemiesRespawn`.
   - Boss arenas keep their existing behaviour (boss restarts the fight) + life loss.
3. **Lives:** a new game starts with **5 lives** (`START_LIVES`). Lives carry over between levels and sessions (save).
   Max 99.
4. **Coffee beans** (extra-life currency): small spinning collectibles placed in every level (≈ 50-80 per
   normal level, rows/arcs that guide the player, reward exploration). **100 beans = +1 life**
   (`SaveManager.addBeans(n)` returns lives gained). Killed zombies have a small chance to drop 1 bean,
   heavy enemies (brute/beanhulk) drop 5, mini-bosses 10. Collected level beans do NOT respawn on death.
5. **1-UP "Triple Espresso"** (`t.oneUpName`): rare item, +1 life. 0-1 per level, well hidden
   (high platform, risky jump). Collected once per run (does not respawn on death).
6. **Golden Mugs** (`t.mugName`) — 3 per level (incl. boss arenas), like stars in Super Mario:
   - mug #1 reachable on the normal path but a bit off it, #2 needs a detour/risky jump, #3 well hidden
     (high above the screen top edge reachable via platforms, behind a pit, on top of a crate tower ...).
   - Collected mugs are remembered for the rest of the run (also after deaths) and **saved when the level is
     cleared** (`SaveManager.saveLevelMugs(level, runMugs)`). Mugs already saved from an earlier clear are shown
     as translucent "ghost" mugs (still collectible, toast `t.mugAlreadyFound`).
   - All 3 in one level → toast `t.allMugsFound` on clear card / when the 3rd is picked up.
7. **Game over:** death with 0 lives left → `SaveManager.gameOverResetWorld(world)` (resets progress inside an
   unfinished world to its first level, lives back to 5, beans 0; mugs + stats kept) → GameScene emits
   `'hud-game-over'` (`GameOverPayload`) → HUD shows a brutal GAME OVER card (`t.gameOverTitle`,
   `t.gameOverSub`, button `t.gameOverBack`) → button goes to the TitleScene on that world.

## 2. Data (`src/data/levels.ts` types, World 1 data in levels.ts, World 2 in levelsWorld2.ts)

`LevelConfig` new optional fields (tile units like pickups; y ≈ ground y 14 → floating beans at y 12.5-13):
- `beans?: CollectibleSpawn[]` — use helpers `beanRow(x, y, count, dx)` / `beanArc(x, y, width, height, count)`.
- `mugs?: CollectibleSpawn[]` — exactly 3 entries, order = mug index 0/1/2.
- `extraLives?: CollectibleSpawn[]` — 0-1 entries.
Everything must be reachable (jump ≈ 4 tiles high, ≈ 6-7 tiles far) and never inside solids.

## 3. Save API (`src/systems/SaveManager.ts`, implemented)

`START_LIVES=5, MAX_LIVES=99, BEANS_PER_LIFE=100, MUGS_PER_LEVEL=3`;
`getLives(), getBeans(), addLives(n), loseLife(), addBeans(n), getLevelMugs(level), countMugs(levels?),
saveLevelMugs(level, collected), gameOverResetWorld(world)`. Save fields `lives, beans, levelMugs`
(merged defaults; old saves get 5 lives). Tester unlock (5 logo taps) also sets 99 lives.

## 4. HUD contract (`src/scenes/HudScene.ts`)

`HudSnapshot` gained `lives, beans, mugs (run), mugsSaved`; `LevelClearPayload` gained `mugs, mugsSaved,
beansCollected`; new `GameOverPayload` + event `'hud-game-over'`. GameScene already fills the snapshot fields
(runMugs/runBeans exist in GameScene).

## 5. Art + SFX (placeholders exist)

`src/art/CollectibleSprites.ts` (called from BootScene): `bean-coin` 10x10 4f (anim, 10 fps loop),
`golden-mug` 16x16 4f (anim, 8 fps), `oneup` 16x16 4f (anim, 8 fps), static HUD icons `icon-life` 12x12,
`icon-bean` 10x10, `icon-mug` 14x14 2 frames (0 = empty slot, 1 = collected).
`SoundEngine`: `playBean(), playMug(), playOneUp(), playLifeLost(), playGameOver()` (stubs).

## 6. Map (`src/scenes/TitleScene.ts`)

Each level node shows 3 small mug icons (collected/empty) under/next to it; the info dock shows the
mugs of the selected level and the world total (`countMugs(getWorldLevels(world).map(l => l.id))` of 18);
a lives + beans counter (`icon-life x5`, `icon-bean 37/100`) is visible on the map without overlapping.
Start menu: optional small lives/mugs total line. Continue-from-checkpoint logic must still work (checkpoint id 1).
