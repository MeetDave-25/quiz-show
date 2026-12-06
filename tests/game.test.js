// The game engine: rules a host relies on during a live show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../lib/game.js';
import { normalizeQuiz } from '../lib/store.js';

const QUIZ = normalizeQuiz({
  title: 'Test quiz',
  questions: [
    { text: 'Q1', options: ['a', 'b', 'c', 'd'], correct: 1, time: 10, points: 100 },
    { text: 'Q2', options: ['w', 'x', 'y', 'z'], correct: 3, time: 10, points: 200 },
    { text: 'Q3', options: ['yes', 'no'], correct: 0, time: 10, points: 300 },
  ],
});

function setup() {
  const g = new Game('1234', QUIZ, () => {});
  g.settings.speedBonus = false; // exact points make the maths easy to check
  const asha = g.join('Asha');
  const ravi = g.join('Ravi');
  return { g, asha, ravi };
}
const open = (g, i = 0) => {
  g.command({ type: 'goto', index: i });
  g.command({ type: 'start' });
};
const done = (g) => clearTimeout(g._t);

test('joining: names are required and unique (any letter case); rejoin keeps the same player', () => {
  const { g, asha } = setup();
  assert.throws(() => g.join('  '), { message: 'err.enterName' });
  assert.throws(() => g.join('asha'), { message: 'err.nameTaken' });
  assert.equal(g.join('', asha.id), asha);
  assert.equal(g.join('पूजा').name, 'पूजा');
});

test('answers only count while the clock runs, and only once', () => {
  const { g, asha, ravi } = setup();
  g.command({ type: 'goto', index: 0 });
  assert.throws(() => g.answer(asha.id, 1), { message: 'err.closed' }); // still "ready"
  g.command({ type: 'start' });
  g.answer(asha.id, 1);
  assert.throws(() => g.answer(asha.id, 2), { message: 'err.already' });
  g.command({ type: 'pause' });
  assert.throws(() => g.answer(ravi.id, 0), { message: 'err.paused' });
  g.command({ type: 'lock' });
  assert.throws(() => g.answer(ravi.id, 0), { message: 'err.closed' });
  done(g);
});

test('bad answers are rejected (null, empty, out of range, text)', () => {
  const { g, asha } = setup();
  open(g);
  for (const bad of [null, undefined, '', -1, 4, 1.5, 'b', {}, []]) {
    assert.throws(() => g.answer(asha.id, bad), { message: 'err.invalid' }, `accepted ${JSON.stringify(bad)}`);
  }
  g.answer(asha.id, '1'); // a numeric string is fine
  assert.equal(g.players.get(asha.id).answers[0].choice, 1);
  done(g);
});

test('scores appear only after reveal; changing the right answer re-scores', () => {
  const { g, asha, ravi } = setup();
  open(g);
  g.answer(asha.id, 1); // right
  g.answer(ravi.id, 2); // wrong
  assert.equal(g.score(g.players.get(asha.id)), 0);
  g.command({ type: 'reveal' });
  assert.equal(g.score(g.players.get(asha.id)), 100);
  assert.equal(g.score(g.players.get(ravi.id)), 0);
  g.command({ type: 'setCorrect', qIndex: 0, correct: 2 });
  assert.equal(g.score(g.players.get(asha.id)), 0);
  assert.equal(g.score(g.players.get(ravi.id)), 100);
  g.command({ type: 'adjust', playerId: asha.id, delta: 50 });
  assert.equal(g.score(g.players.get(asha.id)), 50);
  done(g);
});

test('speed bonus adds up to +50%', () => {
  const { g, asha } = setup();
  g.settings.speedBonus = true;
  open(g);
  g.answer(asha.id, 1); // instant answer -> nearly the full bonus
  g.command({ type: 'reveal' });
  const s = g.score(g.players.get(asha.id));
  assert.ok(s > 140 && s <= 150, `score was ${s}`);
  done(g);
});

test('50:50 hides two wrong options, never the right one, and they cannot be picked', () => {
  const { g, asha } = setup();
  open(g);
  g.command({ type: 'fifty' });
  assert.equal(g.hidden.length, 2);
  assert.ok(!g.hidden.includes(QUIZ.questions[0].correct));
  assert.throws(() => g.answer(asha.id, g.hidden[0]), { message: 'err.invalid' });
  done(g);
});

test('the clock locks answers by itself when it runs out', async () => {
  const quiz = normalizeQuiz({ title: 't', questions: [{ text: 'Q', options: ['a', 'b'], correct: 0, time: 5 }] });
  const g = new Game('9999', quiz, () => {});
  g.command({ type: 'goto', index: 0 });
  g.timer.remaining = g.timer.duration = 150; // speed the test up
  g.command({ type: 'start' });
  assert.equal(g.phase, 'live');
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(g.phase, 'locked');
  assert.equal(g.accepting(), false);
});

test('players never see the right answer before the reveal', () => {
  const { g, asha } = setup();
  open(g);
  const v = g.playerView(g.players.get(asha.id));
  assert.equal(v.question.correct, null);
  assert.equal(v.question.explanation, '');
  g.command({ type: 'reveal' });
  assert.equal(g.playerView(g.players.get(asha.id)).question.correct, 1);
  done(g);
});

test('options stay hidden from phones until the host shows them or starts the clock', () => {
  const { g, asha } = setup();
  g.command({ type: 'goto', index: 0 });
  assert.equal(g.playerView(g.players.get(asha.id)).question.options, null);
  g.command({ type: 'showOptions' });
  assert.deepEqual(g.playerView(g.players.get(asha.id)).question.options, ['a', 'b', 'c', 'd']);
});

test('shuffled options: each phone gets its own order, and a tap still scores the real option', () => {
  const { g } = setup();
  g.command({ type: 'setting', key: 'shuffleOptions', value: true });
  // enough players that at least one order differs from A B C D
  const people = Array.from({ length: 12 }, (_, i) => g.join(`P${i}`));
  open(g);
  let differs = false;
  for (const p of people) {
    const v = g.playerView(p);
    const shown = v.question.options;
    assert.deepEqual([...shown].sort(), ['a', 'b', 'c', 'd']);
    if (shown.join() !== 'a,b,c,d') differs = true;
    // the same phone asks again -> same order
    assert.deepEqual(g.playerView(p).question.options, shown);
    // tap the button that shows the right text ("b")
    g.answer(p.id, shown.indexOf('b'));
    assert.equal(g.players.get(p.id).answers[0].choice, 1);
    assert.equal(g.playerView(p).me.answer, shown.indexOf('b'));
  }
  assert.ok(differs, 'shuffle never changed the order');
  g.command({ type: 'reveal' });
  for (const p of people) {
    const v = g.playerView(p);
    assert.equal(v.question.options[v.question.correct], 'b');
    assert.equal(v.me.gained, 100);
  }
  done(g);
});

test('settings only accept known switches', () => {
  const { g } = setup();
  g.command({ type: 'setting', key: '__proto__', value: true });
  g.command({ type: 'setting', key: 'hack', value: true });
  assert.deepEqual(Object.keys(g.settings).sort(), ['lockIn', 'showLadder', 'shuffleOptions', 'speedBonus']);
  assert.throws(() => g.command({ type: 'selfDestruct' }), { message: 'err.unknown' });
});

test('kick removes the player; restart clears scores', () => {
  const { g, asha, ravi } = setup();
  open(g);
  g.answer(asha.id, 1);
  g.command({ type: 'reveal' });
  g.command({ type: 'kick', playerId: ravi.id });
  assert.equal(g.players.size, 1);
  g.command({ type: 'restart' });
  assert.equal(g.phase, 'lobby');
  assert.equal(g.score(g.players.get(asha.id)), 0);
});

test('next walks through questions then ends the game', () => {
  const { g } = setup();
  for (let i = 0; i < 3; i++) {
    g.command({ type: 'next' });
    assert.equal(g.index, i);
  }
  g.command({ type: 'next' });
  assert.equal(g.phase, 'ended');
  assert.ok(g.playerView([...g.players.values()][0]).leaderboard);
});

test('results CSV: header, answer key, one row per player, safe against formulas', () => {
  const { g, asha } = setup();
  const evil = g.join('=HYPERLINK("x")');
  open(g);
  g.answer(asha.id, 1);
  g.answer(evil.id, 0);
  g.command({ type: 'reveal' });
  const csv = g.resultsCsv();
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], 'Rank,Name,Score,Correct,Answered,Q1,Q2,Q3');
  assert.equal(lines[1], ',Right answer,,,,B,D,A');
  assert.equal(lines.length, 2 + 3);
  assert.match(lines[2], /^1,Asha,100,1,1,B ✓,,$/);
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`), csv);
  done(g);
});

test('editing a question live keeps it valid', () => {
  const { g } = setup();
  g.command({ type: 'updateQuestion', qIndex: 0, question: { text: 'New', options: ['p', 'q', 'r'], correct: 9 } });
  const q = g.quiz.questions[0];
  assert.equal(q.text, 'New');
  assert.equal(q.correct, 0); // out-of-range answer falls back to A
});
