// Saves the result of every analysed link to your private Google Sheet (see apps-script.gs).
// Off unless both SHEET_URL and SHEET_SECRET are set.
const { EXAMS } = require('./public/exams');
const { evaluate, tally } = require('./public/score');

// Same counting as the website. Marks need the selected exam; correct/wrong need answers in the sheet
function resultFor(data, choice) {
  let scheme = choice.exam === 'custom'
    ? { plus: Number(choice.plus), minus: Number(choice.minus) }
    : EXAMS.find(e => e.id === choice.exam);
  if (scheme && choice.exam === 'custom' && !(scheme.plus > 0 && scheme.minus >= 0)) scheme = undefined;
  const t = tally(evaluate(data.questions, scheme || { plus: 0, minus: 0 }).filter(q => !q.qualifying));
  const keyed = data.questions.some(q => q.correct.length);
  return {
    total: t.total, attempted: t.total - t.skip,
    correct: keyed ? t.right : 'No answer key', wrong: keyed ? t.wrong : 'No answer key',
    marks: !keyed ? 'No answer key' : !scheme ? 'Exam not received' : Math.round(t.score * 100) / 100
  };
}

// Checks what the browser sends after reading a STET PDF
function pdfSheet({ exam, info, answers }) {
  const option = v => /^[1-4]$/.test(v);
  if (!/^stet[12]$/.test(exam) || !Array.isArray(info) || !Array.isArray(answers) || !answers.length || answers.length > 150
    || !answers.every(a => Array.isArray(a) && (a[0] === null || option(a[0])) && option(a[1]))) throw new Error('Bad data');
  return {
    info: info.slice(0, 8).map(([k, v]) => [String(k).slice(0, 50), String(v).slice(0, 200)]),
    questions: answers.map(([chosen, correct]) => ({ chosen, correct: [correct], section: 'STET', status: chosen ? 'Answered' : 'Not Answered' }))
  };
}

async function saveRecord(data, choice = {}) {
  const { SHEET_URL, SHEET_SECRET } = process.env;
  if (!SHEET_URL || !SHEET_SECRET) return;
  try {
    const r = await fetch(SHEET_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        secret: SHEET_SECRET,
        details: data.info.map(([k, v]) => `${k}: ${v}`).join(' | '),
        ...resultFor(data, choice)
      })
    });
    const reply = await r.text();
    if (reply !== 'ok') console.error('Sheet save failed:', r.status);
  } catch (e) { console.error('Sheet save failed:', e.name); }
}
module.exports = { saveRecord, resultFor, pdfSheet };
