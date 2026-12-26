/* Reads a TCS iON response sheet that was saved as a PDF (for example the Bihar STET sheet).
   It returns the same shape as the HTML parser, so the rest of the app works unchanged.
   A PDF response sheet shows the option you chose but not the right answer, so the answer key is needed. */
const SHEET_MAX = 20 * 1024 * 1024;
const SHEET_INFO = /^(Exam Name|Roll No|Participant Name|Candidate Name|Test Center Name|Test Date|Test Time)\s+(\S.*)$/i;
// The PDF shows the right option in green (green tick). Text extraction cannot see colour, so readSheetPdf puts this mark after the letter.
const GREEN = '\u0001';
const tidy = s => String(s).replace(/\u0000/g, '').replace(/\s+/g, ' ').trim();

function sheetQuestion(b, section) {
  const at = re => b.lines.findIndex(l => re.test(l));
  const metaAt = at(/^(Question Type|Question ID)\s*:/i);
  const end = metaAt < 0 ? b.lines.length : metaAt;
  let ansAt = at(/^Ans\b/);
  if (ansAt < 0 || ansAt > end) ansAt = end;
  const text = b.lines.slice(0, ansAt).join(' ');
  const options = [], green = [];
  let want = 65;
  b.lines.slice(ansAt, end).forEach((line, i) => {
    const t = i === 0 ? line.replace(/^Ans\s*/, '') : line;
    const m = t.match(/^([A-H])\.\s*(.*)$/);
    if (m && m[1].charCodeAt(0) === want) {
      const right = m[2].startsWith(GREEN);
      if (right) green.push(m[1]);
      options.push({ label: m[1], text: right ? m[2].slice(1) : m[2], images: [], missing: 0 }); want++;
    }
    else if (options.length) options.at(-1).text += ' ' + t;
  });
  options.forEach(o => { o.text = tidy(o.text); });
  const meta = {}, optionIds = {};
  b.lines.slice(end).forEach(line => {
    const m = line.match(/^(Question ID|Question Type|Status|Chosen Option|Given Answer|Possible Answer|Option\s*([1-8])\s*ID)\s*:\s*(.*)$/i);
    if (!m) return;
    if (m[2]) optionIds[String.fromCharCode(64 + Number(m[2]))] = m[3].trim();
    else meta[m[1].toLowerCase()] = m[3].trim();
  });
  const type = (meta['question type'] || '').toUpperCase();
  const numeric = 'given answer' in meta || /^(NAT|SA|TITA|NUMERIC)/.test(type);
  let chosen = numeric ? meta['given answer'] : meta['chosen option'];
  if (!chosen || /^-+$/.test(chosen.replace(/\s/g, ''))) chosen = null;
  // some sheets number the options 1 to 4 here but letter them A to D above
  else if (!numeric && /^[1-8]$/.test(chosen) && options.length && /^[A-H]$/.test(options[0].label)) chosen = String.fromCharCode(64 + Number(chosen));
  return {
    body: { text: tidy(text), images: [], missing: 0 }, options,
    no: b.no, id: meta['question id'] || '', section, numeric, status: meta.status || '',
    chosen, correct: meta['possible answer'] ? [meta['possible answer']] : green, type, optionIds
  };
}

// BSEB "Candidate Response Report": Question No., Option 1 to 4, Selected Answer, Correct Answer (shown as "Option 3").
const HINDI = /[\u0900-\u097F]/;
const optLetter = v => { const m = /Option\s*([1-8])/i.exec(v || ''); return m ? String.fromCharCode(64 + Number(m[1])) : null; };
function parseReportRows(lines) {
  const rows = lines.map(tidy).filter(Boolean);
  const info = [], blocks = [];
  let cur = null, opt = null, m;
  rows.forEach(row => {
    if ((m = row.match(/^Question No\s*\.?\s*(\d+)\b/i))) { cur = { no: Number(m[1]), id: '', text: [], options: [], sel: '', cor: '' }; opt = null; return blocks.push(cur); }
    if (!cur) {
      if ((m = row.match(/^(Candidate Name|Application No|Roll No|Exam Name|Subject Name|Exam Date and Time|Exam Centre Name & City)\s*:\s*(.*)$/i))) info.push([m[1], m[2]]);
      return;
    }
    if ((m = row.match(/^Selected Answer\s*:?\s*(.*)$/i))) { cur.sel = m[1]; opt = null; return; }
    if ((m = row.match(/^Correct Answer\s*:?\s*(.*)$/i))) { cur.cor = m[1]; opt = null; return; }
    if ((m = row.match(/^Option\s*([1-8])$/i))) { opt = { label: String.fromCharCode(64 + Number(m[1])), text: '', images: [], missing: 0 }; cur.options.push(opt); return; }
    if (HINDI.test(row)) return;
    if (opt) opt.text += ' ' + row;
    else if (!cur.id && /^[A-Z]{2,}\b.*\d$/.test(row) && !cur.text.length) cur.id = row.replace(/\s+/g, '');
    else cur.text.push(row);
  });
  const subject = (info.find(([k]) => /^Subject/i.test(k)) || [])[1] || 'General';
  const questions = blocks.map(b => {
    b.options.forEach(o => { o.text = tidy(o.text); });
    const chosen = optLetter(b.sel), right = optLetter(b.cor);
    let text = tidy(b.text.join(' '));
    const idm = text.match(/\s*\b([A-Z]{3,}\s*\d{2}\s*[IVX]+\s*[A-Z]+\s*\d+)$/);
    if (idm) { text = text.slice(0, idm.index); b.id = idm[1].replace(/\s+/g, ''); }
    return {
      body: { text, images: [], missing: 0 }, options: b.options,
      no: b.no, id: b.id, section: subject.replace(/\s+P\s*\d.*$/i, '') || 'General', numeric: false, status: chosen ? 'Answered' : 'Not Answered',
      chosen, correct: right ? [right] : [], type: 'MCQ', optionIds: {}
    };
  });
  return { info, questions, pdf: true };
}

function parseSheetRows(lines) {
  if (lines.some(l => /^Selected Answer\b/i.test(tidy(l))) && lines.some(l => /^Question No\s*\.?\s*\d+/i.test(tidy(l)))) return parseReportRows(lines);
  const rows = lines.map(tidy).filter(l => l && l !== '"');
  const info = [], banners = [], blocks = [];
  let cur = null, m;
  rows.forEach(row => {
    if ((m = row.match(/^Section\s*:\s*(.+)$/i))) return banners.push({ at: blocks.length, name: m[1].replace(/\s*\(\d+\)\s*$/, '') });
    if ((m = row.match(/^Q\.\s*(\d+)\b\s*(.*)$/))) { cur = { no: Number(m[1]), lines: m[2] ? [m[2]] : [] }; return blocks.push(cur); }
    if (!cur || !blocks.length) {
      if ((m = row.match(SHEET_INFO))) info.push([m[1], m[2]]);
      else if ((m = row.match(/^Paper\s+(Paper\s+.+)$/i))) info.push(['Paper', m[1]]);
      return;
    }
    if ((m = row.match(SHEET_INFO)) && !/^Ans\b/.test(row) && info.length < 12 && !info.some(([k]) => k === m[1])) return info.push([m[1], m[2]]);
    if ((m = row.match(/^Paper\s+(Paper\s+.+)$/i)) && !info.some(([k]) => k === 'Paper')) return info.push(['Paper', m[1]]);
    cur.lines.push(row);
  });
  const questions = blocks.map((b, i) => {
    const banner = banners.filter(x => x.at <= i).at(-1) || banners[0];
    return sheetQuestion(b, banner ? banner.name : 'General');
  });
  return { info, questions, pdf: true };
}

const isGreen = c => !!c && c[1] > 140 && c[1] > c[0] + 50 && c[1] > c[2] + 50;
const optStart = str => /^[A-H]\.(\s|$)/.test(str);
// Finds the colour of each option line from the drawing commands and marks the green ones in the text items.
function markGreen(items, ops, OPS) {
  const colours = [];
  let fill = null, inOpts = false;
  ops.fnArray.forEach((fn, i) => {
    if (fn === OPS.setFillRGBColor) fill = Array.from(ops.argsArray[i]);
    else if (fn === OPS.showText) {
      const str = (ops.argsArray[i][0] || []).map(g => (g && g.unicode) || '').join('');
      if (/^Ans\s*$/.test(str)) inOpts = true;
      else if (/^Question Type/.test(str)) inOpts = false;
      else if (inOpts && optStart(str)) colours.push(isGreen(fill));
    }
  });
  const mine = [];
  inOpts = false;
  items.forEach(it => {
    const str = it.str || '';
    if (/^Ans\s*$/.test(str)) inOpts = true;
    else if (/^Question Type/.test(str)) inOpts = false;
    else if (inOpts && optStart(str)) mine.push(it);
  });
  if (mine.length !== colours.length) return;
  mine.forEach((it, k) => { if (colours[k]) it.str = it.str.replace(/^([A-H])\.\s?/, '$1.' + GREEN); });
}

// Returns the rows of text in a PDF. The file is read on the visitor's device (pdfLib and pdfRows come from keyfile.js).
async function readSheetPdf(file) {
  if (file.size > SHEET_MAX) throw new Error('This PDF is too large (limit 20 MB).');
  const lib = await pdfLib();
  let pdf;
  try { pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise; }
  catch (e) { throw new Error(e.name === 'PasswordException' ? 'This PDF is password protected.' : 'This PDF could not be opened.'); }
  const lines = [];
  for (let n = 1; n <= Math.min(pdf.numPages, 200); n++) {
    const page = await pdf.getPage(n);
    // slanted watermark text (such as the application number) is dropped
    const items = (await page.getTextContent()).items.filter(i => Math.abs(i.transform[1]) < 0.01 && Math.abs(i.transform[2]) < 0.01);
    try { markGreen(items, await page.getOperatorList(), lib.OPS); } catch (e) { /* colours are optional: without them the answer key file is used */ }
    lines.push(...pdfRows(items));
  }
  if (!lines.length) throw new Error('This PDF is a scanned image with no text, so it cannot be read.');
  const data = parseSheetRows(lines);
  if (!data.questions.length) throw new Error('No questions were found in this PDF. Upload the response sheet PDF from the exam portal (it shows "Chosen Option" under each question).');
  return data;
}
if (typeof module !== 'undefined') module.exports = { parseSheetRows, markGreen };
