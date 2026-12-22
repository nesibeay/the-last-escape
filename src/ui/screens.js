// Full-screen panels (DOM): end card now; title, level select and journal are added with the level-select commit.
import { drawStar, paintIcon } from '../render/icons.js';
import { PALETTE } from '../render/palette.js';

const fmt = (s) => {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`;
};
export { fmt as formatTime };

export class Screens {
  constructor(root, handlers) {
    this.root = root;
    this.h = handlers;
    this.current = null;
  }

  clear() {
    this.root.innerHTML = '';
    this.root.classList.remove('on');
    this.current = null;
  }

  _open(name, html) {
    this.root.innerHTML = html;
    this.root.classList.add('on');
    this.current = name;
    return this.root.firstElementChild;
  }

  /** End-of-level card (M6 / M20): stars, time, what was missed, cliffhanger teaser. */
  showEnd(info) {
    const missed = [];
    if (!info.chest) missed.push('1 chest left');
    if (!info.ghost) missed.push('Reach the exit without being chased for the ghost star');
    const stars = [
      ['Escaped', true],
      ['Found the chest', info.chest],
      ['Ghost: never chased', info.ghost],
    ];
    const el = this._open(
      'end',
      `<section class="card end">
        <p class="eyebrow">Level ${info.id} \u00b7 ${info.name}</p>
        <h1>Escaped!</h1>
        <div class="stars">${stars.map(([label, on], i) => `<div class="star ${on ? 'on' : 'off'}" style="--i:${i}"><canvas width="96" height="96"></canvas><span>${label}</span></div>`).join('')}</div>
        <dl class="stats">
          <div><dt>Time</dt><dd>${fmt(info.time)}${info.newBest ? ' <em>new best!</em>' : ''}</dd></div>
          <div><dt>Best</dt><dd>${fmt(info.best)}</dd></div>
          <div><dt>Close calls</dt><dd>${info.closeCalls}</dd></div>
          <div><dt>Attempts</dt><dd>${info.attempts}</dd></div>
        </dl>
        ${missed.length ? `<p class="missed">${missed.join(' \u00b7 ')}</p>` : '<p class="missed perfect">Perfect run!</p>'}
        ${info.teaser ? `<div class="teaser"><b>${info.teaser.title}</b><span>${info.teaser.text}</span></div>` : ''}
        <div class="row">
          <button class="btn" data-a="retry" type="button">Try again</button>
          <button class="btn ghost" data-a="levels" type="button">Levels</button>
          ${info.hasNext ? '<button class="btn primary" data-a="next" type="button">Next level</button>' : ''}
        </div>
      </section>`
    );
    el.querySelectorAll('.star').forEach((s, i) => {
      const c = s.querySelector('canvas');
      const ctx = c.getContext('2d');
      drawStar(ctx, 48, 50, 38, stars[i][1] ? PALETTE.gold : PALETTE.stoneDark);
    });
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a) this.h.end(a);
    });
  }
}
