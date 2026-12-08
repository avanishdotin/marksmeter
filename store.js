// Saves every successfully analysed LINK to your private Google Sheet (see apps-script.gs).
// Off unless both SHEET_URL and SHEET_SECRET are set.
async function saveRecord(url, data) {
  const { SHEET_URL, SHEET_SECRET } = process.env;
  if (!SHEET_URL || !SHEET_SECRET) return;
  try {
    const r = await fetch(SHEET_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        secret: SHEET_SECRET,
        link: url,
        details: data.info.map(([k, v]) => `${k}: ${v}`).join(' | '),
        total: data.questions.length,
        attempted: data.questions.filter(q => q.chosen).length,
        responses: data.questions.map(q => `${q.no}:${q.chosen || '-'}/${q.correct.join(',') || '?'}`).join('; ')
      })
    });
    const reply = await r.text();
    if (reply !== 'ok') console.error('Sheet save failed:', r.status);
  } catch (e) { console.error('Sheet save failed:', e.name); }
}
module.exports = { saveRecord };
