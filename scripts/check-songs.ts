// Validates every v2 song + the shared groove library and prints a summary.
// Run: npm run songs:check
import { SONGS } from '../src/audio/music/songs';
import { GROOVES } from '../src/audio/music/grooves';
import { songDuration, validateSong } from '../src/audio/music/notation';

let bad = 0;
const grooveErrs = validateSong('GROOVES', {
  bpm: 120,
  key: 'E',
  mode: 'minor',
  sections: Object.fromEntries(Object.entries(GROOVES).map(([k, g]) => [k, { chords: '0', drums: g }])),
  form: Object.keys(GROOVES),
});
if (grooveErrs.length) {
  bad++;
  console.log('GROOVES:\n  ' + grooveErrs.join('\n  '));
}

const only = process.argv.slice(2);
for (const [name, def] of Object.entries(SONGS)) {
  if (only.length && !only.includes(name)) continue;
  const errs = validateSong(name, def);
  const d = songDuration(def);
  const status = errs.length ? 'FAIL' : 'ok  ';
  console.log(
    `${status} ${name.padEnd(6)} ${String(def.bpm).padStart(3)} bpm  ${d.bars} bars  first pass ${d.total.toFixed(0)}s  loop ${d.loop.toFixed(0)}s  sections: ${Object.keys(def.sections).length}`,
  );
  if (errs.length) {
    bad++;
    console.log('  ' + errs.join('\n  '));
  }
}
process.exit(bad ? 1 : 0);
