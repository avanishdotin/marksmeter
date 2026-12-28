/* Reads an official answer key file and turns it into "<question id or number> <answer>" lines for applyKey */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const KEY_MAX = 10 * 1024 * 1024;
const NUMBER = '-?\\d+(?:\\.\\d+)?';
const CHOICE = '[A-Ha-h](?:\\s*(?:[,;]|\\bor\\b|\\bOR\\b)\\s*[A-Ha-h])*';
const NUMERIC = `${NUMBER}(?:\\s*(?:to|TO|To|:)\\s*${NUMBER})?(?:\\s+(?:or|OR)\\s+${NUMBER}(?:\\s*(?:to|:)\\s*${NUMBER})?)*`;
const SPECIAL = '(?:MTA|BONUS|DROP(?:PED)?|Mta|Bonus|Drop(?:ped)?)';
const ANSWER = `(?:${SPECIAL}|${CHOICE}|${NUMERIC})`;
// GATE table row: Q.No, [session], type, section, key or range, [marks]
const SEP = '(?:\\s*[,|]\\s*|\\s+)';
const GATE_ROW = new RegExp(`^(\\d{1,3})${SEP}(?:\\d{1,2}${SEP})?(?:MCQ|MSQ|NAT)${SEP}(?:[A-Za-z]{2}(?:-?\\d)?${SEP})?(${ANSWER})(?:${SEP}[12])?$`, 'i');
// plain row: "12 B", "12, A;C", "Q.12 = 4"
const PLAIN_ROW = new RegExp(`^(?:Q(?:uestion)?\\.?\\s*)?(\\d+)\\s*(?:[.):=|,\\t]|\\s)\\s*(${ANSWER})$`);

function parseKey(lines, questions) {
  const found = new Map(), clash = new Set();
  const add = (id, answer) => {
    if (found.has(id) && found.get(id).toUpperCase() !== answer.toUpperCase()) clash.add(id);
    else found.set(id, answer);
  };
  const rows = lines.map(l => String(l).replace(/["']/g, ' ').replace(/\s+/g, ' ')
    // some PDFs split "CS-2" and "-60.25" with spaces
    .replace(/\b([A-Za-z]{2}) ?- ?(\d) /, '$1-$2 ').replace(/(^| )- (?=\d)/g, '$1-').trim()).filter(Boolean);
  // 1. match by question ID (NTA style tables, any number of columns)
  const byId = new Map(questions.filter(q => String(q.id).length >= 3).map(q => [String(q.id), q]));
  // a comma after an answer ("3, 4") means the key accepts more than one option for that question
  const tokens = [], more = [];
  rows.join(' ').split(/[\s;|]+/).forEach(piece => piece.split(',').forEach((part, k, all) => {
    if (part) { tokens.push(part); more.push(k < all.length - 1); }
    else if (k > 0 && tokens.length) more[more.length - 1] = true;
  }));
  for (let i = 0; i < tokens.length; i++) {
    const q = byId.get(tokens[i]);
    if (!q) continue;
    const options = new Set(Object.values(q.optionIds || {}).map(String));
    const picked = [];
    for (let j = i + 1; j < tokens.length && j < i + 12 && !byId.has(tokens[j]); j++) {
      const t = tokens[j];
      if (/^or$|^and$|^&$/i.test(t)) continue;
      if (new RegExp(`^${SPECIAL}$`).test(t) && !picked.length) { picked.push(t); break; }
      if (options.has(t)) { picked.push(t); continue; }
      if (picked.length && more[j - 1] && /^[A-H1-8]$/i.test(t)) { picked.push(t); continue; } // "3, 4": more than one accepted
      if (picked.length) break;
      if (options.size && t.length >= 5) break; // an option ID that belongs to another question
      if (options.size && !/^[A-H1-8]$/.test(t)) continue;
      if (q.numeric && new RegExp(`^${NUMBER}$`).test(t)) {
        picked.push(/^to$/i.test(tokens[j + 1]) && tokens[j + 2] ? `${t} to ${tokens[j + 2]}` : t); break;
      }
      if (/^[A-H1-8]$/i.test(t)) { picked.push(t); if (q.type !== 'MSQ' && !more[j]) break; continue; }
      break;
    }
    if (picked.length) add(tokens[i], picked.join(','));
  }
  // 2. otherwise match by question number (GATE tables, simple lists)
  const byNumber = !found.size;
  if (byNumber) {
    const numbers = new Set(questions.map(q => String(q.no)));
    rows.forEach(row => {
      const m = row.match(GATE_ROW) || row.match(PLAIN_ROW);
      if (m && numbers.has(m[1])) add(m[1], m[2].trim());
    });
  }
  return { text: [...found].map(([k, v]) => `${k} ${v}`).join('\n'), count: found.size, byNumber, clash: clash.size };
}

// PDF text arrives as scattered pieces, so pieces at the same height are joined into a row
function pdfRows(items) {
  const rows = [];
  items.filter(i => i.str && i.str.trim()).sort((a, b) => b.transform[5] - a.transform[5]).forEach(i => {
    const y = i.transform[5], row = rows[rows.length - 1];
    if (row && Math.abs(row.y - y) <= 3) row.parts.push(i); else rows.push({ y, parts: [i] });
  });
  return rows.map(r => r.parts.sort((a, b) => a.transform[4] - b.transform[4]).map(i => i.str).join(' '));
}
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script'); s.src = src; s.onload = resolve;
    s.onerror = () => { s.remove(); reject(new Error('Could not load the PDF reader. Check your internet and try again.')); };
    document.head.append(s);
  });
}
async function pdfLib() {
  if (!window.pdfjsLib) await loadScript(PDFJS + 'pdf.min.js');
  if (!window.pdfjsWorker) await loadScript(PDFJS + 'pdf.worker.min.js');
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
  return window.pdfjsLib;
}
// Returns the rows of text in the file. The file is read on the visitor's device.
async function readKeyFile(file) {
  const name = file.name.toLowerCase();
  if (file.size > KEY_MAX) throw new Error('The answer key file is too large (limit 10 MB).');
  if (/\.(png|jpe?g|webp|gif|heic)$/.test(name) || /^image\//.test(file.type)) throw new Error('Photos and screenshots cannot be read. Upload the PDF answer key.');
  if (/\.(xlsx?|docx?|zip)$/.test(name)) throw new Error('This file type is not supported. Upload a PDF, CSV or text file.');
  let lines;
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const lib = await pdfLib();
    let pdf;
    try { pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise; }
    catch (e) { throw new Error(e.name === 'PasswordException' ? 'This PDF is password protected.' : 'This PDF could not be opened.'); }
    lines = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 200); n++) lines.push(...pdfRows((await (await pdf.getPage(n)).getTextContent()).items));
    if (!lines.length) throw new Error('This PDF is a scanned image with no text, so it cannot be read.');
  } else {
    const text = await file.text();
    if (/\.html?$/.test(name)) {
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const rows = [...doc.querySelectorAll('tr')].map(tr => [...tr.cells].map(c => c.textContent.trim()).join(' '));
      lines = rows.length ? rows : doc.body.textContent.split(/\r?\n/);
    } else lines = text.split(/\r?\n/);
  }
  return lines;
}
if (typeof module !== 'undefined') module.exports = { parseKey, pdfRows };
