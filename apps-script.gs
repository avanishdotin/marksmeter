const SECRET = 'YAHAN-APNA-PASSWORD';

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.secret !== SECRET) return ContentService.createTextOutput('denied');
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const safe = v => { const s = String(v == null ? '' : v).slice(0, 49000); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  const num = v => v === undefined ? 'Render par purana code' : v;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = book.getSheetByName('Results') || book.insertSheet('Results');
    if (sheet.getLastRow() === 0) sheet.appendRow(['Candidate details', 'Total', 'Attempted', 'Correct', 'Wrong', 'Obtained Marks']);
    sheet.appendRow([safe(d.details), d.total, d.attempted, num(d.correct), num(d.wrong), num(d.marks)]);
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}
