const SECRET = '123456789';

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.secret !== SECRET) return ContentService.createTextOutput('denied');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const safe = v => { const s = String(v == null ? '' : v).slice(0, 49000); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet.getRange(1, 1, 1, 9).setValues([['Time', 'Link', 'Candidate details', 'Total', 'Attempted', 'Responses', 'Exam', 'Marks', 'Out of']]);
    sheet.appendRow([new Date(), safe(d.link), safe(d.details), d.total, d.attempted, safe(d.responses), safe(d.exam), d.marks, d.outOf]);
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}
