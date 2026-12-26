/* Scoring logic (shared by the page and the tests) */
const split = s => String(s).toUpperCase().split(/\s*(?:,|;|\||\bOR\b|\s)\s*/).filter(Boolean);
function numberMatches(chosen, key) {
  return String(key).split(/\s+or\s+/i).some(k => {
    if (k.trim() === String(chosen).trim()) return true;
    const range = k.trim().match(/^(-?[\d.]+)\s*(?:to|:)\s*(-?[\d.]+)$/i), v = Number(chosen);
    if (isNaN(v)) return false;
    return range ? v >= Number(range[1]) - 1e-9 && v <= Number(range[2]) + 1e-9 : Number(k) === v;
  });
}
function judge(q, countReview) {
  if (q.bonus) return 'right'; // "marks to all" in the answer key
  const review = /marked for review/i.test(q.status);
  if (q.chosen == null || /not answered|not attempted/i.test(q.status) || (review && !countReview)) return 'skip';
  if (!q.correct.length) return 'check';
  if (q.numeric) {
    if (q.correct.some(c => numberMatches(q.chosen, c))) return 'right';
    const readable = c => String(c).split(/\s+or\s+/i).every(k => /^\s*-?[\d.]+(\s*(to|:)\s*-?[\d.]+)?\s*$/i.test(k));
    return !isNaN(q.chosen) && q.correct.every(readable) ? 'wrong' : q.correct.every(c => !isNaN(c)) ? 'wrong' : 'check';
  }
  if (q.type === 'MSQ') {
    const a = split(q.chosen).sort().join(), b = [...q.correct].map(c => String(c).toUpperCase()).sort().join();
    return a === b ? 'right' : 'wrong';
  }
  return q.correct.includes(q.chosen) ? 'right' : 'wrong';
}
/* Answer key text: one question per line, "<question id or number> <answer>" */
function applyKey(questions, text) {
  const key = new Map();
  String(text || '').split(/\r?\n/).forEach(line => {
    const m = line.trim().match(/^(?:Q\.?\s*)?(\d+)\s*[\s:=|,]\s*(.+)$/i);
    if (m) key.set(m[1], m[2].trim());
  });
  let matched = 0;
  const out = questions.map(q => {
    const value = key.get(String(q.id)) ?? key.get(String(q.no));
    if (value === undefined) return q;
    matched++;
    if (/^(MTA|BONUS)$/i.test(value)) return { ...q, correct: ['All'], bonus: true };
    if (/^(DROP|DROPPED)$/i.test(value)) return { ...q, correct: [] };
    if (q.numeric) return { ...q, correct: [value] };
    const byId = Object.fromEntries(Object.entries(q.optionIds || {}).map(([label, id]) => [id, label]));
    const correct = split(value).map(v => byId[v] || v).map(v => {
      // letters and numbers are interchangeable when the sheet labels options 1 to 4
      const digits = /^\d+$/.test(q.chosen || '') || Object.keys(q.optionIds || {}).some(k => /\d/.test(k));
      if (digits && /^[A-H]$/.test(v)) return String(v.charCodeAt(0) - 64);
      // a sheet that letters its options A to D can be matched with a key that numbers them 1 to 4
      const letters = /^[A-H]$/.test(q.chosen || '') || Object.keys(q.optionIds || {}).some(k => /^[A-H]$/.test(k));
      return letters && /^[1-8]$/.test(v) ? String.fromCharCode(64 + Number(v)) : v;
    });
    return { ...q, correct };
  });
  return { questions: out, matched };
}
/* GATE: marks depend on the position of the question (standard 65-question paper) */
function gateMarks(questions) {
  const hasGA = questions.some(q => /aptitude/i.test(q.section)), seen = {};
  return questions.map((q, i) => {
    const n = (seen[q.section] = (seen[q.section] || 0) + 1) - 1;
    if (hasGA) return /aptitude/i.test(q.section) ? (n < 5 ? 1 : 2) : (n < 25 ? 1 : 2);
    return i < 5 ? 1 : i < 10 ? 2 : i < 35 ? 1 : 2;
  });
}
function evaluate(questions, scheme, countReview = true) {
  const gate = scheme.gate ? gateMarks(questions) : null;
  const list = questions.map((q, i) => {
    const rule = (scheme.rules || []).find(r => r.match.test(q.section)) || {};
    const plus = gate ? gate[i] : rule.plus ?? scheme.plus;
    let minus = rule.minus ?? scheme.minus;
    if (q.numeric && scheme.numericMinus !== undefined) minus = scheme.numericMinus;
    if (gate) minus = q.numeric || q.type === 'MSQ' ? 0 : plus / 3;
    const result = judge(q, countReview);
    return { ...q, result, plus, minus, qualifying: !!rule.qualifying,
      marks: result === 'right' ? plus : result === 'wrong' ? -minus : 0, limit: rule.limit, outOf: plus };
  });
  // parts where only some questions have to be attempted: count those towards the total, attempted ones first
  const used = new Map();
  [...list.filter(q => q.result !== 'skip'), ...list.filter(q => q.result === 'skip')].forEach(q => {
    if (!q.limit) return;
    const n = used.get(q.section) || 0; used.set(q.section, n + 1);
    if (n >= q.limit) q.outOf = 0;
  });
  return list;
}
function tally(list) {
  const t = { total: list.length, right: 0, wrong: 0, skip: 0, check: 0, gained: 0, lost: 0, max: 0 };
  list.forEach(q => {
    t[q.result]++; t.max += q.outOf ?? q.plus;
    if (q.marks > 0) t.gained += q.marks; else t.lost -= q.marks;
  });
  t.score = t.gained - t.lost;
  const tried = t.right + t.wrong;
  t.accuracy = tried ? 100 * t.right / tried : 0;
  return t;
}
if (typeof module !== 'undefined') module.exports = { judge, evaluate, tally, applyKey };
