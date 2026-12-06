// Every piece of text exists in English, Hindi and Gujarati, and every key the code uses is defined.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LANGS, table, KEYS } from '../public/i18n.js';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const files = [
  'server.js',
  ...fs.readdirSync(path.join(root, 'lib')).map((f) => `lib/${f}`),
  ...fs.readdirSync(path.join(root, 'public')).filter((f) => /\.(js|html)$/.test(f) && f !== 'i18n.js').map((f) => `public/${f}`),
];
const source = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]));
const PREFIX = /['"`]((?:land|play|scr|adm|ph|b|err|note|flag)\.[A-Za-z0-9]+)['"`]/g;

test('three languages', () => {
  assert.deepEqual(Object.keys(LANGS), ['en', 'hi', 'gu']);
});

test('every key has a non-empty English, Hindi and Gujarati text', () => {
  for (const k of KEYS) {
    const row = table[k];
    assert.equal(row.length, 3, `${k} has ${row.length} languages`);
    row.forEach((s, i) => assert.ok(typeof s === 'string' && s.trim(), `${k} is empty in ${Object.keys(LANGS)[i]}`));
  }
});

test('Hindi and Gujarati texts are really translated (use their own script)', () => {
  // keys that are fine to look the same in every language
  const same = new Set(['b.fifty']);
  for (const k of KEYS) {
    if (same.has(k)) continue;
    const [, hi, gu] = table[k];
    assert.match(hi, /[ऀ-ॿ]/, `${k}: Hindi text has no Devanagari`);
    assert.match(gu, /[઀-૿]/, `${k}: Gujarati text has no Gujarati script`);
  }
});

test('placeholders like {n} are the same in all languages', () => {
  const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  for (const k of KEYS) {
    const [en, hi, gu] = table[k];
    assert.equal(ph(hi), ph(en), `${k}: Hindi placeholders differ`);
    assert.equal(ph(gu), ph(en), `${k}: Gujarati placeholders differ`);
  }
});

test('every key used in the code is defined', () => {
  const missing = [];
  for (const [f, src] of Object.entries(source)) {
    for (const m of src.matchAll(PREFIX)) if (!table[m[1]]) missing.push(`${f}: ${m[1]}`);
  }
  // keys built at run time: ph.<phase>
  for (const phase of ['lobby', 'ready', 'live', 'locked', 'revealed', 'leaderboard', 'ended']) if (!table[`ph.${phase}`]) missing.push(`ph.${phase}`);
  assert.deepEqual(missing, []);
});

test('no key is left unused', () => {
  const all = Object.values(source).join('\n');
  const unused = KEYS.filter((k) => !k.startsWith('ph.') && !all.includes(`'${k}'`) && !all.includes(`"${k}"`) && !all.includes(`\`${k}\``));
  assert.deepEqual(unused, []);
});
