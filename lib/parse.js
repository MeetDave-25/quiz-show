// Reads questions that are already written in a file. No AI: plain pattern matching.
//
// Understands the usual ways people write MCQs, for example:
//
//   1. What is the capital of France?        Q1) ...   Question 1: ...
//   A) Berlin   B. Madrid   (c) Paris   d: Rome   (one per line, or all on one line)
//   Answer: C                                  Ans: (c)   Correct answer: Paris
//   Explanation: Paris has been ...            (optional)
//   Time: 20   Points: 500                      (optional)
//
// The right answer can also be marked with a *, a ✓, "(correct)", bold text,
// or an answer key at the end ("Answer key: 1-C, 2-A, 3-D").
// Tables work too: Question | A | B | C | D | Answer.
// In PowerPoint, one slide per question also works: title = question, bullets = options.
import JSZip from 'jszip';
import { decode, extractSlides } from './pptx.js';

const BREAK = { brk: true };

// ---------- readers: every format becomes a list of lines ----------
// line = { text, bold?, list? (Word list level), kind? ('q' | 'o' forced) } or BREAK

export async function linesFromDocx(buffer) {
  let zip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('err.badDocx');
  }
  const xml = await zip.file('word/document.xml')?.async('string');
  if (!xml) throw new Error('err.badDocx');

  const para = (p) => {
    let text = '';
    let allBold = true;
    let any = false;
    for (const r of p.matchAll(/<w:r[\s>][\s\S]*?<\/w:r>/g)) {
      const rPr = /<w:rPr>[\s\S]*?<\/w:rPr>/.exec(r[0])?.[0] || '';
      const bold = /<w:b(?:\s+w:val="(?:1|true|on)")?\s*\/>/.test(rPr) || /<w:highlight\b/.test(rPr);
      let t = '';
      for (const x of r[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\b[^>]*\/>|<w:cr\/>/g)) {
        if (x[1] !== undefined) t += decode(x[1]);
        else if (x[0].startsWith('<w:tab')) t += ' ';
        else t += '\n';
      }
      if (t.trim()) {
        any = true;
        if (!bold) allBold = false;
      }
      text += t;
    }
    const num = /<w:numPr>([\s\S]*?)<\/w:numPr>/.exec(p);
    const list = num ? +(/<w:ilvl w:val="(\d+)"/.exec(num[1])?.[1] ?? 0) : null;
    return text.split('\n').map((t) => ({ text: t, bold: any && allBold, list }));
  };
  const cellText = (c) => [...c.matchAll(/<w:p[\s>][\s\S]*?<\/w:p>/g)].flatMap((p) => para(p[0]).map((l) => l.text)).join(' ').trim();

  const lines = [];
  for (const m of xml.matchAll(/<w:tbl[\s>][\s\S]*?<\/w:tbl>|<w:p[\s>][\s\S]*?<\/w:p>/g)) {
    if (m[0].startsWith('<w:tbl')) {
      const rows = [...m[0].matchAll(/<w:tr[\s>][\s\S]*?<\/w:tr>/g)].map((r) => [...r[0].matchAll(/<w:tc[\s>][\s\S]*?<\/w:tc>/g)].map((c) => cellText(c[0])));
      lines.push(...tableToLines(rows));
    } else lines.push(...para(m[0]));
  }
  return lines;
}

export async function linesFromPptx(buffer) {
  const slides = await extractSlides(buffer);
  const lines = [];
  for (const s of slides) {
    for (const t of s.tables) lines.push(...tableToLines(t));
    let sl = s.lines.map((l) => ({ ...l }));
    // "One slide = one question" layout: title is the question, plain bullets are the options.
    const meta = (t) => RE.ans.test(t) || RE.expl.test(t) || RE.time.test(t) || RE.points.test(t);
    const hasLetters = sl.some((l) => RE.opt.test(clean(l.text)) || inlineOptions(clean(l.text)));
    const head = sl.find((l) => l.title) || (sl.length >= 3 ? sl[0] : null);
    const opts = sl.filter((l) => l !== head && !meta(l.text));
    const looksLikeQuestion =
      head && (/[?？]\s*$/.test(head.text) || opts.some((l) => l.bold || MARK_END.test(l.text)) || sl.some((l) => RE.ans.test(l.text) || RE.ansHi.test(l.text)));
    if (looksLikeQuestion && !hasLetters && opts.length >= 2 && opts.length <= 6 && opts.every((l) => l.text.length <= 160) && !RE.qnum.test(clean(head.text)) && !RE.num.test(clean(head.text))) {
      head.kind = 'q';
      opts.forEach((l) => (l.kind = 'o'));
    }
    lines.push(...sl, BREAK);
  }
  return lines;
}

export function linesFromText(text) {
  return String(text).replace(/\r/g, '').split('\n').map((t) => ({ text: t }));
}

export function linesFromCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  const s = String(text).replace(/\r/g, '');
  const sep = (s.split('\n')[0].match(/;/g) || []).length > (s.split('\n')[0].match(/,/g) || []).length ? ';' : s.includes('\t') && !s.includes(',') ? '\t' : ',';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) row.push(cell), (cell = '');
    else if (c === '\n') row.push(cell), rows.push(row), (row = []), (cell = '');
    else cell += c;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  return tableToLines(rows.filter((r) => r.some((c) => c.trim())));
}

// Table rows -> lines. Recognises Question | A | B | C | D | Answer layouts (with or without a header row).
function tableToLines(rows) {
  if (!rows.length) return [];
  const head = rows[0].map((c) => c.toLowerCase().trim());
  const qCol = head.findIndex((h) => /question|^q$|^ques|प्रश्न|सवाल|પ્રશ્ન|સવાલ/.test(h));
  if (qCol >= 0) {
    const col = (re) => head.findIndex((h, i) => i !== qCol && re.test(h));
    const OPT_HEAD = rx(String.raw`^(?:option|opt\.?|choice|विकल्प|વિકલ્પ)?\s*\(?(?:[a-f]|\d|\L)\)?$`, 'i');
    const optCols = head.map((h, i) => (i !== qCol && OPT_HEAD.test(h) ? i : -1)).filter((i) => i >= 0);
    const aCol = col(/answer|correct|key|^ans|उत्तर|जवाब|સાચો|જવાબ|ઉત્તર/);
    const eCol = col(/explan|reason|solution|note|व्याख्या|कारण|સમજૂતી|કારણ/);
    const tCol = col(/time|sec|समय|સમય/);
    const pCol = col(/point|mark|score|अंक|ગુણ/);
    const out = [];
    for (const r of rows.slice(1)) {
      if (!r[qCol]?.trim()) continue;
      out.push({ text: r[qCol], kind: 'q' });
      for (const i of optCols) if (r[i]?.trim()) out.push({ text: r[i], kind: 'o' });
      if (aCol >= 0 && r[aCol]?.trim()) out.push({ text: `Answer: ${r[aCol]}` });
      if (eCol >= 0 && r[eCol]?.trim()) out.push({ text: `Explanation: ${r[eCol]}` });
      if (tCol >= 0 && r[tCol]?.trim()) out.push({ text: `Time: ${r[tCol]}` });
      if (pCol >= 0 && r[pCol]?.trim()) out.push({ text: `Points: ${r[pCol]}` });
      out.push(BREAK);
    }
    return out;
  }
  // No header: rows of [question, opt, opt, (opt, opt,) answer-letter]
  const looksLikeQ = rows.filter((r) => r.length >= 4).length >= Math.max(1, rows.length * 0.6);
  if (looksLikeQ) {
    const out = [];
    for (const r of rows) {
      const cells = r.map((c) => c.trim());
      while (cells.length && !cells.at(-1)) cells.pop();
      if (cells.length < 3 || !cells[0]) continue;
      let ans = null;
      if (rx(String.raw`^\(?\L\)?$|^\d$`, 'i').test(cells.at(-1)) && cells.length >= 4) ans = cells.pop();
      out.push({ text: cells[0], kind: 'q' });
      for (const c of cells.slice(1)) out.push({ text: c, kind: 'o' });
      if (ans) out.push({ text: `Answer: ${ans}` });
      out.push(BREAK);
    }
    return out;
  }
  return rows.flatMap((r) => r.map((c) => ({ text: c }))).concat(BREAK);
}

// ---------- the parser ----------
// Option letters people use: A B C D, Hindi क ख ग घ or अ ब स द, Gujarati ક ખ ગ ઘ or અ બ ક ડ.
const SETS = ['abcdef', 'कखगघङच', 'अबसद', 'કખગઘઙચ', 'અબકડ'];
// Digits: ASCII, Devanagari (०-९) and Gujarati (૦-૯).
const D = '[0-9\\u0966-\\u096F\\u0AE6-\\u0AEF]';
const L = `[a-fA-F${SETS.slice(1).join('')}]`;
// write patterns with \d and \L; they become "any digit" and "any option letter"
const rx = (src, flags = '') => new RegExp(src.replace(/\\d/g, D).replace(/\\L/g, L), flags);
export const toNum = (s) =>
  +String(s)
    .replace(/[०-९]/g, (c) => c.charCodeAt(0) - 0x966)
    .replace(/[૦-૯]/g, (c) => c.charCodeAt(0) - 0xae6)
    .replace(/,/g, '');
// "not followed by another letter" (\b does not understand Hindi/Gujarati)
const END = '(?![A-Za-z\\u0900-\\u0AFF])';

const RE = {
  qnum: rx(String.raw`^(?:q(?:uestion|ues|ue|n)?\s*\.?\s*(?:no\.?\s*)?|प्र(?:श्न)?\s*\.?\s*(?:सं\.?|संख्या|क्रमांक)?\s*|પ્ર(?:શ્ન)?\s*\.?\s*(?:નં\.?|ક્રમાંક|નંબર)?\s*)(\d{1,3})\s*[.):\-]?\s*(.*)$`, 'i'),
  num: rx(String.raw`^(\d{1,3})\s*[.)](?!\d)\s*(.+)$`),
  qmark: /^q\s*[.:]\s*(.+)$/i,
  opt: rx(String.raw`^[\(\[]?(\L)\s*(?:[\)\].:]|\s-)\s*(.+)$`, 'i'),
  ans: /^(?:the\s+)?(?:correct\s+|right\s+)?(?:ans(?:wer)?|correct(?:\s+(?:answer|option))?|right\s+answer)\b\s*(?:is\b)?\s*[:\-.=)]?\s*(.+)$/i,
  // Hindi / Gujarati answer lines need a ":" or "(" after the word, so "उत्तर प्रदेश ..." stays a question
  ansHi: /^(?:(?:सही|उचित|સાચો|સાચું|સાચા|યોગ્ય)\s*(?:उत्तर|जवाब|विकल्प|જવાબ|ઉત્તર|વિકલ્પ)|उत्तर|जवाब|જવાબ|ઉત્તર)\s*(?:है|છે)?\s*(?:[:\-.=)]\s*|(?=[\(\[]))(.+)$/,
  expl: /^(?:explanation|explain|reason|hint|solution|व्याख्या|स्पष्टीकरण|कारण|हल|સમજૂતી|સમજણ|સ્પષ્ટતા|કારણ|ઉકેલ)\s*[:\-]\s*(.+)$/i,
  time: rx(String.raw`^(?:time|timer|seconds|time\s*limit|समय|સમય)\s*[:\-]\s*(\d{1,3})\s*(?:s|sec|secs|seconds|सेकंड|સેકન્ડ)?\.?$`, 'i'),
  points: rx(String.raw`^(?:points?|marks?|score|prize|अंक|पॉइंट|ગુણ|માર્ક્સ?|પોઈન્ટ)\s*[:\-]\s*((?:\d|,){1,9})\.?$`, 'i'),
  keyHead: /^(?:answer\s*key|answers|key|solutions|उत्तर\s*(?:कुंजी|माला)|उत्तरमाला|जवाब\s*(?:कुंजी|सूची)|જવાબ\s*(?:ચાવી|સૂચિ)|ઉત્તર\s*(?:ચાવી|વહી)|ઉત્તરવહી)\s*[:\-]?\s*(.*)$/i,
  pair: rx(String.raw`(\d{1,3})\s*[.):\-=]?\s*\(?(\L)${END}\)?`, 'gi'),
  pairOne: rx(String.raw`\d\s*[.):\-=]?\s*\(?\L${END}`, 'i'),
};
const MARK_END = /\s*(?:\*+|✓|✔|✅|☑|\((?:correct|right|ans(?:wer)?|सही|સાચો|સાચું)\)|\[(?:correct|right|ans(?:wer)?|सही|સાચો|સાચું)\]|<-+\s*(?:correct|answer)?)\s*$/i;
const MARK_START = /^(?:\*+|✓|✔|✅|☑)\s*/;

const clean = (t) =>
  String(t ?? '')
    .replace(/[  -​]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[•●▪■◦○➢➤►▶◆◇–—·]\s*/, '')
    .replace(/^-\s+/, '');
// the letter set where letter l stands at position i (ક is 1st in ક ખ ગ but 3rd in અ બ ક ડ)
const setFor = (l, i) => SETS.find((s) => s.indexOf(String(l).toLowerCase()) === i) || null;
// position of an option letter; `set` settles letters that appear in two sets
function letterIdx(l, set) {
  l = String(l).toLowerCase();
  if (set && set.includes(l)) return set.indexOf(l);
  const s = SETS.find((x) => x.includes(l));
  return s ? s.indexOf(l) : -1;
}
const INLINE = rx(String.raw`(^|\s)[\(\[]?(\L)\s*[\)\].:]\s+`, 'g');

// "A) one B) two C) three" on a single line -> {before, opts, set}
function inlineOptions(t) {
  const marks = [...t.matchAll(INLINE)];
  // keep only the run that goes A, B, C ... in order
  const seq = [];
  let set = null;
  const upper = (l) => l === l.toUpperCase();
  for (const m of marks) {
    if (!seq.length) {
      if ((set = setFor(m[2], 0))) seq.push(m);
    } else if (set.indexOf(m[2].toLowerCase()) === seq.length && upper(m[2]) === upper(seq[0][2])) seq.push(m);
  }
  if (seq.length < 2) return null;
  const opts = seq.map((m, i) => t.slice(m.index + m[0].length, i + 1 < seq.length ? seq[i + 1].index : t.length).trim());
  if (opts.some((o) => !o)) return null;
  return { before: t.slice(0, seq[0].index).trim(), opts, set };
}

function prepareWordLists(lines) {
  const hasSub = lines.some((l) => l.list >= 1);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.list == null || l.kind || !clean(l.text)) continue;
    const t = clean(l.text);
    if (RE.opt.test(t) || RE.qnum.test(t) || RE.num.test(t) || RE.ans.test(t)) continue;
    if (hasSub) l.kind = l.list === 0 ? 'q' : 'o';
    else {
      // single-level lists: a run of 2+ items under a plain line = options; a lone item = question
      let a = i;
      let b = i;
      while (a > 0 && lines[a - 1].list != null) a--;
      while (b < lines.length - 1 && lines[b + 1].list != null) b++;
      const prevPlain = a > 0 && lines[a - 1].list == null && clean(lines[a - 1].text);
      l.kind = b > a && prevPlain ? 'o' : 'q';
    }
  }
}

const ANS_LETTER = rx(String.raw`^[\(\[]?(\L)[\)\]]?(?=$|[\s.:)\-,।])`, 'i');
const ANS_DIGIT = rx(String.raw`^(\d)(?=$|[\s.:)])`);

function resolveAnswer(q, raw) {
  let a = clean(raw)
    .replace(/^(?:is\s+)?(?:option|opt\.?|choice|विकल्प|વિકલ્પ)\s*/i, '')
    .replace(/(?:है|છે)$/, '')
    .replace(/[.।]$/, '')
    .trim();
  let m = ANS_LETTER.exec(a);
  if (m) {
    const i = letterIdx(m[1], q.set);
    if (i >= 0 && i < q.options.length) return i;
  }
  m = ANS_DIGIT.exec(a);
  if (m && toNum(m[1]) >= 1 && toNum(m[1]) <= q.options.length && !q.options.some((o) => clean(o) === a)) return toNum(m[1]) - 1;
  // letters + combining marks (Hindi/Gujarati vowel signs) + numbers
  const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  const na = norm(a);
  let i = q.options.findIndex((o) => norm(o) === na);
  if (i >= 0) return i;
  const hits = q.options.map((o, j) => (na && (norm(o).includes(na) || na.includes(norm(o))) ? j : -1)).filter((j) => j >= 0);
  return hits.length === 1 ? hits[0] : null;
}

export function parseQuestions(input) {
  const lines = input.map((l) => (l.brk ? l : { ...l }));
  prepareWordLists(lines);

  const out = [];
  const key = {};
  let cur = null; // question being filled (has options)
  let pending = null; // question text waiting for its options: {text, num, meta}
  let last = null; // last finished question (answer lines can come after it)
  let keyMode = false;
  let gap = false; // a blank line came before this one

  const close = () => {
    if (cur && cur.options.length >= 2) {
      out.push(cur);
      last = cur;
    }
    cur = null;
  };
  const ensure = () => {
    if (!cur) {
      cur = { text: pending?.text || '', num: pending?.num ?? null, options: [], marked: [], bold: [], answer: null, explanation: '', time: null, points: null, ...(pending?.meta || {}) };
      pending = null;
    }
    return cur;
  };
  const addOpt = (raw, bold = false) => {
    const q = ensure();
    let t = clean(raw);
    let marked = false;
    if (MARK_END.test(t)) (t = t.replace(MARK_END, '')), (marked = true);
    if (MARK_START.test(t)) (t = t.replace(MARK_START, '')), (marked = true);
    if (q.options.length >= 6) return;
    q.options.push(t.trim());
    q.marked.push(marked);
    q.bold.push(!!bold);
  };
  const addInline = (inl) => {
    if (!cur?.options.length) ensure().set = inl.set;
    inl.opts.forEach((o) => addOpt(o));
  };
  const metaTarget = () => cur || (pending ? (pending.meta ||= {}) : last);

  for (const ln of lines) {
    if (ln.brk) {
      close();
      pending = null;
      continue;
    }
    const t = clean(ln.text);
    if (!t) {
      gap = true;
      continue;
    }
    const hadGap = gap;
    gap = false;
    let m;

    if (keyMode) {
      const pairs = [...t.matchAll(RE.pair)];
      if (pairs.length) {
        for (const p of pairs) key[toNum(p[1])] = p[2];
        continue;
      }
      keyMode = false;
    }
    if ((m = RE.keyHead.exec(t)) && (!m[1] || RE.pairOne.test(m[1]))) {
      close();
      pending = null;
      keyMode = true;
      for (const p of (m[1] || '').matchAll(RE.pair)) key[toNum(p[1])] = p[2];
      continue;
    }
    if (ln.kind === 'q') {
      close();
      pending = { text: t.replace(RE.qnum, '$2').replace(RE.num, '$2') || t, num: null };
      continue;
    }
    if (ln.kind === 'o') {
      if (cur || pending) {
        addOpt(t, ln.bold);
        continue;
      }
    }
    if ((cur?.options.length || last) && ((m = RE.ans.exec(t)) || (m = RE.ansHi.exec(t)))) {
      const tq = cur && cur.options.length ? cur : last;
      if (tq === cur || !tq.answer) {
        tq.answer = m[1];
        continue;
      }
    }
    if ((m = RE.expl.exec(t)) && metaTarget()) {
      metaTarget().explanation = m[1];
      continue;
    }
    if ((m = RE.time.exec(t)) && metaTarget()) {
      metaTarget().time = toNum(m[1]);
      continue;
    }
    if ((m = RE.points.exec(t)) && metaTarget()) {
      metaTarget().points = toNum(m[1]);
      continue;
    }
    if ((m = RE.qnum.exec(t)) || (m = RE.num.exec(t)) || (m = RE.qmark.exec(t))) {
      // "1. B" inside an answer list is not a question
      if (m[2] !== undefined || RE.qmark.test(t)) {
        close();
        const num = RE.qmark.test(t) && !RE.qnum.test(t) ? null : toNum(m[1]);
        const text = (RE.qmark.test(t) && !RE.qnum.test(t) ? m[1] : m[2]) || '';
        const inl = inlineOptions(text);
        pending = { text: inl ? inl.before : text, num };
        if (inl) addInline(inl);
        continue;
      }
    }
    const inl = inlineOptions(t);
    if (inl) {
      if (inl.before) {
        if (cur?.options.length) close(), (pending = { text: inl.before, num: null });
        else if (pending) pending.text = pending.num != null ? `${pending.text} ${inl.before}`.trim() : inl.before;
        else pending = { text: inl.before, num: null };
      }
      if (cur || pending) {
        addInline(inl);
        continue;
      }
    }
    if ((m = RE.opt.exec(t)) && (cur || pending)) {
      const want = cur ? cur.options.length : 0;
      const ok = cur?.set ? letterIdx(m[1], cur.set) === want : !!setFor(m[1], want);
      if (ok) {
        if (!want) ensure().set = setFor(m[1], 0);
        addOpt(m[2], ln.bold);
        continue;
      }
    }
    // plain text
    if (cur?.options.length) {
      close();
      pending = { text: t, num: null };
    } else if (pending && (pending.num != null || (!hadGap && !/[?:.!]$/.test(pending.text)))) {
      pending.text = `${pending.text} ${t}`.trim();
    } else pending = { text: t, num: null };
  }
  close();

  // ---------- answers ----------
  const problems = [];
  const questions = out.map((q, i) => {
    let correct = null;
    let how = '';
    if (q.answer) correct = resolveAnswer(q, q.answer);
    const k = key[q.num ?? i + 1] ?? key[i + 1];
    if (correct === null && k) {
      const ki = letterIdx(k, q.set);
      correct = ki >= 0 && ki < q.options.length ? ki : null;
    }
    if (correct === null && q.marked.filter(Boolean).length === 1) correct = q.marked.indexOf(true);
    if (correct === null && q.bold.filter(Boolean).length === 1) correct = q.bold.indexOf(true);
    // flags are translation keys (public/i18n.js)
    let flag = null;
    if (correct === null) {
      flag = q.answer ? { flag: 'flag.noMatch', flagArg: { a: q.answer } } : { flag: 'flag.noAnswer' };
      problems.push(i + 1);
    }
    if (!q.text.trim()) flag = { flag: 'flag.noText' };
    return {
      text: q.text.replace(/\s+/g, ' ').trim(),
      options: q.options,
      correct: correct ?? 0,
      explanation: q.explanation || '',
      ...(q.time ? { time: q.time } : {}),
      ...(q.points !== null && q.points !== undefined ? { points: q.points } : {}),
      ...(flag || {}),
    };
  });
  return { questions, problems };
}

// ---------- entry point ----------
export async function readQuestionsFromFile(name, buffer) {
  const ext = (/\.([a-z0-9]+)$/i.exec(name)?.[1] || '').toLowerCase();
  let lines;
  if (ext === 'docx') lines = await linesFromDocx(buffer);
  else if (ext === 'pptx') lines = await linesFromPptx(buffer);
  else if (ext === 'txt' || ext === 'md') lines = linesFromText(buffer.toString('utf8'));
  else if (ext === 'csv' || ext === 'tsv') lines = linesFromCsv(buffer.toString('utf8'));
  else if (ext === 'doc' || ext === 'ppt') throw new Error('err.oldFormat');
  else throw new Error('err.badType');
  return parseQuestions(lines);
}
