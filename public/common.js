// Small helpers shared by all three screens.
import { t } from '/i18n.js';
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const LETTERS = 'ABCDEF';
export const fmt = (n) => Number(n || 0).toLocaleString();

let toastTimer;
// msg can be a translation key (server errors are keys) or plain text
export function toast(msg, err = false, params) {
  let el = $('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = t(msg, params);
  el.classList.toggle('err', err);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// Server sends {duration, remaining, running}; we count down locally between updates.
export class Clock {
  constructor() {
    this.t = { duration: 0, remaining: 0, running: false };
    this.at = performance.now();
  }
  set(t) {
    this.t = t || { duration: 0, remaining: 0, running: false };
    this.at = performance.now();
  }
  left() {
    const { remaining, running } = this.t;
    return Math.max(0, running ? remaining - (performance.now() - this.at) : remaining);
  }
  frac() {
    return this.t.duration ? this.left() / this.t.duration : 0;
  }
  secs() {
    return Math.ceil(this.left() / 1000);
  }
  label() {
    const s = this.secs();
    return s >= 100 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s);
  }
}

// Red bar at the top while the socket is down.
export function offlineBanner(socket) {
  const bar = document.createElement('div');
  bar.className = 'offline hidden';
  bar.setAttribute('role', 'status');
  document.body.appendChild(bar);
  let timer;
  const show = () => { bar.textContent = t('err.offline'); bar.classList.remove('hidden'); };
  // wait a moment so a quick blip does not flash the bar
  socket.on('disconnect', () => { clearTimeout(timer); timer = setTimeout(show, 1200); });
  socket.on('connect', () => { clearTimeout(timer); bar.classList.add('hidden'); });
}
