// Keyboard: WASD/arrows to move (4 directions, newest key wins), Space/E = ACT, Q = SQUEAK.
// M mechanics view, R restart, P pause, Enter skips the caught screen.

const MOVE = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const ACT = new Set(['Space', 'KeyE']);
const SQUEAK = new Set(['KeyQ']);
const COMMANDS = { KeyM: 'mechanics', KeyR: 'restart', KeyP: 'pause', Enter: 'confirm', Escape: 'back', KeyN: 'mute' };

export class Keyboard {
  constructor(target = window) {
    this.stack = []; // pressed movement keys, oldest first
    this.act = false;
    this.squeak = false;
    this.onCommand = null;
    target.addEventListener('keydown', (e) => this._down(e));
    target.addEventListener('keyup', (e) => this._up(e));
    target.addEventListener('blur', () => this.reset());
  }

  reset() {
    this.stack.length = 0;
    this.act = false;
    this.squeak = false;
  }

  _down(e) {
    const code = e.code;
    if (MOVE[code]) {
      e.preventDefault();
      if (!this.stack.includes(code)) this.stack.push(code);
    } else if (ACT.has(code)) {
      e.preventDefault();
      this.act = true;
    } else if (SQUEAK.has(code)) {
      this.squeak = true;
    } else if (COMMANDS[code] && !e.repeat) {
      if (this.onCommand) this.onCommand(COMMANDS[code]);
    }
  }

  _up(e) {
    const code = e.code;
    if (MOVE[code]) {
      const i = this.stack.indexOf(code);
      if (i >= 0) this.stack.splice(i, 1);
    } else if (ACT.has(code)) this.act = false;
    else if (SQUEAK.has(code)) this.squeak = false;
  }

  /** Writes movement/act/squeak into `out`. Only the newest pressed direction counts. */
  read(out) {
    out.mx = 0;
    out.my = 0;
    const k = this.stack.length ? MOVE[this.stack[this.stack.length - 1]] : null;
    if (k === 'up') out.my = -1;
    else if (k === 'down') out.my = 1;
    else if (k === 'left') out.mx = -1;
    else if (k === 'right') out.mx = 1;
    out.act = this.act;
    out.squeak = this.squeak;
    return out;
  }
}
