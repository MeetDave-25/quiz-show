// Quiz library, saved to data/quizzes.json
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

// QUIZ_DATA_DIR lets you keep the library somewhere else (the tests use a temporary folder).
const DIR = process.env.QUIZ_DATA_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DIR, 'quizzes.json');

// Game-show style ladder: points rise with each question.
export const LADDER = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000];
export const ladderPoints = (i) => LADDER[i] ?? LADDER[LADDER.length - 1];

let cache = null;
const id = () => crypto.randomBytes(5).toString('hex');

async function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(FILE, 'utf8'));
  } catch {
    cache = [];
  }
  return cache;
}
async function save() {
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(FILE + '.tmp', JSON.stringify(cache, null, 2));
  await fs.rename(FILE + '.tmp', FILE);
}

export function normalizeQuestion(q, i = 0) {
  let options = (Array.isArray(q.options) ? q.options : []).map((o) => String(o ?? '').slice(0, 200)).slice(0, 6);
  while (options.length < 2) options.push('');
  const correct = Number.isInteger(+q.correct) && +q.correct >= 0 && +q.correct < options.length ? +q.correct : 0;
  return {
    id: q.id || id(),
    text: String(q.text ?? '').slice(0, 500),
    options,
    correct,
    time: Math.max(5, Math.min(600, Math.round(+q.time || 30))),
    points: Math.max(0, Math.round(q.points === undefined || q.points === '' ? ladderPoints(i) : +q.points || 0)),
    explanation: String(q.explanation ?? '').slice(0, 500),
    slide: q.slide ? +q.slide || null : null,
    ...(q.flag ? { flag: String(q.flag).slice(0, 200) } : {}),
    ...(q.flag && q.flagArg && typeof q.flagArg === 'object' ? { flagArg: { a: String(q.flagArg.a ?? '').slice(0, 200) } } : {}),
  };
}

export function normalizeQuiz(q) {
  return {
    id: q.id || id(),
    title: String(q.title || 'Untitled quiz').slice(0, 120),
    source: q.source || null,
    createdAt: q.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    questions: (q.questions || []).map(normalizeQuestion),
  };
}

const summary = (q) => ({
  id: q.id,
  title: q.title,
  source: q.source,
  createdAt: q.createdAt,
  updatedAt: q.updatedAt,
  count: q.questions.length,
});

export async function list() {
  return (await load()).map(summary).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export async function get(qid) {
  return (await load()).find((q) => q.id === qid) || null;
}
export async function create(data) {
  const quiz = normalizeQuiz({ ...data, id: undefined });
  (await load()).push(quiz);
  await save();
  return quiz;
}
export async function update(qid, data) {
  const all = await load();
  const i = all.findIndex((q) => q.id === qid);
  if (i < 0) return null;
  all[i] = normalizeQuiz({ ...all[i], ...data, id: qid, createdAt: all[i].createdAt });
  await save();
  return all[i];
}
export async function remove(qid) {
  const all = await load();
  const i = all.findIndex((q) => q.id === qid);
  if (i < 0) return false;
  all.splice(i, 1);
  await save();
  return true;
}
