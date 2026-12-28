/* Bihar STET response PDF. Read on the visitor's device; returns the same shape as parser.js */
// The question text can touch the heading ("No. 96" + "1. What..." reads as 961), so match the number expected next
function headingNo(after, previous) {
  for (let n = previous + 1; n <= previous + 6; n++) if (after.startsWith(String(n))) return n;
  return null;
}
function parseStetRows(rows) {
  const text = rows.join('\n');
  const flat = text.replace(/\s+/g, ''); // the PDF breaks words unevenly
  const info = [];
  for (const label of ['Candidate Name', 'Application No', 'Roll No', 'Exam Name', 'Subject Name']) {
    const m = text.match(new RegExp(label.replace(/ /g, '\\s*') + '\\s*:\\s*(.+)'));
    if (m) info.push([label, m[1].trim()]);
  }
  const bodies = new Map();
  let previous = 0;
  flat.split('QuestionNo.').slice(1).forEach(part => {
    const no = headingNo(part, previous);
    if (no) { bodies.set(no, part.slice(String(no).length)); previous = no; }
  });
  const last = Math.min(150, Math.max(0, ...bodies.keys()));
  const questions = [];
  let unread = 0;
  for (let no = 1; no <= last; no++) {
    const body = bodies.get(no) || '';
    const correct = body.match(/CorrectAnswer:?Option([1-4])/);
    // never guess: an unreadable question is marked "To check" and left out of the score
    const ok = !!correct && /SelectedAnswer/.test(body);
    if (!ok && ++unread > 5)
      throw new Error('Many questions could not be read from this PDF. Upload the original response PDF.');
    const chosen = ok ? (body.match(/SelectedAnswer:?Option([1-4])/) || [])[1] || null : null;
    questions.push({
      no, id: '', numeric: false, type: '', optionIds: {}, chosen, correct: ok ? [correct[1]] : [], unread: !ok,
      status: !ok ? 'Unread' : chosen ? 'Answered' : 'Not Answered',
      section: no <= 100 ? 'Subject' : no <= 130 ? 'Art of Teaching' : 'Other Skills',
      body: { text: '', images: [], missing: 0 }, options: []
    });
  }
  if (!questions.length) throw new Error('No questions were found. Only the Bihar STET response PDF is supported.');
  return { info, questions };
}

// Pictures of each question cut from the page, so Hindi text, formulas and diagrams look as in the original.
// pages: [{ height, marks: [{ no, top }] }] with top measured from the top of the page
function questionSlices(pages) {
  const slices = [];
  let current = null, ended = false;
  pages.forEach((p, page) => {
    let from = 0;
    const cut = to => {
      const end = current !== null && p.ends ? p.ends[current] : undefined; // the repeated "Options 1. 1 2. 2" row is left out
      if (end !== undefined && !ended) { to = Math.min(to, end); ended = true; }
      if (current !== null && to - from > 20) slices.push({ no: current, page, from, to });
    };
    p.marks.forEach(m => {
      const top = Math.max(0, m.top - 14);
      if (!ended) cut(top);
      current = m.no; from = top; ended = false;
    });
    if (!ended) cut(p.height);
  });
  return slices;
}

async function addQuestionImages(pdf, pages, questions) {
  const slices = questionSlices(pages), scale = 1.5;
  for (let n = 0; n < pages.length; n++) {
    const mine = slices.filter(s => s.page === n);
    if (!mine.length) continue;
    const page = await pdf.getPage(n + 1), viewport = page.getViewport({ scale });
    const full = document.createElement('canvas');
    full.width = viewport.width; full.height = viewport.height;
    await page.render({ canvasContext: full.getContext('2d'), viewport }).promise;
    mine.forEach(s => {
      const q = questions[s.no - 1];
      if (!q) return;
      const part = document.createElement('canvas');
      part.width = full.width; part.height = Math.round((s.to - s.from) * scale);
      part.getContext('2d').drawImage(full, 0, s.from * scale, full.width, part.height, 0, 0, part.width, part.height);
      q.body.images.push(part.toDataURL('image/jpeg', 0.75));
    });
    full.width = full.height = 0; // frees memory on phones
  }
}

async function readStetPdf(file) {
  if (file.size > 100 * 1024 * 1024) throw new Error('The PDF is too large (limit 100 MB).');
  const lib = await pdfLib();
  let pdf;
  try { pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise; }
  catch { throw new Error('This PDF could not be opened.'); }
  const rows = [], pages = [];
  let previous = 0;
  for (let n = 1; n <= Math.min(pdf.numPages, 600); n++) {
    const items = (await (await pdf.getPage(n)).getTextContent()).items;
    const level = items.filter(i => Math.abs(i.transform[1]) < 0.01); // drops the slanted watermark
    rows.push(...pdfRows(level));
    const view = (await pdf.getPage(n)).getViewport({ scale: 1 });
    const marks = [];
    [...level].sort((a, b) => b.transform[5] - a.transform[5]).forEach(item => {
      const i = level.indexOf(item);
      // the heading may arrive in several pieces, so join the pieces on the same line
      if (!/^\s*Q/.test(item.str)) return;
      const line = level.slice(i, i + 12).filter(x => Math.abs(x.transform[5] - item.transform[5]) <= 3).map(x => x.str).join('');
      const m = line.replace(/\s+/g, '').match(/^QuestionNo\.(\d+)/);
      const no = m && headingNo(m[1], previous);
      if (no) previous = no;
      if (no) marks.push({ no, top: view.convertToViewportPoint(item.transform[4], item.transform[5])[1] });
    });
    pages.push({ height: view.height, marks: marks.sort((a, b) => a.top - b.top) });
  }
  const sheet = parseStetRows(rows);
  // pictures are extra: the score is still shown if the phone cannot draw them
  try { await addQuestionImages(pdf, pages, sheet.questions); } catch (e) { console.error('Question pictures failed:', e); }
  return sheet;
}
/* TCS iON / Digialm response sheet saved as PDF (any exam).
   The right answer is shown only by colour (green tick), so the option lines are checked on the drawn page. */
function parseDigialmLines(lines) {
  const info = [], questions = [];
  let q = null, section = 'General', answers = false, pending = null;
  for (const l of lines) {
    const heading = l.left.match(/^Section\s*:\s*(.+)$/);
    if (heading) { section = heading[1].trim(); answers = false; continue; }
    if (/^Comprehension\s*:/.test(l.left)) pending = { page: l.page, top: l.top };
    if (/^Q\.\s*\d+/.test(l.left)) {
      q = { no: questions.length + 1, id: '', section, numeric: false, type: '', optionIds: {}, status: '', chosen: null, correct: [],
        body: { text: '', images: [], missing: 0 }, options: [], at: pending || { page: l.page, top: l.top }, marks: [] };
      pending = null; questions.push(q); answers = false;
    }
    if (!q) {
      const m = l.left.match(/^(Participant ID|Participant Name|Candidate ID|Candidate Name|Registration (?:Number|No\.?)|Roll (?:Number|No\.?)|Test Cent(?:er|re) Name|Test Date|Test Time|Subject)\s*:?\s*(.+)$/i);
      if (m) info.push([m[1], m[2].trim()]);
      continue;
    }
    if (/^Options\s*1\s*\./.test(l.left) && !q.end) q.end = { page: l.page, top: Math.max(0, l.top - 6) };
    if (/^Ans\b/.test(l.left)) answers = true;
    const option = answers && l.left.match(/^(?:Ans\s*)?([1-8A-H])\s*\./); // options are numbered 1-4 or lettered A-D
    if (option) q.marks.push({ label: option[1], page: l.page, x: l.x, y: l.top });
    let m;
    if ((m = l.right.match(/Question ID\s*:\s*(\d+)/))) { q.id = m[1]; answers = false; }
    if ((m = l.right.match(/Option (\d) ID\s*:\s*(\d+)/))) q.optionIds[m[1]] = m[2];
    if ((m = l.right.match(/Question Type\s*:\s*(\w+)/))) { q.type = m[1].toUpperCase(); if (q.type === 'NAT') q.numeric = true; }
    if ((m = l.right.match(/Status\s*:\s*(.+)/))) q.status = m[1].trim();
    if ((m = l.right.match(/Chosen Option\s*:\s*([A-H\d](?:\s*,\s*[A-H\d])*)/))) q.chosen = m[1].trim();
    if ((m = l.left.match(/^Given\s*(-?[\d.]+)$/))) { q.numeric = true; q.chosen = m[1]; }
    if ((m = (l.left + ' ' + l.right).match(/Given\s*Answer\s*:\s*(-?[\d.]+)?/))) { q.numeric = true; q.chosen = m[1] || null; }
  }
  return { info, questions };
}

// colour of the tick or cross and the option text beside it
function optionColour(ctx, x, y, scale) {
  const d = ctx.getImageData(Math.max(0, (x - 28) * scale), Math.max(0, (y - 11) * scale), 60 * scale, 14 * scale).data;
  let green = 0, red = 0;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
    if (g > r + 40 && g > b + 20) green++;
    else if (r > g + 70 && r > b + 70) red++;
  }
  return green > 8 && green > red ? 'green' : red > 8 ? 'red' : '';
}

async function readDigialmPdf(file) {
  if (file.size > 100 * 1024 * 1024) throw new Error('The PDF is too large (limit 100 MB).');
  const lib = await pdfLib();
  let pdf;
  try { pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise; }
  catch { throw new Error('This PDF could not be opened.'); }
  const lines = [], heights = [];
  for (let n = 0; n < Math.min(pdf.numPages, 600); n++) {
    const page = await pdf.getPage(n + 1), view = page.getViewport({ scale: 1 });
    heights.push(view.height);
    const items = (await page.getTextContent()).items.filter(i => i.str && Math.abs(i.transform[1]) < 0.01) // no watermark
      .map(i => { const [x, top] = view.convertToViewportPoint(i.transform[4], i.transform[5]); return { str: i.str, x, top }; })
      .sort((a, b) => a.top - b.top);
    const rows = [];
    items.forEach(i => { const r = rows[rows.length - 1]; if (r && i.top - r[0].top <= 3) r.push(i); else rows.push([i]); });
    rows.forEach(r => {
      r.sort((a, b) => a.x - b.x);
      const join = list => list.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
      const left = r.filter(i => i.x < view.width * 0.55);
      const first = left.find(i => /^\s*(?:[1-8]|[A-H]\s*\.)/.test(i.str));
      lines.push({ page: n, top: r[0].top, x: first ? first.x : 0, left: join(left), right: join(r.filter(i => i.x >= view.width * 0.55)) });
    });
  }
  const sheet = parseDigialmLines(lines);
  if (!sheet.questions.length || !sheet.questions.some(q => q.status || q.id))
    throw new Error('No questions were found. Upload a TCS iON / Digialm response sheet PDF with text (not a photo or scan).');
  const scale = 1.5, canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  for (let n = 0; n < heights.length; n++) {
    const mine = sheet.questions.flatMap(q => q.marks.filter(m => m.page === n).map(m => [q, m]));
    if (!mine.length) continue;
    const page = await pdf.getPage(n + 1), viewport = page.getViewport({ scale });
    canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({ canvasContext: ctx, viewport }).promise;
    mine.forEach(([q, m]) => {
      const colour = optionColour(ctx, m.x, m.y, scale);
      if (colour) q.coloured = true;
      if (colour === 'green') q.correct.push(m.label);
    });
  }
  canvas.width = canvas.height = 0;
  const pages = heights.map((height, n) => ({
    height,
    marks: sheet.questions.filter(q => q.at.page === n).map(q => ({ no: q.no, top: q.at.top })),
    ends: Object.fromEntries(sheet.questions.filter(q => q.end && q.end.page === n).map(q => [q.no, q.end.top]))
  }));
  // ticks or crosses present but no right option: mark "To check" instead of guessing
  sheet.questions.forEach(q => { q.unread = !!q.coloured && !q.correct.length; delete q.marks; delete q.at; delete q.end; delete q.coloured; });
  try { await addQuestionImages(pdf, pages, sheet.questions); } catch (e) { console.error('Question pictures failed:', e); }
  // no ticks and no option IDs: the order of options cannot be matched with an official key
  sheet.noOptionIds = sheet.questions.every(q => !q.correct.length && !Object.keys(q.optionIds).length);
  return sheet;
}
// GATE shuffles questions on screen; question IDs follow the official paper and key
function paperOrder(questions) {
  const part = q => /aptitude/i.test(q.section) ? 0 : 1;
  return [...questions].sort((a, b) => part(a) - part(b) || Number(a.id) - Number(b.id)).map((q, i) => ({ ...q, no: i + 1 }));
}
if (typeof module !== 'undefined') module.exports = { parseStetRows, questionSlices, parseDigialmLines };
