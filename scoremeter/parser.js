const cheerio = require('cheerio');
const clean = s => (s || '').replace(/\s+/g, ' ').trim();
const optNo = s => (clean(s).match(/^(\d+|[A-H])\s*[.)]/) || [])[1] || null;

/* shared */
// Images load only if embedded in the file or hosted on digialm.com
function imageUrl(src, base) {
  if (!src) return null;
  if (/^data:image\//i.test(src)) return src;
  try {
    const u = new URL(src, base || undefined);
    return /^https?:$/.test(u.protocol) && /(^|\.)digialm\.com$/i.test(u.hostname) ? u.href : null;
  } catch { return null; }
}
// Browsers note the original address inside saved pages; used to resolve image paths
const sheetBase = html => (html.match(/<!--\s*saved from url=\(\d+\)(\S+?)\s*-->/i) || [])[1] || '';
const isMarker = src => /(tick|cross)\.(png|gif|jpe?g|svg)/i.test(src || '');
/* end shared */

/* TCS iON / Digialm response sheet parser.
   To support another format, add a parser here that returns the same shape. */
function parseDigialm(html, pageUrl) {
  const $ = cheerio.load(html);
  const base = pageUrl || sheetBase(html);
  // text and images of one table cell
  const content = cell => {
    const found = $(cell).find('img').toArray().map(i => $(i).attr('src')).filter(s => s && !isMarker(s));
    const images = found.map(s => imageUrl(s, base)).filter(Boolean);
    return { text: clean($(cell).text()), images, missing: found.length - images.length };
  };
  const info = [];
  $('.main-info-pnl tr').each((_, tr) => {
    const td = $(tr).children('td');
    if (td.length >= 2) info.push([clean(td.eq(0).text()), clean(td.eq(1).text())]);
  });
  const questions = [];
  $('.question-pnl').each((i, el) => {
    const q = $(el);
    const meta = {};
    q.find('tr').each((_, tr) => {
      const td = $(tr).children('td');
      if (td.length < 2) return;
      const key = clean(td.eq(0).text()).replace(/\s*:$/, '').toLowerCase();
      if (/^(question id|question type|status|chosen option|given answer|possible answer|option [1-9a-h] id)$/.test(key))
        meta[key] = clean(td.eq(1).text());
    });
    const section = clean(q.closest('.section-cntnr').find('.section-lbl .bold').first().text()) || 'General';
    const right = q.find('.rightAns').map((_, a) => $(a).text()).get();
    const type = (meta['question type'] || '').toUpperCase();
    const numeric = 'given answer' in meta || 'possible answer' in meta || /^(NAT|SA|TITA|NUMERIC)/.test(type);
    const optionIds = {};
    Object.keys(meta).forEach(k => { const m = k.match(/^option (\w) id$/); if (m) optionIds[m[1].toUpperCase()] = meta[k]; });
    let correct, chosen;
    if (numeric) {
      const possible = meta['possible answer'] || clean(right[0]).replace(/^.*?:/, '').trim();
      correct = possible ? [possible] : [];
      chosen = meta['given answer'];
    } else {
      correct = right.map(optNo).filter(Boolean);
      chosen = meta['chosen option'];
    }
    if (!chosen || /^-+$/.test(chosen.replace(/\s/g, ''))) chosen = null;
    const body = { text: '', images: [], missing: 0 };
    let reading = false;
    q.find('.questionRowTbl tr').each((_, tr) => {
      const td = $(tr).children('td');
      if ($(tr).find('.rightAns, .wrngAns').length || /^Ans\b/.test(clean(td.eq(0).text()))) { reading = false; return; }
      const start = /^Q\.?\s*\d+$/.test(clean(td.eq(0).text()));
      if (start) reading = true;
      if (!reading) return;
      td.slice(start ? 1 : 0).each((_, c) => {
        const x = content(c);
        body.text = clean(body.text + ' ' + x.text); body.images.push(...x.images); body.missing += x.missing;
      });
    });
    const options = q.find('.rightAns, .wrngAns').toArray().map(a => {
      const x = content(a), label = optNo(x.text);
      return { ...x, label, text: label ? x.text.replace(/^\s*\w+\s*[.)]\s*/, '') : x.text };
    }).filter(o => o.label);
    questions.push({
      body, options,
      no: i + 1, id: meta['question id'] || '', section, numeric,
      status: meta.status || '', chosen, correct, type, optionIds
    });
  });
  return { info, questions };
}
module.exports = { parseDigialm };
