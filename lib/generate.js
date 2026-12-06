// "Build from notes": makes simple questions out of plain text in a deck or document
// when the file has no questions written in it. Rule-based only, no AI.

// Question wording in the host's language.
const TEMPLATES = {
  en: { true: 'Which of these is true about "{x}"?', blank: 'Fill in the blank: "{x}"', topic: 'Which topic does this point belong to: "{x}"' },
  hi: { true: '"{x}" के बारे में इनमें से क्या सही है?', blank: 'खाली जगह भरें: "{x}"', topic: 'यह बात किस विषय से जुड़ी है: "{x}"' },
  gu: { true: '"{x}" વિશે આમાંથી શું સાચું છે?', blank: 'ખાલી જગ્યા પૂરો: "{x}"', topic: 'આ મુદ્દો કયા વિષયનો છે: "{x}"' },
};

// ---------- offline generator ----------
const STOP = new Set(
  'about above after again against along also although among because been before being below between both cannot could does doing during each every from further have having here into itself just more most much must only other over same should since some such than that their them then there these they this those through under until upon very were what when where which while whom whose will with within without would your yours often using used make made many like well also into onto across'.split(
    ' ',
  ),
);
// common Hindi / Gujarati filler words
for (const w of 'क्योंकि लेकिन इसलिए जिसके जिसकी जिन्हें जिससे होता होती होते सकता सकती किया करता करते इसके उसके इनके उनके पहले बाद साथ द्वारा અને પરંતુ કારણ કારણે જેથી એટલે એટલું હોય છે હતું હતી હતા સાથે પછી પહેલાં દ્વારા તેમના તેના આવે આવી કરે કરી'.split(' ')) STOP.add(w);

const shuffle = (a) => {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};
const pick = (arr, n, avoid = new Set()) => {
  const out = [];
  for (const x of shuffle(arr)) {
    const k = x.toLowerCase();
    if (avoid.has(k)) continue;
    avoid.add(k);
    out.push(x);
    if (out.length === n) break;
  }
  return out;
};
const clip = (s, n = 110) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

function keyword(sentence) {
  const words = [...sentence.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}%.-]*[\p{L}\p{M}\p{N}%]/gu)].map((m) => ({ w: m[0], at: m.index }));
  const cands = words.filter(({ w }) => (w.length >= 5 || /\d/.test(w)) && !STOP.has(w.toLowerCase()));
  if (!cands.length) return null;
  // Key terms: numbers and capitalised words mid-sentence, then longer words.
  const rank = ({ w, at }) => (/\d/.test(w) ? 8 : 0) + (at > 0 && /^\p{Lu}/u.test(w) ? 6 : 0) + Math.min(w.length, 12);
  cands.sort((a, b) => rank(b) - rank(a));
  return cands[0].w;
}
const kind = (w) => (/\d/.test(w) ? 'num' : /^\p{Lu}/u.test(w) ? 'cap' : 'low');

function generateBasic(slides, { count, lang }) {
  const say = (kind, x) => (TEMPLATES[lang] || TEMPLATES.en)[kind].replace('{x}', () => x);
  const usable = (b) => b.length >= 12 && b.length <= 220 && b.split(' ').length >= 3;
  const facts = [];
  for (const s of slides) for (const b of s.bullets) if (usable(b)) facts.push({ slide: s, text: b });
  // Speaker notes only when the slides themselves are thin.
  if (facts.length < count * 1.5) {
    for (const s of slides) for (const b of s.notes) if (usable(b)) facts.push({ slide: s, text: b });
  }
  const titles = [...new Set(slides.map((s) => s.title).filter((t) => t && t.length < 90))];
  const allKeywords = [...new Set(facts.map((f) => keyword(f.text)).filter(Boolean))];

  const makers = [
    // Which statement is about <title>?
    (f) => {
      if (!f.slide.title) return null;
      const others = facts.filter((o) => o.slide !== f.slide).map((o) => clip(o.text, 90));
      const d = pick(others, 3, new Set([clip(f.text, 90).toLowerCase()]));
      if (d.length < 3) return null;
      return { text: say('true', clip(f.slide.title, 70)), answer: clip(f.text, 90), distractors: d };
    },
    // Fill in the blank
    (f) => {
      const k = keyword(f.text);
      if (!k) return null;
      const same = allKeywords.filter((w) => kind(w) === kind(k));
      const d = pick(same.length >= 4 ? same : allKeywords, 3, new Set([k.toLowerCase()]));
      if (d.length < 3) return null;
      // word edges that also work for Hindi/Gujarati (\b only knows a-z)
      const esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const blanked = f.text.replace(new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${esc}(?![\\p{L}\\p{M}\\p{N}])`, 'u'), '_____');
      return { text: say('blank', clip(blanked, 150)), answer: k, distractors: d };
    },
    // Which topic does this point belong to?
    (f) => {
      if (!f.slide.title || titles.length < 4) return null;
      const d = pick(titles, 3, new Set([f.slide.title.toLowerCase()]));
      if (d.length < 3) return null;
      return { text: say('topic', clip(f.text, 120)), answer: f.slide.title, distractors: d };
    },
  ];

  const used = new Set();
  const questions = [];
  const pool = shuffle(facts);
  let round = 0;
  while (questions.length < count && round < 3) {
    for (const f of pool) {
      if (questions.length >= count) break;
      const key = f.text + '|' + round;
      if (used.has(f.text) && round === 0) continue;
      const q = makers[(questions.length + round) % makers.length](f) || makers.map((m) => m(f)).find(Boolean);
      if (!q || used.has(key)) continue;
      used.add(f.text);
      used.add(key);
      const options = shuffle([q.answer, ...q.distractors]);
      questions.push({
        text: q.text,
        options,
        correct: options.indexOf(q.answer),
        explanation: clip(f.text, 160),
        slide: f.slide.n,
      });
    }
    round++;
  }
  if (!questions.length) {
    throw new Error('err.notesThin');
  }
  return { title: slides[0]?.title || 'New quiz', questions };
}

// Word documents become "sections": a short or bold line starts a section, the paragraphs under it are its facts.
export function sectionsFromLines(lines) {
  const sections = [];
  let cur = { n: 1, title: '', bullets: [], notes: [] };
  for (const l of lines) {
    if (l.brk) continue;
    const t = String(l.text || '').replace(/\s+/g, ' ').trim();
    if (!t) continue;
    const heading = t.length < 70 && !/[.!?:;,।]$/.test(t) && (l.bold || t.split(' ').length <= 6);
    if (heading) {
      if (cur.title || cur.bullets.length) sections.push(cur);
      cur = { n: sections.length + 1, title: t, bullets: [], notes: [] };
    } else cur.bullets.push(t);
  }
  if (cur.title || cur.bullets.length) sections.push(cur);
  return sections;
}

export function generateFromContent(slides, { count = 10, lang = 'en' } = {}) {
  count = Math.max(1, Math.min(50, +count || 10));
  return generateBasic(slides, { count, lang });
}
