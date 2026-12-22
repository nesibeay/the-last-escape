// HUD (DOM): key counter, mute + pause buttons, flashback line, banners and contextual prompts.
import { drawKey, drawSpeaker, drawPause, paintIcon } from '../render/icons.js';
import { PALETTE } from '../render/palette.js';

export class Hud {
  constructor(root, handlers) {
    this.root = root;
    this.handlers = handlers;
    root.innerHTML = `
      <div class="hud-top">
        <div class="keys" aria-label="Keys"><canvas class="ki"></canvas><canvas class="ki"></canvas><canvas class="ki"></canvas><b class="kc">0/3</b></div>
        <div class="hud-btns">
          <button class="ibtn mute" type="button" aria-label="Mute"><canvas></canvas></button>
          <button class="ibtn pause" type="button" aria-label="Pause"><canvas></canvas></button>
        </div>
      </div>
      <div class="flash" role="status"></div>
      <div class="banner" role="status"></div>
      <div class="prompt" role="status"></div>
      <div class="note" role="status"><b></b><span></span></div>
      <div class="pausecard" hidden><h2>Paused</h2><p>Press P or tap Resume</p><div class="row"><button class="btn primary" data-a="resume" type="button">Resume</button><button class="btn" data-a="restart" type="button">Restart</button><button class="btn ghost" data-a="levels" type="button">Levels</button></div></div>`;
    this.keyIcons = [...root.querySelectorAll('.ki')];
    this.count = root.querySelector('.kc');
    this.flash = root.querySelector('.flash');
    this.banner = root.querySelector('.banner');
    this.prompt = root.querySelector('.prompt');
    this.note = root.querySelector('.note');
    this.pauseCard = root.querySelector('.pausecard');
    this.muteBtn = root.querySelector('.mute');
    this.pauseBtn = root.querySelector('.pause');
    this.muteBtn.addEventListener('click', () => handlers.mute());
    this.pauseBtn.addEventListener('click', () => handlers.pause());
    this.pauseCard.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a) handlers.action(a);
    });
    this.timers = {};
    this.total = 3;
    this.keys = 0;
    this.muted = false;
    this.paused = false;
    this.promptId = null;
    this.paintButtons();
  }

  paintButtons() {
    paintIcon(this.muteBtn.querySelector('canvas'), drawSpeaker, this.muted);
    paintIcon(this.pauseBtn.querySelector('canvas'), drawPause, this.paused);
  }

  show(on) {
    this.root.style.display = on ? '' : 'none';
  }

  reset(total) {
    this.total = total;
    this.setKeys(0, false);
    this.say('');
    this.flash.classList.remove('on');
    this.note.classList.remove('on');
    this.setPrompt(null);
    this.root.querySelector('.keys').style.display = '';
  }

  setKeys(n, pop = true) {
    this.keys = n;
    this.keyIcons.forEach((c, i) => {
      c.style.display = i < this.total ? '' : 'none';
      paintIcon(c, drawKey, ...(i < n ? [] : [PALETTE.stoneDark]));
      c.classList.toggle('empty', i >= n);
      if (pop && i === n - 1) {
        c.classList.remove('pop');
        void c.offsetWidth;
        c.classList.add('pop');
      }
    });
    this.count.textContent = `${n}/${this.total}`;
  }

  /** Flashback line: 2.5 s, non-blocking. */
  showFlashback(text, ms) {
    this.flash.textContent = text;
    this.flash.classList.add('on');
    clearTimeout(this.timers.flash);
    this.timers.flash = setTimeout(() => this.flash.classList.remove('on'), ms);
  }

  /** Story note card (optional chest). */
  showNote(title, text, ms) {
    this.note.querySelector('b').textContent = title;
    this.note.querySelector('span').textContent = text;
    this.note.classList.add('on');
    clearTimeout(this.timers.note);
    this.timers.note = setTimeout(() => this.note.classList.remove('on'), ms);
  }

  say(text, ms = 1600) {
    this.banner.textContent = text;
    this.banner.classList.toggle('on', !!text);
    clearTimeout(this.timers.banner);
    if (text) this.timers.banner = setTimeout(() => this.banner.classList.remove('on'), ms);
  }

  setPrompt(text, id = null) {
    if (this.promptId === id && this.prompt.classList.contains('on') === !!text) return;
    this.promptId = id;
    this.prompt.textContent = text || '';
    this.prompt.classList.toggle('on', !!text);
  }

  setMuted(m) {
    this.muted = m;
    this.paintButtons();
  }

  setPaused(p) {
    this.paused = p;
    this.pauseCard.hidden = !p;
    this.paintButtons();
  }
}
