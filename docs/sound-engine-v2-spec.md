# Sound Engine v2 — spec

Goal: **more detail, more variety, but simple and catchy (earworm).** Every track should have ONE hook you can hum
after a single play, wrapped in a real song form (intro, verse, pre-chorus, chorus, breakdown, solo) with dynamics.

## Architecture

| File | Role | Owner |
|---|---|---|
| `src/audio/Synth.ts` | Web Audio voices: guitar amp (double-tracked stereo), bass, 6 lead voices, pads, drum kit, reverb, tempo-synced delay, compressor | lead |
| `src/audio/MusicPlayer.ts` | Step sequencer, locked BPM, swing, humanization, track crossfade | lead |
| `src/audio/music/types.ts` | `SongDef` / `Section` / `Groove` types (**read this first**) | lead |
| `src/audio/music/notation.ts` | Parser, compiler, validator | lead |
| `src/audio/music/grooves.ts` | Shared drum grooves + fills (by name) | lead |
| `src/audio/music/songs/<track>.ts` | One file per song, exports `const <track>: SongDef` | composers |
| `src/audio/SoundEngine.ts` | Public API (unchanged names/signatures) + all SFX | SFX agent |
| `src/audio/devMusic.ts` | Dev-only offline render / analysis (`window.__music`) | lead |

Reference song: **`src/audio/music/songs/lvl1.ts`** — copy its structure and quality level.

## Notation cheat sheet

All patterns are step strings: **16 steps = 1 bar** (16th notes). A pattern is looped to fill its section and must
be a whole number of bars (16, 32, 48, 64 steps) and **not longer than the section** (`chords` count × 16).

- **Degrees** (melody + chords): `0` = tonic, `1`..`6` scale steps, `7` = tonic an octave up, `-1` one step below
  the tonic, `3b` / `4#` = chromatic flat / sharp. Scale = song `mode`
  (`minor, phrygian, harmonicMinor, dorian, major, mixolydian, blues` — blues has only 6 notes per octave!).
- **`chords`**: one degree per bar, space separated: `'0 0 5 6'` = 4 bars. Degrees 0..6 are folded into a tight
  low guitar range automatically; use negative / ≥7 numbers only to force an octave.
- **`lead` / `counter`**: space-separated tokens, one per 16th: degree, `-` = hold previous note, `.` = rest.
  Write 16 tokens per bar and break the string per bar (see lvl1 `HOOK`).
- **`riff`** (one char per 16th): `x` palm-mute chug, `o` open power chord (sustain with `-`), `a` chord a minor third
  up, `b` chord a semitone up (phrygian stab), `f` chord on the fifth, `h` pinch-harmonic squeal (rare!), `-`, `.`.
- **`bass`** (optional, one char per 16th): `r` root, `f` fifth, `o` octave, `t` third, `s` sixth (scale-aware),
  `n` next bar's root (walk-up), `c` chromatic approach (semitone below next bar's root), `-`, `.`.
  Omit it and the bass doubles the riff (usually right for metal).
- **`drums`/`fill`**: groove name from `grooves.ts` or an inline `{ kick, snare, hat, tom? }` (16 or 32 chars per lane).
  `fill` replaces the groove on the **last bar** of the section. A crash + kick lands on every section start
  automatically (`crash: false` to disable, e.g. for a quiet intro).
- **Voices**: `guitar` (distorted lead + echo), `chip` (warm modern hero lead), `brass` (synth brass stabs/fanfares),
  `pluck` (marimba / e-piano), `synth` (detuned saws), `organ`, `bell` (counter-melodies, intros), `choir`.
- **`harmony: 2`** adds a parallel third above the lead (classic twin-guitar), `4` a fifth, `-3` a sixth below.
- **`pad`** `doom|choir|strings|organ`, **`perc`** `tribal|steel|timp|alarm`, **`energy`** 0.6–1.2 (dynamics).
- **`form`** = section names in play order; **`loopFrom`** = form index where the loop restarts (skip the intro).
- Reuse with spreads: `chorus2: { ...chorus, counter: HOOK, counterVoice: 'chip', counterOctave: 1 }`.

## Earworm rules (quality bar — every song must meet all of them)

1. **One hook per song**, 2 or 4 bars, defined once as a `const HOOK`. Shape: repeat a short cell 2–3× and end with an
   *answer* that resolves to the tonic (A A' A B). Mostly stepwise motion with ONE memorable leap; a clear rhythm
   (rests matter!). Max ~10 different notes. It must be singable at the song's tempo.
2. **The hook appears at least 3 times per loop**: teased in the intro (often `chip` or `bell`), as the chorus
   melody or on top of it, and again in the last chorus (octave up / harmony / counter).
3. **Contrast between sections**: verse = busy riff + sparse lead (call & response, lead fills the gaps);
   chorus = open chords, long high notes, `harmony`, `energy` ≥ 1.05; breakdown = half-time, no lead, heavy;
   solo = faster lead (8ths/16ths) over a new progression, still ending on the tonic.
4. **Variety**: ≥ 5 distinct sections, ≥ 3 different grooves + fills at section ends, ≥ 2 lead voices, at least one
   section with `energy` ≤ 0.85. A full pass lasts **45–110 s** (`npm run songs:check` prints it).
5. **Keep it simple**: no more than 2 melodic lines at once (lead + counter OR lead + harmony). Melodies must fit the
   bar's chord (avoid the semitone above a chord tone on strong beats).
6. **Identity per track**: keep each song's BPM, key and mood/genre (below). BPM is LOCKED, never tied to gameplay.

## Round 2 direction: "a bit more modern, a bit less 8-bit, Nintendo-catchy — still zombie metal"

The owner's favourite soundtracks are Nintendo's Mario scores. Take the *craft* from them, not the notes (original
content only!), and keep the brutal metal/zombie theme — guitars and drums stay the backbone. Only *a little* change:
- **Timbres**: `chip` is now a warm modern hero lead (no raw square). New voices: `brass` (big-band synth brass:
  short chorus stabs, fanfare answers) and `pluck` (marimba / e-piano: bouncy counter-lines, arpeggios).
  Use `chip` for at most ONE section per song; prefer `guitar`, `brass`, `pluck`, `organ`, `choir`.
- **Bouncy bass** (Mario craft): in verses and pre-choruses write active bass lines instead of only doubling chugs —
  root/octave jumps (`r.o.r.o.`), root-fifth walks (`r.f.o.f.`), thirds/sixths (`t`, `s`) and walk-ups into the next
  bar (`n`, `c` = chromatic approach a semitone below the next root). Breakdowns stay heavy (omit bass or plain `r`).
- **Call & response**: lead phrase → short brass or pluck answer in the gaps (the `counter` line), like a band.
- **Syncopation**: anticipations (a note on the "and" before the downbeat, held over the bar line) make hooks bounce.
- **Major colour where it fits**: power chords have no third, so the colour comes from the melody/bass. For one
  heroic, Nintendo-bright moment (map themes, a chorus lift) use the raised third `2#` (major third in minor keys)
  or raised sixth `5#` in the melody, and `t` sounds the scale's own third in the bass — the rest stays minor/phrygian and dark.
- Keep hooks recognisable: change rhythm/voice/accompaniment, not the hook's identity.

## Track list (identity to keep)

| Track | Scene | BPM | Key / mode | Genre / mood |
|---|---|---|---|---|
| map | World-1 overworld + start menu | 112 | E minor | moody heavy rock, mid-tempo, very hummable "theme" of the game |
| lvl1 | Suburbs | 138 | E minor | **reference, done** — classic thrash |
| lvl2 | Highway | 146 | A minor (or A mixolydian/dorian) | biker speed-rock, shuffle-free drive, Motörhead energy |
| lvl3 | Café District | 130 | D minor | dark gothic industrial rock, organ/synth colour |
| lvl4 | Office Park | 124 | C# minor | crushing groove metal, stomping syncopation |
| lvl5 | Blood-Red Rooftops | 150 | D minor | melodic death metal, twin-guitar harmonies, tremolo leads |
| boss | Final boss World 1 (Doom-Mech) | 154 | E phrygian | apocalyptic boss metal, relentless, menacing hook |
| map2 | World-2 overworld | 100 | E phrygian | ominous jungle doom, tribal percussion, doom pad |
| lvl7 | Plantation of Plague | 142 | E phrygian | tribal jungle thrash, floor toms |
| lvl8 | Toxic Bog | 96 | D blues | sludge / swamp doom, half-time, swing ok (≤0.2) |
| lvl9 | The Roastery | 128 | F minor | industrial grinding metal, anvil percussion (`perc: 'steel'`) |
| lvl10 | Secret Lab Sector B | 158 | D harmonic minor | cyber-thrash with alarm synth (`perc: 'alarm'`, `synth` leads) |
| lvl11 | Mutagen Reactor | 168 | E phrygian | blackened speed metal, blast beats, choir pad |
| boss2 | Final boss World 2 (Hydra) | 160 | C minor | epic symphonic boss metal, choir + timpani |

## Verification

- `npm run songs:check` (all songs, or `npm run songs:check -- lvl3 lvl4`) → every listed song `ok`, duration in range.
- `npx tsc --noEmit` clean for your files.
- Level check (dev server, browser console). Render returns peak, clip %, RMS per 2 s and section start times:
  ```js
  window.__r = null; __music.render('lvl3', 90).then(x => window.__r = x); // then read window.__r after ~10-20 s
  ```
  Targets: `peak` < 0.95, `clipPct` 0, RMS 0.10–0.22 overall, quiet sections clearly lower (≈ 20–40 % below chorus).
- Realtime listen: `__music.play('lvl3')` / `__music.stop()`.
