# AGENTS.md — No Coffee, No Mercy

Guide for coding agents working on this repo. Read it fully before changing anything.

## What this is

A brutal 2D pixel-art zombie run-and-gun platformer for **desktop and Android browsers**.
Story: Dave, a grumpy office worker, fights through a zombie apocalypse to get his morning coffee.
There are 6 levels. Each of levels 1–5 ends with a mini-boss. Level 6 is a dedicated final-boss level: the
three-phase **HOA Doom-Harvester Mech**. Levels unlock one after another on an animated overworld map
(Super Mario style).

- **Live site:** https://dbd-broger.github.io/no-coffee-no-mercy/
- **Repo:** https://github.com/dbd-broger/no-coffee-no-mercy

## Tech stack

- Phaser 3 + TypeScript + Vite. No other runtime dependencies.
- **All art is procedural:** pixel sprites and tiles are drawn in code at boot (`src/art/`). There are no image files.
- **All audio is synthesized with Web Audio** (`src/audio/SoundEngine.ts`): metal/rock music and SFX. There are no audio files.
- Saves live in the browser only: `localStorage` key `no_coffee_no_mercy_save_v3`.

## Commands

```bash
npm install
npm run dev       # dev server on http://localhost:5173 (also on the LAN, --host)
npm run build     # tsc --noEmit && vite build -> dist/
npm run preview   # serve dist/ on port 5173
```

Run `npm run build` before every commit. It type-checks the code. A build that fails type-checking breaks the deploy.

## Deployment

Every push to `main` triggers `.github/workflows/deploy.yml`, which builds the game and deploys `dist/` to
GitHub Pages in about a minute. `vite.config.ts` uses `base: './'` so asset paths work under `/no-coffee-no-mercy/`.
Keep it relative.

Workflow: `git pull` → make changes → `npm run build` → commit → `git push`.
Pushing changes to the workflow file requires a `gh` token with the `workflow` scope (`gh auth refresh -s workflow`).

## Rendering

- The game canvas is 960×540. The gameplay world is 480×270 pixel art drawn at 2× zoom, which keeps sprites crisp while UI text renders at high resolution.
- Call `.setResolution(2)` on UI text.
- Landscape only. A rotate overlay in `index.html` shows when a phone is in portrait. Resize and orientation handling lives in `src/main.ts`.

## Scene flow

`BootScene` (generates all textures) → `StartMenuScene` (animated live-combat title screen) →
`CutsceneScene` (intro story, first run only) → `TitleScene` (overworld map) → `CutsceneScene` (pre-boss, final level) →
`GameScene` + `HudScene` (HUD runs in parallel as an overlay) → clear card → back to `TitleScene`.

## File map

| Path | Purpose |
|---|---|
| `src/main.ts` | Phaser config, scene registration, resize/orientation |
| `src/scenes/StartMenuScene.ts` | Minimal start screen with an animated demo battle, EN/DE toggle, SFX/MUSIC mute, fullscreen |
| `src/scenes/TitleScene.ts` | Overworld map, walking Dave, sequential unlocks, settings buttons |
| `src/scenes/CutsceneScene.ts` | Bilingual dialogue cutscenes (intro, pre-boss, post-boss) |
| `src/scenes/GameScene.ts` | Level building, physics, combat, bosses, level completion |
| `src/scenes/HudScene.ts` | HUD, touch controls, mute/fullscreen buttons, pause and clear cards |
| `src/data/levels.ts` | All 6 level definitions: layout, enemies, pickups, mini-boss, map coordinates |
| `src/data/story.ts` | Story/cutscene text |
| `src/entities/Player.ts` | Movement, jump, shooting, damage, weapons |
| `src/entities/Zombie.ts` | 4 zombie types, attacks, gore and deaths |
| `src/entities/MiniBoss.ts` | 5 mini-boss behavior variants |
| `src/entities/BossDoomMech.ts` | Three-phase final-boss state machine |
| `src/art/SpriteGenerator.ts`, `TileGenerator.ts`, `palette.ts` | Procedural pixel art and the shared palette |
| `src/audio/SoundEngine.ts` | Public audio API: all SFX, music start/stop, separate SFX and music mutes |
| `src/audio/Synth.ts`, `MusicPlayer.ts` | Web Audio voices (guitar amp, bass, leads, pads, drums, reverb/delay) and the locked-BPM step sequencer |
| `src/audio/music/` | Song format (`types.ts`, `notation.ts`), shared drum `grooves.ts`, one file per song in `songs/`. Guide: `docs/sound-engine-v2-spec.md`; check with `npm run songs:check` |
| `src/systems/SaveManager.ts` | Progress, stats, language, audio and touch settings |
| `src/systems/InputManager.ts` | Keyboard, multitouch, and gamepad (Xbox) input with rumble |
| `src/systems/Fullscreen.ts` | Fullscreen helpers |
| `src/i18n/translations.ts` | **All** UI text in English and German |

## Design rules (the owner's requirements, do not break these)

- **Brutal style:** pixel gore, blood, skulls, explosions, heavy metal guitars and drums.
- **One shoot button** that fires in the direction Dave faces. Supports keyboard, touch, and gamepad.
- **Every user-facing string goes in `translations.ts` in both EN and DE.** Never hardcode UI text.
- **SFX and music mutes are separate** and saved independently. Keep both buttons on the start screen, map, and HUD.
- **Music tempo stays constant.** Each track has a locked BPM. Do NOT tie tempo to combos or game state.
- Each level has its own long, multi-section metal/rock track.
- Mobile matters: test touch controls and fullscreen. Keep UI elements from overlapping on 960×540.
- Original content only. Don't copy characters, art or music from existing games.

## Known pitfalls (bugs we already hit)

1. **Phaser overlap argument order:** in `physics.add.overlap(a, b, cb)`, when one side is a single sprite and the
   other a group, Phaser can pass the arguments as `(sprite, groupMember)` no matter which order you wrote them.
   Boss and mini-boss bullet overlaps in `GameScene.ts` work out which object is the bullet defensively. Do the same for any new overlap.
2. **Never destroy physics bodies inside a collision callback.** Use `GameScene.safeRemove()`, which defers the removal.
   Destroying immediately crashed the game during explosions.
3. **Guard cutscene advancing and camera fades** against double input and scene restarts. There were earlier race conditions here.
4. **Audio needs a user gesture.** Call `SoundEngine.unlock()` in input handlers before playing anything.
5. If you change the save format, bump the storage key or migrate the data. Old saves must not crash the game.

## Testing checklist

- `npm run build` passes.
- In a browser with the console open: start screen → intro → map → play a level → beat the mini-boss → the next level unlocks.
  Check for zero console errors.
- Test the final level (all three boss phases). To unlock it, set `unlockedLevel = 6` in the save JSON in `localStorage`.
- Check the German language mode and both mute buttons.
- Check a phone-sized landscape viewport with touch controls.
