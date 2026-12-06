// The question reader: every way people commonly write MCQs, in English, Hindi and Gujarati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import JSZip from 'jszip';
import { parseQuestions, linesFromText, linesFromCsv, readQuestionsFromFile, toNum } from '../lib/parse.js';

const fromText = (s) => parseQuestions(linesFromText(s));
const fromCsv = (s) => parseQuestions(linesFromCsv(s));
// what a host would check: question text, options, and which one is right
const brief = (r) => r.questions.map((q) => ({ text: q.text, options: q.options, answer: q.options[q.correct] }));
const sample = (ext) => fs.readFileSync(new URL(`../public/samples/quiz-format-sample.${ext}`, import.meta.url));

// A minimal Word file: one paragraph per item, {text, bold}
async function docx(paras) {
  const run = (text, bold) => `<w:r>${bold ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</w:t></w:r>`;
  const body = paras.map((p) => (typeof p === 'string' ? { text: p } : p)).map((p) => `<w:p>${run(p.text, p.bold)}</w:p>`).join('');
  const zip = new JSZip();
  zip.file('word/document.xml', `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`);
  return zip.generateAsync({ type: 'nodebuffer' });
}

test('classic numbered questions with Answer: lines, explanation, time and points', () => {
  const r = fromText(`Science Quiz

1. What is the capital of France?
A) Berlin
B) Madrid
C) Paris
D) Rome
Answer: C
Explanation: Paris is the capital.

2. Which planet is largest?
a. Mars
b. Jupiter
c. Venus
d. Earth
Ans: b

Q3) Water boils at?
(A) 90°C (B) 100°C (C) 80°C (D) 120°C
Correct answer: 100°C
Time: 15
Points: 500`);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(brief(r), [
    { text: 'What is the capital of France?', options: ['Berlin', 'Madrid', 'Paris', 'Rome'], answer: 'Paris' },
    { text: 'Which planet is largest?', options: ['Mars', 'Jupiter', 'Venus', 'Earth'], answer: 'Jupiter' },
    { text: 'Water boils at?', options: ['90°C', '100°C', '80°C', '120°C'], answer: '100°C' },
  ]);
  assert.equal(r.questions[0].explanation, 'Paris is the capital.');
  assert.equal(r.questions[2].time, 15);
  assert.equal(r.questions[2].points, 500);
});

test('answer marked with * or ✓ or (correct)', () => {
  const r = fromText(`Question 1: Who wrote Hamlet?
A. Shakespeare *
B. Dickens
C. Austen

Question 2: 2 + 2 = ?
A. 3
B. ✓ 4
C. 5

3. Sky colour?
A) Blue (correct)
B) Green`);
  assert.deepEqual(r.questions.map((q) => q.options[q.correct]), ['Shakespeare', '4', 'Blue']);
  // the mark itself is removed from the option text
  assert.ok(r.questions.every((q) => q.options.every((o) => !/[*✓]|correct/.test(o))));
});

test('answer key at the end of the file', () => {
  const r = fromText(`1. Sun rises in the?
A) North B) East C) West D) South
2. Fastest land animal?
A) Lion B) Cheetah C) Horse D) Deer

Answer key: 1-B, 2-B`);
  assert.deepEqual(r.questions.map((q) => q.options[q.correct]), ['East', 'Cheetah']);
});

test('unnumbered questions spread over two lines', () => {
  const r = fromText(`Which gas do plants take
in from the air?
A) Oxygen
B) Carbon dioxide
Answer: B`);
  assert.equal(r.questions[0].text, 'Which gas do plants take in from the air?');
  assert.equal(r.questions[0].correct, 1);
});

test('a question with no answer is kept but flagged with a translation key', () => {
  const r = fromText(`1. Pick one
A) x
B) y`);
  assert.deepEqual(r.problems, [1]);
  assert.equal(r.questions[0].flag, 'flag.noAnswer');
});

test('an answer that matches no option is flagged with what the file said', () => {
  const r = fromText(`1. Pick one
A) x
B) y
Answer: zzz`);
  assert.equal(r.questions[0].flag, 'flag.noMatch');
  assert.deepEqual(r.questions[0].flagArg, { a: 'zzz' });
});

test('Hindi: प्रश्न / उत्तर with क ख ग घ letters', () => {
  const r = fromText(`प्रश्न 1. भारत की राजधानी क्या है?
(क) मुंबई
(ख) दिल्ली
(ग) कोलकाता
(घ) चेन्नई
उत्तर: (ख)
व्याख्या: दिल्ली राजधानी है।
समय: २०`);
  assert.deepEqual(brief(r), [{ text: 'भारत की राजधानी क्या है?', options: ['मुंबई', 'दिल्ली', 'कोलकाता', 'चेन्नई'], answer: 'दिल्ली' }]);
  assert.equal(r.questions[0].explanation, 'दिल्ली राजधानी है।');
  assert.equal(r.questions[0].time, 20);
});

test('Hindi: अ ब स द letters, Devanagari digits and उत्तर कुंजी', () => {
  const r = fromText(`प्र.१ भारत का राष्ट्रीय पशु?
(अ) शेर (ब) बाघ (स) हाथी (द) मोर
प्र.२ सबसे बड़ा ग्रह?
(अ) मंगल
(ब) बृहस्पति
(स) शुक्र
(द) पृथ्वी

उत्तर कुंजी: १-ब, २-ब`);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.questions.map((q) => q.options[q.correct]), ['बाघ', 'बृहस्पति']);
});

test('Hindi: a question that starts with the word उत्तर is still a question', () => {
  const r = fromText(`1. 2 x 3 = ?
क) 5
ख) 6 (सही)
ग) 7

2. उत्तर प्रदेश की राजधानी क्या है?
क) पटना
ख) लखनऊ
ग) भोपाल
सही उत्तर है: लखनऊ`);
  assert.equal(r.questions.length, 2);
  assert.equal(r.questions[1].text, 'उत्तर प्रदेश की राजधानी क्या है?');
  assert.deepEqual(r.questions.map((q) => q.options[q.correct]), ['6', 'लखनऊ']);
});

test('Gujarati: પ્રશ્ન / જવાબ with ક ખ ગ ઘ and Gujarati digits', () => {
  const r = fromText(`પ્રશ્ન ૧. ગુજરાતની રાજધાની કઈ છે?
(ક) અમદાવાદ
(ખ) ગાંધીનગર
(ગ) સુરત
(ઘ) વડોદરા
જવાબ: (ખ)
સમજૂતી: ગાંધીનગર રાજધાની છે.
સમય: ૨૫
ગુણ: ૫૦૦`);
  assert.deepEqual(brief(r), [{ text: 'ગુજરાતની રાજધાની કઈ છે?', options: ['અમદાવાદ', 'ગાંધીનગર', 'સુરત', 'વડોદરા'], answer: 'ગાંધીનગર' }]);
  assert.equal(r.questions[0].time, 25);
  assert.equal(r.questions[0].points, 500);
  assert.equal(r.questions[0].explanation, 'ગાંધીનગર રાજધાની છે.');
});

test('Gujarati: અ બ ક ડ letters — ક means the 3rd option there', () => {
  const r = fromText(`પ્ર.૧ ૫ + ૭ = ?
(અ) ૧૦ (બ) ૧૧ (ક) ૧૨ (ડ) ૧૩
સાચો જવાબ: ક

પ્રશ્ન 2: સૂર્ય કઈ દિશામાં ઊગે છે?
ક. ઉત્તર
ખ. પૂર્વ
ગ. પશ્ચિમ
ઘ. દક્ષિણ
ઉત્તર - પૂર્વ`);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.questions.map((q) => q.options[q.correct]), ['૧૨', 'પૂર્વ']);
});

test('CSV with an English header row', () => {
  const r = fromCsv(`Question,A,B,C,D,Answer,Time
What is 5+5?,8,10,12,15,B,20
"Capital of Japan, in Asia?",Seoul,Beijing,Tokyo,Bangkok,C,`);
  assert.deepEqual(r.questions.map((q) => q.options[q.correct]), ['10', 'Tokyo']);
  assert.equal(r.questions[1].text, 'Capital of Japan, in Asia?');
  assert.equal(r.questions[0].time, 20);
});

test('CSV with a Gujarati header row', () => {
  const r = fromCsv(`પ્રશ્ન,ક,ખ,ગ,ઘ,જવાબ,સમય
ભારતની રાજધાની?,મુંબઈ,દિલ્હી,ચેન્નઈ,કોલકાતા,ખ,15`);
  assert.deepEqual(brief(r), [{ text: 'ભારતની રાજધાની?', options: ['મુંબઈ', 'દિલ્હી', 'ચેન્નઈ', 'કોલકાતા'], answer: 'દિલ્હી' }]);
  assert.equal(r.questions[0].time, 15);
});

test('CSV without a header: question, options, answer letter', () => {
  const r = fromCsv(`Largest ocean?,Atlantic,Indian,Pacific,Arctic,C
Smallest prime?,1,2,3,5,B`);
  assert.deepEqual(r.questions.map((q) => q.options[q.correct]), ['Pacific', '2']);
});

test('Word: a single bold option is the answer', async () => {
  const buf = await docx(['1. Largest planet?', 'A) Mars', { text: 'B) Jupiter', bold: true }, 'C) Venus', 'D) Earth']);
  const r = await readQuestionsFromFile('q.docx', buf);
  assert.equal(r.questions[0].options[r.questions[0].correct], 'Jupiter');
});

test('Word: Hindi and Gujarati text survives the file', async () => {
  const buf = await docx(['પ્રશ્ન ૧. ભારતનું રાષ્ટ્રીય પક્ષી?', '(ક) કાગડો', '(ખ) મોર', '(ગ) પોપટ', 'જવાબ: ખ']);
  const r = await readQuestionsFromFile('ગુજરાતી.docx', buf);
  assert.equal(r.questions[0].options[r.questions[0].correct], 'મોર');
});

test('bundled sample files all read without problems', async () => {
  const d = await readQuestionsFromFile('s.docx', sample('docx'));
  const p = await readQuestionsFromFile('s.pptx', sample('pptx'));
  const c = await readQuestionsFromFile('s.csv', sample('csv'));
  assert.equal(d.questions.length, 7);
  assert.equal(p.questions.length, 3);
  assert.equal(c.questions.length, 2);
  for (const r of [d, p, c]) assert.deepEqual(r.problems, []);
  assert.equal(d.questions[0].options[d.questions[0].correct], 'New Delhi');
});

test('unsupported files give clear error keys', async () => {
  await assert.rejects(readQuestionsFromFile('old.doc', Buffer.from('x')), { message: 'err.oldFormat' });
  await assert.rejects(readQuestionsFromFile('pic.png', Buffer.from('x')), { message: 'err.badType' });
  await assert.rejects(readQuestionsFromFile('broken.docx', Buffer.from('not a zip')), { message: 'err.badDocx' });
  await assert.rejects(readQuestionsFromFile('broken.pptx', Buffer.from('not a zip')), { message: 'err.badPptx' });
});

test('toNum reads ASCII, Devanagari and Gujarati digits', () => {
  assert.equal(toNum('120'), 120);
  assert.equal(toNum('१२०'), 120);
  assert.equal(toNum('૧૨૦'), 120);
  assert.equal(toNum('1,000'), 1000);
});

test('plain text without questions gives nothing (and no crash)', () => {
  const r = fromText('Just some notes.\nNothing to see here.\n');
  assert.equal(r.questions.length, 0);
});
