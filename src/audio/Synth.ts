// Low-level Web Audio voices shared by the music player and the SFX. No audio files: everything is synthesized.
//
// Signal flow:
//   music voices -> (guitar amp | lead amp | bass | drums) -> musicGain --\
//   sfx voices   ------------------------------------------> sfxGain  ----> compressor -> destination
//   reverb (convolver) + tempo-synced lead delay are sends inside the music path; sfx can send to reverb too.
import type { LeadVoice, PadKind } from './music/types';

export type Bus = 'music' | 'sfx';

export interface ToneOpts {
  filter?: number; // lowpass Hz
  bus?: Bus;
  pan?: number; // -1..1
  attack?: number;
  reverb?: number; // 0..1 send amount
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export class Synth {
  readonly ctx: AudioContext;
  private comp: DynamicsCompressorNode;
  readonly musicGain: GainNode;
  readonly sfxGain: GainNode;
  private reverbIn: GainNode;
  private guitarIn: WaveShaperNode;
  private guitarSfxIn: WaveShaperNode;
  private leadDistIn: WaveShaperNode;
  private leadDistSfxIn: WaveShaperNode;
  private leadBus: GainNode;
  private delay: DelayNode;
  private drumBus: GainNode;
  private bassBus: GainNode;
  private noiseBuf: AudioBuffer;
  private panners = new Map<string, StereoPannerNode>();

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -16;
    this.comp.knee.value = 8;
    this.comp.ratio.value = 4;
    this.comp.attack.value = 0.004;
    this.comp.release.value = 0.18;
    const master = ctx.createGain();
    master.gain.value = 0.95;
    this.comp.connect(master);
    master.connect(ctx.destination);

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0;
    this.musicGain.connect(this.comp);
    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 1;
    this.sfxGain.connect(this.comp);

    // Shared reverb (generated impulse response, ~1.8 s dark hall)
    const conv = ctx.createConvolver();
    conv.buffer = this.makeImpulse(1.8, 2.6);
    this.reverbIn = ctx.createGain();
    this.reverbIn.gain.value = 0.5;
    const revOut = ctx.createGain();
    revOut.gain.value = 0.55;
    this.reverbIn.connect(conv);
    conv.connect(revOut);
    revOut.connect(this.comp);

    // Cached noise (2 s) — far cheaper than allocating a new buffer per hit
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // Rhythm guitar amp (music: double-tracked wide stereo; sfx: own mono copy so SFX mute/music fade stay independent)
    this.guitarIn = this.buildGuitarAmp(this.musicGain, true);
    this.guitarSfxIn = this.buildGuitarAmp(this.sfxGain, false);

    // Lead path: (optional light distortion) -> leadBus -> dry + tempo delay + reverb
    this.leadBus = ctx.createGain();
    this.leadBus.gain.value = 1;
    this.leadBus.connect(this.musicGain);
    this.leadDistIn = this.buildLeadDist(this.leadBus);
    this.leadDistSfxIn = this.buildLeadDist(this.sfxGain);

    this.delay = ctx.createDelay(1.5);
    this.delay.delayTime.value = 0.3;
    const fb = ctx.createGain();
    fb.gain.value = 0.3;
    const dlp = ctx.createBiquadFilter();
    dlp.type = 'lowpass';
    dlp.frequency.value = 2400;
    const dSend = ctx.createGain();
    dSend.gain.value = 0.26;
    const dPan = ctx.createStereoPanner();
    dPan.pan.value = 0.35;
    this.leadBus.connect(dSend);
    dSend.connect(this.delay);
    this.delay.connect(dlp);
    dlp.connect(fb);
    fb.connect(this.delay);
    dlp.connect(dPan);
    dPan.connect(this.musicGain);
    // Subtle stereo chorus on the lead bus (modern width instead of a dry mono beep)
    for (const [pan, rate, base] of [[-0.55, 0.6, 0.012], [0.55, 0.83, 0.017]] as Array<[number, number, number]>) {
      const cd = ctx.createDelay(0.05);
      cd.delayTime.value = base;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = rate;
      const lg = ctx.createGain();
      lg.gain.value = 0.0025;
      lfo.connect(lg);
      lg.connect(cd.delayTime);
      lfo.start();
      const cg = ctx.createGain();
      cg.gain.value = 0.32;
      const cp = ctx.createStereoPanner();
      cp.pan.value = pan;
      this.leadBus.connect(cd);
      cd.connect(cg);
      cg.connect(cp);
      cp.connect(this.musicGain);
    }
    const lRev = ctx.createGain();
    lRev.gain.value = 0.35;
    this.leadBus.connect(lRev);
    lRev.connect(this.reverbIn);

    // Bass: slightly driven, lowpassed
    this.bassBus = ctx.createGain();
    this.bassBus.gain.value = 1;
    const bassDrive = ctx.createWaveShaper();
    bassDrive.curve = makeDistortionCurve(12);
    const bassLp = ctx.createBiquadFilter();
    bassLp.type = 'lowpass';
    bassLp.frequency.value = 900;
    this.bassBus.connect(bassDrive);
    bassDrive.connect(bassLp);
    bassLp.connect(this.musicGain);

    // Drums
    this.drumBus = ctx.createGain();
    this.drumBus.gain.value = 1;
    this.drumBus.connect(this.musicGain);
    const dRev = ctx.createGain();
    dRev.gain.value = 0.12;
    this.drumBus.connect(dRev);
    dRev.connect(this.reverbIn);
  }

  private buildGuitarAmp(dest: AudioNode, wide: boolean): WaveShaperNode {
    const ctx = this.ctx;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(55); // hard-rock crunch rather than full metal gain
    shaper.oversample = '2x';
    const ghp = ctx.createBiquadFilter();
    ghp.type = 'highpass';
    ghp.frequency.value = 90;
    const scoop = ctx.createBiquadFilter();
    scoop.type = 'peaking';
    scoop.frequency.value = 720;
    scoop.Q.value = 0.9;
    scoop.gain.value = -2; // less 'scooped metal' mids, more rock body
    const cab = ctx.createBiquadFilter();
    cab.type = 'lowpass';
    cab.frequency.value = 3100;
    cab.Q.value = 1.1;
    const gOut = ctx.createGain();
    gOut.gain.value = 0.3;
    shaper.connect(ghp);
    ghp.connect(scoop);
    scoop.connect(cab);
    cab.connect(gOut);
    if (!wide) {
      gOut.connect(dest);
      return shaper;
    }
    const panL = ctx.createStereoPanner();
    panL.pan.value = -0.65;
    const panR = ctx.createStereoPanner();
    panR.pan.value = 0.65;
    const haas = ctx.createDelay(0.05);
    haas.delayTime.value = 0.014;
    gOut.connect(panL);
    gOut.connect(haas);
    haas.connect(panR);
    panL.connect(dest);
    panR.connect(dest);
    return shaper;
  }

  private buildLeadDist(dest: AudioNode): WaveShaperNode {
    const ctx = this.ctx;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(28); // singing overdrive lead
    shaper.oversample = '2x';
    const cab = ctx.createBiquadFilter();
    cab.type = 'lowpass';
    cab.frequency.value = 4200;
    const out = ctx.createGain();
    out.gain.value = 0.4;
    shaper.connect(cab);
    cab.connect(out);
    out.connect(dest);
    return shaper;
  }

  private makeImpulse(seconds: number, decay: number): AudioBuffer {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  /** Tempo-synced lead echo (dotted eighth). */
  setTempo(bpm: number): void {
    this.delay.delayTime.setValueAtTime((60 / bpm) * 0.75, this.ctx.currentTime);
  }

  private out(bus: Bus = 'sfx', pan?: number): AudioNode {
    const base = bus === 'music' ? this.musicGain : this.sfxGain;
    if (pan === undefined || Math.abs(pan) < 0.02) return base;
    const key = `${bus}:${Math.round(pan * 10)}`;
    let p = this.panners.get(key);
    if (!p) {
      p = this.ctx.createStereoPanner();
      p.pan.value = Math.round(pan * 10) / 10;
      p.connect(base);
      this.panners.set(key, p);
    }
    return p;
  }

  private sendReverb(node: AudioNode, amount: number): void {
    if (amount <= 0) return;
    const g = this.ctx.createGain();
    g.gain.value = amount;
    node.connect(g);
    g.connect(this.reverbIn);
  }

  // =============================================================================================
  // Generic building blocks (used by SFX and drums)
  // =============================================================================================

  tone(time: number, freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number, o: ToneOpts = {}): void {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), time);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), time + dur);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + (o.attack ?? Math.min(0.008, dur * 0.2)));
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    let src: AudioNode = osc;
    if (o.filter) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(o.filter, time);
      osc.connect(flt);
      src = flt;
    }
    src.connect(gain);
    gain.connect(this.out(o.bus, o.pan));
    if (o.reverb) this.sendReverb(gain, o.reverb);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  noise(time: number, dur: number, vol: number, type: BiquadFilterType = 'lowpass', freq = 1600, o: ToneOpts & { q?: number; endFreq?: number } = {}): void {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(freq, time);
    if (o.endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(20, o.endFreq), time + dur);
    if (o.q) flt.Q.value = o.q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + (o.attack ?? 0.002));
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(this.out(o.bus, o.pan));
    if (o.reverb) this.sendReverb(gain, o.reverb);
    src.start(time, Math.random() * 1.5, dur + 0.05);
  }

  // =============================================================================================
  // Guitars / bass
  // =============================================================================================

  /** Distorted power chord. bus 'sfx' routes a separate copy for stingers (still uses the guitar amp). */
  powerChord(time: number, root: number, dur: number, vol = 0.14, palmMuted = false, bus: Bus = 'music'): void {
    const ctx = this.ctx;
    const actualDur = palmMuted ? Math.min(dur, 0.085) : dur;
    const ratios = palmMuted ? [1, 1.4983] : [1, 1.4983, 2];
    const dest = bus === 'sfx' ? this.guitarSfxIn : this.guitarIn;
    const sfxScale = 1;
    ratios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(root * ratio, time);
      osc.detune.setValueAtTime(idx === 0 ? -6 : idx === 1 ? 5 : 9, time);
      const v = vol * sfxScale * (idx === 0 ? 1 : idx === 1 ? 0.72 : 0.42);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(v, time + 0.005);
      if (palmMuted) {
        gain.gain.exponentialRampToValueAtTime(0.001, time + actualDur);
      } else {
        gain.gain.setTargetAtTime(v * 0.6, time + 0.03, 0.12);
        gain.gain.setValueAtTime(v * 0.6, time + Math.max(0.04, actualDur - 0.04));
        gain.gain.exponentialRampToValueAtTime(0.001, time + actualDur);
      }
      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + actualDur + 0.02);
    });
    if (palmMuted) {
      // a thump of low-end makes chugs feel tight and heavy
      this.tone(time, root * 2, root, 0.05, 'sine', vol * 0.35, { bus });
    }
  }

  /** Pinch harmonic squeal through the guitar amp. */
  pinchHarmonic(time: number, root: number, dur: number, vol = 0.07): void {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const f = root * 6;
    osc.frequency.setValueAtTime(f * 0.97, time);
    osc.frequency.linearRampToValueAtTime(f, time + 0.06);
    lfo.frequency.value = 7;
    lfoG.gain.value = f * 0.02;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(this.guitarIn);
    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.02);
    lfo.stop(time + dur + 0.02);
  }

  bass(time: number, freq: number, dur: number, vol = 0.16): void {
    const ctx = this.ctx;
    const g = ctx.createGain();
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 3;
    flt.frequency.setValueAtTime(1400, time);
    flt.frequency.exponentialRampToValueAtTime(260, time + Math.min(0.25, dur));
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.006);
    g.gain.setTargetAtTime(vol * 0.7, time + 0.02, 0.1);
    g.gain.setValueAtTime(vol * 0.7, time + Math.max(0.03, dur - 0.03));
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    flt.connect(g);
    g.connect(this.bassBus);
    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, time);
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(freq, time);
    const o2g = ctx.createGain();
    o2g.gain.value = 0.9;
    o1.connect(flt);
    o2.connect(o2g);
    o2g.connect(g);
    o1.start(time);
    o2.start(time);
    o1.stop(time + dur + 0.02);
    o2.stop(time + dur + 0.02);
  }

  // =============================================================================================
  // Melodic voices
  // =============================================================================================

  /** Melody note. `bus: 'sfx'` lets stingers use the same voices without the music fade/mute. */
  lead(time: number, freq: number, dur: number, vol: number, voice: LeadVoice, pan = 0, bus: Bus = 'music'): void {
    const ctx = this.ctx;
    const env = ctx.createGain();
    const long = dur > 0.22;
    let dest: AudioNode;
    if (bus === 'sfx') dest = voice === 'guitar' ? this.leadDistSfxIn : this.out('sfx', pan);
    else if (voice === 'guitar') dest = this.leadDistIn;
    else dest = this.leadBus;
    let node: AudioNode = env;
    if (pan && bus === 'music') {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      env.connect(p);
      node = p;
    }
    node.connect(dest);

    const oscs: OscillatorNode[] = [];
    const add = (type: OscillatorType, mult: number, detune: number, level: number, target: AudioNode = env) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq * mult, time);
      o.detune.setValueAtTime(detune, time);
      if (level !== 1) {
        const g = ctx.createGain();
        g.gain.value = level;
        o.connect(g);
        g.connect(target);
      } else o.connect(target);
      oscs.push(o);
      return o;
    };
    // Vibrato on long notes (delayed, like a real player)
    const vibrato = (depthCents: number, rate: number) => {
      if (!long) return;
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = rate;
      lg.gain.setValueAtTime(0, time);
      lg.gain.linearRampToValueAtTime(depthCents, time + Math.min(0.35, dur * 0.6));
      lfo.connect(lg);
      for (const o of oscs) lg.connect(o.detune);
      lfo.start(time);
      lfo.stop(time + dur + 0.05);
    };

    let attack = 0.008;
    let sustain = 0.75;
    let release = Math.min(0.08, dur * 0.4);
    let level = vol;
    switch (voice) {
      case 'guitar': {
        const a = add('sawtooth', 1, -7, 1);
        const b = add('square', 1, 7, 0.6);
        // little bend into the note
        for (const o of [a, b]) {
          o.detune.setValueAtTime(-60, time);
          o.detune.linearRampToValueAtTime(o === a ? -7 : 7, time + 0.035);
        }
        vibrato(22, 6.2);
        level = vol * 1.1;
        break;
      }
      case 'chip': {
        // Modern "hero lead": warm detuned pulse + saw through a soft filter (no raw 8-bit square any more)
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.Q.value = 2;
        flt.frequency.setValueAtTime(Math.min(9000, freq * 9), time);
        flt.frequency.exponentialRampToValueAtTime(Math.min(5000, Math.max(1400, freq * 4.5)), time + 0.12);
        flt.connect(env);
        add('square', 1, -9, 0.55, flt);
        add('sawtooth', 1, 9, 0.6, flt);
        add('triangle', 2, 0, 0.18, flt);
        add('sine', 1, 0, 0.35, flt);
        vibrato(16, 5.6);
        attack = 0.006;
        sustain = 0.7;
        level = vol * 0.62;
        break;
      }
      case 'brass': {
        // Big-band synth brass (filter swell + slight scoop), for chorus stabs and fanfare-like lines
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.Q.value = 1.2;
        flt.frequency.setValueAtTime(freq * 1.5, time);
        flt.frequency.exponentialRampToValueAtTime(Math.min(6000, freq * 7), time + 0.06);
        flt.frequency.exponentialRampToValueAtTime(Math.min(4000, freq * 4), time + Math.max(0.12, dur));
        flt.connect(env);
        for (const [d, l] of [[-14, 0.7], [0, 0.8], [14, 0.7]] as Array<[number, number]>) {
          const o = add('sawtooth', 1, d, l, flt);
          o.detune.setValueAtTime(d - 40, time);
          o.detune.linearRampToValueAtTime(d, time + 0.05);
        }
        add('sawtooth', 0.5, 0, 0.25, flt);
        vibrato(12, 5.2);
        attack = 0.025;
        sustain = 0.8;
        level = vol * 0.55;
        break;
      }
      case 'pluck': {
        // Bouncy marimba / e-piano pluck for counter-lines and arpeggios
        add('sine', 1, 0, 1);
        add('triangle', 2, 3, 0.25);
        add('sine', 4, 0, 0.12);
        const clickF = ctx.createBiquadFilter();
        clickF.type = 'bandpass';
        clickF.frequency.value = Math.min(8000, freq * 6);
        clickF.connect(env);
        add('sawtooth', 3, 0, 0.08, clickF);
        attack = 0.002;
        sustain = 0;
        release = 0;
        level = vol * 1.0;
        break;
      }
      case 'synth': {
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.Q.value = 6;
        flt.frequency.setValueAtTime(freq * 8, time);
        flt.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 2), time + Math.max(0.1, dur));
        flt.connect(env);
        add('sawtooth', 1, -12, 1, flt);
        add('sawtooth', 1, 12, 1, flt);
        add('square', 0.5, 0, 0.4, flt);
        vibrato(10, 5);
        level = vol * 0.6;
        break;
      }
      case 'organ': {
        add('sine', 1, 0, 1);
        add('sine', 2, 2, 0.6);
        add('sine', 3, -2, 0.35);
        add('sine', 4, 0, 0.2);
        add('square', 1, 0, 0.06);
        attack = 0.012;
        sustain = 0.95;
        level = vol * 0.8;
        break;
      }
      case 'bell': {
        add('sine', 1, 0, 1);
        add('sine', 2.76, 0, 0.35);
        add('sine', 5.4, 0, 0.12);
        attack = 0.002;
        sustain = 0.0;
        release = 0;
        level = vol * 0.9;
        break;
      }
      case 'choir': {
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.value = 750;
        f1.Q.value = 3;
        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.value = 1150;
        f2.Q.value = 4;
        f1.connect(env);
        f2.connect(env);
        for (const tgt of [f1, f2]) {
          add('sawtooth', 1, -10, 1, tgt);
          add('sawtooth', 1, 10, 1, tgt);
        }
        vibrato(16, 4.8);
        attack = Math.min(0.12, dur * 0.4);
        sustain = 0.9;
        level = vol * 1.6;
        break;
      }
    }

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(level, time + attack);
    if (voice === 'bell' || voice === 'pluck') {
      env.gain.exponentialRampToValueAtTime(0.0008, time + (voice === 'pluck' ? Math.min(0.6, Math.max(0.18, dur * 1.2)) : Math.max(0.25, dur * 1.4)));
    } else {
      env.gain.setTargetAtTime(level * sustain, time + attack, 0.08);
      env.gain.setValueAtTime(level * sustain, time + Math.max(attack + 0.01, dur - release));
      env.gain.exponentialRampToValueAtTime(0.0008, time + dur + 0.02);
    }
    const end = time + (voice === 'bell' ? Math.max(0.25, dur * 1.4) : voice === 'pluck' ? Math.min(0.6, Math.max(0.18, dur * 1.2)) : dur) + 0.05;
    for (const o of oscs) {
      o.start(time);
      o.stop(end);
    }
  }

  pad(time: number, freq: number, dur: number, vol: number, kind: PadKind, bus: Bus = 'music'): void {
    const ctx = this.ctx;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(kind === 'doom' ? 480 : kind === 'choir' ? 1300 : kind === 'organ' ? 1800 : 2400, time);
    flt.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + Math.min(0.4, dur * 0.3));
    g.gain.setValueAtTime(vol, time + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    flt.connect(g);
    g.connect(this.out(bus));
    this.sendReverb(g, 0.5);
    const voices: Array<{ r: number; t: OscillatorType; d: number; v: number }> =
      kind === 'doom'
        ? [
            { r: 1, t: 'sawtooth', d: -7, v: 1 },
            { r: 1.5, t: 'triangle', d: 4, v: 0.55 },
            { r: 0.5, t: 'sine', d: 0, v: 0.5 },
          ]
        : kind === 'choir'
          ? [
              { r: 1, t: 'sawtooth', d: -11, v: 0.62 },
              { r: 1.5, t: 'sawtooth', d: 9, v: 0.4 },
              { r: 2, t: 'sawtooth', d: -5, v: 0.34 },
              { r: 3, t: 'triangle', d: 6, v: 0.16 },
            ]
          : kind === 'organ'
            ? [
                { r: 1, t: 'sine', d: 0, v: 1 },
                { r: 1.5, t: 'sine', d: 2, v: 0.6 },
                { r: 2, t: 'sine', d: -2, v: 0.5 },
                { r: 4, t: 'sine', d: 0, v: 0.15 },
              ]
            : [
                { r: 1, t: 'sawtooth', d: -8, v: 0.8 },
                { r: 2, t: 'sawtooth', d: 9, v: 0.45 },
              ];
    for (const v of voices) {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = v.t;
      osc.frequency.setValueAtTime(freq * v.r, time);
      osc.detune.setValueAtTime(v.d, time);
      og.gain.value = v.v;
      osc.connect(og);
      og.connect(flt);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  // =============================================================================================
  // Drums (bus 'music' -> drum bus; 'sfx' -> sfx bus)
  // =============================================================================================

  kick(time: number, vol = 0.24, bus: Bus = 'music'): void {
    const ctx = this.ctx;
    const dest = bus === 'music' ? this.drumBus : this.out('sfx');
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.05);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.14);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol * 1.15, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.18);
    // beater click
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 3800;
    f.Q.value = 1.2;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(vol * 0.35, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.014);
    src.connect(f);
    f.connect(cg);
    cg.connect(dest);
    src.start(time, Math.random(), 0.03);
  }

  snare(time: number, vol = 0.17, bus: Bus = 'music'): void {
    const ctx = this.ctx;
    const dest = bus === 'music' ? this.drumBus : this.out('sfx');
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, time);
    osc.frequency.exponentialRampToValueAtTime(150, time + 0.06);
    g.gain.setValueAtTime(vol * 0.9, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.1);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const pk = ctx.createBiquadFilter();
    pk.type = 'peaking';
    pk.frequency.value = 4200;
    pk.gain.value = 5;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 1.1, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.17);
    src.connect(hp);
    hp.connect(pk);
    pk.connect(ng);
    ng.connect(dest);
    src.start(time, Math.random(), 0.2);
  }

  hat(time: number, kind: 'closed' | 'open' | 'ride' | 'bell' | 'crash' | 'china', vol = 0.05, bus: Bus = 'music'): void {
    const pan = bus === 'music' ? (kind === 'crash' ? -0.35 : kind === 'china' ? 0.45 : kind === 'ride' || kind === 'bell' ? 0.4 : 0.25) : 0;
    const o: ToneOpts & { q?: number } = { bus, pan };
    switch (kind) {
      case 'closed':
        this.noise(time, 0.035, vol, 'highpass', 7000, o);
        break;
      case 'open':
        this.noise(time, 0.24, vol * 0.9, 'highpass', 6200, o);
        break;
      case 'ride':
        this.noise(time, 0.22, vol * 0.55, 'bandpass', 5200, { ...o, q: 2 });
        this.tone(time, 3150, 3100, 0.25, 'sine', vol * 0.18, o);
        break;
      case 'bell':
        this.tone(time, 2480, 2470, 0.35, 'sine', vol * 0.5, o);
        this.tone(time, 3720, 3700, 0.2, 'triangle', vol * 0.2, o);
        this.noise(time, 0.05, vol * 0.5, 'bandpass', 5000, o);
        break;
      case 'crash':
        this.noise(time, 1.1, vol * 1.4, 'highpass', 3600, { ...o, reverb: 0.25 });
        this.noise(time, 0.3, vol * 0.8, 'bandpass', 7500, o);
        break;
      case 'china':
        this.noise(time, 0.7, vol * 1.3, 'bandpass', 3800, { ...o, q: 1.5 });
        this.tone(time, 540, 520, 0.4, 'square', vol * 0.12, { ...o, filter: 4000 });
        break;
    }
  }

  tom(time: number, freq: number, vol = 0.2, dur = 0.22, bus: Bus = 'music', pan = 0): void {
    const o: ToneOpts = { bus, pan };
    this.tone(time, freq * 1.4, freq * 0.62, dur, 'sine', vol, o);
    this.tone(time, freq * 2.1, freq * 1.1, dur * 0.4, 'triangle', vol * 0.35, o);
    this.noise(time, 0.03, vol * 0.3, 'lowpass', freq * 7, o);
  }

  anvil(time: number, vol = 0.05, bus: Bus = 'music'): void {
    const o: ToneOpts = { bus, filter: 3400, pan: bus === 'music' ? -0.3 : 0 };
    this.tone(time, 1240, 1230, 0.17, 'square', vol, o);
    this.tone(time, 1760, 1750, 0.11, 'triangle', vol * 0.7, { ...o, filter: 4200 });
    this.noise(time, 0.035, vol * 0.9, 'bandpass', 5200, o);
  }
}
