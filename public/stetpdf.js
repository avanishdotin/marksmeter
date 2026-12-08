/* Bihar STET response PDF. Read on the visitor's device; returns the same shape as parser.js */
function parseStetRows(rows) {
  const text = rows.join('\n');
  const flat = text.replace(/\s+/g, ''); // the PDF breaks words unevenly
  const info = [];
  for (const label of ['Candidate Name', 'Application No', 'Roll No', 'Exam Name', 'Subject Name']) {
    const m = text.match(new RegExp(label.replace(/ /g, '\\s*') + '\\s*:\\s*(.+)'));
    if (m) info.push([label, m[1].trim()]);
  }
  const parts = flat.split(/QuestionNo\.(\d+)/);
  const questions = [];
  for (let i = 1; i < parts.length; i += 2) {
    const no = Number(parts[i]), body = parts[i + 1];
    const correct = body.match(/CorrectAnswer:?Option([1-4])/);
    // never guess: a gap or a missing answer means the file was not read properly
    if (no !== questions.length + 1 || !correct || !/SelectedAnswer/.test(body))
      throw new Error(`Question ${questions.length + 1} could not be read from this PDF. Upload the original response PDF.`);
    const chosen = (body.match(/SelectedAnswer:?Option([1-4])/) || [])[1] || null;
    questions.push({
      no, id: '', numeric: false, type: '', optionIds: {}, chosen, correct: [correct[1]],
      status: chosen ? 'Answered' : 'Not Answered',
      section: no <= 100 ? 'Subject' : no <= 130 ? 'Art of Teaching' : 'Other Skills',
      body: { text: '', images: [], missing: 0 }, options: []
    });
  }
  if (!questions.length) throw new Error('No questions were found. Only the Bihar STET response PDF is supported.');
  return { info, questions };
}

async function readStetPdf(file) {
  if (file.size > 20 * 1024 * 1024) throw new Error('The PDF is too large (limit 20 MB).');
  const lib = await pdfLib();
  let pdf;
  try { pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise; }
  catch { throw new Error('This PDF could not be opened.'); }
  const rows = [];
  for (let n = 1; n <= Math.min(pdf.numPages, 200); n++) {
    const items = (await (await pdf.getPage(n)).getTextContent()).items;
    rows.push(...pdfRows(items.filter(i => Math.abs(i.transform[1]) < 0.01))); // drops the slanted watermark
  }
  return parseStetRows(rows);
}
if (typeof module !== 'undefined') module.exports = { parseStetRows };
