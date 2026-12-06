import express from 'express';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import multer from 'multer';
import QRCode from 'qrcode';
import { extractSlides } from './lib/pptx.js';
import { readQuestionsFromFile, parseQuestions, linesFromText, linesFromDocx } from './lib/parse.js';
import { generateFromContent, sectionsFromLines } from './lib/generate.js';
import * as store from './lib/store.js';
import { Game } from './lib/game.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '1928';

const app = express();
app.set('trust proxy', true); // behind a hosting proxy, so req.protocol says https
const server = http.createServer(app);
const io = new Server(server);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } });

app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(here, 'public'), { extensions: ['html'] })); // "/" serves the landing page (index.html)

function lanUrls() {
  if (process.env.PUBLIC_URL) return [process.env.PUBLIC_URL.replace(/\/$/, '')];
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      // virtual adapters (VirtualBox, VMware, Hyper-V, WSL, Docker) go last
      const virtual = /virtual|vmware|vbox|vethernet|wsl|docker|hyper-v|loopback/i.test(name);
      found.push({ url: `http://${a.address}:${PORT}`, score: (virtual ? 0 : 2) + (/^(wi-?fi|wlan|en|eth)/i.test(name) ? 1 : 0) });
    }
  }
  found.sort((a, b) => b.score - a.score);
  return found.length ? found.map((f) => f.url) : [`http://localhost:${PORT}`];
}

const requireAdmin = (req, res, next) =>
  req.get('x-admin-pin') === ADMIN_PIN ? next() : res.status(401).json({ error: 'err.pin' });
const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => res.status(400).json({ error: e.message }));

// ---------- REST ----------
// The join address shown on the big screen and in the QR code.
// Opened as localhost -> the computer's Wi-Fi address (phones on the same network).
// Opened through a real web address (Render, Railway, a domain...) -> that same address.
app.get('/api/info', (req, res) => {
  const host = req.get('host') || '';
  const local = /^(localhost|127\.|\[::1\])/i.test(host);
  if (process.env.PUBLIC_URL || local) return res.json({ urls: lanUrls() });
  res.json({ urls: [`${req.protocol}://${host}`] });
});
app.get('/api/qr', wrap(async (req, res) => {
  const svg = await QRCode.toString(String(req.query.text || ''), { type: 'svg', margin: 0, color: { dark: '#0E0F12', light: '#0000' } });
  res.type('image/svg+xml').send(svg);
}));
app.post('/api/login', (req, res) => (req.body?.pin === ADMIN_PIN ? res.json({ ok: true }) : res.status(401).json({ error: 'err.pin' })));

app.get('/api/quizzes', requireAdmin, wrap(async (_, res) => res.json(await store.list())));
app.get('/api/quizzes/:id', requireAdmin, wrap(async (req, res) => {
  const q = await store.get(req.params.id);
  q ? res.json(q) : res.status(404).json({ error: 'err.notFound' });
}));
app.post('/api/quizzes', requireAdmin, wrap(async (req, res) => res.json(await store.create(req.body || {}))));
app.put('/api/quizzes/:id', requireAdmin, wrap(async (req, res) => {
  const q = await store.update(req.params.id, req.body || {});
  q ? res.json(q) : res.status(404).json({ error: 'err.notFound' });
}));
app.delete('/api/quizzes/:id', requireAdmin, wrap(async (req, res) => res.json({ ok: await store.remove(req.params.id) })));

// Messages that travel to the browser are translation keys (see public/i18n.js).
function finishImport({ questions, problems }, time) {
  if (!questions.length) throw new Error('err.noQuestions');
  return {
    questions: questions.map((q) => ({ ...q, time: q.time || time })),
    note: problems.length ? 'note.check' : null,
    noteArgs: problems.length ? { list: problems.join(', ') } : null,
  };
}

// Upload a file that already contains questions (or, with mode=content, plain notes).
app.post('/api/upload', requireAdmin, upload.single('file'), wrap(async (req, res) => {
  if (!req.file) throw new Error('err.noFile');
  // multer hands over file names as latin1; turn them back into UTF-8 (Hindi/Gujarati file names)
  const name = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
  const time = Math.max(5, +req.body.time || 30);
  const title = (req.body.title || '').trim() || name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
  let result;
  let how = 'file';
  if (req.body.mode === 'content') {
    how = 'notes';
    let slides;
    if (/\.pptx$/i.test(name)) slides = await extractSlides(req.file.buffer);
    else if (/\.docx$/i.test(name)) slides = sectionsFromLines(await linesFromDocx(req.file.buffer));
    else if (/\.(txt|md)$/i.test(name)) slides = sectionsFromLines(linesFromText(req.file.buffer.toString('utf8')));
    else throw new Error('err.notesTypes');
    const made = generateFromContent(slides, { count: req.body.count, lang: req.body.lang });
    result = { questions: made.questions.map((q) => ({ ...q, time })), note: 'note.notes', noteArgs: null };
  } else {
    result = finishImport(await readQuestionsFromFile(name, req.file.buffer), time);
  }
  const quiz = await store.create({ title, source: { file: name, how, note: result.note, noteArgs: result.noteArgs }, questions: result.questions });
  res.json(quiz);
}));

// Paste questions as text.
app.post('/api/import-text', requireAdmin, wrap(async (req, res) => {
  const time = Math.max(5, +req.body?.time || 30);
  const result = finishImport(parseQuestions(linesFromText(req.body?.text || '')), time);
  const quiz = await store.create({
    title: (req.body?.title || '').trim() || 'Quiz',
    source: { file: null, how: 'paste', note: result.note, noteArgs: result.noteArgs },
    questions: result.questions,
  });
  res.json(quiz);
}));

// ---------- live games ----------
const games = new Map();

function sendAll(game) {
  io.to(`admin:${game.code}`).emit('admin:state', game.adminView());
  io.to(`screen:${game.code}`).emit('screen:state', game.screenView());
  for (const p of game.players.values()) {
    for (const sid of p.sockets) io.to(sid).emit('player:state', game.playerView(p));
  }
}
// Coalesce bursts (e.g. 50 answers in one second) into one update.
function onChange(game) {
  if (game._pending) return;
  game._pending = setTimeout(() => {
    game._pending = null;
    sendAll(game);
  }, 60);
}

function newCode() {
  let code;
  do code = String(Math.floor(1000 + Math.random() * 9000));
  while (games.has(code));
  return code;
}

app.get('/api/games', requireAdmin, (_, res) =>
  res.json([...games.values()].map((g) => ({ code: g.code, title: g.quiz.title, players: g.players.size, phase: g.phase, createdAt: g.createdAt }))),
);
app.post('/api/games', requireAdmin, wrap(async (req, res) => {
  const quiz = await store.get(req.body?.quizId);
  if (!quiz) throw new Error('err.notFound');
  if (!quiz.questions.length) throw new Error('err.emptyQuiz');
  const code = newCode();
  games.set(code, new Game(code, quiz, onChange));
  res.json({ code });
}));
app.delete('/api/games/:code', requireAdmin, (req, res) => {
  const g = games.get(req.params.code);
  if (g) {
    g.command({ type: 'end' });
    sendAll(g);
    games.delete(req.params.code);
  }
  res.json({ ok: true });
});
// Scores and every answer, as a spreadsheet (opens in Excel; UTF-8 so Hindi/Gujarati names survive).
app.get('/api/games/:code/results.csv', requireAdmin, (req, res) => {
  const g = games.get(req.params.code);
  if (!g) return res.status(404).json({ error: 'err.gameNotFound' });
  const safe = g.quiz.title.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 60) || 'quiz';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="results-${g.code}.csv"; filename*=UTF-8''${encodeURIComponent(`${safe} results.csv`)}`);
  res.send('﻿' + g.resultsCsv());
});

// Games nobody has touched for 12 hours are removed so memory doesn't grow forever.
setInterval(() => {
  const cutoff = Date.now() - 12 * 3600 * 1000;
  for (const [code, g] of games) if ((g.lastActivity || g.createdAt) < cutoff) games.delete(code);
}, 3600 * 1000).unref();

io.on('connection', (socket) => {
  socket.on('admin:join', ({ code, pin } = {}, ack) => {
    const g = games.get(String(code));
    if (pin !== ADMIN_PIN) return ack?.({ error: 'err.pin' });
    if (!g) return ack?.({ error: 'err.gameNotFound' });
    socket.data = { role: 'admin', code: g.code };
    socket.join(`admin:${g.code}`);
    ack?.({ ok: true, state: g.adminView() });
  });

  socket.on('admin:cmd', (cmd = {}, ack) => {
    const g = socket.data?.role === 'admin' && games.get(socket.data.code);
    if (!g) return ack?.({ error: 'err.notConnected' });
    try {
      if (cmd.type === 'kick') {
        const p = g.players.get(cmd.playerId);
        for (const sid of p?.sockets || []) io.to(sid).emit('player:kicked');
      }
      g.command(cmd);
      onChange(g);
      ack?.({ ok: true });
    } catch (e) {
      ack?.({ error: e.message });
    }
  });

  socket.on('screen:join', ({ code } = {}, ack) => {
    const g = games.get(String(code));
    if (!g) return ack?.({ error: 'err.gameNotFound' });
    socket.data = { role: 'screen', code: g.code };
    socket.join(`screen:${g.code}`);
    ack?.({ ok: true, state: g.screenView() });
  });

  socket.on('player:join', ({ code, name, playerId } = {}, ack) => {
    const g = games.get(String(code).trim());
    if (!g) return ack?.({ error: 'err.noGame' });
    try {
      const p = g.join(name, playerId);
      // this phone was in another game before: let go of it there
      const prev = socket.data?.role === 'player' && games.get(socket.data.code)?.players.get(socket.data.playerId);
      if (prev && prev !== p) prev.sockets.delete(socket.id);
      p.sockets.add(socket.id);
      socket.data = { role: 'player', code: g.code, playerId: p.id };
      onChange(g);
      ack?.({ ok: true, playerId: p.id, state: g.playerView(p) });
    } catch (e) {
      ack?.({ error: e.message });
    }
  });

  socket.on('player:answer', ({ choice } = {}, ack) => {
    const { code, playerId } = socket.data || {};
    const g = games.get(code);
    if (!g || !g.players.has(playerId)) return ack?.({ error: 'err.notInGame' });
    try {
      g.answer(playerId, choice);
      onChange(g);
      ack?.({ ok: true });
    } catch (e) {
      ack?.({ error: e.message });
    }
  });

  socket.on('disconnect', () => {
    const { code, playerId } = socket.data || {};
    const g = games.get(code);
    const p = g?.players.get(playerId);
    if (p) {
      p.sockets.delete(socket.id);
      onChange(g);
    }
  });
});

server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.error(`\n  Port ${PORT} is already in use. QuizManch (or another app) is probably already running.`);
  console.error(`  Open http://localhost:${PORT} in the browser, or close the other window first.`);
  console.error(`  To use a different port instead: set PORT=3001 (PowerShell: $env:PORT="3001") and run npm start again.\n`);
  process.exit(1);
});

server.listen(PORT, () => {
  if (process.env.QUIET) return console.log(`listening ${PORT}`);
  console.log('\n  QuizManch is running\n');
  console.log(`  Admin control room   http://localhost:${PORT}/admin   (PIN: ${ADMIN_PIN === '1928' ? '1928 — change with ADMIN_PIN' : 'set via ADMIN_PIN'})`);
  console.log(`  Big screen           http://localhost:${PORT}/screen`);
  console.log(`  Players join at      ${lanUrls().join('  or  ')}\n`);
});
