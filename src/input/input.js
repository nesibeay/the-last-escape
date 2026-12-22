// Merges keyboard and touch into one { mx, my, act, squeak } per frame.
import { Keyboard } from './keyboard.js';
import { TouchControls } from './touch.js';

export class Input {
  constructor(touchRoot) {
    this.keyboard = new Keyboard();
    this.touch = new TouchControls(touchRoot);
    this.state = { mx: 0, my: 0, act: false, squeak: false };
    // allow forcing the touch layer on (desktop testing, Playwright): ?touch
    if (new URLSearchParams(location.search).has('touch') || matchMedia('(pointer: coarse)').matches) this.touch.enable();
  }

  set onCommand(fn) {
    this.keyboard.onCommand = fn;
  }

  read() {
    const s = this.state;
    this.keyboard.read(s);
    this.touch.read(s);
    return s;
  }
}
