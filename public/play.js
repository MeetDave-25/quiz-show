import { $, esc, LETTERS, fmt, toast, Clock, offlineBanner } from './common.js';
import { t, onLang, mountLangSwitchers } from './i18n.js';

const socket = io();
mountLangSwitchers();
offlineBanner(socket);
onLang(() => state && render());
const clock = new Clock();
let state = null;
let pending = null; // option tapped but not yet locked in
let pendingIndex = -1;
let lastHtml = '';

const saved = JSON.parse(localStorage.getItem('qs-player') || '{}');
const params = new URLSearchParams(location.search);
$('#code').value = params.get('code') || saved.code || '';
$('#name').value = saved.name || '';
if ($('#code').value && !$('#name').value) $('#name').focus();
// Hindi / Gujarati keyboards type their own digits
$('#code').addEventListener('input', (e) => {
  const el = e.target;
  el.value = el.value.replace(/[०-९]/g, (d) => d.charCodeAt(0) - 0x966).replace(/[૦-૯]/g, (d) => d.charCodeAt(0) - 0xae6).replace(/[^0-9]/g, '').slice(0, 4);
});

function join(code, name, playerId) {
  socket.emit('player:join', { code, name, playerId }, (res) => {
    if (res.error) {
      if (playerId) {
        localStorage.removeItem('qs-player');
        showJoin();
      } else toast(res.error, true);
      return;
    }
    localStorage.setItem('qs-player', JSON.stringify({ code, name, playerId: res.playerId }));
    $('#join').classList.add('hidden');
    $('#game').classList.remove('hidden');
    update(res.state);
  });
}
function showJoin() {
  $('#join').classList.remove('hidden');
  $('#game').classList.add('hidden');
}

$('#joinForm').addEventListener('submit', (e) => {
  e.preventDefault();
  join($('#code').value.trim(), $('#name').value.trim());
});

// auto-rejoin after refresh / lost connection
socket.on('connect', () => {
  const s = JSON.parse(localStorage.getItem('qs-player') || '{}');
  if (s.playerId && (!params.get('code') || params.get('code') === s.code)) join(s.code, s.name, s.playerId);
});
socket.on('player:state', update);
socket.on('player:kicked', () => {
  localStorage.removeItem('qs-player');
  showJoin();
  toast('play.kicked', true);
});

function update(s) {
  state = s;
  clock.set(s.timer);
  if (s.index !== pendingIndex) {
    pending = null;
    pendingIndex = s.index;
  }
  render();
}

function answer(choice) {
  socket.emit('player:answer', { choice }, (res) => {
    if (res.error) toast(res.error, true);
  });
}

function optionsHtml(s, me) {
  const q = s.question;
  const revealed = s.phase === 'revealed';
  const canPick = s.accepting && me.answer === null;
  return q.options
    .map((o, i) => {
      const cls = ['opt'];
      const gone = s.hidden.includes(i);
      if (gone) cls.push('gone');
      if (revealed) {
        if (i === q.correct) cls.push('correct');
        else if (i === me.answer) cls.push('wrong');
        else cls.push('dim');
      } else if (me.answer === i || (me.answer === null && pending === i)) cls.push('sel');
      else if (me.answer !== null) cls.push('dim');
      return `<button class="${cls.join(' ')}" data-i="${i}" ${canPick && !gone ? '' : 'disabled'}>
        <span class="in"><span class="letter">${LETTERS[i]}</span><span class="txt">${esc(o)}</span></span></button>`;
    })
    .join('');
}

function boardHtml(s, me) {
  return `<div class="board">${(s.leaderboard || [])
    .map((r) => `<div class="row ${r.id === me.id ? 'me' : ''}"><span class="r">${r.rank}</span><b>${esc(r.name)}</b><span class="s">${fmt(r.score)}</span></div>`)
    .join('')}</div>`;
}

function render() {
  const s = state;
  const me = s.me;
  $('#gcode').textContent = s.code;
  $('#pname').textContent = me.name;
  $('#pscore').textContent = fmt(me.score);
  $('#paused').classList.toggle('hidden', !(s.phase === 'live' && !s.timer.running && me.answer === null));

  let html = '';
  if (s.phase === 'lobby') {
    html = `<div class="center">
      <div class="badge"><span>✓</span></div>
      <div class="big">${t('play.in')}</div>
      <p class="mute">${t('play.watch')}<span class="dots"></span></p>
      <p class="mono mute">${t('play.joined', { n: s.playerCount })}</p></div>`;
  } else if (s.question) {
    const q = s.question;
    const head = `<div class="qmeta"><span>${t('play.q', { n: s.index + 1, total: s.total })}</span><span class="pts">${t('play.pts', { n: fmt(q.points) })}</span></div>
      <div class="tbar" id="tbar"><i></i></div>
      <div class="qtext">${esc(q.text)}</div>`;
    if (!q.options) {
      html = `${head}<div class="center"><p class="mute">${t('play.optsSoon')}<span class="dots"></span></p></div>`;
    } else {
      let foot = '';
      if (s.phase === 'revealed') {
        const good = me.gained > 0;
        foot =
          me.answer === null
            ? `<div class="result bad"><div><b>${t('play.noAnswer')}</b><div class="mute">${t('play.noAnswerSub')}</div></div><div class="big">0</div></div>`
            : `<div class="result ${good ? 'good' : 'bad'}"><div><b>${good ? t('play.correct') : t('play.wrong')}</b><div class="mute">${good ? (s.settings.speedBonus ? t('play.bonus') : '') : t('play.answerWas', { l: LETTERS[q.correct] })}</div></div><div class="big">+${fmt(me.gained)}</div></div>`;
        if (q.explanation) foot += `<div class="expl">${esc(q.explanation)}</div>`;
      } else if (me.answer !== null) {
        foot = `<p class="mute" style="text-align:center">${t('play.lockedIn', { l: `<b>${LETTERS[me.answer]}</b>` })}<span class="dots"></span></p>`;
      } else if (s.phase === 'ready') {
        foot = `<p class="mute" style="text-align:center">${t('play.readFirst')}</p>`;
      } else if (s.phase === 'locked') {
        foot = `<p class="mute" style="text-align:center">${t('play.timeUp')}</p>`;
      } else if (s.settings.lockIn && pending !== null && s.accepting) {
        foot = `<div class="lockbar"><button class="btn dark lg" id="lockBtn">${t('play.lockBtn', { l: LETTERS[pending] })}</button></div>`;
      }
      html = `${head}<div class="opts">${optionsHtml(s, me)}</div>${foot}`;
    }
  } else if (s.phase === 'leaderboard' || s.phase === 'ended') {
    html = `<div class="center">
      <p class="mono mute">${s.phase === 'ended' ? t('play.final') : t('play.standings')}</p>
      <div class="big">${me.rank ? `#${me.rank}` : '—'}</div>
      <p class="mute">${t('play.points', { n: fmt(me.score) })}</p>
      ${boardHtml(s, me)}</div>`;
  }

  if (html !== lastHtml) {
    $('#stage').innerHTML = html;
    lastHtml = html;
  }
}

$('#stage').addEventListener('click', (e) => {
  const lockBtn = e.target.closest('#lockBtn');
  if (lockBtn && pending !== null) return answer(pending);
  const b = e.target.closest('.opt');
  if (!b || b.disabled) return;
  const i = +b.dataset.i;
  if (state.settings.lockIn) {
    pending = i;
    render();
  } else answer(i);
});

(function tick() {
  const bar = $('#tbar');
  if (bar && state) {
    const f = clock.frac();
    bar.firstElementChild.style.transform = `scaleX(${f})`;
    bar.classList.toggle('warn', clock.secs() <= 5 && state.timer.running);
  }
  requestAnimationFrame(tick);
})();
