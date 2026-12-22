// Audio: pure parts are tested for real; the WebAudio graph is exercised against a fake context.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { GameAudio, chimeFreq, SFX_EVENTS, SILENT_EVENTS } from '../src/audio/audio.js';

// A fake node that accepts any call or property and records frequencies it was given.
function fakeNode(log) {
  const fn = () => {};
  const p = new Proxy(fn, {
    get(_t, k) {
      if (k === 'connect') return (n) => n;
      if (k === 'gain' || k === 'pan' || k === 'frequency' || k === 'Q') return p; // AudioParams
      if (k === 'value' || k === 'state') return k === 'state' ? 'running' : 0;
      if (k === 'getChannelData') return () => new Float32Array(8);
      return (...args) => {
        if (k === 'setValueAtTime' || k === 'exponentialRampToValueAtTime' || k === 'linearRampToValueAtTime') log.push(args[0]);
        return p;
      };
    },
    set() { return true; },
  });
  return p;
}
function installFakeAudio() {
  const log = [];
  const created = { n: 0 };
  class FakeCtx {
    constructor() { created.n++; this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.destination = {}; }
    createGain() { return fakeNode(log); }
    createOscillator() { return fakeNode(log); }
    createBiquadFilter() { return fakeNode(log); }
    createDynamicsCompressor() { return fakeNode(log); }
    createBufferSource() { return fakeNode(log); }
    createStereoPanner() { return fakeNode(log); }
    createBuffer() { return fakeNode(log); }
    resume() { this.state = 'running'; }
    suspend() { this.state = 'suspended'; }
  }
  globalThis.AudioContext = FakeCtx;
  return { created, log };
}

test('audio: nothing is created before the first user gesture', () => {
  const { created } = installFakeAudio();
  const a = new GameAudio();
  a.onEvent({ type: 'key', n: 1 });
  a.update(0.016, null, 'title');
  assert.equal(created.n, 0);
  a.unlock();
  assert.equal(created.n, 1);
  a.unlock();
  assert.equal(created.n, 1, 'unlock is idempotent');
});

test('audio: key chime is pitched per key and rises', () => {
  assert.ok(chimeFreq(1) < chimeFreq(2) && chimeFreq(2) < chimeFreq(3));
  assert.equal(chimeFreq(99), chimeFreq(3));
});

test('audio: every sim event is either a sound or listed as silent on purpose', () => {
  const types = new Set();
  for (const f of readdirSync(new URL('../src/sim/', import.meta.url))) {
    const src = readFileSync(new URL('../src/sim/' + f, import.meta.url), 'utf8');
    for (const m of src.matchAll(/emit\('(\w+)'/g)) types.add(m[1]);
  }
  assert.ok(types.size > 15);
  const known = new Set([...SFX_EVENTS, ...SILENT_EVENTS]);
  assert.deepEqual([...types].filter((t) => !known.has(t)), []);
});

test('audio: every sound event plays without throwing, muted does nothing', () => {
  const { log } = installFakeAudio();
  const a = new GameAudio();
  a.unlock();
  for (const type of SFX_EVENTS) a.onEvent({ type, n: 2, x: 5, y: 5, foot: 1 });
  assert.ok(log.length > 40, 'scheduled many parameters');
  a.setMuted(true);
  const before = log.length;
  a.onEvent({ type: 'caught' });
  assert.equal(log.length, before, 'muted: no new sounds scheduled');
});

test('audio: tension rises near a chasing Warden and falls when safe', () => {
  installFakeAudio();
  const a = new GameAudio();
  a.unlock();
  const sim = { phase: 'play', alex: { x: 3, y: 3 }, warden: { x: 4, y: 3, state: 'CHASE', susp: 1 } };
  for (let i = 0; i < 120; i++) a.update(1 / 60, sim, 'play');
  assert.ok(a.tension > 0.9);
  sim.warden = { x: 30, y: 30, state: 'PATROL', susp: 0 };
  for (let i = 0; i < 300; i++) a.update(1 / 60, sim, 'play');
  assert.ok(a.tension < 0.05);
});

test('audio: survives a browser without WebAudio', () => {
  delete globalThis.AudioContext;
  const a = new GameAudio();
  a.unlock();
  a.onEvent({ type: 'key', n: 1 });
  a.update(0.016, null, 'play');
  assert.equal(a.ready, false);
});
