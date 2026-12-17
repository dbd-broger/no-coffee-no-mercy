// DEV ONLY: offline song rendering for analysis. Exposed as window.__music in dev builds.
//   await __music.render('lvl1', 30)          -> { peak, clipPct, rms: [per-2s windows], sections }
//   await __music.wav('lvl1', 30)             -> base64 WAV (16-bit stereo 44.1k) to listen to
//   __music.play('lvl1') / __music.stop()     -> realtime playback through the normal engine
import { Synth } from './Synth';
import { MusicPlayer } from './MusicPlayer';
import { SONGS } from './music/songs';
import { compileSong, validateSong } from './music/notation';

const RATE = 44100;

async function renderBuffer(name: string, seconds: number): Promise<AudioBuffer> {
  const def = SONGS[name];
  if (!def) throw new Error(`unknown song ${name}`);
  const ctx = new OfflineAudioContext(2, Math.ceil(RATE * (seconds + 1)), RATE);
  const synth = new Synth(ctx as unknown as AudioContext);
  new MusicPlayer(synth).scheduleOffline(def, seconds);
  return ctx.startRendering();
}

function stats(buf: AudioBuffer, name: string) {
  const l = buf.getChannelData(0);
  const r = buf.getChannelData(1);
  let peak = 0;
  let clip = 0;
  const win = RATE * 2;
  const rms: number[] = [];
  let acc = 0;
  for (let i = 0; i < l.length; i++) {
    const a = Math.max(Math.abs(l[i]), Math.abs(r[i]));
    if (a > peak) peak = a;
    if (a >= 0.99) clip++;
    acc += (l[i] * l[i] + r[i] * r[i]) / 2;
    if ((i + 1) % win === 0) {
      rms.push(+Math.sqrt(acc / win).toFixed(3));
      acc = 0;
    }
  }
  const def = SONGS[name];
  const barSec = (60 / def.bpm) * 4;
  let at = 0;
  const sections = def.form.map((s) => {
    const bars = def.sections[s] ? def.sections[s].chords.trim().split(/\s+/).length : 0;
    const o = `${s}@${at.toFixed(1)}s`;
    at += bars * barSec;
    return o;
  });
  return { peak: +peak.toFixed(3), clipPct: +((clip / l.length) * 100).toFixed(3), rms, sections, errors: validateSong(name, def) };
}

function toWav(buf: AudioBuffer): string {
  const n = buf.length;
  const out = new DataView(new ArrayBuffer(44 + n * 4));
  const w = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF');
  out.setUint32(4, 36 + n * 4, true);
  w(8, 'WAVEfmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 2, true);
  out.setUint32(24, RATE, true);
  out.setUint32(28, RATE * 4, true);
  out.setUint16(32, 4, true);
  out.setUint16(34, 16, true);
  w(36, 'data');
  out.setUint32(40, n * 4, true);
  const l = buf.getChannelData(0);
  const r = buf.getChannelData(1);
  for (let i = 0; i < n; i++) {
    out.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true);
    out.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true);
  }
  const bytes = new Uint8Array(out.buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function installDevMusicTools(play: (name: string) => void, stop: () => void): void {
  (window as unknown as { __music: unknown }).__music = {
    songs: () => Object.keys(SONGS),
    render: async (name: string, seconds = 30) => stats(await renderBuffer(name, seconds), name),
    wav: async (name: string, seconds = 30) => toWav(await renderBuffer(name, seconds)),
    steps: (name: string) => compileSong(SONGS[name]).steps.length,
    play,
    stop,
  };
}
