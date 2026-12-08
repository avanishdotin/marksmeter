// Saves every successfully analysed LINK to your private Google Sheet (see apps-script.gs).
// Off unless both SHEET_URL and SHEET_SECRET are set.
const { EXAMS } = require('./public/exams');
const { evaluate, tally } = require('./public/score');

// Marks for the exam the visitor selected; blank when the sheet has no correct answers
function marksFor(data, choice) {
  const scheme = choice.exam === 'custom'
    ? { name: 'Custom', plus: Number(choice.plus), minus: Number(choice.minus) }
    : EXAMS.find(e => e.id === choice.exam);
  const none = { exam: scheme ? scheme.name : '', marks: '', outOf: '' };
  if (!scheme || !data.questions.some(q => q.correct.length)) return none;
  if (choice.exam === 'custom' && !(scheme.plus > 0 && scheme.minus >= 0)) return none;
  const t = tally(evaluate(data.questions, scheme).filter(q => !q.qualifying));
  const round = n => Math.round(n * 100) / 100;
  return { exam: scheme.name, marks: round(t.score), outOf: round(t.max) };
}

async function saveRecord(url, data, choice = {}) {
  const { SHEET_URL, SHEET_SECRET } = process.env;
  if (!SHEET_URL || !SHEET_SECRET) return;
  try {
    const r = await fetch(SHEET_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        secret: SHEET_SECRET,
        link: url,
        ...marksFor(data, choice),
        details: data.info.map(([k, v]) => `${k}: ${v}`).join(' | '),
        total: data.questions.length,
        attempted: data.questions.filter(q => q.chosen).length,
        responses: data.questions.map(q => `${q.no}:${q.chosen || '-'}/${q.correct.join(',') || '?'}`).join('; ')
      })
    });
    const reply = await r.text();
    if (reply !== 'ok') console.error('Sheet save failed:', r.status);
  } catch (e) { console.error('Sheet save failed:', e.name); }
}
module.exports = { saveRecord, marksFor };
