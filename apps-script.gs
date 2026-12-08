// Google Sheet > Extensions > Apps Script: paste this and set your own secret.
const SECRET = 'CHANGE-THIS-TO-A-LONG-RANDOM-TEXT';

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.secret !== SECRET) return ContentService.createTextOutput('denied');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  // stops text from the web being run as a formula
  const safe = v => { const s = String(v == null ? '' : v).slice(0, 49000); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (sheet.getLastRow() === 0) sheet.appendRow(['Time', 'Link', 'Candidate details', 'Total', 'Attempted', 'Responses (Q:chosen/correct)', 'Exam', 'Marks', 'Out of']);
    sheet.appendRow([new Date(), safe(d.link), safe(d.details), d.total, d.attempted, safe(d.responses), safe(d.exam), d.marks, d.outOf]);
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}
