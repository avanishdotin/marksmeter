const assert = require('assert');
const { parseDigialm } = require('../parser');
const { EXAMS } = require('../public/exams');
const { evaluate, tally } = require('../public/score');
const { info, questions } = parseDigialm(require('./sample'));
const exam = id => EXAMS.find(e => e.id === id);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

// parsing
assert.strictEqual(questions.length, 100);
assert.strictEqual(info.length, 2);
assert.strictEqual(new Set(questions.map(q => q.section)).size, 4);
// 65 correct, 20 wrong, 15 skipped under every scheme without section rules
for (const e of EXAMS.filter(e => !e.rules && !e.gate)) {
  const t = tally(evaluate(questions, e));
  assert.deepStrictEqual([t.right, t.wrong, t.skip], [65, 20, 15]);
  near(t.score, 65 * e.plus - 20 * e.minus);
}
// section rules
const q = (section, chosen) => ({ section, chosen, correct: ['1'], status: chosen ? 'Answered' : 'Not Answered' });
const mts = tally(evaluate([q('Numerical and Mathematical Ability', '2'), q('General Awareness', '2'), q('Reasoning Ability and Problem Solving', '1')], exam('mts')));
near(mts.score, 2);
const cgl = evaluate([q('Mathematical Abilities', '1'), q('Computer Knowledge Module', '1')], exam('cgl2'));
near(tally(cgl.filter(x => !x.qualifying)).score, 3);
assert.strictEqual(cgl[1].qualifying, true);
// marked for review
const review = [{ ...q('A', '1'), status: 'Marked For Review' }];
assert.strictEqual(evaluate(review, exam('cgl1'), false)[0].result, 'skip');
assert.strictEqual(evaluate(review, exam('cgl1'), true)[0].result, 'right');
// detailed analysis
global.tally = tally;
const A = require('../public/analysis');
const qs = evaluate(questions, exam('cgl1'));
const b = A.breakdown(qs);
assert.deepStrictEqual(b, { gained: 130, wrong: 40, skipped: 30, unchecked: 0, negative: 10 });
assert.deepStrictEqual(A.whatIf(qs).map(r => r[1]), [120, 130, 125, 170]);
assert.strictEqual(A.sectionStats(qs).reduce((s, x) => s + x.score, 0), 120);
assert.strictEqual(A.blocks(qs).reduce((s, x) => s + x.score, 0), 120);
assert.strictEqual(A.optionPattern(qs).reduce((s, o) => s + o.picked, 0), 85);
// answer key (NTA style sheet without marked answers)
const { applyKey } = require('../public/score');
const row = (k, v) => `<tr><td>${k} :</td><td class="bold">${v}</td></tr>`;
const nta = (id, chosen) => `<div class="question-pnl"><table class="menu-tbl">${row('Question Type', 'MCQ')}${row('Question ID', id)}${[1, 2, 3, 4].map(n => row(`Option ${n} ID`, id * 10 + n)).join('')}${row('Status', chosen ? 'Answered' : 'Not Answered')}${row('Chosen Option', chosen || '--')}</table></div>`;
const sheet = parseDigialm(nta(501, 2) + nta(502, 4) + nta(503, 0) + nta(504, 1)).questions;
assert.deepStrictEqual(sheet[0].optionIds, { 1: '5011', 2: '5012', 3: '5013', 4: '5014' });
const k = applyKey(sheet, '501 5012\n502,5021\n503 5031\n504 DROP');
assert.strictEqual(k.matched, 4);
const net = evaluate(k.questions, exam('ugcnet'));
assert.deepStrictEqual(net.map(x => x.result), ['right', 'wrong', 'skip', 'check']);
near(tally(net).score, 2);
// GATE marks, MSQ, NAT ranges, MTA
const g = (section, extra) => ({ section, chosen: 'A', correct: [], status: 'Answered', numeric: false, type: 'MCQ', ...extra });
const paper = [...Array(10)].map(() => g('General Aptitude')).concat([...Array(55)].map(() => g('Computer Science')));
paper.forEach((x, i) => { x.no = i + 1; x.id = String(9000 + i); });
const marks = evaluate(paper, exam('gate'));
near(tally(marks).max, 100); near(marks[0].minus, 1 / 3); near(marks[64].minus, 2 / 3);
const gk = applyKey([g('General Aptitude', { no: 1, chosen: 'B' }), g('X', { no: 2, type: 'MSQ', chosen: 'C,A' }), g('X', { no: 3, type: 'NAT', numeric: true, chosen: '13.5' }), g('X', { no: 4, chosen: null }), g('X', { no: 5, type: 'NAT', numeric: true, chosen: '20' })], '1 A\n2 A,C\n3 12 to 14\n4 MTA\n5 12:14');
assert.deepStrictEqual(evaluate(gk.questions, exam('gate')).map(x => x.result), ['wrong', 'right', 'right', 'right', 'wrong']);
near(evaluate([g('X', { numeric: true, chosen: '4', correct: ['5'] })], exam('cat'))[0].marks, 0);
assert.strictEqual(new Set(EXAMS.map(e => e.id)).size, EXAMS.length);
// question text, options and images
assert.strictEqual(questions[0].body.text, 'Demo question 1: which option is correct?');
assert.deepStrictEqual(questions[0].options.map(o => o.label + o.text), [1, 2, 3, 4].map(n => `${n}Demo option ${n}`));
const pic = '<!-- saved from url=(0040)https://cdn3.digialm.com/per/a/x.html --><div class="question-pnl"><table class="questionRowTbl"><tr><td>Q.1</td><td><img src="/per/q.jpg"></td></tr><tr><td>Ans</td><td class="rightAns">1. <img src="o.png"><img src="tick.png"></td></tr><tr><td></td><td class="wrngAns">2. <img src="https://evil.example/t.png"></td></tr></table></div>';
const p = parseDigialm(pic).questions[0];
assert.deepStrictEqual(p.body.images, ['https://cdn3.digialm.com/per/q.jpg']);
assert.deepStrictEqual(p.options[0].images, ['https://cdn3.digialm.com/per/a/o.png']);
assert.deepStrictEqual([p.options[1].images.length, p.options[1].missing], [0, 1]);
// answer key files
const { parseKey, pdfRows } = require('../public/keyfile');
// NTA style: serial number, question ID, option ID; two columns per row, a dropped question
const ntaKey = parseKey(['National Testing Agency Final Answer Key 2026', 'Sr Question ID Correct Option ID Sr Question ID Correct Option ID', '1 501 5012 3 503 5031', '2 502 5021,5024 4 504 Drop'], sheet);
assert.deepStrictEqual([ntaKey.count, ntaKey.byNumber, ntaKey.text], [4, false, '501 5012\n503 5031\n502 5021,5024\n504 Drop']);
assert.deepStrictEqual(evaluate(applyKey(sheet, ntaKey.text).questions, exam('ugcnet')).map(x => x.result), ['right', 'right', 'skip', 'check']);
assert.strictEqual(parseKey(['501,5012', '"502","5024"'], sheet).count, 2);
assert.strictEqual(parseKey(['999 9991'], sheet).count, 0);
// GATE style table and plain lists, matched by question number
const five = [1, 2, 3, 4, 5].map(no => ({ no, id: String(70000 + no), numeric: no === 3 || no === 5, optionIds: {} }));
const gateKey = parseKey(['Q. No. Session Question Type Section Key/Range Mark', '1 5 MCQ GA B 1', '2 5 MSQ CS-1 A;C 2', '3 5 NAT CS 12 to 14 1', '4 MCQ CS MTA 2', '5,5,NAT,CS,-2.5 to -2.4,1', 'Page 1 of 3'], five);
assert.deepStrictEqual([gateKey.byNumber, gateKey.text], [true, '1 B\n2 A;C\n3 12 to 14\n4 MTA\n5 -2.5 to -2.4']);
assert.strictEqual(parseKey(['1 A', 'Q.2 = B,C', '3, 5', '4) D', '1 C'], five).text, '1 A\n2 B,C\n3 5\n4 D');
assert.strictEqual(parseKey(['1 A', '1 C'], five).clash, 1);
const at = (str, x, y) => ({ str, transform: [1, 0, 0, 1, x, y] });
assert.deepStrictEqual(pdfRows([at('B', 90, 700), at('1', 10, 701), at('2', 10, 680), at('C', 90, 680)]), ['1 B', '2 C']);
// Bihar teaching exams
near(tally(evaluate(questions, exam('stet1'))).score, 65);
near(tally(evaluate(questions, exam('tre4'))).score, 65 - 20 / 3);
assert.strictEqual(evaluate([{ ...questions[0], section: 'Language' }], exam('tre4'))[0].qualifying, true);
near(tally(evaluate(questions, exam('upco'))).max, questions.length * 1.25);
// PSU group and part-wise limits
assert.strictEqual(EXAMS.filter(e => e.group === 'PSU').length, 12);
assert.strictEqual(new Set(EXAMS.map(e => e.id)).size, EXAMS.length);
EXAMS.filter(e => e.id.startsWith('csir')).forEach(e => {
  const paper = ['A', 'B', 'C'].flatMap(p => Array.from({ length: 60 }, (_, i) => ({ section: `Part ${p}`, status: 'Not Answered', chosen: null, correct: [], type: 'MCQ' })));
  near(tally(evaluate(paper, e)).max, 200, e.id);
});
// cutoffs
{
  const { CUTOFFS, compareCutoff } = require('../public/cutoffs.js');
  const { EXAMS } = require('../public/exams.js');
  const real = EXAMS.filter(e => e.group !== 'Other');
  assert.deepStrictEqual(real.filter(e => !CUTOFFS[e.id]).map(e => e.id), [], 'every exam has a cutoff entry');
  assert.deepStrictEqual(Object.keys(CUTOFFS).filter(id => !real.some(e => e.id === id)), [], 'no unknown ids');
  for (const [id, c] of Object.entries(CUTOFFS)) {
    if (c.none) continue;
    assert.ok(c.source.url.startsWith('https://') && c.source.label, id + ' has a source');
    for (const table of c.lists ? Object.values(c.lists) : [c.pct]) {
      assert.ok(Object.keys(table).length, id);
      for (const v of Object.values(table)) assert.ok(v > 0 && v <= (c.lists ? c.outOf : 100), `${id} ${v}`);
    }
  }
  assert.strictEqual(Object.keys(CUTOFFS.gate.lists).length, 36);
  assert.strictEqual(CUTOFFS.gate.lists.CS.General, 30);
  assert.strictEqual(CUTOFFS.csirlife.lists.JRF.UR, 133);
  const merit = compareCutoff(140, 200, 'cgl1', 'Other posts', 'UR', '');
  assert.ok(merit.kind === 'merit' && !merit.mismatch && merit.points.length === 2);
  assert.ok(Math.abs(merit.cutoff - (153.18981 + 2 * 136.40215) / 3) < 1e-9, 'newest year counts double');
  assert.strictEqual(merit.high, 153.18981); assert.strictEqual(merit.low, 136.40215);
  assert.strictEqual(compareCutoff(100, 100, 'gate', 'CS', 'General', '').points.length, 3, 'GATE CS has three years');
  assert.strictEqual(compareCutoff(100, 100, 'gate', 'MA', 'General', '').points.length, 2, 'GATE MA misses 2025');
  assert.strictEqual(compareCutoff(100, 200, 'sscje1', 'Civil', 'UR', '').points.length, 1);
  assert.strictEqual(compareCutoff(140, 100, 'cgl1', 'Other posts', 'UR', '').mismatch, true);
  assert.strictEqual(compareCutoff(30, 100, 'stet1', '', 'General', '').diff, -20);
  assert.strictEqual(compareCutoff(30, 100, 'mts', '', '', ''), null);
  assert.strictEqual(compareCutoff(30, 100, 'mts', '', '', '25').diff, 5);
  assert.strictEqual(compareCutoff(30, 100, 't0', '', '', ''), null);
}

// response sheet saved as PDF (rows as pdfRows returns them)
{
  const { parseSheetRows } = require('../public/pdfsheet');
  const rows = ['Exam Name STET Exam 2025', 'Paper Paper II', 'Participant Name TEST STUDENT', 'Section : Part I Computer Science(226)',
    'Q.1 What is two plus two', 'and more text?', 'Ans A. Three', 'B. Four', 'continued', 'C. Five', 'D.', 'Question Type : MCQ', 'Question ID : 9001',
    'Option 1 ID : 91', 'Option 2 ID : 92', 'Option 3 ID : 93', 'Option 4 ID : 94', 'Status : Answered', 'Chosen Option : B',
    'Q.2 Pick one', 'Ans A. x', 'B. y', 'C. z', 'D. w', 'Question Type : MCQ', 'Question ID : 9002',
    'Option 1 ID : 95', 'Option 2 ID : 96', 'Option 3 ID : 97', 'Option 4 ID : 98', 'Status : Not Answered', 'Chosen Option : --',
    'Section : Part II', 'Q.3 Hindi \u0000 text', 'Ans A. p', 'B. q', 'C. r', 'D. s', 'Question Type : MCQ', 'Question ID : 9003',
    'Option 1 ID : 99', 'Option 2 ID : 100', 'Option 3 ID : 101', 'Option 4 ID : 102', 'Status : Answered', 'Chosen Option : 3'];
  const d = parseSheetRows(rows);
  assert.deepStrictEqual(d.info, [['Exam Name', 'STET Exam 2025'], ['Paper', 'Paper II'], ['Participant Name', 'TEST STUDENT']]);
  assert.deepStrictEqual(d.questions.map(q => [q.no, q.id, q.section, q.chosen]), [[1, '9001', 'Part I Computer Science', 'B'], [2, '9002', 'Part I Computer Science', null], [3, '9003', 'Part II', 'C']]);
  assert.strictEqual(d.questions[0].body.text, 'What is two plus two and more text?');
  assert.deepStrictEqual(d.questions[0].options.map(o => o.label + o.text), ['AThree', 'BFour continued', 'CFive', 'D']);
  assert.deepStrictEqual(d.questions[0].optionIds, { A: '91', B: '92', C: '93', D: '94' });
  assert.strictEqual(d.questions[2].body.text, 'Hindi text');
  // the sheet has no right answers; a key by question ID (letters) or by number (digits) completes it
  const byId = applyKey(d.questions, '9001 B\n9002 A\n9003 C');
  assert.deepStrictEqual(evaluate(byId.questions, exam('stet2')).map(x => x.result), ['right', 'skip', 'right']);
  const byNo = applyKey(d.questions, '1 2\n2 1\n3 4');
  assert.deepStrictEqual([byNo.matched, evaluate(byNo.questions, exam('stet2')).map(x => x.result)], [3, ['right', 'skip', 'wrong']]);
  assert.deepStrictEqual(parseSheetRows(['nothing here']).questions, []);
}


{ // green option in a PDF sheet is the right answer
  const { parseSheetRows } = require('../public/pdfsheet.js');
  const g = parseSheetRows(['Q.1 Capital?', 'Ans A.\u0001 Delhi', 'B. Agra', 'Question Type : MCQ', 'Question ID : 1', 'Chosen Option : B']);
  assert.deepStrictEqual(g.questions[0].correct, ['A']);
  assert.strictEqual(g.questions[0].options[0].text, 'Delhi');
}
console.log('All tests passed ✅');
{ // BSEB candidate response report
  const { parseSheetRows } = require('../public/pdfsheet.js');
  const r = parseSheetRows(['Candidate Name : A', 'Subject Name : Computer Science P 2', 'Question No . 1', 'Which one ?', 'STET 26 II CS 464', 'Option 1', 'x', 'Option 2', 'y', 'Selected Answer Option 2', 'Correct Answer Option 1']);
  assert.strictEqual(r.questions[0].chosen, 'B'); assert.deepStrictEqual(r.questions[0].correct, ['A']);
  assert.strictEqual(r.questions[0].id, 'STET26IICS464'); assert.strictEqual(r.questions[0].body.text, 'Which one ?');
}
