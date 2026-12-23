// Synthesized audio (WebAudio only, no files). Starts on the first user gesture (unlock()).
// Layers: a low drone + slow pad (always), a tension layer + heartbeat (follow the Warden), and one-shot SFX
// mapped from sim events. Everything is a pure function of the events and the sim state, so it is easy to test.
import { CONFIG } from '../config.js';

const A = CONFIG.audio;

/** Pitch of the chime for key number n (1-based): a rising C-E-G so the third key feels like a resolution. */
export const chimeFreq = (n) => A.chimeNotes[Math.min(Math.max(n, 1), A.chimeNotes.length) - 1];

/** Every sim event type: either it makes a sound, or it is listed as silent on purpose. */
export const SFX_EVENTS = [
  'step', 'bump', 'key', 'exitUnlocked', 'exitLocked', 'win', 'snuffStart', 'snuff', 'relightStart', 'relight',
  'squeak', 'hide', 'unhide', 'hideDenied', 'chest', 'secret', 'chase', 'seen', 'caught', 'closeCall', 'search', 'checkSpot', 'miloHint',
];
export const SILENT_EVENTS = ['state', 'investigate', 'patrolResume', 'unseen', 'lostSight', 'restartReady'];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.tension = 0; // smoothed 0..1
    this.heartT = 0;
    this.listener = { x: 0, y: 0 };
    this.mode = 'title';
    this.ready = false;
  }

  /** Call from a user gesture. Safe to call many times; never throws. */
  unlock() {
    try {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._build();
      this.ready = true;
      this._applyMute(true);
    } catch (err) {
      this.error = err;
      this.ctx = null;
      this.ready = false;
    }
  }

  setMuted(m) {
    this.muted = !!m;
    this._applyMute(false);
  }

  setMode(mode) {
    this.mode = mode;
  }

  /** Pause/background: stop the clock so nothing plays. */
  suspend() {
    try { this.ctx?.suspend(); } catch { /* ignore */ }
  }

  resume() {
    try { if (this.ctx && !this.muted) this.ctx.resume(); } catch { /* ignore */ }
  }

  _applyMute(instant) {
    if (!this.ctx) return;
    const g = this.master.gain;
    const v = this.muted ? 0 : A.master;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    if (instant) g.setValueAtTime(v, t);
    else g.linearRampToValueAtTime(v, t + 0.08);
  }

  _build() {
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : A.master;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(c.destination);
    this.sfx = c.createGain();
    this.sfx.gain.value = A.sfx;
    this.sfx.connect(this.master);
    this.music = c.createGain();
    this.music.gain.value = A.music;
    this.music.connect(this.master);

    // one second of white noise, reused by every noisy sound
    const len = c.sampleRate;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    let seed = 1234567; // tiny LCG: audio noise needs no Math.random
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      d[i] = (seed / 4294967296) * 2 - 1;
    }

    // drone: two detuned sines + a breathing filtered noise bed
    this.droneGain = c.createGain();
    this.droneGain.gain.value = 0.0;
    this.droneGain.connect(this.music);
    for (const det of [0, 0.7]) {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = A.droneHz + det;
      o.connect(this.droneGain);
      o.start();
    }
    const nz = c.createBufferSource();
    nz.buffer = this.noiseBuf;
    nz.loop = true;
    const nf = c.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 220;
    const ng = c.createGain();
    ng.gain.value = 0.05;
    nz.connect(nf);
    nf.connect(ng);
    ng.connect(this.droneGain);
    nz.start();

    // pad: a slow A-minor chord, gain breathes with an LFO
    this.padGain = c.createGain();
    this.padGain.gain.value = 0;
    this.padGain.connect(this.music);
    const padF = c.createBiquadFilter();
    padF.type = 'lowpass';
    padF.frequency.value = 520;
    padF.connect(this.padGain);
    A.padHz.forEach((f, i) => {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f * (i === 1 ? 1.004 : 1);
      const g = c.createGain();
      g.gain.value = 0.35;
      o.connect(g);
      g.connect(padF);
      o.start();
    });
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoG = c.createGain();
    lfoG.gain.value = 0.02;
    lfo.connect(lfoG);
    lfoG.connect(this.padGain.gain);
    lfo.start();

    // tension layer: a tritone of saws behind a low-pass that opens as the Warden closes in
    this.tensGain = c.createGain();
    this.tensGain.gain.value = 0;
    this.tensFilter = c.createBiquadFilter();
    this.tensFilter.type = 'lowpass';
    this.tensFilter.frequency.value = 200;
    this.tensFilter.connect(this.tensGain);
    this.tensGain.connect(this.music);
    for (const f of A.tensionHz) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(this.tensFilter);
      o.start();
    }
  }

  // ---- building blocks -----------------------------------------------------------------------------
  _out(vol, pan = 0, bus = this.sfx) {
    const c = this.ctx;
    const g = c.createGain();
    g.gain.value = vol;
    let tail = g;
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p);
      tail = p;
    }
    tail.connect(bus);
    return g;
  }

  /** Tone with an exponential-ish decay. opts: type, slide (end freq), attack, delay, pan. */
  _tone(freq, dur, vol, o = {}) {
    if (!this.ready) return;
    const c = this.ctx;
    const t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t0 + dur);
    const out = this._out(0.0001, o.pan || 0);
    const att = o.attack ?? 0.008;
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(vol, t0 + att);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(out);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** Filtered noise burst. opts: type (filter), f (start), f2 (end), q, attack, delay, pan. */
  _noise(dur, vol, o = {}) {
    if (!this.ready) return;
    const c = this.ctx;
    const t0 = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.Q.value = o.q ?? 0.8;
    f.frequency.setValueAtTime(o.f ?? 800, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
    const out = this._out(0.0001, o.pan || 0);
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(vol, t0 + (o.attack ?? 0.005));
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(out);
    src.start(t0, 0);
    src.stop(t0 + dur + 0.05);
  }

  _vol(e) {
    if (e.x === undefined) return { v: 1, pan: 0 };
    const d = Math.hypot(e.x - this.listener.x, e.y - this.listener.y);
    return { v: clamp(1 - d / A.hearRange, 0.12, 1), pan: (e.x - this.listener.x) / 8 };
  }

  // ---- events -> sounds --------------------------------------------------------------------------------
  onEvent(e) {
    if (!this.ready || this.muted) return;
    const { v, pan } = this._vol(e);
    switch (e.type) {
      case 'step':
        this._noise(0.07, 0.07, { f: e.foot ? 360 : 300, f2: 120, q: 0.6, pan });
        this._tone(e.foot ? 70 : 62, 0.06, 0.05, { slide: 48 });
        break;
      case 'bump':
        this._tone(95, 0.12, 0.16, { slide: 55 });
        this._noise(0.08, 0.06, { f: 500, f2: 150 });
        break;
      case 'key': {
        const f = chimeFreq(e.n);
        this._tone(f, 1.1, 0.22, { type: 'sine', attack: 0.004 });
        this._tone(f * 2, 0.9, 0.09, { type: 'sine', delay: 0.01 });
        this._tone(f * 3.01, 0.5, 0.04, { type: 'triangle', delay: 0.02 });
        this._tone(f * 1.5, 0.6, 0.08, { delay: 0.12 });
        this._tone(f * 2, 0.7, 0.07, { delay: 0.22 });
        break;
      }
      case 'exitLocked':
        this._tone(120, 0.16, 0.16, { type: 'square', slide: 90 });
        this._tone(100, 0.2, 0.12, { type: 'square', slide: 70, delay: 0.1 });
        break;
      case 'exitUnlocked':
        this._noise(1.1, 0.16, { f: 180, f2: 700, q: 2, attack: 0.1 });
        this._tone(55, 1.1, 0.2, { type: 'sawtooth', slide: 80, attack: 0.15 });
        this._tone(chimeFreq(3), 1.2, 0.16, { delay: 0.7 });
        this._tone(chimeFreq(3) * 1.5, 1.2, 0.12, { delay: 0.85 });
        break;
      case 'win':
        [0, 1, 2, 3].forEach((i) => this._tone(chimeFreq(1) * [1, 1.25, 1.5, 2][i], 1.2, 0.18, { delay: i * 0.14 }));
        break;
      case 'snuffStart':
        this._noise(0.5, 0.05, { type: 'bandpass', f: 1400, f2: 900, q: 1.5, attack: 0.15, pan });
        break;
      case 'snuff':
        this._noise(0.45, 0.22 * v, { type: 'highpass', f: 3000, f2: 600, q: 0.7, pan });
        this._tone(90, 0.25, 0.12 * v, { slide: 40, pan });
        break;
      case 'relightStart':
        this._noise(0.35, 0.05 * v, { type: 'bandpass', f: 600, q: 1.2, pan });
        break;
      case 'relight':
        this._noise(0.5, 0.2 * v, { type: 'bandpass', f: 400, f2: 2400, q: 1.2, attack: 0.03, pan });
        this._tone(220, 0.35, 0.07 * v, { type: 'triangle', slide: 440, pan });
        break;
      case 'miloHint':
        this._tone(2100, 0.07, 0.11, { type: 'triangle', slide: 2500, pan });
        this._tone(2300, 0.07, 0.09, { type: 'triangle', slide: 2700, delay: 0.14, pan });
        break;
      case 'squeak':
        this._tone(1700, 0.09, 0.2, { type: 'triangle', slide: 2600 });
        this._tone(2700, 0.11, 0.17, { type: 'triangle', slide: 1900, delay: 0.1 });
        break;
      case 'hide':
        this._noise(0.25, 0.14, { f: 700, f2: 250, q: 0.5 });
        this._tone(80, 0.12, 0.1, { slide: 50 });
        break;
      case 'unhide':
        this._noise(0.2, 0.1, { f: 300, f2: 800, q: 0.5 });
        break;
      case 'hideDenied':
        this._tone(140, 0.14, 0.14, { type: 'square', slide: 100 });
        break;
      case 'chest':
        this._tone(180, 0.5, 0.12, { type: 'sawtooth', slide: 260, attack: 0.1 });
        this._tone(chimeFreq(2), 0.9, 0.18, { delay: 0.35 });
        this._tone(chimeFreq(2) * 2, 0.9, 0.1, { delay: 0.4 });
        break;
      case 'secret':
        this._noise(0.9, 0.2 * v, { f: 160, f2: 420, q: 1.5, attack: 0.1, pan });
        this._tone(50, 0.9, 0.2 * v, { type: 'sawtooth', slide: 65, attack: 0.1, pan });
        break;
      case 'seen':
        this._tone(330, 0.16, 0.1, { type: 'triangle', slide: 400 });
        break;
      case 'chase':
        this._tone(220, 0.5, 0.2, { type: 'sawtooth', slide: 170 });
        this._tone(233, 0.5, 0.2, { type: 'sawtooth', slide: 176 });
        this._tone(660, 0.18, 0.1, { type: 'square', slide: 520 });
        this._noise(0.25, 0.1, { type: 'highpass', f: 2000, f2: 800 });
        break;
      case 'caught':
        this._tone(110, 0.7, 0.32, { type: 'sawtooth', slide: 40 });
        this._tone(116, 0.7, 0.3, { type: 'sawtooth', slide: 38 });
        this._noise(0.5, 0.22, { f: 900, f2: 120, q: 0.5 });
        break;
      case 'closeCall':
        this._noise(0.7, 0.08, { type: 'bandpass', f: 500, f2: 250, q: 0.6, attack: 0.15 });
        this._tone(392, 0.7, 0.07, { type: 'sine', slide: 330, attack: 0.2 });
        break;
      case 'search':
        this._tone(262, 0.3, 0.09, { type: 'triangle', slide: 233 });
        this._tone(247, 0.4, 0.09, { type: 'triangle', slide: 208, delay: 0.25 });
        break;
      case 'checkSpot':
        this._noise(0.08, 0.2 * v, { f: 600, f2: 200, pan });
        this._tone(110, 0.1, 0.2 * v, { slide: 70, pan });
        this._noise(0.08, 0.2 * v, { f: 600, f2: 200, delay: 0.16, pan });
        break;
      default:
    }
  }

  /** Per-frame update. `sim` may be null (menus). Smooths tension, drives drone/pad/music and the heartbeat. */
  update(dt, sim, mode) {
    if (!this.ready) return;
    this.mode = mode;
    const c = this.ctx;
    // a paused game keeps the context suspended; any other mode (and a visible tab) means it should be running
    if (mode !== 'pause' && c.state === 'suspended' && !globalThis.document?.hidden) this.resume();
    const playing = mode === 'play' && sim && sim.phase === 'play';
    let target = 0;
    if (playing) {
      this.listener.x = sim.alex.x;
      this.listener.y = sim.alex.y;
      const W = sim.warden;
      const dist = Math.hypot(W.x - sim.alex.x, W.y - sim.alex.y);
      const prox = clamp(1 - dist / A.heartRange, 0, 1) * 0.6;
      const chase = W.state === 'CHASE' ? 1 : 0;
      const search = W.state === 'SEARCH' || W.state === 'INVESTIGATE' ? 0.35 : 0;
      target = Math.max(W.susp, chase, prox, search);
    } else if (sim && sim.phase === 'caught') target = 0.2;
    const k = target > this.tension ? A.tensionRise : A.tensionFall;
    this.tension += clamp(target - this.tension, -k * dt, k * dt);
    const T = this.tension;
    const now = c.currentTime;
    const menu = mode !== 'play';
    this.droneGain.gain.setTargetAtTime(menu ? 0.07 : 0.1 + T * 0.04, now, 0.4);
    this.padGain.gain.setTargetAtTime(menu ? 0.05 : 0.06, now, 0.6);
    this.tensGain.gain.setTargetAtTime(T * T * 0.1, now, 0.15);
    this.tensFilter.frequency.setTargetAtTime(160 + T * 900, now, 0.2);
    // heartbeat: a double thump whose rate follows tension (only while playing and not muted)
    if (playing && !this.muted && T > 0.12) {
      const bpm = A.heartBpmMin + (A.heartBpmMax - A.heartBpmMin) * T;
      this.heartT -= dt;
      if (this.heartT <= 0) {
        this.heartT += 60 / bpm;
        const vol = 0.1 + T * 0.22;
        this._tone(62, 0.14, vol, { slide: 42 });
        this._tone(58, 0.16, vol * 0.8, { slide: 40, delay: 0.17 });
      }
    } else this.heartT = 0;
  }
}
