// One live game: players, current question, timer, lifelines, scoring.
import crypto from 'crypto';
import { normalizeQuestion } from './store.js';

const LIVE_PHASES = new Set(['ready', 'live', 'locked', 'revealed']);

export class Game {
  constructor(code, quiz, onChange) {
    this.code = code;
    this.quiz = structuredClone(quiz);
    this.onChange = onChange;
    this.players = new Map();
    this.settings = { speedBonus: true, lockIn: true, showLadder: true, shuffleOptions: false };
    this.createdAt = Date.now();
    this.lastActivity = Date.now();
    this.reset();
  }

  changed() {
    this.lastActivity = Date.now();
    this.onChange?.(this);
  }

  // Option order a player sees for question qi. Same player + question always gives the same order.
  order(p, qi = this.index) {
    const q = this.quiz.questions[qi];
    const idx = q ? q.options.map((_, i) => i) : [];
    if (!this.settings.shuffleOptions || !p) return idx;
    let seed = 2166136261;
    for (const ch of `${this.code}:${p.id}:${qi}`) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0), (seed ^= seed >>> 13), (seed >>> 0) / 4294967296);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  }

  reset() {
    clearTimeout(this._t);
    this.index = -1;
    this.phase = 'lobby';
    this.optionsVisible = false;
    this.hidden = [];
    this.showPoll = false;
    this.revealed = new Set();
    this.timer = { duration: 0, remaining: 0, endsAt: 0, running: false };
    for (const p of this.players.values()) {
      p.answers = {};
      p.adjust = 0;
    }
  }

  get q() {
    return this.quiz.questions[this.index] || null;
  }

  // ---------- players ----------
  join(name, playerId) {
    name = String(name || '').trim().slice(0, 24);
    if (playerId && this.players.has(playerId)) return this.players.get(playerId);
    if (!name) throw new Error('err.enterName');
    const taken = [...this.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase());
    if (taken) throw new Error('err.nameTaken');
    const p = { id: crypto.randomBytes(6).toString('hex'), name, answers: {}, adjust: 0, sockets: new Set(), joinedAt: Date.now() };
    this.players.set(p.id, p);
    return p;
  }

  answer(playerId, choice) {
    const p = this.players.get(playerId);
    const q = this.q;
    if (!p || !q) throw new Error('err.noQuestion');
    if (!this.accepting()) throw new Error(this.phase === 'live' ? 'err.paused' : 'err.closed');
    if (p.answers[this.index]) throw new Error('err.already');
    if (typeof choice === 'string' && /^\d+$/.test(choice)) choice = +choice;
    if (!Number.isInteger(choice) || choice < 0 || choice >= q.options.length) throw new Error('err.invalid');
    choice = this.order(p)[choice]; // phone shows shuffled options -> back to the real option
    if (this.hidden.includes(choice)) throw new Error('err.invalid');
    const frac = this.timer.duration ? this.remaining() / this.timer.duration : 0;
    p.answers[this.index] = { choice, frac: Math.max(0, Math.min(1, frac)), ms: this.timer.duration - this.remaining() };
  }

  // ---------- scoring (derived, so editing a question re-scores it) ----------
  gain(qi, a) {
    const q = this.quiz.questions[qi];
    if (!q || !a || !this.revealed.has(qi) || a.choice !== q.correct) return 0;
    const bonus = this.settings.speedBonus ? Math.round(q.points * 0.5 * a.frac) : 0;
    return q.points + bonus;
  }
  score(p) {
    let s = p.adjust || 0;
    for (const [qi, a] of Object.entries(p.answers)) s += this.gain(+qi, a);
    return s;
  }
  ranking() {
    return [...this.players.values()]
      .map((p) => ({
        id: p.id,
        name: p.name,
        score: this.score(p),
        correct: Object.entries(p.answers).filter(([qi, a]) => this.revealed.has(+qi) && a.choice === this.quiz.questions[+qi]?.correct).length,
        online: p.sockets.size > 0,
      }))
      .sort((a, b) => b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name))
      .map((r, i) => ({ ...r, rank: i + 1 }));
  }

  // ---------- timer ----------
  remaining() {
    return this.timer.running ? Math.max(0, this.timer.endsAt - Date.now()) : this.timer.remaining;
  }
  accepting() {
    return this.phase === 'live' && this.timer.running;
  }
  schedule() {
    clearTimeout(this._t);
    this._t = setTimeout(() => {
      this.lock();
      this.changed();
    }, Math.max(0, this.timer.endsAt - Date.now()) + 30);
  }
  startTimer() {
    if (!this.q || !['ready', 'live', 'locked'].includes(this.phase)) return;
    if (this.phase === 'locked' && this.timer.remaining <= 0) return;
    this.phase = 'live';
    this.optionsVisible = true;
    if (this.timer.running) return;
    this.timer.endsAt = Date.now() + this.timer.remaining;
    this.timer.running = true;
    this.schedule();
  }
  pause() {
    if (!this.timer.running) return;
    this.timer.remaining = this.remaining();
    this.timer.running = false;
    clearTimeout(this._t);
  }
  addTime(sec) {
    const ms = Math.round(sec * 1000);
    if (this.timer.running) {
      this.timer.endsAt = Math.max(Date.now(), this.timer.endsAt + ms);
      this.schedule();
    } else {
      this.timer.remaining = Math.max(0, this.timer.remaining + ms);
    }
    this.timer.duration = Math.max(1000, this.timer.duration + ms, this.remaining());
  }
  lock() {
    this.pause();
    if (this.phase === 'live' || this.phase === 'ready') this.phase = 'locked';
  }

  // ---------- host commands ----------
  goto(i) {
    if (i < 0 || i >= this.quiz.questions.length) return;
    clearTimeout(this._t);
    this.index = i;
    this.phase = 'ready';
    this.optionsVisible = false;
    this.hidden = [];
    this.showPoll = false;
    const ms = this.q.time * 1000;
    this.timer = { duration: ms, remaining: ms, endsAt: 0, running: false };
  }

  command(cmd) {
    const q = this.q;
    switch (cmd.type) {
      case 'goto':
        this.goto(+cmd.index);
        break;
      case 'next':
        if (this.index + 1 < this.quiz.questions.length) this.goto(this.index + 1);
        else this.command({ type: 'end' });
        break;
      case 'prev':
        if (this.index > 0) this.goto(this.index - 1);
        break;
      case 'showOptions':
        if (q) this.optionsVisible = true;
        break;
      case 'start':
        this.startTimer();
        break;
      case 'pause':
        this.pause();
        break;
      case 'resume':
        if (this.phase === 'live') this.startTimer();
        break;
      case 'addTime':
        if (q) this.addTime(+cmd.sec || 0);
        break;
      case 'resetTimer':
        if (q && this.phase !== 'revealed') {
          this.pause();
          this.timer.remaining = this.timer.duration = q.time * 1000;
        }
        break;
      case 'lock':
        this.lock();
        break;
      case 'fifty': {
        if (!q || this.hidden.length || q.options.length < 3) break;
        const wrong = q.options.map((_, i) => i).filter((i) => i !== q.correct);
        const keep = wrong[Math.floor(Math.random() * wrong.length)];
        this.hidden = wrong.filter((i) => i !== keep);
        // anyone who picked a removed option keeps their (wrong) answer
        break;
      }
      case 'poll':
        this.showPoll = !this.showPoll;
        break;
      case 'reveal':
        if (!q) break;
        this.lock();
        this.phase = 'revealed';
        this.optionsVisible = true;
        this.revealed.add(this.index);
        break;
      case 'unreveal':
        if (!q) break;
        this.revealed.delete(this.index);
        this.phase = 'locked';
        break;
      case 'leaderboard':
        this.pause();
        this.phase = 'leaderboard';
        break;
      case 'backToQuestion':
        if (q) this.phase = this.revealed.has(this.index) ? 'revealed' : this.timer.remaining > 0 ? 'ready' : 'locked';
        break;
      case 'end':
        this.pause();
        this.phase = 'ended';
        break;
      case 'lobby':
        this.pause();
        this.phase = 'lobby';
        break;
      case 'restart':
        this.reset();
        break;
      case 'kick':
        this.players.delete(cmd.playerId);
        break;
      case 'adjust': {
        const p = this.players.get(cmd.playerId);
        if (p) p.adjust = (p.adjust || 0) + (Math.round(+cmd.delta) || 0);
        break;
      }
      case 'clearAnswer': {
        const p = this.players.get(cmd.playerId);
        if (p) delete p.answers[this.index];
        break;
      }
      case 'setCorrect': {
        const tq = this.quiz.questions[+cmd.qIndex];
        if (tq && +cmd.correct >= 0 && +cmd.correct < tq.options.length) tq.correct = +cmd.correct;
        break;
      }
      case 'updateQuestion': {
        const qi = +cmd.qIndex;
        if (!this.quiz.questions[qi]) break;
        this.quiz.questions[qi] = normalizeQuestion({ ...this.quiz.questions[qi], ...cmd.question }, qi);
        break;
      }
      case 'setting':
        if (Object.hasOwn(this.settings, cmd.key)) this.settings[cmd.key] = !!cmd.value;
        break;
      default:
        throw new Error('err.unknown');
    }
  }

  // ---------- views ----------
  distribution() {
    const q = this.q;
    if (!q) return [];
    const counts = q.options.map(() => 0);
    for (const p of this.players.values()) {
      const a = p.answers[this.index];
      if (a) counts[a.choice]++;
    }
    return counts;
  }
  answeredCount() {
    let n = 0;
    for (const p of this.players.values()) if (p.answers[this.index]) n++;
    return n;
  }
  timerView() {
    return { duration: this.timer.duration, remaining: this.remaining(), running: this.timer.running };
  }
  ladder() {
    return this.quiz.questions.map((q, i) => ({ points: q.points, state: i < this.index ? 'done' : i === this.index ? 'current' : 'next' }));
  }

  publicView() {
    const q = this.q;
    const showQ = q && LIVE_PHASES.has(this.phase);
    const revealed = this.phase === 'revealed';
    const showPoll = this.showPoll || revealed;
    return {
      code: this.code,
      title: this.quiz.title,
      phase: this.phase,
      index: this.index,
      total: this.quiz.questions.length,
      settings: this.settings,
      question: showQ
        ? {
            text: q.text,
            options: this.optionsVisible ? q.options : null,
            points: q.points,
            explanation: revealed ? q.explanation : '',
            correct: revealed ? q.correct : null,
          }
        : null,
      hidden: this.hidden,
      showPoll: this.showPoll,
      optionsVisible: this.optionsVisible,
      accepting: this.accepting(),
      timer: this.timerView(),
      poll: showQ && showPoll ? this.distribution() : null,
      answered: this.answeredCount(),
      playerCount: this.players.size,
      leaderboard: ['leaderboard', 'ended'].includes(this.phase) ? this.ranking().slice(0, 10) : null,
    };
  }

  playerView(p) {
    const base = this.publicView();
    const rank = this.ranking().find((r) => r.id === p.id);
    const a = p.answers[this.index];
    const ord = this.order(p);
    const shown = (i) => (i === null || i === undefined ? i : ord.indexOf(i));
    if (base.question && this.settings.shuffleOptions) {
      base.question = {
        ...base.question,
        options: base.question.options && ord.map((i) => base.question.options[i]),
        correct: shown(base.question.correct),
      };
      base.hidden = base.hidden.map(shown);
      base.poll = null;
    }
    return {
      ...base,
      me: {
        id: p.id,
        name: p.name,
        score: rank?.score ?? 0,
        rank: rank?.rank ?? null,
        answer: a ? shown(a.choice) : null,
        gained: this.phase === 'revealed' && a ? this.gain(this.index, a) : null,
      },
    };
  }

  // CSV: one row per player, one column per question (the letter they picked, ✓ when right).
  resultsCsv() {
    const L = 'ABCDEF';
    const cell = (v) => {
      let t = String(v ?? '');
      // a name like "=HYPERLINK(...)" must not run as an Excel formula
      if (typeof v === 'string' && /^[=+\-@\t\r]/.test(t)) t = `'${t}`;
      return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
    const qs = this.quiz.questions;
    const head = ['Rank', 'Name', 'Score', 'Correct', 'Answered', ...qs.map((_, i) => `Q${i + 1}`)];
    const rows = this.ranking().map((r) => {
      const p = this.players.get(r.id);
      const answered = Object.keys(p.answers).length;
      return [
        r.rank,
        r.name,
        r.score,
        r.correct,
        answered,
        ...qs.map((q, i) => {
          const a = p.answers[i];
          if (!a) return '';
          return L[a.choice] + (this.revealed.has(i) ? (a.choice === q.correct ? ' ✓' : ' ✗') : '');
        }),
      ];
    });
    const key = ['', 'Right answer', '', '', '', ...qs.map((q) => L[q.correct])];
    return [head, key, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
  }

  screenView() {
    return {
      ...this.publicView(),
      ladder: this.ladder(),
      players: [...this.players.values()].map((p) => p.name),
    };
  }

  adminView() {
    const ranking = this.ranking();
    return {
      ...this.publicView(),
      quiz: this.quiz,
      ladder: this.ladder(),
      poll: this.q ? this.distribution() : null,
      revealedSet: [...this.revealed],
      players: ranking.map((r) => {
        const a = this.players.get(r.id).answers[this.index];
        return { ...r, answer: a ? a.choice : null, ms: a ? a.ms : null };
      }),
    };
  }
}
