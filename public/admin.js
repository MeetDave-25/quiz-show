import { $, $$, esc, LETTERS, fmt, toast, Clock, offlineBanner } from './common.js';
import { t, getLang, onLang, mountLangSwitchers } from './i18n.js';

let PIN = sessionStorage.getItem('qs-pin') || '';
let editing = null; // quiz in the editor
let live = null; // latest admin state
let liveCode = sessionStorage.getItem('qs-live') || null;
let joinUrl = location.origin;
let view = 'library';
const clock = new Clock();
const socket = io();
mountLangSwitchers();
offlineBanner(socket);

fetch('/api/info').then((r) => r.json()).then((i) => (joinUrl = i.urls[0]));

const playerLink = (code) => `${joinUrl}/play?code=${code}`;
const when = (iso) => new Date(iso).toLocaleString(getLang() === 'en' ? undefined : `${getLang()}-IN`);

// Switching language redraws whatever is on screen (unsaved editor changes are kept).
onLang(() => {
  if ($('#app').classList.contains('hidden')) return;
  if (view === 'library') showLibrary();
  if (view === 'editor') {
    collectEditor();
    renderEditor();
  }
  if (view === 'live') showLive();
});

async function api(method, url, body, isForm = false) {
  const res = await fetch(url, {
    method,
    headers: { 'x-admin-pin': PIN, ...(body && !isForm ? { 'content-type': 'application/json' } : {}) },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  // server errors are translation keys; toast()/t() turn them into text
  if (!res.ok) throw new Error(data.error || t('err.request', { n: res.status }));
  return data;
}

// ---------- login ----------
async function tryLogin(pin) {
  const res = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pin }) });
  if (!res.ok) throw new Error('err.pin');
  PIN = pin;
  sessionStorage.setItem('qs-pin', pin);
  $('#login').classList.add('hidden');
  $('#app').classList.remove('hidden');
  if (liveCode) connectLive(liveCode, false);
  showLibrary();
}
$('#loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  tryLogin($('#pin').value).catch((err) => toast(err.message, true));
});
if (PIN) tryLogin(PIN).catch(() => sessionStorage.removeItem('qs-pin'));

// ---------- navigation ----------
function show(v) {
  view = v;
  for (const x of ['library', 'editor', 'live']) $(`#v-${x}`).classList.toggle('hidden', x !== v);
  $$('.nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === (v === 'editor' ? 'library' : v)));
  window.scrollTo(0, 0);
}
$('.nav').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.view === 'library') showLibrary();
  else showLive();
});

// ---------- library ----------
async function showLibrary() {
  show('library');
  const el = $('#v-library');
  let quizzes = [];
  let games = [];
  try {
    [quizzes, games] = await Promise.all([api('GET', '/api/quizzes'), api('GET', '/api/games')]);
  } catch (e) {
    toast(e.message, true);
  }
  el.innerHTML = `
    <div class="head"><div><h1>${t('adm.libH')}</h1><p>${t('adm.libSub')}</p></div>
      <button class="btn" id="newBlank">${t('adm.newBlank')}</button></div>

    <div class="upload">
      <div>
        <div class="tabs"><button class="on" data-tab="file">${t('adm.tabFile')}</button><button data-tab="paste">${t('adm.tabPaste')}</button></div>
        <label class="drop" id="drop">
          <input type="file" id="file" accept=".docx,.pptx,.txt,.csv" hidden />
          <div><div class="icon"><span>↑</span></div>
            <h3>${t('adm.drop')}</h3>
            <p class="mute" style="margin:6px 0 0">${t('adm.dropOr')}</p>
            <div class="file hidden" id="fname"></div></div>
        </label>
        <textarea class="input paste hidden" id="paste" placeholder="${esc(t('adm.pastePh'))}"></textarea>
      </div>
      <div class="card opts-form">
        <label class="field"><span>${t('adm.qname')}</span><input class="input" id="qname" placeholder="${esc(t('adm.qnamePh'))}" /></label>
        <div class="two">
          <label class="field"><span>${t('adm.secs')}</span><input class="input mono" id="time" type="number" min="5" max="600" value="30" /></label>
          <label class="field hidden" id="countWrap"><span>${t('adm.howMany')}</span><input class="input mono" id="count" type="number" min="1" max="50" value="10" /></label>
        </div>
        <div class="field" id="modeWrap"><span>${t('adm.whatIn')}</span>
          <div class="seg">
            <label><input type="radio" name="mode" value="questions" checked />${t('adm.myQs')}</label>
            <label><input type="radio" name="mode" value="content" />${t('adm.onlyNotes')}</label>
          </div></div>
        <button class="btn primary lg" id="genBtn" disabled>${t('adm.import')}</button>
        <div class="note hidden" id="impErr" style="margin:0;border-color:var(--stop);background:var(--stop-soft)"></div>
        <details class="guide"><summary>${t('adm.guideT')}</summary>
          <pre>${esc(t('adm.guideEx'))}</pre>
          <p>${t('adm.guide1')}</p>
          <p>${t('adm.guide2')}</p>
          <p>${t('adm.samples')} <a href="/samples/quiz-format-sample.docx" download>Word</a> · <a href="/samples/quiz-format-sample.pptx" download>PowerPoint</a> · <a href="/samples/quiz-format-sample.csv" download>Excel/CSV</a></p>
        </details>
      </div>
    </div>

    ${games.length ? `<p class="sec-title">${t('adm.running')}</p><div class="grid-q" style="margin-bottom:30px">${games
      .map((g) => `<div class="card qcard"><div class="meta"><span class="tag live">${t('adm.live')} · ${g.code}</span><span class="tag">${t('adm.nPlayers', { n: g.players })}</span><span class="tag">${t(`ph.${g.phase}`)}</span></div><h3>${esc(g.title)}</h3>
        <div class="acts"><button class="btn dark sm" data-resume="${g.code}">${t('adm.openCtl')}</button><button class="btn sm danger" data-close="${g.code}">${t('adm.closeGame')}</button></div></div>`)
      .join('')}</div>` : ''}

    <p class="sec-title">${t('adm.yourQuizzes')} <span>${quizzes.length}</span></p>
    ${quizzes.length ? `<div class="grid-q">${quizzes
      .map((q) => `<div class="card qcard">
        <div class="meta"><span class="tag">${t('adm.nQs', { n: q.count })}</span>${q.source?.note === 'note.check' || (q.source?.note && !q.source.note.startsWith('note.')) ? `<span class="tag" style="background:var(--stop-soft)">${t('adm.needsCheck')}</span>` : ''}</div>
        <h3>${esc(q.title)}</h3>
        <div class="mute" style="font-size:13px">${q.source?.file ? esc(q.source.file) + ' · ' : ''}${when(q.updatedAt)}</div>
        <div class="acts"><button class="btn primary sm" data-golive="${q.id}">${t('adm.goLive')}</button><button class="btn sm" data-edit="${q.id}">${t('adm.edit')}</button><button class="btn sm" data-dup="${q.id}">${t('adm.duplicate')}</button><button class="btn ghost sm" data-del="${q.id}" style="margin-left:auto">${t('adm.delete')}</button></div>
      </div>`)
      .join('')}</div>` : `<div class="card empty">${t('adm.noQuizzes')}</div>`}
  `;

  const drop = $('#drop');
  let file = null;
  let tab = 'file';
  const ready = () => ($('#genBtn').disabled = tab === 'file' ? !file : !$('#paste').value.trim());
  const showErr = (msg) => {
    $('#impErr').textContent = msg ? t(msg) : '';
    $('#impErr').classList.toggle('hidden', !msg);
  };
  const syncCount = () =>
    $('#countWrap').classList.toggle('hidden', tab !== 'file' || $('input[name=mode]:checked').value !== 'content');
  $$('.tabs button').forEach((b) =>
    b.addEventListener('click', () => {
      tab = b.dataset.tab;
      $$('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
      drop.classList.toggle('hidden', tab !== 'file');
      $('#paste').classList.toggle('hidden', tab !== 'paste');
      $('#modeWrap').classList.toggle('hidden', tab !== 'file');
      syncCount();
      showErr('');
      ready();
    }),
  );
  $('#paste').addEventListener('input', ready);
  $$('input[name=mode]').forEach((r) => r.addEventListener('change', syncCount));
  const setFile = (f) => {
    if (!f) return;
    if (/\.(doc|ppt)$/i.test(f.name)) return showErr('err.oldFormat');
    if (!/\.(docx|pptx|txt|csv)$/i.test(f.name)) return showErr('err.badType');
    showErr('');
    file = f;
    $('#fname').textContent = f.name;
    $('#fname').classList.remove('hidden');
    ready();
  };
  $('#file').addEventListener('change', (e) => setFile(e.target.files[0]));
  drop.addEventListener('dragover', (e) => (e.preventDefault(), drop.classList.add('over')));
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    setFile(e.dataTransfer.files[0]);
  });

  $('#genBtn').addEventListener('click', async () => {
    showErr('');
    $('#genBtn').disabled = true;
    $('#genBtn').textContent = t('adm.reading');
    try {
      let quiz;
      if (tab === 'paste') {
        quiz = await api('POST', '/api/import-text', { text: $('#paste').value, title: $('#qname').value, time: $('#time').value });
      } else {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', $('#qname').value);
        fd.append('time', $('#time').value);
        fd.append('count', $('#count').value);
        fd.append('mode', $('input[name=mode]:checked').value);
        fd.append('lang', getLang()); // "only notes" writes questions in this language
        quiz = await api('POST', '/api/upload', fd, true);
      }
      toast('adm.imported', false, { n: quiz.questions.length });
      openEditor(quiz);
    } catch (e) {
      showErr(e.message);
      $('#genBtn').disabled = false;
      $('#genBtn').textContent = t('adm.import');
    }
  });

  $('#newBlank').addEventListener('click', async () => {
    const quiz = await api('POST', '/api/quizzes', { title: t('adm.untitled'), questions: [{ text: '', options: ['', '', '', ''], correct: 0 }] });
    openEditor(quiz);
  });

  el.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    try {
      if (b.dataset.edit) openEditor(await api('GET', `/api/quizzes/${b.dataset.edit}`));
      if (b.dataset.dup) {
        const q = await api('GET', `/api/quizzes/${b.dataset.dup}`);
        await api('POST', '/api/quizzes', {
          title: t('adm.copyOf', { t: q.title }),
          source: q.source,
          questions: q.questions.map(({ id, ...rest }) => rest),
        });
        showLibrary();
      }
      if (b.dataset.del && confirm(t('adm.confirmDel'))) {
        await api('DELETE', `/api/quizzes/${b.dataset.del}`);
        showLibrary();
      }
      if (b.dataset.golive) goLive(b.dataset.golive);
      if (b.dataset.resume) connectLive(b.dataset.resume);
      if (b.dataset.close && confirm(t('adm.confirmClose'))) {
        await api('DELETE', `/api/games/${b.dataset.close}`);
        if (liveCode === b.dataset.close) clearLive();
        showLibrary();
      }
    } catch (err) {
      toast(err.message, true);
    }
  };
}

// ---------- question editor (used in library editor + live edit dialog) ----------
function qEditor(q, i) {
  // q.flag is a translation key (older quizzes may hold plain English text; t() passes that through)
  const flagAttrs = q.flag ? ` data-flag="${esc(q.flag)}" data-flag-arg="${esc(JSON.stringify(q.flagArg || null))}"` : '';
  return `<div class="card qed ${q.flag ? 'flagged' : ''}" data-qid="${esc(q.id || '')}" data-slide="${q.slide || ''}"${flagAttrs}>${q.flag ? `<div class="flagmsg">${esc(t(q.flag, q.flagArg || {}))}</div>` : ''}
    <div class="num">${String(i + 1).padStart(2, '0')}${q.slide ? `<small>${t('adm.slide', { n: q.slide })}</small>` : ''}</div>
    <div class="qed-body">
      <textarea class="input" data-f="text" rows="2" placeholder="${esc(t('adm.question'))}">${esc(q.text)}</textarea>
      <div class="ans">${q.options
        .map((o, j) => `<div class="ansrow ${j === q.correct ? 'ok' : ''}" data-j="${j}">
          <button class="mark" title="${esc(t('adm.markCorrect'))}" data-act="correct">${LETTERS[j]}</button>
          <input data-f="opt" value="${esc(o)}" placeholder="${esc(t('adm.option', { l: LETTERS[j] }))}" />
          <button class="x" title="${esc(t('adm.removeOpt'))}" data-act="delopt">×</button></div>`)
        .join('')}</div>
      <div class="qed-foot">
        <label class="field"><span>${t('adm.seconds')}</span><input class="input mono" data-f="time" type="number" min="5" value="${q.time ?? 30}" /></label>
        <label class="field"><span>${t('adm.points')}</span><input class="input mono" data-f="points" type="number" min="0" value="${q.points ?? ''}" /></label>
        <label class="field grow"><span>${t('adm.expl')}</span><input class="input" data-f="explanation" value="${esc(q.explanation || '')}" /></label>
        <div class="tools">
          ${q.options.length < 6 ? `<button class="btn ghost sm" data-act="addopt">${t('adm.addOpt')}</button>` : ''}
          <button class="btn ghost sm" data-act="up" title="${esc(t('adm.up'))}">↑</button>
          <button class="btn ghost sm" data-act="down" title="${esc(t('adm.down'))}">↓</button>
          <button class="btn ghost sm danger" data-act="delq" title="${esc(t('adm.delQ'))}">${t('adm.delete')}</button>
        </div>
      </div>
    </div></div>`;
}
function readQuestion(el) {
  const flagged = el.classList.contains('flagged');
  let flagArg;
  try {
    flagArg = JSON.parse(el.dataset.flagArg || 'null') || undefined;
  } catch {
    flagArg = undefined;
  }
  return {
    id: el.dataset.qid || undefined,
    text: $('[data-f=text]', el).value.trim(),
    options: $$('[data-f=opt]', el).map((i) => i.value.trim()),
    correct: Math.max(0, $$('.ansrow', el).findIndex((r) => r.classList.contains('ok'))),
    time: +$('[data-f=time]', el).value || 30,
    points: $('[data-f=points]', el).value === '' ? undefined : +$('[data-f=points]', el).value,
    explanation: $('[data-f=explanation]', el).value.trim(),
    slide: +el.dataset.slide || null,
    flag: flagged ? el.dataset.flag : undefined,
    flagArg: flagged ? flagArg : undefined,
  };
}
// Handles the small in-card actions; returns the new list if it must be re-rendered.
function questionAction(btn, card, list) {
  const act = btn.dataset.act;
  if (act === 'correct') {
    card.classList.remove('flagged');
    $('.flagmsg', card)?.remove();
    $$('.ansrow', card).forEach((r) => r.classList.toggle('ok', r === btn.parentElement));
    return null;
  }
  const qs = list();
  const idx = $$('.qed', card.parentElement).indexOf(card);
  const q = qs[idx];
  if (act === 'addopt') q.options.push('');
  if (act === 'delopt') {
    if (q.options.length <= 2) return toast('adm.min2', true), null;
    const j = +btn.parentElement.dataset.j;
    q.options.splice(j, 1);
    if (q.correct === j) q.correct = 0;
    else if (q.correct > j) q.correct--;
  }
  if (act === 'up' && idx > 0) [qs[idx - 1], qs[idx]] = [qs[idx], qs[idx - 1]];
  if (act === 'down' && idx < qs.length - 1) [qs[idx + 1], qs[idx]] = [qs[idx], qs[idx + 1]];
  if (act === 'delq') qs.splice(idx, 1);
  return qs;
}

function openEditor(quiz) {
  editing = structuredClone(quiz);
  show('editor');
  renderEditor();
}
function collectEditor() {
  if (!editing || !$('#edTitle')) return editing;
  editing.title = $('#edTitle').value.trim() || t('adm.untitled');
  editing.questions = $$('#edList .qed').map(readQuestion);
  return editing;
}
function renderEditor() {
  const el = $('#v-editor');
  const note = editing.source?.note;
  el.innerHTML = `
    <div class="ed-top">
      <button class="btn ghost" id="edBack">${t('adm.back')}</button>
      <input class="input" id="edTitle" value="${esc(editing.title)}" />
      <button class="btn" id="edSave">${t('adm.save')}</button>
      <button class="btn primary" id="edLive">${t('adm.saveLive')}</button>
    </div>
    ${note ? `<div class="note">${esc(t(note, editing.source.noteArgs || {}))}</div>` : ''}
    <div class="head" style="margin-bottom:14px"><div><p>${t('adm.edHelp', { n: editing.questions.length })}</p></div>
      <div style="display:flex;gap:8px;align-items:center"><span class="mute" style="font-size:13px">${t('adm.allTimers')}</span><input class="input mono" id="allTime" type="number" min="5" style="width:80px;height:34px" placeholder="${esc(t('adm.sec'))}" /><button class="btn sm" id="applyTime">${t('adm.apply')}</button></div></div>
    <div id="edList">${editing.questions.map(qEditor).join('')}</div>
    <button class="btn" id="edAdd" style="width:100%;height:56px;border-style:dashed">${t('adm.addQ')}</button>`;

  $('#edBack').onclick = () => showLibrary();
  $('#edSave').onclick = () => saveEditor().then((q) => q && toast('adm.saved'));
  $('#edLive').onclick = async () => {
    const q = await saveEditor();
    if (q) goLive(q.id);
  };
  $('#edAdd').onclick = () => {
    collectEditor();
    editing.questions.push({ text: '', options: ['', '', '', ''], correct: 0, time: 30 });
    renderEditor();
    $$('#edList .qed').at(-1).scrollIntoView({ behavior: 'smooth' });
  };
  $('#applyTime').onclick = () => {
    const v = +$('#allTime').value;
    if (v >= 5) $$('#edList [data-f=time]').forEach((i) => (i.value = v));
  };
  $('#edList').onclick = (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('.qed');
    const qs = questionAction(btn, card, () => collectEditor().questions);
    if (qs) {
      editing.questions = qs;
      renderEditor();
    }
  };
}
async function saveEditor() {
  collectEditor();
  const bad = editing.questions.findIndex((q) => !q.text || q.options.some((o) => !o));
  if (bad >= 0) {
    toast('adm.emptyQ', true, { n: bad + 1 });
    $$('#edList .qed')[bad].scrollIntoView({ behavior: 'smooth', block: 'center' });
    return null;
  }
  try {
    // every flagged answer has been fixed -> drop the warning banner
    if (editing.source?.note === 'note.check' && !editing.questions.some((q) => q.flag)) editing.source = { ...editing.source, note: null, noteArgs: null };
    const saved = await api('PUT', `/api/quizzes/${editing.id}`, editing);
    editing = saved;
    if (!editing.source?.note) $('#v-editor .note')?.remove();
    return saved;
  } catch (e) {
    toast(e.message, true);
    return null;
  }
}

// ---------- live game ----------
async function goLive(quizId) {
  try {
    const { code } = await api('POST', '/api/games', { quizId });
    connectLive(code);
    window.open(`/screen?code=${code}`, `screen-${code}`);
  } catch (e) {
    toast(e.message, true);
  }
}
function connectLive(code, open = true) {
  socket.emit('admin:join', { code, pin: PIN }, (res) => {
    if (res.error) {
      if (res.error === 'err.gameNotFound') clearLive();
      return open && toast(res.error, true);
    }
    liveCode = code;
    sessionStorage.setItem('qs-live', code);
    $('#liveDot').classList.remove('hidden');
    onState(res.state);
    if (open) showLive();
  });
}
function clearLive() {
  liveCode = null;
  live = null;
  sessionStorage.removeItem('qs-live');
  $('#liveDot').classList.add('hidden');
}
socket.on('connect', () => liveCode && PIN && connectLive(liveCode, false));
socket.on('admin:state', onState);

function cmd(type, extra = {}) {
  socket.emit('admin:cmd', { type, ...extra }, (res) => res?.error && toast(res.error, true));
}

function onState(s) {
  live = s;
  clock.set(s.timer);
  if (view === 'live') renderLive();
}
function showLive() {
  show('live');
  if (!live) {
    $('#v-live').innerHTML = `<div class="card empty"><h2 style="margin-bottom:8px">${t('adm.noLive')}</h2>${t('adm.noLiveSub')}</div>`;
    return;
  }
  lastLiveHtml = '';
  renderLive();
}

// Scores + every answer as a spreadsheet. A plain link can't send the PIN header, so fetch it.
async function downloadResults(code) {
  try {
    const res = await fetch(`/api/games/${code}/results.csv`, { headers: { 'x-admin-pin': PIN } });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || t('err.request', { n: res.status }));
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: `results-${code}.csv` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (e) {
    toast(e.message, true);
  }
}

const PHASES = ['lobby', 'ready', 'live', 'locked', 'revealed', 'leaderboard', 'ended'];
let lastLiveHtml = '';

function renderLive() {
  const s = live;
  const q = s.quiz.questions[s.index];
  const url = playerLink(s.code);
  const total = (s.poll || []).reduce((a, b) => a + b, 0);
  const isRevealed = s.phase === 'revealed';
  const paused = s.phase === 'live' && !s.timer.running;
  const hasQ = !!q && ['ready', 'live', 'locked', 'revealed'].includes(s.phase);

  const flow = [
    `<button class="btn" data-cmd="showOptions" ${hasQ && !s.optionsVisible ? '' : 'disabled'}>${t('b.showOpts')}<small>O</small></button>`,
    s.timer.running
      ? `<button class="btn dark" data-cmd="pause">${t('b.pause')}<small>SPACE</small></button>`
      : `<button class="btn primary" data-cmd="start" ${hasQ && !isRevealed && s.timer.remaining > 0 ? '' : 'disabled'}>${paused ? t('b.resume') : t('b.start')}<small>SPACE</small></button>`,
    `<button class="btn" data-cmd="lock" ${['ready', 'live'].includes(s.phase) ? '' : 'disabled'}>${t('b.lock')}<small>L</small></button>`,
    `<button class="btn go" data-cmd="reveal" ${hasQ && !isRevealed ? '' : 'disabled'}>${t('b.reveal')}<small>R</small></button>`,
    `<button class="btn dark" data-cmd="next">${s.index < 0 ? t('b.first') : s.index + 1 >= s.total ? t('b.finish') : t('b.next')}<small>N</small></button>`,
  ];
  const extra = [
    `<button class="btn" data-cmd="addTime" data-sec="-5" ${hasQ ? '' : 'disabled'}>${t('b.sec', { n: '−5' })}</button>`,
    `<button class="btn" data-cmd="addTime" data-sec="10" ${hasQ ? '' : 'disabled'}>${t('b.sec', { n: '+10' })}</button>`,
    `<button class="btn" data-cmd="addTime" data-sec="30" ${hasQ ? '' : 'disabled'}>${t('b.sec', { n: '+30' })}</button>`,
    `<button class="btn" data-cmd="resetTimer" ${hasQ && !isRevealed ? '' : 'disabled'}>${t('b.resetClock')}</button>`,
  ];
  const lifelines = [
    `<button class="btn" data-cmd="fifty" ${hasQ && !s.hidden.length && q.options.length > 2 && !isRevealed ? '' : 'disabled'}>${t('b.fifty')}<small>F</small></button>`,
    `<button class="btn ${s.showPoll ? 'dark' : ''}" data-cmd="poll" ${hasQ ? '' : 'disabled'}>${t('b.poll')}<small>P</small></button>`,
    s.phase === 'leaderboard'
      ? `<button class="btn dark" data-cmd="backToQuestion" ${q ? '' : 'disabled'}>${t('b.backQ')}<small>B</small></button>`
      : `<button class="btn" data-cmd="leaderboard">${t('b.board')}<small>B</small></button>`,
    isRevealed ? `<button class="btn" data-cmd="unreveal">${t('b.unreveal')}</button>` : `<button class="btn" data-cmd="lobby">${t('b.lobby')}</button>`,
  ];
  const toggle = (key, label) => `<label class="tog">${label}<input type="checkbox" data-set="${key}" ${s.settings[key] ? 'checked' : ''} /></label>`;

  const html = `
    <div class="live-head">
      <span class="code">${s.code}</span>
      <div class="t"><h1>${esc(s.quiz.title)}</h1><div class="url">${esc(url)}</div></div>
      <button class="btn" id="copyLink">${t('adm.copyLink')}</button>
      <a class="btn" href="/play?code=${s.code}" target="_blank">${t('adm.openPlayer')}</a>
      <a class="btn" href="/screen?code=${s.code}" target="screen-${s.code}">${t('adm.openScreen')}</a>
      <button class="btn" id="results">${t('adm.results')}</button>
      <button class="btn danger" id="endGame">${s.phase === 'ended' ? t('adm.closeGame') : t('adm.endGame')}</button>
    </div>
    <div class="livegrid">
      <div class="qlist-wrap"><p class="sec-title">${t('adm.questions')}</p>
        <div class="qlist">${s.quiz.questions
          .map((qq, i) => `<button class="qi ${i === s.index ? 'cur' : ''} ${s.revealedSet.includes(i) ? 'done' : ''}" data-goto="${i}"><span class="n">${s.revealedSet.includes(i) ? '✓' : String(i + 1).padStart(2, '0')}</span><span class="x">${esc(qq.text)}</span></button>`)
          .join('')}</div></div>

      <div class="console">
        <div class="phase">${PHASES.map((k) => `<span class="${s.phase === k ? 'on' : ''}">${t(`ph.${k}`)}${k === 'live' && paused ? ' ' + t('ph.paused') : ''}</span>`).join('')}</div>
        <div class="card now">
          ${q && s.index >= 0
            ? `<div style="display:flex;justify-content:space-between;align-items:center" class="mono mute"><span>${t('adm.qMeta', { n: s.index + 1, total: s.total, pts: fmt(q.points) })}${s.optionsVisible ? '' : t('adm.optsHidden')}</span><button class="btn ghost sm" id="editQ">${t('adm.editQ')}</button></div>
               <div class="qt">${esc(q.text)}</div>
               <div style="display:grid;gap:8px">${q.options
                 .map((o, i) => {
                   const n = s.poll?.[i] || 0;
                   const pct = total ? Math.round((n / total) * 100) : 0;
                   return `<div class="lopt ${i === q.correct ? 'ok' : ''} ${s.hidden.includes(i) ? 'gone' : ''}" data-setcorrect="${i}" data-ok="${esc(t('adm.correctTag'))}" title="${esc(t('adm.clickCorrect'))}"><span class="bar" style="width:${pct}%"></span><span class="l">${LETTERS[i]}</span><span>${esc(o)}</span><span class="c">${n} · ${pct}%</span></div>`;
                 })
                 .join('')}</div>
               <div class="clock"><span class="num" id="aclock">${Math.ceil(s.timer.remaining / 1000)}</span><div class="tbar" id="atbar"><i></i></div><span class="mono mute">${t('adm.answered', { n: s.answered, total: s.playerCount })}</span></div>`
            : `<div class="empty" style="padding:30px">${t('adm.joining')}<div class="mono" style="margin-top:10px;font-size:28px;color:var(--ink)">${t('adm.nJoined', { n: s.playerCount })}</div></div>`}
        </div>
        <div class="deck">
          <div class="row">${flow.join('')}</div>
          <div class="row four">${extra.join('')}</div>
          <div class="row four">${lifelines.join('')}</div>
        </div>
      </div>

      <div style="display:grid;gap:14px">
        <div class="card" style="padding:16px">
          <p class="sec-title">${t('adm.players')} <span>${s.players.length}</span></p>
          <div class="players">${s.players
            .map((p) => {
              let a = '<span class="a">–</span>';
              if (p.answer !== null) {
                const cls = isRevealed ? (p.answer === q?.correct ? 'ok' : 'no') : '';
                a = `<span class="a ${cls}" title="${(p.ms / 1000).toFixed(1)}s">${LETTERS[p.answer]}</span>`;
              }
              return `<div class="pl ${p.online ? '' : 'off'}"><span class="r">${p.rank}</span><span class="nm">${esc(p.name)}</span><span class="sc">${fmt(p.score)}</span>${a}
                <span class="menu"><button data-adj="${p.id}" title="${esc(t('adm.adjust'))}">±</button>${p.answer !== null && !isRevealed ? `<button data-clear="${p.id}" title="${esc(t('adm.again'))}">↺</button>` : ''}<button data-kick="${p.id}" title="${esc(t('adm.kick'))}">✕</button></span></div>`;
            })
            .join('') || `<div class="mute" style="font-size:14px">${t('adm.nobody')}</div>`}</div>
        </div>
        <div class="card toggles" style="padding:16px">
          <p class="sec-title" style="margin-bottom:4px">${t('adm.rules')}</p>
          ${toggle('speedBonus', t('adm.rSpeed'))}
          ${toggle('lockIn', t('adm.rLock'))}
          ${toggle('showLadder', t('adm.rLadder'))}
          ${toggle('shuffleOptions', t('adm.rShuffle'))}
          <button class="btn sm" data-cmd="restart" style="margin-top:6px">${t('adm.restart')}</button>
        </div>
      </div>
    </div>`;
  if (html !== lastLiveHtml) {
    $('#v-live').innerHTML = html;
    lastLiveHtml = html;
  }
}

$('#v-live').addEventListener('click', async (e) => {
  const b = e.target.closest('button, [data-setcorrect]');
  if (!b || !live) return;
  const d = b.dataset;
  if (d.cmd === 'restart' && !confirm(t('adm.cRestart'))) return;
  if (d.cmd) return cmd(d.cmd, d.sec ? { sec: +d.sec } : {});
  if (d.goto) return cmd('goto', { index: +d.goto });
  if (d.setcorrect !== undefined) {
    const qi = live.index;
    if (+d.setcorrect === live.quiz.questions[qi].correct) return;
    if (confirm(t('adm.cCorrect', { l: LETTERS[d.setcorrect] }) + (live.revealedSet.includes(qi) ? t('adm.cRescore') : ''))) cmd('setCorrect', { qIndex: qi, correct: +d.setcorrect });
    return;
  }
  if (d.kick && confirm(t('adm.cKick'))) return cmd('kick', { playerId: d.kick });
  if (d.clear) return cmd('clearAnswer', { playerId: d.clear });
  if (d.adj) {
    const v = prompt(t('adm.pAdjust'));
    if (v && !isNaN(+v)) cmd('adjust', { playerId: d.adj, delta: +v });
    return;
  }
  if (b.id === 'copyLink') {
    await navigator.clipboard?.writeText(playerLink(live.code)).catch(() => {});
    return toast('adm.copied');
  }
  if (b.id === 'results') return downloadResults(live.code);
  if (b.id === 'endGame') {
    if (live.phase !== 'ended') return confirm(t('adm.cEnd')) && cmd('end');
    if (confirm(t('adm.cCloseGame'))) {
      await api('DELETE', `/api/games/${live.code}`);
      clearLive();
      showLibrary();
    }
  }
  if (b.id === 'editQ') openLiveEdit();
});
$('#v-live').addEventListener('change', (e) => {
  const k = e.target.dataset.set;
  if (k) cmd('setting', { key: k, value: e.target.checked });
});

function openLiveEdit() {
  const qi = live.index;
  const q = structuredClone(live.quiz.questions[qi]);
  const dlg = $('#dlg');
  const draw = () => {
    dlg.innerHTML = `<div class="dh"><h3>${t('adm.editLive', { n: qi + 1 })}</h3><button class="btn ghost sm" data-close>✕</button></div>
      <div class="db" id="liveEd">${qEditor(q, qi).replace('card qed', 'qed')}</div>
      <div class="df"><button class="btn" data-close>${t('adm.cancel')}</button><button class="btn primary" id="liveSave">${t('adm.updateLive')}</button></div>`;
    $$('[data-act=up],[data-act=down],[data-act=delq]', dlg).forEach((x) => x.remove());
  };
  draw();
  dlg.onclick = (e) => {
    if (e.target.closest('[data-close]')) return dlg.close();
    if (e.target.id === 'liveSave') {
      const nq = readQuestion($('#liveEd .qed'));
      if (!nq.text || nq.options.some((o) => !o)) return toast('adm.fillAll', true);
      cmd('updateQuestion', { qIndex: qi, question: nq });
      dlg.close();
      return;
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = $('#liveEd .qed');
    const res = questionAction(btn, card, () => [readQuestion(card)]);
    if (res) {
      Object.assign(q, res[0]);
      draw();
    }
  };
  dlg.showModal();
}

// host keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (!live || view !== 'live' || $('#dlg').open) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  const map = { o: 'showOptions', l: 'lock', r: 'reveal', f: 'fifty', p: 'poll', n: 'next' };
  if (k === ' ') {
    e.preventDefault();
    cmd(live.timer.running ? 'pause' : 'start');
  } else if (k === 'b') cmd(live.phase === 'leaderboard' ? 'backToQuestion' : 'leaderboard');
  else if (map[k]) cmd(map[k]);
});

(function tick() {
  const n = $('#aclock');
  if (n && live) {
    n.textContent = clock.label();
    const bar = $('#atbar');
    bar.firstElementChild.style.transform = `scaleX(${clock.frac()})`;
    bar.classList.toggle('warn', clock.secs() <= 5 && live.timer.running);
  }
  requestAnimationFrame(tick);
})();
