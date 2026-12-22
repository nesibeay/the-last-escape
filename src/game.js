// Game controller: owns the Sim, the fixed-step loop, input, HUD, screens, saving.
import { CONFIG } from './config.js';
import { Sim } from './sim/sim.js';
import { parseLevel } from './sim/grid.js';
import { Input } from './input/input.js';
import { Camera } from './render/camera.js';
import { drawDebugWorld } from './render/debug.js';
import { drawMechanicsView } from './render/mechview.js';
import { Hud } from './ui/hud.js';
import { Screens } from './ui/screens.js';
import { LEVELS, getLevel } from './levels/index.js';
import { save } from './save.js';

export class Game {
  constructor(dom) {
    this.canvas = dom.canvas;
    this.ctx = this.canvas.getContext('2d');
    this.input = new Input(dom.touch);
    this.cam = new Camera(CONFIG.camera);
    this.hud = new Hud(dom.hud, { mute: () => this.toggleMute(), pause: () => this.togglePause() });
    this.screens = new Screens(dom.screens, { end: (a) => this.onEndAction(a) });
    this.params = new URLSearchParams(location.search);
    this.debug = this.params.has('debug');
    this.sim = null;
    this.levelId = 1;
    this.attempts = 0;
    this.mode = 'play'; // 'play' | 'end'
    this.paused = false;
    this.acc = 0;
    this.last = performance.now();
    this.moved = 0;
    this.log = [];
    this.parsed = new Map();

    this.input.onCommand = (c) => this.onCommand(c);
    this.input.touch.onTap = () => this.skipCaught();
    dom.canvas.addEventListener('pointerdown', () => this.skipCaught());
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('blur', () => this.sim && this.mode === 'play' && !this.paused && this.togglePause());
    this.hud.setMuted(save.data.muted);
  }

  parsedLevel(id) {
    if (!this.parsed.has(id)) this.parsed.set(id, parseLevel({ ...getLevel(id).def, id }));
    return this.parsed.get(id);
  }

  start() {
    this.startLevel(Number(this.params.get('level')) || 1);
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  startLevel(id, { retry = false } = {}) {
    const meta = getLevel(id);
    this.levelId = id;
    this.meta = meta;
    this.mode = 'play';
    this.screens.clear();
    if (!retry) this.attempts = 0;
    this.attempts++;
    save.addAttempt(id);
    this.level = this.parsedLevel(id);
    this.sim = new Sim(this.level);
    this.moved = 0;
    this.acc = 0;
    this.hud.reset(this.level.keys.length);
    this.hud.show(true);
    this.input.touch.setSqueakVisible(this.level.milo);
    this.resize();
    this.cam.snap(this.sim.alex.x, this.sim.alex.y, this.sim.w, this.sim.h);
  }

  restart() {
    this.startLevel(this.levelId, { retry: true });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.camera.maxDpr);
    this.canvas.width = Math.round(window.innerWidth * dpr);
    this.canvas.height = Math.round(window.innerHeight * dpr);
    this.dpr = dpr;
    if (this.sim) this.cam.resize(this.canvas.width, this.canvas.height, this.sim.w, this.sim.h);
    this.hud.paintButtons();
  }

  /** Tap / Enter while caught skips the wait (after the 0.4 s freeze). */
  skipCaught() {
    const s = this.sim;
    if (this.mode === 'play' && s && s.phase === 'caught' && s.caughtT >= CONFIG.caught.freeze) this.restart();
  }

  onCommand(c) {
    if (c === 'confirm') this.skipCaught();
    if (c === 'restart' && this.mode === 'play') this.restart();
    else if (c === 'pause' && this.mode === 'play') this.togglePause();
    else if (c === 'mute') this.toggleMute();
    else if (c === 'mechanics') this.debug = !this.debug;
  }

  toggleMute() {
    const m = !save.data.muted;
    save.set('muted', m);
    this.hud.setMuted(m);
  }

  togglePause() {
    this.paused = !this.paused;
    this.hud.setPaused(this.paused);
    this.input.keyboard.reset();
  }

  onEndAction(a) {
    if (a === 'retry') this.startLevel(this.levelId, { retry: true });
    else if (a === 'next') this.startLevel(this.levelId + 1);
    else if (a === 'levels') this.startLevel(this.levelId, { retry: true });
  }

  frame(now) {
    const real = Math.min((now - this.last) / 1000, CONFIG.maxFrameTime);
    this.last = now;
    if (this.mode === 'play' && this.sim.phase === 'caught' && this.sim.restartReady) this.restart();
    if (!this.paused && this.mode !== 'end') {
      this.acc += real;
      while (this.acc >= CONFIG.dt) {
        const before = this.sim.phase;
        this.sim.step(this.input.read());
        for (const e of this.sim.events) this.onEvent(e);
        this.acc -= CONFIG.dt;
        if (before !== this.sim.phase && this.sim.phase === 'won') break;
      }
    }
    const a = this.sim.alex;
    this.cam.update(real, a.x, a.y, this.sim.w, this.sim.h, this.sim.tick);
    this.updatePrompts();
    this.updateTouchHud();
    drawDebugWorld(this.ctx, this.sim, this.cam);
    if (this.debug) drawMechanicsView(this.ctx, this.sim, this.cam, this.log);
    requestAnimationFrame((t) => this.frame(t));
  }

  onEvent(e) {
    this.log.push(e);
    if (this.log.length > 200) this.log.shift();
    switch (e.type) {
      case 'key': {
        this.hud.setKeys(e.n);
        const text = this.level.def.flashbacks?.[e.n - 1];
        if (text) {
          this.hud.showFlashback(text, CONFIG.story.flashbackTime * 1000);
          save.addJournal(`${this.levelId}.${e.n}`, { level: this.levelId, n: e.n, text, kind: 'flashback' });
        }
        break;
      }
      case 'chest': {
        const n = e.note;
        if (n) {
          this.hud.showNote(n.title, n.text, CONFIG.story.noteTime * 1000);
          save.addJournal(`${this.levelId}.chest`, { level: this.levelId, kind: 'note', title: n.title, text: n.text });
        }
        this.hud.say('Chest opened: a star and a note!', 2200);
        break;
      }
      case 'secret':
        this.hud.say('A stone grinds aside...', 1800);
        break;
      case 'hideDenied':
        this.hud.say(`Can't hide: ${e.why}`, 1500);
        break;
      case 'snuff':
        save.learn('snuff');
        break;
      case 'hide':
        save.learn('hide');
        break;
      case 'squeak':
        save.learn('squeak');
        break;
      case 'caught':
        this.cam.shake(0.12, 0.5);
        this.hud.say('Back in your cell, Twenty-Seven.', 1200);
        break;
      case 'exitLocked':
        this.hud.say(`Need ${e.need} keys (${e.keys}/${e.need})`);
        break;
      case 'exitUnlocked':
        this.hud.say('The exit is open!', 2400);
        break;
      case 'win':
        this.onWin(e);
        break;
      default:
    }
  }

  onWin(e) {
    const r = save.finish(this.levelId, e);
    const next = getLevel(this.levelId + 1);
    this.mode = 'end';
    this.hud.setPrompt(null);
    this.screens.showEnd({
      id: this.levelId,
      name: this.meta.name,
      time: e.time,
      best: r.prev.best,
      newBest: r.newBest,
      stars: e.stars,
      chest: e.chest,
      ghost: e.ghost,
      closeCalls: e.closeCalls,
      attempts: this.attempts,
      teaser: this.level.def.teaser,
      hasNext: !!(next && next.playable),
    });
  }

  updateTouchHud() {
    const s = this.sim;
    this.input.touch.setActHold(s.act.hold / CONFIG.torch.snuffHold);
    this.input.touch.setSqueakCooldown(s.milo.cd / CONFIG.milo.cooldown);
  }

  updatePrompts() {
    const a = this.sim.alex;
    if (a.moving) this.moved += CONFIG.alex.speed / 60;
    if (!save.learned('move') && this.moved > 1.5) save.learn('move');
    if (this.mode !== 'play') return;
    if (!save.learned('move')) {
      this.hud.setPrompt(this.input.touch.enabled ? 'Drag on the left to move' : 'Move with WASD or the arrow keys', 'move');
    } else if (this.sim.phase === 'caught') {
      this.hud.setPrompt(null);
    } else {
      const k = this.sim.act.nearKind;
      const touch = this.input.touch.enabled;
      const act = touch ? 'ACT' : 'Space';
      if (k === 'leave') this.hud.setPrompt(`${act} to leave`, 'leave');
      else if (k === 'torch' && !save.learned('snuff')) this.hud.setPrompt(`Hold ${act} to snuff the torch`, 'torch');
      else if (k === 'hide' && !save.learned('hide')) this.hud.setPrompt(`${act} to hide`, 'hide');
      else if (k === 'chest') this.hud.setPrompt(`${act} to open`, 'chest');
      else if (this.level.milo && !save.learned('squeak') && this.sim.t > 4) this.hud.setPrompt(touch ? 'Tap SQUEAK to lure the Warden' : 'Press Q to squeak: Milo lures the Warden', 'squeak');
      else if (this.sim.obj.keys === 0 && this.sim.t < 40) this.hud.setPrompt('Find the 3 keys', 'keys');
      else this.hud.setPrompt(null);
    }
  }
}
