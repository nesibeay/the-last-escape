// Full-screen panels (DOM): title, level select (20 nodes), journal, end card.
import { drawStar, drawKey, drawLock, paintIcon } from '../render/icons.js';
import { drawPoster } from '../render/poster.js';
import { PALETTE } from '../render/palette.js';
import { ACTS, LEVELS } from '../levels/index.js';
import { save } from '../save.js';
import { SEALED, openFiles, nextFileAt } from '../levels/sealed.js';
import { CONFIG } from '../config.js';

const fmt = (s) => {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`;
};
export { fmt as formatTime };

const ROMAN = ['I', 'II', 'III', 'IV'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class Screens {
  constructor(root, handlers) {
    this.root = root;
    this.h = handlers;
    this.current = null;
    root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]');
      if (!el) return;
      this.h.action(el.dataset.a, el.dataset);
    });
  }

  clear() {
    this.root.innerHTML = '';
    this.root.className = '';
    this.current = null;
  }

  _open(name, html, cls = '') {
    this.root.innerHTML = html;
    this.root.className = `on ${cls}`;
    this.current = name;
    return this.root.firstElementChild;
  }

  paintCanvases(sel, fn) {
    this.root.querySelectorAll(sel).forEach((c) => fn(c));
  }

  // ---- title ------------------------------------------------------------------------------------
  showTitle({ muted, hasQr }) {
    this._open(
      'title',
      `<section class="title">
        <canvas class="poster" aria-hidden="true"></canvas>
        <div class="title-ui">
          <p class="eyebrow">A stealth escape</p>
          <h1>The Last <br>Escape</h1>
          <p class="tag">Light is the guard\u2019s eyes.</p>
          <div class="col">
            <button class="btn primary big" data-a="play" type="button">Play</button>
            <div class="row">
              <button class="btn" data-a="levels" type="button">Levels</button>
              <button class="btn" data-a="journal" type="button">Journal</button>
              <button class="btn ghost" data-a="mute" type="button" aria-label="Sound">${muted ? 'Sound off' : 'Sound on'}</button>
            </div>
          </div>
          <p class="fine">WASD / arrows \u00b7 Space = ACT \u00b7 Q = squeak \u00b7 M = mechanics</p>
        </div>
        ${hasQr ? `<aside class="qr"><img src="qr/the-last-escape-qr.png" alt="QR code to play on your phone" width="132" height="132"><span>Scan to play on your phone</span></aside>` : ''}
      </section>`,
      'full'
    );
    this.paintCanvases('canvas.poster', (c) => this.sizePoster(c));
    this._onResize = () => this.paintCanvases('canvas.poster', (c) => this.sizePoster(c));
  }

  sizePoster(c) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(window.innerWidth * dpr);
    c.height = Math.round(window.innerHeight * dpr);
    drawPoster(c.getContext('2d'), c.width, c.height);
  }

  relayout() {
    if (this.current === 'title' && this._onResize) this._onResize();
  }

  // ---- level select ------------------------------------------------------------------------------
  showSelect() {
    const acts = ACTS.map((act) => {
      const nodes = LEVELS.filter((l) => l.act === act.id)
        .map((l) => {
          const s = save.level(l.id);
          if (!l.playable) {
            return `<div class="node locked" style="--n:${l.id}"><span class="num">${l.id}</span><canvas class="lockc" width="48" height="48"></canvas><b>${esc(l.name)}</b><small>${esc(l.actName)} \u00b7 coming soon</small></div>`;
          }
          const st = [0, 1, 2].map((i) => `<i class="st ${i < s.stars ? 'on' : ''}"></i>`).join('');
          return `<button class="node open ${s.done ? 'done' : ''}" data-a="level" data-id="${l.id}" type="button" style="--n:${l.id}"><span class="num">${l.id}</span><b>${esc(l.name)}</b><span class="stars3">${st}</span><small>${s.done ? 'Best ' + fmt(s.best) : 'Not escaped yet'}${s.attempts ? ' \u00b7 ' + s.attempts + ' tries' : ''}</small></button>`;
        })
        .join('');
      return `<div class="act"><h2><span>Act ${ROMAN[act.id - 1]}</span> ${esc(act.name)} <em>${esc(act.blurb)}</em></h2><div class="path">${nodes}</div></div>`;
    }).join('');
    const total = save.totalStars();
    const next = nextFileAt(total);
    this._open(
      'select',
      `<section class="select">
        <header><button class="btn ghost" data-a="title" type="button">\u2190 Title</button><h1>The Fortress</h1><span class="tot">${total} / ${LEVELS.filter((l) => l.playable).length * 3} stars</span></header>
        <p class="goal">${next ? `Next sealed file opens at ${next} stars` : 'Every sealed file is open: read them in the Journal'}</p>
        <div class="acts">${acts}</div>
        <footer><button class="btn" data-a="journal" type="button">Journal</button></footer>
      </section>`,
      'full'
    );
    this.paintCanvases('canvas.lockc', (c) => drawLock(c.getContext('2d'), 24, 26, 40, PALETTE.stoneDark));
  }

  // ---- journal -----------------------------------------------------------------------------------
  showJournal() {
    const entries = save.data.journal;
    const blocks = LEVELS.filter((l) => l.playable)
      .map((l) => {
        const lines = [];
        for (let n = 1; n <= 3; n++) {
          const e = entries[`${l.id}.${n}`];
          lines.push(
            e
              ? `<li class="got"><canvas class="kic" width="40" height="40"></canvas><p>${esc(e.text)}</p></li>`
              : `<li class="miss"><canvas class="kic dim" width="40" height="40"></canvas><p>Find key ${n} to remember\u2026</p></li>`
          );
        }
        const c = entries[`${l.id}.chest`] && l.def.chestNote;
        lines.push(
          c
            ? `<li class="got file"><p><b>${esc(c.title)}</b> ${esc(c.text)}</p></li>`
            : `<li class="miss file"><p>An experiment file is still locked in a chest\u2026</p></li>`
        );
        return `<div class="jl"><h2>${l.id} \u00b7 ${esc(l.name)}</h2><ul>${lines.join('')}</ul></div>`;
      })
      .join('');
    const total = save.totalStars();
    const open = openFiles(total);
    const sealed = SEALED.map((f, i) =>
      i < open
        ? `<li class="got file"><p><b>${esc(f.title)}</b> ${esc(f.text)}</p></li>`
        : `<li class="miss file"><p>Sealed. Earn ${CONFIG.stars.secretAt[i]} stars to open it (you have ${total}).</p></li>`
    ).join('');
    this._open(
      'journal',
      `<section class="select journal">
        <header><button class="btn ghost" data-a="back" type="button">\u2190 Back</button><h1>Journal</h1><span class="tot">${Object.keys(entries).length} memories \u00b7 ${open}/${SEALED.length} sealed</span></header>
        <div class="acts">${blocks}<div class="jl sealed"><h2>Sealed files \u00b7 earned with stars</h2><ul>${sealed}</ul></div></div>
      </section>`,
      'full'
    );
    this.root.querySelectorAll('canvas.kic').forEach((c) => {
      const ctx = c.getContext('2d');
      drawKey(ctx, 20, 21, 30, c.classList.contains('dim') ? PALETTE.stoneDark : PALETTE.gold, PALETTE.cream);
    });
  }

  // ---- pause menu extras ---------------------------------------------------------------------------
  /** End-of-level card (M6 / M20): stars, time, what was missed, cliffhanger teaser. */
  showEnd(info) {
    const missed = [];
    if (!info.chest) missed.push('An experiment file is still in the chest');
    if (!info.ghost) missed.push('You were chased: escape unseen for the ghost star');
    const stars = [
      ['Escaped', true],
      ['Found the chest', info.chest],
      ['Ghost: never chased', info.ghost],
    ];
    const sealed = info.unlocked.length
      ? `<div class="unlock"><b>Sealed file unlocked!</b><span>${info.unlocked.map((f) => esc(f.title)).join(' \u00b7 ')}</span><button class="btn" data-a="journal" type="button">Read it</button></div>`
      : info.nextAt
        ? `<p class="goal">${info.totalStars} / ${info.maxStars} stars \u00b7 ${info.nextAt - info.totalStars} more to open the next sealed file</p>`
        : '';
    const el = this._open(
      'end',
      `<section class="card end">
        <p class="eyebrow">Level ${info.id} \u00b7 ${esc(info.name)}</p>
        <h1>Escaped!</h1>
        <div class="stars">${stars.map(([label, on], i) => `<div class="star ${on ? 'on' : 'off'}" style="--i:${i}"><canvas width="96" height="96"></canvas><span>${label}</span></div>`).join('')}</div>
        <dl class="stats">
          <div><dt>Time</dt><dd>${fmt(info.time)}${info.newBest ? ' <em>new best!</em>' : ''}</dd></div>
          <div><dt>Best</dt><dd>${fmt(info.best ?? info.time)}</dd></div>
          <div><dt>Close calls</dt><dd>${info.closeCalls}</dd></div>
          <div><dt>Attempts</dt><dd>${info.attempts}</dd></div>
        </dl>
        ${missed.length ? `<p class="missed">${missed.join(' \u00b7 ')}</p>` : '<p class="missed perfect">Perfect run!</p>'}
        ${sealed}
        ${info.teaser ? `<div class="teaser"><b>${esc(info.teaser.title)}</b><span>${esc(info.teaser.text)}</span></div>` : ''}
        <div class="row">
          <button class="btn" data-a="retry" type="button">Try again</button>
          <button class="btn ghost" data-a="levels" type="button">Levels</button>
          ${info.hasNext ? '<button class="btn primary" data-a="next" type="button">Next level</button>' : ''}
        </div>
      </section>`
    );
    el.querySelectorAll('.star').forEach((s, i) => {
      drawStar(s.querySelector('canvas').getContext('2d'), 48, 50, 38, stars[i][1] ? PALETTE.gold : PALETTE.stoneDark);
    });
  }
}
