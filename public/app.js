const $ = id => document.getElementById(id);
let data = null, mode = 'url', isDemo = false, summary = '', shownData = null, card = null, cardData = null, autoExam = '', keyLines = null;

const fmt = n => String(Math.round(n * 100) / 100);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const num = v => { const [a, b] = v.trim().split('/'); return a === '' ? NaN : b === undefined ? Number(a) : a / b; };
const minusText = m => m === 0 ? 'no negative marking' : Math.abs(m - 1 / 3) < 1e-9 ? '−1/3' : '−' + fmt(m);
const say = text => { $('msg').textContent = text; };

// Teaching icon: a girl pointing at a blackboard
const TEACHER = '<svg viewBox="0 0 64 48" aria-hidden="true">'
  + '<rect x="21" y="3" width="41" height="31" rx="3" fill="#a9713f"/><rect x="24" y="6" width="35" height="25" rx="1" fill="#1f6f50"/>'
  + '<path d="M36 13h17M36 19h12M36 25h15" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'
  + '<path d="M3 18C3 3 25 3 25 18v11H3z" fill="#4a2c1d"/><circle cx="14" cy="17" r="8" fill="#f2b98f"/>'
  + '<path d="M5 17c0-12 18-12 18 0-5 0-10-2-12-5-1 3-3 5-6 5z" fill="#4a2c1d"/>'
  + '<circle cx="11" cy="18" r="1.1" fill="#2b1a12"/><circle cx="17" cy="18" r="1.1" fill="#2b1a12"/><path d="M11.5 21.5q2.5 2 5 0" fill="none" stroke="#a3452f" stroke-width="1.2" stroke-linecap="round"/>'
  + '<path d="M3 47c0-25 22-25 22 0z" fill="#db2777"/><path d="M21 34l13-9" stroke="#f2b98f" stroke-width="4" stroke-linecap="round"/>'
  + '</svg>';

// Exam picker: category buttons open that category's exams
const GROUPS = [['SSC', '🏛️'], ['Railway', '🚆'], ['Police and Intelligence', '🛡️'], ['Teaching', TEACHER], ['PSU', '🏭'], ['ISRO and DRDO', '🚀'], ['NET (UGC / CSIR)', '🎓'], ['GATE', '⚙️'], ['Entrance', '📚'], ['Other', '🧮']];
const customExam = { id: 'custom', group: 'Other', name: 'Enter my own marks' };
$('exam').append(new Option('Select your exam', ''), ...[...EXAMS, customExam].map(e => new Option(e.name, e.id)));
let openGroup = '';
function pick(id) { $('exam').value = id; paintPicker(); $('exam').onchange(); }
function paintPicker() {
  const id = $('exam').value;
  $('cats').replaceChildren(...GROUPS.map(([g, icon], n) => {
    const b = el('button', `cat c${n % 8 + 1}${openGroup === g ? ' on' : ''}`); b.type = 'button'; b.dataset.g = g; b.setAttribute('aria-pressed', openGroup === g);
    const pic = el('span', '', icon);
    if (icon === TEACHER) pic.innerHTML = TEACHER; // fixed drawing defined above
    b.append(pic, el('b', '', g));
    b.onclick = () => { openGroup = g; paintPicker(); };
    return b;
  }));
  const query = $('search').value.trim().toLowerCase();
  const list = [...EXAMS, customExam].filter(e => query ? query.split(/\s+/).every(w => `${e.group} ${e.name}`.toLowerCase().includes(w)) : e.group === openGroup);
  $('cats').hidden = !!query;
  $('examList').hidden = !list.length && !query;
  $('examList').replaceChildren(...list.map(e => {
    const b = el('button', 'exam' + (e.id === id ? ' on' : ''), e.name); b.type = 'button'; b.dataset.id = e.id; b.onclick = () => pick(e.id); return b;
  }));
  if (query && !list.length) $('examList').append(el('p', 'hint', 'No exam found. Clear the search and choose "Other" to use your own marks.'));
}
$('search').oninput = paintPicker;
$('search').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
$('examCount').textContent = EXAMS.filter(e => e.group !== 'Other').length;
function showView(view) {
  $('report').dataset.view = view;
  [...$('views').children].forEach(b => { const on = b.dataset.view === view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
// a tab press shows the new tab from its start, not at the old scroll position
[...$('views').children].forEach(b => { b.onclick = () => {
  showView(b.dataset.view);
  scrollTo({ top: Math.max(0, $('stats').getBoundingClientRect().bottom + scrollY - 6), behavior: 'auto' });
}; });
showView('overview');
function currentScheme() {
  const id = $('exam').value;
  if (id === 'custom') {
    const plus = num($('plus').value), minus = num($('minus').value);
    return plus > 0 && minus >= 0 ? { name: 'Custom marking', plus, minus } : null;
  }
  return EXAMS.find(e => e.id === id) || null;
}
function describe() {
  const id = $('exam').value, s = id === 'custom' ? null : currentScheme();
  const noAnswers = data && !data.questions.some(q => q.correct.length);
  $('keyBox').hidden = !(s?.needsKey || noAnswers || keyLines);
  $('custom').hidden = id !== 'custom';
  if (id === 'custom') $('scheme').textContent = 'Enter the marks from your exam notification (fractions like 1/3 work).';
  else if (!s) $('scheme').textContent = 'Choose a category above, then tap your exam.';
  else {
    let t = `Selected: ${s.name}. Correct +${fmt(s.plus)}, wrong ${minusText(s.minus)}.`;
    if (s.gate) t = 'Selected: GATE. 1 and 2 mark questions by position. Wrong MCQ −1/3 of its marks; no negative for MSQ and NAT.';
    if (s.id === 'mts') t += ' Session 1 has no negative marking.';
    if (s.id === 'cgl2' || s.id === 'chsl2') t += ' Computer section is qualifying only.';
    if (s.id === 'alp2') t += ' Part B is qualifying only.';
    if (s.note) t += ' ' + s.note;
    $('scheme').textContent = t;
  }
}

function render() {
  describe();
  const s = currentScheme();
  if (!s) {
    $('result').hidden = true;
    say($('exam').value === 'custom' ? 'Please enter valid marks.' : 'Please select your exam in step 2.');
    return false;
  }
  const key = keyLines && parseKey(keyLines, data.questions);
  const keyed = key?.count ? applyKey(data.questions, key.text) : { questions: data.questions, matched: key ? 0 : null };
  // shuffled options: only typed numbers can be checked, unless the key is written in the sheet's own order
  const shuffled = data.noOptionIds && !keyLines?.some(l => /SHEET-ORDER/i.test(l));
  if (shuffled) keyed.questions = keyed.questions.map(q => (q.numeric || q.bonus ? q : { ...q, correct: [] }));
  if (key) keyStatus(keyed.matched ? `✅ Matched ${keyed.matched} of ${data.questions.length} questions.`
    : '⚠️ No answers in this file match your response sheet. Check that it is the key for your paper and session.');
  if (!keyed.questions.some(q => q.correct.length)) {
    $('result').hidden = true;
    say(keyed.matched === 0 ? 'The answer key did not match this response sheet. Please upload the key for your paper and session.' : 'This sheet does not show correct answers. Upload the official answer key in step 2.');
    return false;
  }
  say('');
  const qs = evaluate(keyed.questions, s);
  const merit = qs.filter(q => !q.qualifying), t = tally(merit);
  $('examName').textContent = s.name;
  $('scheme2').textContent = s.gate ? 'GATE marking: 1 and 2 mark questions; negative only on MCQ.' : `Marking used: correct +${fmt(s.plus)}, wrong ${minusText(s.minus)}${s.rules ? ' (section rules applied)' : ''}.`;
  $('score').textContent = fmt(t.score);
  $('max').textContent = 'out of ' + fmt(t.max);
  const pct = t.max ? 100 * t.score / t.max : 0;
  $('verdict').textContent = `${fmt(pct)}% marks · ${pct >= 75 ? '🏆 Excellent attempt' : pct >= 60 ? '🌟 Good score' : pct >= 40 ? '👍 Fair, room to grow' : '💪 Keep practising'}`;
  $('ring').style.setProperty('--val', Math.max(0, Math.min(100, t.max ? 100 * t.score / t.max : 0)));
  $('stats').replaceChildren(...[
    ['Correct', t.right, 'c6', '✅'], ['Wrong', t.wrong, 'c8', '❌'], ['Skipped', t.skip, 'c7', '⏭️'],
    ['Accuracy', fmt(t.accuracy) + '%', 'c1', '🎯'], ['Marks gained', fmt(t.gained), 'c3', '➕'], ['Negative marks', fmt(t.lost), 'c2', '➖']
  ].map(([k, v, c, icon]) => { const d = el('div', 'stat ' + c); d.append(el('i', '', icon), el('b', '', v), el('span', '', k)); return d; }));

  const warnings = [];
  if (keyed.matched === 0) warnings.push('The uploaded answer key did not match this sheet, so the answers shown in the sheet were used.');
  else if (keyed.matched !== null && keyed.matched < qs.length) warnings.push(`The answer key matched ${keyed.matched} of ${qs.length} questions.`);
  if (key?.count && key.byNumber) warnings.push('The answer key was matched by question number. Check a few questions to make sure the order is the same.');
  if (key?.clash) warnings.push(`The answer key file lists two different answers for ${key.clash} question(s), perhaps because it covers more than one paper or session. Please verify them.`);
  const maxAll = tally(qs).max;
  if (s.gate && maxAll !== 100) warnings.push(`This sheet adds up to ${maxAll} marks instead of 100, so the GATE question order may differ. Verify the marks.`);
  const unchecked = qs.filter(q => q.result === 'check').length;
  if (s.questions && s.questions !== qs.length) warnings.push(`${s.name} is expected to have ${s.questions} questions, but this sheet has ${qs.length}. Please check that the correct exam is selected.`);
  if (unchecked) warnings.push(`${unchecked} question(s) could not be checked automatically (unreadable, dropped or unusual format). They are not included in the score.`);
  $('warn').hidden = !warnings.length;
  $('warn').textContent = '⚠️ ' + warnings.join(' ');

  const stats = sectionStats(qs);
  renderAnalysis(qs, stats, t, s);
  const labels = { all: 'All', right: 'Correct', wrong: 'Wrong', skip: 'Skipped', check: 'To check' };
  const show = f => {
    [...$('filters').children].forEach(b => b.classList.toggle('on', b.dataset.f === f));
    $('answers').replaceChildren(...qs.filter(q => f === 'all' || q.result === f).map(q => { const c = questionCard(q); c.dataset.i = qs.indexOf(q); return c; }));
    $('qmap2').dataset.f = f;
  };
  $('filters').replaceChildren(...Object.entries(labels).map(([f, label]) => {
    const n = f === 'all' ? qs.length : qs.filter(q => q.result === f).length;
    const b = el('button', '', `${label} (${n})`); b.type = 'button'; b.dataset.f = f; b.hidden = f === 'check' && !n; b.onclick = () => show(f); return b;
  }));
  show('all');

  summary = [`${s.name}${isDemo ? ' (demo data)' : ''}`, `Score: ${fmt(t.score)} / ${fmt(t.max)}`,
    `Correct ${t.right} | Wrong ${t.wrong} | Skipped ${t.skip} | Accuracy ${fmt(t.accuracy)}%`,
    ...stats.map(x => `${x.name}: ${fmt(x.score)} / ${fmt(x.max)}${x.qualifying ? ' (qualifying)' : ''}`)].join('\n');
  const ranked = stats.filter(x => !x.qualifying && x.max).sort((a, b) => b.percent - a.percent);
  card = { total: t.total, exam: s.name, score: t.score, max: t.max, right: t.right, wrong: t.wrong, skip: t.skip, accuracy: t.accuracy, gained: t.gained, lost: t.lost,
    sections: stats, demo: isDemo, best: ranked.length > 1 ? ranked[0].name : '', weak: ranked.length > 1 ? ranked.at(-1).name : '',
    marking: $('scheme2').textContent.replace(/^[^:]*:\s*/, ''), date: new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' }) };
  showCutoff(s.id || $('exam').value, t.score, t.max);
  const detail = pattern => data.info.find(([k]) => pattern.test(k.trim()))?.[1] || '';
  if (data !== cardData) { cardData = data; $('cardName').value = detail(/^(candidate|participant|student)(['’]s)?\s*name$/i).slice(0, 40); $('cardExam').value = ''; autoExam = ''; }
  // generic marking patterns have no real exam name, so take it from the sheet
  const generic = !s.id || s.group === 'Other';
  const examName = (generic ? detail(/^(exam(ination)?(\s*name)?|subject|post\s*name)$/i) : s.name).slice(0, 60);
  if ($('cardExam').value === autoExam) $('cardExam').value = examName;
  autoExam = examName;
  paintCard();
  $('imageMsg').textContent = '';
  say2('');
  $('demoTag').hidden = !isDemo;
  if (data !== shownData) { shownData = data; showView('overview'); }
  if (data.save && data !== savedData) { savedData = data; saveResult(keyed.questions); }
  if (shuffled) say('This sheet shuffles the options, so MCQ and MSQ answers are marked "To check". Only numerical answers are scored.');
  $('result').hidden = false;
  return true;
}

// Cutoff comparison: previous result figures from cutoffs.js, or the visitor's own number
let cutFor = '', cutScore = 0, cutMax = 0;
const fill = (select, values, wanted) => {
  select.replaceChildren(...values.map(v => new Option(v, v)));
  if (values.includes(wanted)) select.value = wanted;
};
function showCutoff(id, score, max) {
  cutScore = score; cutMax = max; $('cutOwn').max = max;
  if (id !== cutFor) {
    cutFor = id; $('cutOwn').value = '';
    const c = CUTOFFS[id];
    $('cutListBox').hidden = !c?.lists || Object.keys(c.lists).length < 2;
    $('cutCatBox').hidden = !c || !!c.none;
    $('cutListLabel').textContent = c?.listLabel || 'List';
    fill($('cutList'), c?.lists ? Object.keys(c.lists) : [], c?.defaultList);
    fill($('cutCat'), c?.pct ? Object.keys(c.pct) : c?.lists ? Object.keys(c.lists[$('cutList').value]) : []);
  }
  paintCutoff();
}
function paintCutoff() {
  const c = CUTOFFS[cutFor], list = $('cutList').value, cat = $('cutCat').value;
  const typed = $('cutOwn').value.trim(), typedNum = Number(typed);
  const out = $('cutResult'), num = v => String(Math.round(v * 100) / 100);
  // an own cutoff must be a number between 0 and the total marks of this paper
  if (typed !== '' && (!Number.isFinite(typedNum) || typedNum < 0 || typedNum > cutMax)) {
    out.replaceChildren(el('p', 'cutVerdict warn', `⚠️ Please type a cutoff between 0 and ${fmt(cutMax)}, the total marks of this paper.`));
    $('cutNote').textContent = ''; $('cutSource').replaceChildren();
    return;
  }
  const r = compareCutoff(cutScore, cutMax, cutFor, list, cat, typed);
  if (!r) out.replaceChildren(el('p', 'cutNone', c?.none || (c ? 'No figure is available for this choice.' : 'There is no stored cutoff for this choice. Type your own cutoff to compare.')));
  else {
    const multi = r.kind === 'merit' && r.points.length > 1;
    const title = r.kind === 'own' ? 'Your own cutoff' : r.kind === 'min' ? `Pass mark (${fmt(r.pct)}%)` : multi ? `Expected cutoff this year · based on ${r.points.map(p => p.year).join(' + ')}` : `Expected cutoff this year · based on ${r.points[0].year} only`;
    const head = el('p', 'cutHead', r.kind === 'own' ? title : `${title} · ${r.kind === 'merit' && Object.keys(c.lists).length > 1 ? list + ' · ' : ''}${cat}`);
    const boxes = el('div', 'cutNums');
    [['Your score', fmt(cutScore)], [r.kind === 'merit' ? 'Expected cutoff' : r.kind === 'min' ? 'Pass mark' : 'Cutoff', num(r.cutoff)], ['Difference', (r.diff >= -1e-9 ? '+' : '−') + num(Math.abs(r.diff))]]
      .forEach(([k, v]) => { const d = el('div'); d.append(el('b', '', v), el('span', '', k)); boxes.append(d); });
    const over = r.diff >= -1e-9, gap = num(Math.abs(r.diff)), word = r.kind === 'merit' ? 'expected cutoff' : r.kind === 'min' ? 'pass mark' : 'cutoff';
    let text, tone = over ? 'up' : 'down';
    if (r.mismatch) { tone = 'warn'; text = `⚠️ Your sheet is out of ${fmt(cutMax)} but this cutoff is out of ${c.outOf}, so they may not be comparable.`; }
    else if (r.kind === 'merit' && multi && cutScore >= r.high) text = `✅ Your score is above every past cutoff we have (highest ${num(r.high)}).`;
    else if (r.kind === 'merit' && multi && cutScore < r.low) text = `❌ Your score is below even the lowest past cutoff (${num(r.low)}). It will be difficult.`;
    else if (r.kind === 'merit' && multi && !over) { tone = 'warn'; text = `⚠️ Borderline: ${gap} marks below the ${word}, but above the lowest past cutoff (${num(r.low)}).`; }
    else if (r.kind === 'merit' && multi) { tone = 'warn'; text = `🟡 ${gap} marks above the ${word}, but below the highest past cutoff (${num(r.high)}). Close fight.`; }
    else text = r.diff === 0 ? '✅ Your score is exactly at this mark.' : over ? `✅ Your score is ${gap} marks above the ${word}.` : `❌ Your score is ${gap} marks below the ${word}.`;
    const meter = el('div', 'cutMeter'), bar = el('i'), pin = el('u');
    const at = v => Math.max(0, Math.min(100, cutMax ? 100 * v / cutMax : 0)) + '%';
    bar.style.width = at(cutScore); bar.className = over ? 'up' : 'down'; pin.style.left = at(r.cutoff); meter.append(bar, pin);
    out.replaceChildren(head, boxes, meter, el('p', 'cutVerdict ' + tone, text));
    if (r.kind === 'merit') out.append(el('p', 'cutPast', 'Past cutoffs: ' + r.points.map(p => `${p.year}: ${num(p.value)}`).join('  ·  ') + (multi ? `  ·  Range ${num(r.low)} to ${num(r.high)}` : '')));
  }
  const own = r?.kind === 'own';
  $('cutNote').textContent = own || !c || c.none ? '' : [c.pct ? '' : 'This is an estimate from past results, not an official figure. The real cutoff depends on how hard the paper is and how many people apply.' + (r?.points?.length > 1 ? ' The latest year counts the most.' : ''), c.note].filter(Boolean).join(' ');
  $('cutSource').replaceChildren();
  if (!own && c?.source) {
    $('cutSource').append('Source: ');
    const link = s => { const a = el('a', '', s.label); a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; return a; };
    $('cutSource').append(link(c.source));
    (c.hist || []).forEach(h => $('cutSource').append(` · ${h.year}: `, link(h.source)));
    $('cutSource').append(` (checked ${CUTOFFS_CHECKED})`);
  }
}
$('cutList').onchange = () => { fill($('cutCat'), Object.keys(CUTOFFS[cutFor].lists[$('cutList').value]), $('cutCat').value); paintCutoff(); };
$('cutCat').onchange = $('cutOwn').oninput = () => paintCutoff();

function setMode(m) {
  mode = m; say('');
  $('urlBox').hidden = m !== 'url'; $('drop').hidden = m !== 'file';
  $('tabUrl').classList.toggle('on', m === 'url'); $('tabFile').classList.toggle('on', m === 'file');
}
$('tabUrl').onclick = () => setMode('url');
$('tabFile').onclick = () => setMode('file');
$('paste').onclick = async () => {
  try { $('url').value = (await navigator.clipboard.readText()).trim(); }
  catch { $('url').focus(); say('Could not read the clipboard. Long-press the box and choose Paste.'); }
};
const showFile = () => { $('fileName').textContent = $('file').files[0]?.name || 'Tap to choose, or drop your response sheet (.html or PDF) here'; };
$('file').onchange = showFile;
['dragover', 'drop'].forEach(n => $('drop').addEventListener(n, e => {
  e.preventDefault();
  if (n === 'drop' && e.dataTransfer.files.length) { $('file').files = e.dataTransfer.files; showFile(); }
}));
['exam', 'plus', 'minus'].forEach(id => $(id).onchange = () => { if (data) render(); else describe(); });

// Answer key upload: the file is read on the visitor's device
const KEY_HELP = 'Download the answer key from the official exam website and upload it. No typing needed.';
const keyStatus = text => { $('keyMsg').textContent = text; };
function clearKey() {
  keyLines = null; $('keyFile').value = ''; $('keyClear').hidden = true;
  $('keyName').textContent = '📎 Tap to choose, or drop the answer key file here';
  keyStatus(KEY_HELP);
}
async function useKeyFile(file) {
  if (!file) return;
  clearKey(); say(''); keyStatus('Reading the answer key…');
  try {
    keyLines = await readKeyFile(file);
    $('keyName').textContent = '📄 ' + file.name; $('keyClear').hidden = false;
    keyStatus('Answer key added. Press "Calculate my score".');
  } catch (err) { keyStatus('⚠️ ' + err.message); }
  if (data && render() && keyLines) $('result').scrollIntoView({ behavior: 'smooth' });
}
$('keyFile').onchange = () => useKeyFile($('keyFile').files[0]);
['dragover', 'drop'].forEach(n => $('keyDrop').addEventListener(n, e => {
  e.preventDefault();
  if (n === 'drop' && e.dataTransfer.files.length) useKeyFile(e.dataTransfer.files[0]);
}));
$('keyClear').onclick = () => { clearKey(); if (data) render(); else describe(); };
clearKey();

async function analyze(getBody, demo) {
  $('go').disabled = $('demo').disabled = true; $('go').textContent = 'Calculating… please wait';
  say(''); $('result').hidden = true; data = null;
  try {
    await serverReady();
    const r = await fetch(apiUrl('/api/analyze'), { method: 'POST', body: JSON.stringify(await getBody()) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    data = j; isDemo = demo; data.save = !demo && mode === 'file';
    if (render()) $('result').scrollIntoView({ behavior: 'smooth' });
  } catch (err) { say(err instanceof TypeError || err instanceof SyntaxError ? 'Could not reach the server. Please try again.' : err.message); }
  finally { $('go').disabled = $('demo').disabled = false; $('go').textContent = 'Calculate my score'; }
}
// uploaded files stay in the browser; only candidate details and answers are sent
let savedData = null;
function saveResult(questions) {
  const exam = $('exam').value;
  const body = JSON.stringify({ exam, plus: $('plus').value, minus: $('minus').value, info: [['Exam', currentScheme().name], ...data.info],
    questions: questions.filter(q => !q.unread).map(({ section, chosen, correct, numeric, type, status, bonus }) => ({ section, chosen, correct, numeric, type, status, bonus })) });
  serverReady().then(() => fetch(apiUrl('/api/pdf-result'), { method: 'POST', body })).catch(() => {});
}
async function analyzePdf(file) {
  $('go').disabled = $('demo').disabled = true; $('go').textContent = 'Calculating… please wait';
  say(''); $('result').hidden = true; data = null;
  try {
    if (!$('exam').value) throw new Error('Select your exam in step 2.');
    // the PDF type is found from the file itself, so the picked exam cannot send it to the wrong reader
    const stetFirst = /^stet/.test($('exam').value);
    const readers = stetFirst ? [readStetPdf, readDigialmPdf] : [readDigialmPdf, readStetPdf];
    let firstError, stet = false;
    for (const read of readers) {
      try { data = await read(file); stet = read === readStetPdf; break; } catch (e) { firstError = firstError || e; }
    }
    if (!data) throw firstError;
    // a PDF that only lists the right answers (no "Status" or chosen option) has none of the candidate's answers
    if (!data.questions.some(q => q.chosen || q.status))
      throw new Error('This PDF shows only the correct answers, not your answers, so your marks cannot be worked out. Upload your own response sheet here.');
    isDemo = false;
    if (!stet && currentScheme().gate && data.noOptionIds) data.questions = paperOrder(data.questions);
    data.save = true;
    if (render()) $('result').scrollIntoView({ behavior: 'smooth' });
  } catch (err) { say(err.message); }
  finally { $('go').disabled = $('demo').disabled = false; $('go').textContent = 'Calculate my score'; }
}
$('form').onsubmit = e => {
  e.preventDefault();
  const url = $('url').value.trim(), file = $('file').files[0];
  if (mode === 'url' ? !url : !file) return say(mode === 'url' ? 'Please paste your response sheet link.' : 'Please choose your saved HTML file or PDF.');
  if (!currentScheme()) return say($('exam').value === 'custom' ? 'Please enter valid marks.' : 'Please select your exam in step 2.');
  if (mode === 'file' && /\.pdf$/i.test(file.name)) return analyzePdf(file);
  analyze(async () => mode === 'url' ? { url, exam: $('exam').value, plus: $('plus').value, minus: $('minus').value } : { html: await file.text() }, false);
};
$('demo').onclick = () => {
  clearKey(); openGroup = 'SSC'; pick('cgl1');
  analyze(async () => ({ html: await (await fetch('/demo.html')).text() }), true);
};
async function saveHtml() {
  $('filters').firstChild.click();
  const copy = $('report').cloneNode(true);
  copy.querySelectorAll('[data-nosave]').forEach(n => n.remove());
  if (!$('withInfo').checked) copy.querySelector('#infoBox')?.remove();
  copy.querySelectorAll('details').forEach(d => { d.open = true; });
  const css = [...document.styleSheets].map(sh => { try { return [...sh.cssRules].map(r => r.cssText).join('\n'); } catch { return ''; } }).join('\n');
  const title = $('examName').textContent;
  const head = document.createElement('title'); head.textContent = title + ' - ScoreMeter report';
  const page = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${head.outerHTML}<style>${css}</style></head><body><header><h1>📊 ScoreMeter report</h1><p>Saved on ${new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p></header><main class="saved"><div id="report">${copy.innerHTML}</div><footer>Created by <b>Avanish Maurya</b></footer></main></body></html>`;
  const name = `scoremeter-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}${isDemo ? '-demo' : ''}.html`;
  try { await saveFile(name, page); say2('Report saved. Open the file in any browser.'); }
  catch (e) { say2(e?.code === 'declined' ? 'Saving was cancelled.' : 'Could not save the report here. Please try again in a browser.'); }
}
// PDF report: the browser's own "Save as PDF" keeps text sharp and includes the question images
async function savePdf() {
  if (typeof window.print !== 'function') return say2('This browser cannot create a PDF. Open the website in Chrome.');
  $('save').disabled = true; say2('Preparing your report…');
  $('filters').firstChild.click();
  const images = [...$('result').querySelectorAll('img')];
  images.forEach(i => { i.loading = 'eager'; });
  const loaded = Promise.all(images.map(i => i.complete || new Promise(done => { i.addEventListener('load', done, { once: true }); i.addEventListener('error', done, { once: true }); })));
  await Promise.race([loaded, new Promise(done => setTimeout(done, 20000))]);
  const old = document.title;
  document.title = `ScoreMeter report - ${$('examName').textContent}${isDemo ? ' (demo)' : ''}`;
  addEventListener('afterprint', () => { document.title = old; }, { once: true });
  $('save').disabled = false; say2('');
  window.print();
}
addEventListener('beforeprint', () => {
  document.body.classList.toggle('noinfo', !$('withInfo').checked);
  $('infoBox').open = true;
});
// the claude.ai preview cannot print, so it saves the report as a web page there
if (window.claude?.use) {
  $('saveTitle').textContent = 'Save your complete analysis';
  $('save').textContent = '💾 Save full report';
  $('saveHint').hidden = true;
}
$('save').onclick = window.claude?.use ? saveHtml : savePdf;
function openQuestion(i) {
  // keep the chosen filter if it includes this question, otherwise show all
  const find = () => [...$('answers').children].find(c => c.dataset.i === String(i));
  if (!find()) $('filters').firstChild.click();
  showView('questions');
  const q = find(), go = () => q.scrollIntoView({ behavior: 'smooth', block: 'start' });
  go(); setTimeout(go, 800); // images loading above can move the question, so align once more
  q.classList.add('flash'); setTimeout(() => q.classList.remove('flash'), 1800);
}
const say2 = text => { $('saveMsg').textContent = text; };
let downloads = null;
if (window.claude?.use) {
  $('save').hidden = $('saveImage').hidden = $('shareImage').hidden = true; // the preview cannot open the share menu
  window.claude.use('downloads').then(d => {
    downloads = d; $('save').hidden = $('saveImage').hidden = !d;
    if (!d) say2('Saving is not available in this view.');
  });
}
async function saveFile(filename, text) {
  if (downloads) return downloads.save({ filename, data: text });
  const a = el('a'); a.href = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type: 'text/html' })); a.download = filename;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function paintCard() { if (card) drawCard($('shot'), { ...card, name: $('cardName').value.trim() || 'Your Name', exam: $('cardExam').value.trim() || 'Exam Name' }); }
$('cardName').oninput = paintCard;
$('cardExam').oninput = paintCard;
$('cardName').onkeydown = $('cardExam').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
const cardNote = text => { $('imageMsg').textContent = text; };
const cardFile = () => `scoremeter-scorecard${isDemo ? '-demo' : ''}.png`;
function cardReady() {
  const empty = ['cardName', 'cardExam'].find(id => !$(id).value.trim());
  if (empty) { $(empty).focus(); cardNote(empty === 'cardName' ? 'Please type your name first.' : 'Please type your exam name first.'); }
  return !empty;
}
// built synchronously: phones only open the share menu straight from the tap
function cardBlob() {
  const bytes = atob($('shot').toDataURL('image/png').split(',')[1]);
  return new Blob([Uint8Array.from(bytes, ch => ch.charCodeAt(0))], { type: 'image/png' });
}
$('shareImage').onclick = async () => {
  if (!cardReady()) return;
  const blob = cardBlob();
  const share = { files: [new File([blob], cardFile(), { type: 'image/png' })], title: 'My ScoreMeter scorecard',
    text: `My score estimate${isDemo ? ' (demo data)' : ''} from ScoreMeter: https://scoremeter.onrender.com` };
  if (navigator.canShare?.({ files: share.files })) {
    try { await navigator.share(share); return cardNote(''); }
    catch (e) { if (e.name === 'AbortError') return cardNote(''); }
  }
  try { await saveFile(cardFile(), blob); cardNote('This browser cannot share images directly, so the scorecard was saved. Attach it in WhatsApp or Telegram.'); }
  catch { cardNote('Could not share here. Try again in your phone browser.'); }
};
$('saveImage').onclick = () => {
  const note = cardNote;
  if (!cardReady()) return;
  $('shot').toBlob(async blob => {
    if (!blob) return note('Could not create the image.');
    try { await saveFile(cardFile(), blob); note('Scorecard saved.'); }
    catch (e) { note(e?.code === 'declined' ? 'Saving was cancelled.' : 'Could not save here. Try again in a browser.'); }
  }, 'image/png');
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(summary); $('copy').textContent = '✔ Copied'; }
  catch { $('copy').textContent = 'Copy not available'; }
  setTimeout(() => { $('copy').textContent = '📋 Copy summary'; }, 2000);
};
$('again').onclick = () => {
  $('form').reset(); $('cardName').value = $('cardExam').value = ''; card = cardData = null; cutFor = ''; autoExam = ''; openGroup = ''; clearKey(); showView('overview'); paintPicker(); say2(''); data = null; $('result').hidden = true; showFile(); setMode('url'); describe(); scrollTo({ top: 0, behavior: 'smooth' });
};
paintPicker();
describe();
