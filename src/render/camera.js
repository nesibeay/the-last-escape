// Camera: follows Alex, keeps ~viewTiles tiles across the short screen side, clamps to the level.
export class Camera {
  constructor(cfg) {
    this.cfg = cfg;
    this.x = 0; // centre, in tiles
    this.y = 0;
    this.scale = 48; // pixels per tile (device pixels)
    this.vw = 640; // viewport in device pixels
    this.vh = 480;
    this.shakeT = 0;
    this.shakeAmp = 0;
    this.ox = 0; // shake offset in px
    this.oy = 0;
  }

  resize(vw, vh, levelW, levelH) {
    this.vw = vw;
    this.vh = vh;
    this.scale = Math.min(vw, vh) / this.cfg.viewTiles;
    // Never show more than the whole level: scale up for tiny levels.
    const fit = Math.min(vw / levelW, vh / levelH);
    if (fit > this.scale) this.scale = fit;
    this.scale = Math.round(this.scale);
  }

  snap(tx, ty, levelW, levelH) {
    this.x = tx;
    this.y = ty;
    this._clamp(levelW, levelH);
  }

  shake(amp, time) {
    this.shakeAmp = amp;
    this.shakeT = time;
    this.shakeTotal = time;
  }

  update(dt, tx, ty, levelW, levelH, tick) {
    const k = 1 - Math.exp(-this.cfg.follow * dt);
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
    this._clamp(levelW, levelH);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = (this.shakeT / this.shakeTotal) * this.shakeAmp * this.scale;
      this.ox = Math.sin(tick * 2.7) * a;
      this.oy = Math.cos(tick * 3.1) * a;
    } else {
      this.ox = 0;
      this.oy = 0;
    }
  }

  _clamp(levelW, levelH) {
    const halfW = this.vw / this.scale / 2;
    const halfH = this.vh / this.scale / 2;
    this.x = levelW <= halfW * 2 ? levelW / 2 : Math.min(Math.max(this.x, halfW), levelW - halfW);
    this.y = levelH <= halfH * 2 ? levelH / 2 : Math.min(Math.max(this.y, halfH), levelH - halfH);
  }

  /** Top-left of the world in screen pixels. */
  get left() {
    return Math.round(this.vw / 2 - this.x * this.scale + this.ox);
  }
  get top() {
    return Math.round(this.vh / 2 - this.y * this.scale + this.oy);
  }
}
