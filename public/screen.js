import { $, esc, LETTERS, fmt, toast, Clock, offlineBanner } from './common.js';
import { t, onLang, mountLangSwitchers } from './i18n.js';

const socket = io();
mountLangSwitchers();
offlineBanner(socket);
onLang(() => {
  sndLabel();
  if (state) render();
  else if (!code) codeForm();
});
const clock = new Clock();
const code = new URLSearchParams(location.search).get('code');
let state = null;
let lastHtml = '';
let joinUrl = location.origin;
let lastPhaseKey = '';

fetch('/api/info')
  .then((r) => r.json())
  .then((i) => {
    joinUrl = i.urls[0];
    if (state) render();
  });

function codeForm() {
  $('#root').innerHTML = `<form class="codeform" id="cf"><input class="input" name="c" maxlength="4" placeholder="${t('scr.codePh')}" autofocus /><button class="btn primary lg">${t('scr.open')}</button></form>`;
  $('#cf').addEventListener('submit', (e) => {
    e.preventDefault();
    location.search = '?code=' + e.target.c.value.trim();
  });
}
if (!code) codeForm();

socket.on('connect', () => {
  if (!code) return;
  socket.emit('screen:join', { code }, (res) => (res.error ? toast(res.error, true) : update(res.state)));
});
socket.on('screen:state', update);

// ---------- sound (synthesised, needs one click to unlock audio) ----------
let audio = null;
$('#snd').addEventListener('click', () => {
  if (audio) {
    audio.close();
    audio = null;
  } else audio = new AudioContext();
  sndLabel();
});
function sndLabel() {
  $('#snd').textContent = audio ? t('scr.soundOn') : t('scr.soundOff');
}
sndLabel();
function tone(freq, dur = 0.12, type = 'sine', vol = 0.15, when = 0) {
  if (!audio) return;
  const t = audio.currentTime + when;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + dur);
}
const sounds = {
  question: () => [392, 523, 659].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, i * 0.09)),
  lock: () => tone(196, 0.35, 'square', 0.08),
  reveal: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, i * 0.08)),
  board: () => [330, 440, 554].forEach((f, i) => tone(f, 0.3, 'sine', 0.12, i * 0.12)),
};

function update(s) {
  const prev = state;
  state = s;
  clock.set(s.timer);
  const key = `${s.phase}:${s.index}`;
  if (key !== lastPhaseKey && prev) {
    if (s.phase === 'ready') sounds.question();
    if (s.phase === 'locked') sounds.lock();
    if (s.phase === 'revealed') sounds.reveal();
    if (s.phase === 'leaderboard' || s.phase === 'ended') sounds.board();
  }
  lastPhaseKey = key;
  render();
}

function questionHtml(s) {
  const q = s.question;
  const total = (s.poll || []).reduce((a, b) => a + b, 0);
  const revealed = s.phase === 'revealed';
  const opts = q.options
    ? `<div class="grid">${q.options
        .map((o, i) => {
          const cls = ['opt'];
          if (s.hidden.includes(i)) cls.push('gone');
          if (revealed) cls.push(i === q.correct ? 'correct flash' : 'dim');
          const pct = s.poll && total ? Math.round((s.poll[i] / total) * 100) : null;
          const meta = pct !== null ? `<span class="meta">${pct}%</span>` : '';
          const style = pct !== null && !revealed ? `style="--p:${pct}%"` : '';
          return `<div class="${cls.join(' ')}"><span class="in" ${style}><span class="letter">${LETTERS[i]}</span><span class="txt">${esc(o)}</span>${meta}</span></div>`;
        })
        .join('')}</div>`
    : `<div class="grid" style="opacity:.25">${[0, 1, 2, 3].map((i) => `<div class="opt"><span class="in"><span class="letter">${LETTERS[i]}</span></span></div>`).join('')}</div>`;
  const status = t(s.timer.running ? 'scr.answerNow' : s.phase === 'live' ? 'scr.paused' : s.phase === 'ready' ? 'scr.ready' : revealed ? 'scr.answer' : 'scr.timeUp');
  return `<div class="stage">
    <div class="ring" id="ring"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" pathLength="1000" stroke-dasharray="1000"/></svg><div class="num"></div><div class="lbl">${status}</div></div>
    <div style="height:1.2vh"></div>
    <div class="meta-row"><span>${t('scr.qOf', { n: `<b>${s.index + 1}</b>`, total: s.total })}</span><span>${t('scr.lockedIn', { n: `<b>${s.answered}</b>`, total: s.playerCount })}</span><span>${t('scr.for', { n: `<b>${fmt(q.points)}</b>` })}</span></div>
    <div class="opt qbox"><span class="in">${esc(q.text)}</span></div>
    ${opts}
    ${revealed && q.explanation ? `<div class="expl">${esc(q.explanation)}</div>` : ''}
  </div>`;
}

function render() {
  const s = state;
  $('#qtitle').textContent = s.title;
  $('#pcount').textContent = s.playerCount;
  $('#joinHint').innerHTML = s.phase === 'lobby' ? '' : t('scr.joinHint', { url: `<b>${esc(joinUrl.replace(/^https?:\/\//, ''))}</b>`, code: `<b>${s.code}</b>` });
  const url = `${joinUrl}/play?code=${s.code}`;
  let html = '';

  if (s.phase === 'lobby') {
    html = `<div class="lobby">
      <div>
        <p class="mono" style="color:var(--signal);letter-spacing:.14em">${t('scr.kicker', { n: s.total })}</p>
        <h1>${esc(s.title)}<br/><em>${t('scr.grab')}</em></h1>
        <div class="chips">${s.players.map((n) => `<span class="chip">${esc(n)}</span>`).join('') || `<span class="mute" style="color:var(--ink-mute)">${t('scr.waiting')}</span>`}</div>
      </div>
      <div class="joinbox">
        <img src="/api/qr?text=${encodeURIComponent(url)}" alt="${t('scr.qr')}" />
        <div class="url">${esc(joinUrl.replace(/^https?:\/\//, ''))}</div>
        <div class="code">${s.code}</div>
        <div class="mute">${t('scr.scan')}</div>
      </div></div>`;
  } else if (s.question) {
    const ladder = s.settings.showLadder
      ? `<div class="ladder">${s.ladder.map((r, i) => `<div class="rung ${r.state}"><span>${i + 1}</span><span>${fmt(r.points)}</span></div>`).join('')}</div>`
      : '';
    html = `<div class="main ${ladder ? '' : 'noladder'}">${questionHtml(s)}${ladder}</div>`;
  } else if (s.phase === 'leaderboard') {
    const max = Math.max(1, ...(s.leaderboard || []).map((r) => r.score));
    html = `<div class="stage"><div class="lb"><h2>${t('scr.standings')}</h2>${(s.leaderboard || [])
      .map((r, i) => `<div class="lbrow" style="animation-delay:${i * 0.06}s"><span class="fill" style="transform:scaleX(${r.score / max})"></span><span class="r">${r.rank}</span><b>${esc(r.name)}</b><span class="s">${fmt(r.score)}</span></div>`)
      .join('') || `<p>${t('scr.noPlayers')}</p>`}</div></div>`;
  } else if (s.phase === 'ended') {
    const [a, b, c] = s.leaderboard || [];
    const pod = (r, n) => (r ? `<div class="pod p${n}"><div class="nm">${esc(r.name)}</div><div class="sc">${t('play.pts', { n: fmt(r.score) })}</div><div class="blk">${n}</div></div>` : `<div class="pod p${n}"></div>`);
    html = `<div class="stage"><p class="mono" style="text-align:center;color:var(--signal);letter-spacing:.14em">${t('scr.final')}</p><h1 style="text-align:center;font-size:clamp(34px,4vw,70px)">${esc(s.title)}</h1><div style="height:4vh"></div><div class="podium">${pod(b, 2)}${pod(a, 1)}${pod(c, 3)}</div></div>`;
  }

  if (html !== lastHtml) {
    $('#root').innerHTML = html;
    lastHtml = html;
  }
}

let lastSec = null;
(function tick() {
  const ring = $('#ring');
  if (ring && state) {
    const secs = clock.secs();
    ring.querySelector('.fg').style.strokeDashoffset = String(1000 * (1 - clock.frac()));
    ring.querySelector('.num').textContent = clock.label();
    ring.classList.toggle('warn', secs <= 5 && state.timer.running);
    ring.classList.toggle('paused', !state.timer.running);
    if (state.timer.running && secs !== lastSec && secs <= 5 && secs > 0) tone(880, 0.08, 'square', 0.06);
    lastSec = secs;
  }
  requestAnimationFrame(tick);
})();
