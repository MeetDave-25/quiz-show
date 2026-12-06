// End to end: starts the real server on a spare port with an empty, temporary library,
// then drives it like the browser pages do (HTTP + sockets).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import JSZip from 'jszip';

const PIN = 'test-pin';
const PORT = 3900 + Math.floor(Math.random() * 90);
const BASE = `http://localhost:${PORT}`;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'quizstage-test-'));
const serverFile = new URL('../server.js', import.meta.url);
let server;
const sockets = [];

before(async () => {
  server = spawn(process.execPath, [serverFile.pathname.replace(/^\/([A-Za-z]:)/, '$1')], {
    env: { ...process.env, PORT: String(PORT), ADMIN_PIN: PIN, QUIET: '1', QUIZ_DATA_DIR: DATA, PUBLIC_URL: BASE },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => String(d).includes('listening') && resolve());
    server.on('exit', (c) => reject(new Error(`server exited (${c})`)));
  });
});
after(() => {
  for (const s of sockets) s.close();
  server?.kill();
  fs.rmSync(DATA, { recursive: true, force: true });
});

// ---------- helpers ----------
const api = async (method, url, body, pin = PIN) => {
  const isForm = body instanceof FormData;
  const res = await fetch(BASE + url, {
    method,
    headers: { ...(pin ? { 'x-admin-pin': pin } : {}), ...(body && !isForm ? { 'content-type': 'application/json' } : {}) },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text, headers: res.headers };
};
const upload = (name, content, fields = {}) => {
  const fd = new FormData();
  fd.append('file', new Blob([content]), name);
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return api('POST', '/api/upload', fd);
};
const connect = () =>
  new Promise((resolve) => {
    const s = io(BASE, { transports: ['websocket'], forceNew: true });
    sockets.push(s);
    s.on('connect', () => resolve(s));
  });
const call = (s, ev, data) => new Promise((resolve) => s.emit(ev, data, resolve));
// wait for the next state that matches
const until = (s, ev, pred = () => true, ms = 3000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => (s.off(ev, on), reject(new Error(`timeout waiting for ${ev}`))), ms);
    const on = (st) => pred(st) && (clearTimeout(timer), s.off(ev, on), resolve(st));
    s.on(ev, on);
  });
async function docx(paras) {
  const body = paras.map((t) => `<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`).join('');
  const zip = new JSZip();
  zip.file('word/document.xml', `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`);
  return zip.generateAsync({ type: 'nodebuffer' });
}

// ---------- pages ----------
test('pages load: landing, player, admin, big screen, translations', async () => {
  for (const [url, marker] of [
    ['/', 'land.joinT'],
    ['/play', 'play.join'],
    ['/admin', 'adm.loginH'],
    ['/screen', 'scr.title'],
    ['/i18n.js', 'export function t'],
  ]) {
    const r = await api('GET', url, null, null);
    assert.equal(r.status, 200, url);
    assert.ok(r.text.includes(marker), `${url} is missing ${marker}`);
  }
  assert.equal((await api('GET', '/samples/quiz-format-sample.docx', null, null)).status, 200);
});

// ---------- admin API ----------
test('admin API needs the PIN', async () => {
  assert.deepEqual((await api('GET', '/api/quizzes', null, null)).json, { error: 'err.pin' });
  assert.equal((await api('GET', '/api/quizzes', null, 'wrong')).status, 401);
  assert.equal((await api('POST', '/api/login', { pin: 'nope' }, null)).status, 401);
  assert.equal((await api('POST', '/api/login', { pin: PIN }, null)).status, 200);
});

test('upload the Word sample: 7 questions, saved in the library folder', async () => {
  const buf = fs.readFileSync(new URL('../public/samples/quiz-format-sample.docx', import.meta.url));
  const r = await upload('quiz-format-sample.docx', buf, { time: '25' });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.json.questions.length, 7);
  assert.equal(r.json.title, 'quiz format sample');
  assert.ok(r.json.questions.every((q) => q.time === 25 || q.time === 20));
  assert.ok(fs.existsSync(path.join(DATA, 'quizzes.json')));
});

test('Gujarati file name and text come through intact', async () => {
  const text = 'પ્રશ્ન ૧. ભારતનું રાષ્ટ્રીય પક્ષી?\n(ક) કાગડો\n(ખ) મોર\n(ગ) પોપટ\nજવાબ: ખ\n';
  const r = await upload('ગુજરાતી ક્વિઝ.txt', Buffer.from(text, 'utf8'));
  assert.equal(r.status, 200, r.text);
  assert.equal(r.json.title, 'ગુજરાતી ક્વિઝ');
  assert.equal(r.json.questions[0].options[r.json.questions[0].correct], 'મોર');
});

test('a file with an unclear answer is imported with a check note', async () => {
  const r = await api('POST', '/api/import-text', { text: '1. Pick\nA) x\nB) y\n\n2. Two\nA) p\nB) q\nAnswer: B', title: 'Check me' });
  assert.equal(r.status, 200);
  assert.equal(r.json.source.note, 'note.check');
  assert.deepEqual(r.json.source.noteArgs, { list: '1' });
  assert.equal(r.json.questions[0].flag, 'flag.noAnswer');
});

test('bad uploads give error keys, not crashes', async () => {
  assert.deepEqual((await upload('photo.png', Buffer.from('x'))).json, { error: 'err.badType' });
  assert.deepEqual((await upload('old.ppt', Buffer.from('x'))).json, { error: 'err.oldFormat' });
  assert.deepEqual((await upload('broken.pptx', Buffer.from('not a zip'))).json, { error: 'err.badPptx' });
  assert.deepEqual((await api('POST', '/api/import-text', { text: 'no questions here' })).json, { error: 'err.noQuestions' });
  assert.deepEqual((await api('POST', '/api/upload', new FormData())).json, { error: 'err.noFile' });
});

test('"only notes" builds questions in the chosen language', async () => {
  const buf = await docx([
    'Solar System',
    'The Sun is the star at the centre of our Solar System.',
    'Jupiter is the largest planet and has dozens of moons.',
    'Mars is called the Red Planet because of iron oxide.',
    'The Moon',
    'The Moon is the only natural satellite of the Earth.',
    'Craters on the Moon were made by meteorite impacts.',
  ]);
  const r = await upload('notes.docx', buf, { mode: 'content', count: '3', lang: 'gu' });
  assert.equal(r.status, 200, r.text);
  assert.ok(r.json.questions.length >= 1);
  assert.ok(r.json.questions.every((q) => /[઀-૿]/.test(q.text)), JSON.stringify(r.json.questions.map((q) => q.text)));
});

// ---------- a whole live game ----------
test('live game: join, answer, reveal, kick, rejoin, results, close', async () => {
  const quiz = (
    await api('POST', '/api/quizzes', {
      title: 'Live test',
      questions: [
        { text: 'Two plus two?', options: ['3', '4', '5'], correct: 1, time: 30, points: 100 },
        { text: 'Sky?', options: ['Blue', 'Green'], correct: 0, time: 30, points: 200 },
      ],
    })
  ).json;
  assert.deepEqual((await api('POST', '/api/games', { quizId: 'nope' })).json, { error: 'err.notFound' });
  const { code } = (await api('POST', '/api/games', { quizId: quiz.id })).json;
  assert.match(code, /^\d{4}$/);

  const admin = await connect();
  assert.deepEqual(await call(admin, 'admin:join', { code, pin: 'wrong' }), { error: 'err.pin' });
  assert.deepEqual(await call(admin, 'admin:join', { code: '0000', pin: PIN }), { error: 'err.gameNotFound' });
  assert.equal((await call(admin, 'admin:join', { code, pin: PIN })).ok, true);

  const screen = await connect();
  assert.equal((await call(screen, 'screen:join', { code })).ok, true);

  const p1 = await connect();
  const p2 = await connect();
  assert.deepEqual(await call(p1, 'player:join', { code: '0000', name: 'X' }), { error: 'err.noGame' });
  const j1 = await call(p1, 'player:join', { code, name: 'Asha' });
  const j2 = await call(p2, 'player:join', { code, name: 'રવિ' });
  assert.ok(j1.ok && j2.ok);
  const p3 = await connect();
  assert.deepEqual(await call(p3, 'player:join', { code, name: 'ASHA' }), { error: 'err.nameTaken' });

  // a random socket can't run the show or answer
  assert.deepEqual(await call(p3, 'admin:cmd', { type: 'next' }), { error: 'err.notConnected' });
  assert.deepEqual(await call(p3, 'player:answer', { choice: 0 }), { error: 'err.notInGame' });

  // the big screen sees both players in the lobby
  await until(screen, 'screen:state', (s) => s.players.length === 2);

  assert.ok((await call(admin, 'admin:cmd', { type: 'next' })).ok);
  assert.ok((await call(admin, 'admin:cmd', { type: 'start' })).ok);
  await until(p1, 'player:state', (s) => s.accepting);
  assert.ok((await call(p1, 'player:answer', { choice: 1 })).ok);
  assert.ok((await call(p2, 'player:answer', { choice: 0 })).ok);
  assert.deepEqual(await call(p1, 'player:answer', { choice: 1 }), { error: 'err.already' });
  assert.deepEqual(await call(admin, 'admin:cmd', { type: 'nonsense' }), { error: 'err.unknown' });

  const waitP1 = until(p1, 'player:state', (s) => s.phase === 'revealed');
  const waitP2 = until(p2, 'player:state', (s) => s.phase === 'revealed');
  await call(admin, 'admin:cmd', { type: 'reveal' });
  const [r1, r2] = await Promise.all([waitP1, waitP2]);
  assert.ok(r1.me.gained >= 100, `Asha gained ${r1.me.gained}`);
  assert.equal(r2.me.gained, 0);
  assert.equal(r1.question.correct, 1);

  // results spreadsheet (needs the PIN)
  assert.equal((await api('GET', `/api/games/${code}/results.csv`, null, null)).status, 401);
  const csv = await api('GET', `/api/games/${code}/results.csv`);
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('content-type'), /text\/csv/);
  // (fetch's .text() hides a BOM, so look at the raw bytes)
  const raw = new Uint8Array(await (await fetch(`${BASE}/api/games/${code}/results.csv`, { headers: { 'x-admin-pin': PIN } })).arrayBuffer());
  assert.deepEqual([...raw.slice(0, 3)], [0xef, 0xbb, 0xbf], 'CSV starts with a BOM so Excel reads UTF-8');
  assert.ok(csv.text.includes('Asha') && csv.text.includes('રવિ'));
  assert.ok(csv.text.includes('B ✓'));

  // refresh: same player comes back on a new connection with the saved id
  p1.close();
  const p1b = await connect();
  const back = await call(p1b, 'player:join', { code, playerId: j1.playerId });
  assert.equal(back.playerId, j1.playerId);
  assert.ok(back.state.me.score >= 100);

  // kick
  const kicked = new Promise((resolve) => p2.on('player:kicked', resolve));
  await call(admin, 'admin:cmd', { type: 'kick', playerId: j2.playerId });
  await kicked;
  await until(admin, 'admin:state', (s) => s.players.length === 1);

  // the running game shows in the library, then closes
  const games = (await api('GET', '/api/games')).json;
  assert.ok(games.some((g) => g.code === code && g.players === 1));
  assert.ok((await api('DELETE', `/api/games/${code}`)).json.ok);
  assert.ok(!(await api('GET', '/api/games')).json.some((g) => g.code === code));
  assert.deepEqual(await call(p1b, 'player:answer', { choice: 0 }), { error: 'err.notInGame' });
});

test('quiz library: edit, then delete', async () => {
  const q = (await api('POST', '/api/quizzes', { title: 'Temp', questions: [{ text: 'A?', options: ['x', 'y'], correct: 1 }] })).json;
  const edited = (await api('PUT', `/api/quizzes/${q.id}`, { ...q, title: 'Renamed' })).json;
  assert.equal(edited.title, 'Renamed');
  assert.equal(edited.questions[0].correct, 1);
  assert.ok((await api('DELETE', `/api/quizzes/${q.id}`)).json.ok);
  assert.equal((await api('GET', `/api/quizzes/${q.id}`)).status, 404);
});
