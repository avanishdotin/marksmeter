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
  let current = null;
  pages.forEach((p, page) => {
    let from = 0;
    const cut = to => { if (current !== null && to - from > 20) slices.push({ no: current, page, from, to }); };
    p.marks.forEach(m => {
      const top = Math.max(0, m.top - 14);
      cut(top); current = m.no; from = top;
    });
    cut(p.height);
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
  if (file.size > 20 * 1024 * 1024) throw new Error('The PDF is too large (limit 20 MB).');
  const lib = await pdfLib();
  let pdf;
  try { pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise; }
  catch { throw new Error('This PDF could not be opened.'); }
  const rows = [], pages = [];
  let previous = 0;
  for (let n = 1; n <= Math.min(pdf.numPages, 200); n++) {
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
if (typeof module !== 'undefined') module.exports = { parseStetRows, questionSlices };
