# World 2 + WOW-FX Specification — "No Coffee, No Mercy"

This is the **binding contract** for World 2 ("THE VITABEAN PLANTATION") and the
special-effects upgrade for both worlds. Read `AGENTS.md` first (design rules,
pitfalls). All names below (texture keys, anim keys, method names, types) are
already referenced by code — **do not rename them**.

## 0. Ground rules for every contributor

- Stack: Phaser 3.90 + TypeScript + Vite. **All art is procedural** (canvas
  drawing at boot), **all audio is Web Audio synthesis**. No image/audio files, no new dependencies.
- Every user-facing string lives in `src/i18n/translations.ts` in **EN and DE**.
  Story/cutscene text lives in `src/data/story.ts` (EN + DE). Level names and
  quips live in level data (EN + DE fields).
- Style: brutal pixel gore, blood/goo, skulls, explosions, metal music — original content only.
- Never destroy physics bodies inside a collision callback (use deferred removal).
- In `physics.add.overlap(sprite, group, cb)` Phaser may swap argument order — resolve defensively.
- Music BPM is constant per track. Never tie tempo to gameplay.
- Mobile/Android matters: keep particle counts sane (cap live FX objects), avoid per-frame allocations in hot paths.
- `npm run build` (tsc + vite) must pass. Run `npx tsc --noEmit` often.
- Dev server for playtests: `http://127.0.0.1:5173/` (already running). In dev, `window.__game`
  is the Phaser.Game. Start any level directly in the browser console / automation:
  ```js
  const g = window.__game;
  g.scene.getScenes(true).forEach(s => { if (s.scene.key !== 'GameScene') g.scene.stop(s.scene.key); });
  g.scene.start('GameScene', { level: 7, checkpoint: 0 });
  ```
  Unlock everything: `localStorage` key `no_coffee_no_mercy_save_v3` → set `unlockedLevel: 12`.

## 1. Story

**World 1 recap:** Dave (grumpy accountant) fought through the zombie city and
shredded Margaret's HOA Doom-Mech on the corporate helipad to get his espresso.

**World 2 — "THE VITABEAN PLANTATION"** (DE: "DIE VITABEAN-PLANTAGE"):
Dave finally sips the espresso... it's **DECAF**. The cup's label: *VitaBean Corp. —
"Project Eternal Bean"*. VitaBean caused the outbreak: their caffeine-mutagen turned
people into zombies, and they are mutating the **last real coffee** on Earth at their
jungle plantation + secret lab. Dave steals Margaret's company helicopter and flies
south. Radio contact **ROSA** (rebel barista, ally, portrait `portrait-rosa`) guides
him. Antagonist **DR. VALENTINA KROSS** (VitaBean CEO, portrait `portrait-kross`)
taunts him. In the end Kross fuses herself with the Mother Plant and becomes the
**VITABEAN HYDRA**. Dave composts her and brews the **last real bean**. Game complete.

Tone: same dark office-humor as World 1 (corporate jargon + gore), DE text is a
natural German adaptation (not literal).

## 2. Levels (ids 7-12, file `src/data/levelsWorld2.ts`)

`LevelConfig` fields are documented in `src/data/levels.ts`. Grid: 16 px tiles,
`heightTiles: 17`, ground top at `y: 14` (h 3). Pits: hazard row at `y: 15` plus
solid at `y: 16` (see World 1 levels for the pattern). Level width 190-215 tiles,
2 checkpoints, mini-boss near the end, exit portal after it.

| id | Name EN / DE | tileSet | sky / far / mid / fg | ambient | music | Mini-boss (variant) |
|---|---|---|---|---|---|---|
| 7 | Plantation of Plague / Plantage der Pest | jungle | bg-sky-jungle / bg-far-jungle / bg-mid-jungle / fg-jungle | rain, fireflies, godrays | lvl7 | 6 OVERSEER REX / AUFSEHER REX |
| 8 | Toxic Bog / Giftsumpf | jungle | bg-sky-swamp / bg-far-swamp / bg-mid-swamp / fg-swamp | fog, spores, bubbles | lvl8 | 7 BOG MOTHER / SUMPFMUTTER |
| 9 | The Roastery / Die Rösterei | factory | bg-sky-factory / bg-far-factory / bg-mid-factory / fg-factory | embers, steam, sparks | lvl9 | 8 ROASTMASTER BRUTUS / RÖSTMEISTER BRUTUS |
| 10 | Secret Lab: Sector B / Geheimlabor: Sektor B | lab | bg-sky-lab / bg-far-lab / bg-mid-lab / fg-lab | alarm, sparks, steam | lvl10 | 9 DR. SPRITZ |
| 11 | Mutagen Reactor / Mutagen-Reaktor | lab | bg-sky-reactor / bg-far-lab / bg-mid-lab / fg-lab | sparks, spores, lightning | lvl11 | 10 SECURITY CHIEF MORTIMER / SICHERHEITSCHEF MORTIMER |
| 12 | FINAL BOSS: VitaBean Hydra / ENDBOSS: VitaBean-Hydra | lab | bg-sky-hydra / bg-far-jungle / bg-mid-lab | spores, lightning, godrays | boss2 | — (BossHydra) |

Enemy mix: 7 = sporeling, vinelasher, slimer, 1-2 beanhulk. 8 = slimer, sporeling,
vinelasher (swamp, many hazard pits). 9 = labtrooper intro, beanhulk, sporeling.
10 = labtrooper heavy, slimer, sporeling. 11 = everything, densest. World-2 weapon
pickups: flame, rail, grenade, spread (+ coffee). Barrels (explosive, World 1 sprite) appear in all levels.

## 3. Enemies (`src/entities/Zombie.ts`, `ZombieKind`)

All are `Zombie` instances (same class, same public API: `uid`, `kind`, `hp`,
`dead`, `updateZombie(delta, px, py)`, `takeHit(dmg, dir, combo): boolean`).
Base HP is in `Zombie.baseHp()`. Texture/anim keys: `${kind}-move`, `${kind}-attack`,
`${kind}-death` (anim key == texture key). Projectiles go into `enemyBullets`.

| kind | Look | Behaviour | Death |
|---|---|---|---|
| sporeling (HP 3) | small hunched fungus mutant, mushroom cap, glowing eyes, 32x32 | fast skitter (speed ~70 when aggro), **leaps** at Dave when within ~90 px (windup flash 250 ms, arc jump) | bursts into a lingering `spore-cloud` enemy projectile (persistent, ~1.2 s, slow drift) + spore gore |
| vinelasher (HP 7) | rooted plant-zombie, vine arms, thorny, 32x32 | stationary (no patrol). When Dave within 80 px: **whip** melee (area hit in front, windup 400 ms). Within 260 px: lobs 3 `thorn` projectiles in a fan (gravity) | sap gore, falls apart into leaves |
| slimer (HP 6) | toxic green slime blob with skull inside, 32x32 | squish-hops toward Dave; occasionally spits `slime-glob` arc | **splits into 2 `slimelet`s** (spawn via scene: `new Zombie(scene, x±8, y, 'slimelet', 30, enemyBullets)` and add to the GameScene zombies group — use `scene.events.emit('spawn-zombie', x, y, kind)`, GameScene listens) |
| slimelet (HP 2) | tiny slime 16x16 | fast hops at Dave | slime pop |
| labtrooper (HP 6) | mutated VitaBean hazmat soldier, gas mask, caffeine-plasma rifle, 32x32 | keeps distance (~140 px), aims (laser sight line visible 450 ms), fires 3-round burst of `plasma-bolt` horizontally | blood + oil sparks, mask flies off |
| beanhulk (HP 16, heavy) | huge armored coffee-bean mutant, 40x40 | slow walk; windup then **rolls** at Dave (fast charge ~180 px/s for 700 ms, stops on wall with shake); can slam `toxic-wave` ground wave | big gore; always drops a weapon/coffee (GameScene does this via `Zombie.isHeavy`) |

Enemy projectile textures (anim key == texture key, loop):
`spore-cloud` 16x16 4f, `thorn` 10x6 2f, `slime-glob` 12x12 3f, `plasma-bolt` 14x6 2f,
`syringe` 14x6 2f, `toxic-wave` 20x14 3f, `flame-burst` 14x16 3f, `bean-bomb` 12x12 3f.
Persistent projectiles (not removed on player/wall hit; must self-destroy by timer):
`sawblade`, `shockwave`, `toxic-wave`, `spore-cloud`, `flame-burst`.

### Mini-bosses (`src/entities/MiniBoss.ts`, variants 6-10, sheets `mb${v}-walk` 4f + `mb${v}-atk` 3f, 48x48)

`onSummonHelper(x, y, kind?)` spawns a helper Zombie of that kind.

| v | Name | Look | Signature attack(s) |
|---|---|---|---|
| 6 | OVERSEER REX / AUFSEHER REX (lvl 7) | plantation overseer turned mutant, wide hat, machete + vine whip | machete lunge + whip crack firing 3 `thorn`s in a fan; sometimes summons a sporeling |
| 7 | BOG MOTHER / SUMPFMUTTER (lvl 8) | giant toxic slime matriarch with bones + skulls inside | big leap → landing sends `toxic-wave` both directions + screen shake; spits `slime-glob` volley; summons slimelets |
| 8 | ROASTMASTER BRUTUS / RÖSTMEISTER BRUTUS (lvl 9) | huge roaster worker, fire-proof apron, flamethrower tank | flame stream (series of short-lived `flame-burst` projectiles, ~0.8 s) + lobbed `bean-bomb`s |
| 9 | DR. SPRITZ (lvl 10) | mad VitaBean scientist, lab coat, syringe gun, mutated arm | blinks/teleports (fade out → reappear near Dave), fan of 3 `syringe`s; summons a labtrooper |
| 10 | SECURITY CHIEF MORTIMER / SICHERHEITSCHEF MORTIMER (lvl 11) | VitaBean security exo-suit, shoulder plasma cannon | plasma barrage (`plasma-bolt` x4) + jet jump stomp → `toxic-wave` both sides |

### Final boss — VITABEAN HYDRA (`src/entities/BossHydra.ts`)

Constructor + `FinalBoss` API are fixed (see `src/entities/FinalBoss.ts`, hooks
`summon / beamHit / areaHit / defeated`). Arena = level 12, 30x17 tiles (480 px
wide, camera fixed). Boss rooted on the right side (spawn x 24, y 11 tiles).
HP 160. Labels: `t.boss2Phase1/2/3`, warnings `t.warnRootSlam`, `t.warnAcidRain`,
`t.warnSporeStorm`, `t.warnCaffeineBeam`, `t.warnHeadLunge`.

- Body: giant mutant coffee plant fused with Dr. Kross (her torso in the flower core),
  3 snake-like heads on stalks. Sheets: `hydra-idle` 4f, `hydra-attack` 4f,
  `hydra-enrage` 4f, `hydra-core` 4f, `hydra-defeat` 4f (112x96); `hydra-head` 32x32 4f
  (separate sprites for the 3 heads, frames 0-1 idle, 2-3 bite/spit);
  `vine-tentacle` 16x64 4f (root slam: 0 = sprout, 3 = fully up).
- **Phase 1 — Root of All Evil** (100-66 %): heads spit `slime-glob` arcs; ROOT SLAM:
  warning marker on the floor at Dave's x for 700 ms, then a `vine-tentacle` erupts
  (areaHit); summons 2 sporelings occasionally.
- **Phase 2 — Hostile Photosynthesis** (66-33 %): ACID RAIN (falling `slime-glob`s from the top
  with floor shadows as telegraph), HEAD LUNGE (a head stretches across the arena at
  Dave's height, areaHit), SPORE STORM (several `spore-cloud`s drift left).
- **Phase 3 — Decaf Doomsday** (33-0 %): flower opens → Kross/core exposed (`hydra-core`),
  sweeping CAFFEINE BEAM (horizontal, telegraphed like the mech laser; `beamHit`),
  faster combos of all attacks. Phase transitions: roar, shake, flash, brief invulnerability.
- Defeat: long death sequence (shudder, chained explosions via `Fx.of(scene).bossDeath`), then `hooks.defeated()`.

## 4. Weapons (`src/entities/Player.ts`, `WeaponType` / `PickupKind`)

| id | EN / DE | Feel |
|---|---|---|
| flame | ESPRESSO FLAMETHROWER / ESPRESSO-FLAMMENWERFER | short-range roaring fire cone, piercing, many small hits (`bullet-flame`, lifeMs ~380, grows + fades) |
| rail | BEAN RAILGUN / BOHNEN-RAILGUN | slow, huge piercing slug (`bullet-rail`), recoil push, flash, heavy shake |
| grenade | MOCHA GRENADE LAUNCHER / MOKKA-GRANATWERFER | arcing shell (`bullet-grenade`, gravity), explodes (AoE handled by `GameScene.detonateBullet`) |

`PlayerBullet` optional fields: `lifeMs`, `explosive`, `aoeRadius`, `exploded`.
Pickups: `pickup-flame`, `pickup-rail`, `pickup-grenade` (16x16, 4 frames, anim = key, frames 0-3, ~7 fps loop).
HUD colours: flame `#ff8a1e`, rail `#9ff6ff`, grenade `#a8ff3e`.

## 5. Art keys (`src/art/World2Sprites.ts`, `src/art/World2Tiles.ts`)

Use the same procedural technique as `src/art/SpriteGenerator.ts` (`registerSheet`
canvas helper, `px()` rects, dark `#0d0914` outlines, chunky shading). Register
anims (`scene.anims.create`) for every sheet right after creating it (guard with
`scene.anims.exists`). Palette additions go into `src/art/palette.ts`.

Sprites (WxH, frames, anim fps, repeat):
- `sporeling-move` 32x32 6f 12fps loop; `sporeling-attack` 3f 10fps once; `sporeling-death` 5f 12fps once
- `vinelasher-move` 32x32 4f 6fps loop (idle sway); `vinelasher-attack` 4f 12fps once; `vinelasher-death` 5f 12 once
- `slimer-move` 32x32 6f 10 loop; `slimer-attack` 3f 10 once; `slimer-death` 5f 12 once
- `slimelet-move` 16x16 4f 12 loop; `slimelet-attack` 2f 10 once; `slimelet-death` 4f 14 once
- `labtrooper-move` 32x32 6f 11 loop; `labtrooper-attack` 3f 12 once; `labtrooper-death` 5f 12 once
- `beanhulk-move` 40x40 4f 5 loop; `beanhulk-attack` 3f 10 once (roll/slam); `beanhulk-death` 4f 10 once
- `mb6-walk` … `mb10-walk` 48x48 4f 7 loop; `mb6-atk` … `mb10-atk` 48x48 3f 9 once
- `hydra-idle`, `hydra-attack`, `hydra-enrage`, `hydra-core`, `hydra-defeat` 112x96 4f (8/12/14/12/10 fps loop)
- `hydra-head` 32x32 4f 10 loop; `vine-tentacle` 16x64 4f 14 once
- projectiles: see §3 (+ player `bullet-flame` 12x12 4f 16 loop, `bullet-rail` 32x6 2f 20 loop, `bullet-grenade` 8x8 2f 12 loop)
- pickups `pickup-flame|rail|grenade` 16x16 4f 7 loop (same crate style as `makeWeaponPickup`)
- portraits `portrait-kross`, `portrait-rosa` 48x48 2f (frame 1 = mouth open), no anim needed
- map: `map2-hydra` 96x72 4f 8 loop (hydra silhouette for the world-2 overworld map)

Tiles (16x16, `tile-<set>-<part>`; parts `top`, `fill`, `crate`, `platform`, `hazard`) for
sets `jungle`, `factory`, `lab`. `hazard` = toxic slime pool / molten roast / acid vat
(visually readable as deadly, bright). `platform` = one-way (vines/branch, steel grate, lab catwalk).

Backgrounds 480x270 (tileable horizontally for far/mid/fg):
skies `bg-sky-jungle`, `bg-sky-swamp`, `bg-sky-factory`, `bg-sky-lab`, `bg-sky-reactor`, `bg-sky-hydra`;
far `bg-far-jungle`, `bg-far-swamp`, `bg-far-factory`, `bg-far-lab`;
mid `bg-mid-jungle`, `bg-mid-swamp`, `bg-mid-factory`, `bg-mid-lab`;
foreground `fg-jungle`, `fg-swamp`, `fg-factory`, `fg-lab` (MOSTLY TRANSPARENT: dark silhouettes only
along the top ~40 px (hanging vines/pipes/cables) and bottom ~30 px (ferns/railings), drawn in front of gameplay).

Props (bottom-anchored): `prop-palm` 32x64, `prop-mushroom` 24x32, `prop-tank` 24x48 (glowing specimen tank),
`prop-vitabean-sign` 48x32, `prop-pipe` 16x48, `prop-sack` 16x16, `prop-warning-light` 12x16.

## 6. Audio (`src/audio/SoundEngine.ts`)

New tracks (each with its own locked BPM, 16-bar multi-section `SongSpec`; may add new
`drumStyle` values): `map2` (ominous jungle doom, ~100 BPM), `lvl7` (tribal-drum jungle
thrash ~142), `lvl8` (sludge/swamp doom ~96), `lvl9` (industrial grinding metal ~128),
`lvl10` (cyber-thrash with alarm synth ~158), `lvl11` (blackened speed metal ~168),
`boss2` (epic symphonic boss metal ~160). New SFX methods already stubbed in the file
(playFlame, playRailgun, playGrenadeLaunch, playSlimeSplat, playSporeBurst, playPlasmaShot,
playVineWhip, playAlarm, playHydraRoar, playBigImpact, playWhoosh, playThunder,
playShatter, playComboSting) — implement them; keep names/signatures.

## 7. WOW-FX (`src/fx/Fx.ts`)

Public API is fixed (see file header). `GameScene` already calls: `Fx.attach`,
`setupCamera(world)`, `startAmbient(kinds, w, h)`, `update(dt)`, `explosion`,
`shockRing`, `titleCard`, `bossIntro`, `comboTier`, `bossDeath`. Other modules
call `Fx.of(scene).<method>`. Targets: cinematic level intros, layered explosions
with light flashes + shock rings + debris + smoke + scorch decals, slow-mo on boss
kills, camera kicks, glows on projectiles/pickups/portal, weather (rain with splashes,
fireflies, spores, fog banks, embers, steam vents, god rays, lab alarm red pulse,
lightning with thunder), WebGL post-FX (subtle bloom + vignette; Canvas fallback = no-op),
combo-tier screen pulses. Performance budget: ≤ ~250 live FX objects, pooled where possible.

## 8. World map & flow

- Overworld (`TitleScene`): World 1 / World 2 switch (tabs or arrows). World 2 has its own
  map look (jungle/lab), its own landmarks, node positions from `mapX/mapY`, `map2` music.
- World 2 locked until level 6 is cleared (`unlockedLevel >= 7`), show `t.world2Locked`.
- After beating the Doom-Mech: clear card → `t.world2Unlocked` → map switches to World 2 with
  a reveal animation; first entry plays cutscene `w2intro` once (save flag, merged default).
- Level 12 is preceded by cutscene `w2preboss`; after the Hydra: `w2postboss` → game-complete card
  (`t.gameCompleteTitle`, `t.gameCompleteSub`).
- Level labels: World 1 "LVL 3", World 2 "LVL 2-3" (`levelNumberInWorld`).
