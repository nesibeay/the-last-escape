// Touch controls: dynamic joystick on the left, big ACT and SQUEAK buttons on the right.
// Pointer Events, multi-touch safe, `touch-action: none`, safe-area aware (see css/game.css).

const DEAD = 14; // px before the stick registers
const MAX = 56; // px radius of the stick travel

export class TouchControls {
  constructor(root) {
    this.root = root;
    this.mx = 0;
    this.my = 0;
    this.act = false;
    this.squeak = false;
    this.enabled = false;
    this.stickId = null;
    this.ox = 0;
    this.oy = 0;
    this.axis = null; // current dominant axis (hysteresis)
    this.onTap = null; // called for a tap that is not on a button (skip caught screen etc.)

    root.innerHTML = `
      <div class="stick" aria-hidden="true"><div class="ring"></div><div class="knob"></div></div>
      <button class="tbtn squeak" type="button" aria-label="Squeak" hidden><span>SQUEAK</span><i class="cd"></i></button>
      <button class="tbtn act" type="button" aria-label="Act"><span>ACT</span><i class="hold"></i></button>`;
    this.stick = root.querySelector('.stick');
    this.knob = root.querySelector('.knob');
    this.actBtn = root.querySelector('.act');
    this.squeakBtn = root.querySelector('.squeak');

    const zone = root; // the whole overlay listens; buttons stop propagation
    zone.addEventListener('pointerdown', (e) => this._down(e));
    zone.addEventListener('pointermove', (e) => this._move(e));
    zone.addEventListener('pointerup', (e) => this._up(e));
    zone.addEventListener('pointercancel', (e) => this._up(e));
    this._bindButton(this.actBtn, 'act');
    this._bindButton(this.squeakBtn, 'squeak');
    for (const type of ['contextmenu', 'gesturestart', 'dblclick']) root.addEventListener(type, (e) => e.preventDefault());
  }

  _bindButton(btn, key) {
    const set = (v) => {
      this[key] = v;
      btn.classList.toggle('down', v);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      btn.setPointerCapture?.(e.pointerId);
      this.enable();
      set(true);
    });
    const release = (e) => {
      e.stopPropagation();
      set(false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', () => set(false));
  }

  enable() {
    if (this.enabled) return;
    this.enabled = true;
    this.root.classList.add('on');
  }

  setSqueakVisible(v) {
    this.squeakBtn.hidden = !v;
  }

  setSqueakCooldown(frac) {
    this.squeakBtn.style.setProperty('--cd', String(Math.max(0, Math.min(1, frac))));
    this.squeakBtn.classList.toggle('cooling', frac > 0);
  }

  setActHold(frac) {
    this.actBtn.style.setProperty('--hold', String(Math.max(0, Math.min(1, frac))));
  }

  _down(e) {
    if (e.pointerType === 'mouse') return; // desktop uses the keyboard
    this.enable();
    if (e.target.closest('.tbtn')) return;
    if (this.stickId === null && e.clientX < window.innerWidth * 0.62) {
      this.stickId = e.pointerId;
      this.ox = e.clientX;
      this.oy = e.clientY;
      this.axis = null;
      this.root.setPointerCapture?.(e.pointerId);
      this.stick.style.left = this.ox + 'px';
      this.stick.style.top = this.oy + 'px';
      this.stick.classList.add('active');
      this._setKnob(0, 0);
    }
    if (this.onTap) this.onTap();
  }

  _move(e) {
    if (e.pointerId !== this.stickId) return;
    let dx = e.clientX - this.ox;
    let dy = e.clientY - this.oy;
    const len = Math.hypot(dx, dy);
    if (len > MAX) {
      // the stick origin follows the finger, so reversing direction is always quick
      this.ox += (dx / len) * (len - MAX);
      this.oy += (dy / len) * (len - MAX);
      dx = e.clientX - this.ox;
      dy = e.clientY - this.oy;
      this.stick.style.left = this.ox + 'px';
      this.stick.style.top = this.oy + 'px';
    }
    this._setKnob(dx, dy);
    if (Math.hypot(dx, dy) < DEAD) {
      this.mx = 0;
      this.my = 0;
      this.axis = null;
      return;
    }
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    // hysteresis: keep the current axis unless the other one clearly dominates
    if (this.axis === 'x' && ay > ax * 1.35) this.axis = 'y';
    else if (this.axis === 'y' && ax > ay * 1.35) this.axis = 'x';
    else if (!this.axis) this.axis = ax >= ay ? 'x' : 'y';
    this.mx = this.axis === 'x' ? Math.sign(dx) : 0;
    this.my = this.axis === 'y' ? Math.sign(dy) : 0;
  }

  _up(e) {
    if (e.pointerId !== this.stickId) return;
    this.stickId = null;
    this.mx = 0;
    this.my = 0;
    this.axis = null;
    this.stick.classList.remove('active');
  }

  _setKnob(dx, dy) {
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  read(out) {
    if (this.mx !== 0 || this.my !== 0) {
      out.mx = this.mx;
      out.my = this.my;
    }
    if (this.act) out.act = true;
    if (this.squeak) out.squeak = true;
    return out;
  }
}
