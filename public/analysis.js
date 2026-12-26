/* Detailed analysis: pure calculations first, page rendering below */
function sectionStats(qs) {
  const groups = new Map();
  qs.forEach(q => { if (!groups.has(q.section)) groups.set(q.section, []); groups.get(q.section).push(q); });
  return [...groups].map(([name, list]) => {
    const t = tally(list);
    return { name, list, qualifying: list[0].qualifying, ...t, attempted: t.total - t.skip,
      attemptRate: 100 * (t.total - t.skip) / t.total, percent: t.max ? 100 * t.score / t.max : 0 };
  });
}
/* max = score gained + marks lost on wrong/skipped/unchecked questions (negative marks shown separately) */
function breakdown(list) {
  const sum = r => list.filter(q => q.result === r).reduce((a, q) => a + (q.outOf ?? q.plus), 0);
  return { gained: sum('right'), wrong: sum('wrong'), skipped: sum('skip'), unchecked: sum('check'),
    negative: tally(list).lost };
}
function whatIf(list) {
  const t = tally(list), wrong = list.filter(q => q.result === 'wrong');
  const avg = wrong.length ? t.lost / wrong.length : 0;
  const half = Math.floor(wrong.length / 2);
  return [
    ['Your current score', t.score],
    ['If you had skipped every wrong answer', t.gained],
    [`If you had avoided ${half} of your wrong answers`, t.score + half * avg],
    ['If every wrong answer had been correct', t.score + wrong.reduce((a, q) => a + q.plus + q.minus, 0)]
  ];
}
function blocks(list, size = 25) {
  const out = [];
  for (let i = 0; i < list.length; i += size) {
    const part = list.slice(i, i + size);
    out.push({ label: `Q${part[0].no} to Q${part.at(-1).no}`, ...tally(part) });
  }
  return out;
}
function optionPattern(list) {
  const map = {};
  const row = k => (map[k] ||= { option: k, picked: 0, pickedRight: 0, correct: 0 });
  list.filter(q => !q.numeric).forEach(q => {
    q.correct.forEach(c => row(c).correct++);
    if (q.result === 'right' || q.result === 'wrong') { row(q.chosen).picked++; if (q.result === 'right') row(q.chosen).pickedRight++; }
  });
  return Object.values(map).sort((a, b) => a.option - b.option);
}
function table(id, head, rows) {
  const tr = (cells, tag) => { const r = el('tr'); cells.forEach(c => r.append(el(tag, '', c))); return r; };
  $(id).replaceChildren(...(head ? [tr(head, 'th')] : []), ...rows.map(r => tr(r, 'td')));
}
function picture(src) {
  const img = el('img'); img.loading = 'lazy'; img.alt = 'Image from your response sheet'; img.referrerPolicy = 'no-referrer'; img.src = src;
  img.onerror = () => img.replaceWith(el('em', 'noimg', 'Image could not be loaded here.'));
  return img;
}
function contentNodes(c) {
  const nodes = [];
  if (c.text) nodes.push(el('span', '', c.text));
  (c.images || []).forEach(src => nodes.push(picture(src)));
  if (c.missing) nodes.push(el('em', 'noimg', 'Image not available in this file.'));
  return nodes;
}
function questionCard(q) {
  const names = { right: 'Correct', wrong: 'Wrong', skip: 'Skipped', check: 'To check' };
  const card = el('article', 'qa ' + q.result), head = el('div', 'qa-head');
  head.append(el('b', '', `Q${q.no} · ${q.section}`), el('span', '', `${names[q.result]} (${q.marks > 0 ? '+' : ''}${fmt(q.marks)})`));
  const body = el('div', 'qa-body');
  body.append(...contentNodes(q.body || {}));
  card.append(head, body);
  const picked = q.chosen ? String(q.chosen).split(/\s*,\s*/) : [];
  if (!q.numeric && q.options?.length) {
    const list = el('ul');
    q.options.forEach(o => {
      const right = q.correct.includes(o.label), mine = picked.includes(o.label);
      const li = el('li', right ? 'ok' : mine ? 'bad' : '');
      li.append(el('b', '', o.label + '.'), ...contentNodes(o));
      if (right) li.append(el('strong', '', '✓ Correct answer'));
      if (mine) li.append(el('strong', '', right ? '● Your answer' : '✗ Your answer'));
      list.append(li);
    });
    card.append(list);
  }
  card.append(el('p', 'qa-answer', `Your answer: ${q.chosen ?? 'Not answered'} | Correct answer: ${q.correct.join(', ') || 'Not available'}`));
  return card;
}
// Question map for the Questions tab: grouped by section, each tile shows the number and marks
function paintQuestionMap(qs, stats) {
  const sym = { right: '✓', wrong: '✕', skip: '–', check: '?' };
  const word = { right: 'Correct', wrong: 'Wrong', skip: 'Skipped', check: 'To check' };
  const legend = el('div', 'qm-legend');
  [['right', 'Correct'], ['wrong', 'Wrong'], ['skip', 'Skipped'], ['check', 'To check']].forEach(([k, label]) => {
    if (qs.some(q => q.result === k)) { const l = el('span', k); l.append(el('i'), label); legend.append(l); }
  });
  const groups = stats.map((x, gi) => {
    const sec = el('section', 'qm-sec ' + (gi < 8 ? 'c' + (gi + 1) : 'c1')), head = el('div', 'qm-head'), tiles = el('div', 'qm-tiles');
    head.append(el('b', '', x.name + (x.qualifying ? ' (qualifying)' : '')), el('span', '', `✓ ${x.right}  ✕ ${x.wrong}  – ${x.skip}`));
    const bar = el('div', 'bar');
    ['right', 'wrong', 'check', 'skip'].forEach(k => { const part = el('i', k); part.style.width = 100 * x[k] / x.total + '%'; bar.append(part); });
    x.list.forEach(q => {
      const i = qs.indexOf(q), b = el('button', q.result); b.type = 'button';
      b.append(el('b', '', q.no), el('span', '', q.result === 'right' || q.result === 'wrong' ? (q.marks > 0 ? '+' : '−') + fmt(Math.abs(q.marks)) : sym[q.result]));
      b.setAttribute('aria-label', `Question ${q.no}: ${word[q.result].toLowerCase()}`);
      b.onclick = () => {
        $('qmap2').querySelectorAll('button.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel');
        openQuestion(i);
      };
      tiles.append(b);
    });
    sec.append(head, bar, tiles);
    return sec;
  });
  $('qmap2').replaceChildren(legend, ...groups);
}

function renderAnalysis(qs, stats, t, scheme) {
  const merit = qs.filter(q => !q.qualifying);
  // one card per section: a ring for the marks share, then the counts
  $('sections').replaceChildren(...stats.map((x, i) => {
    const box = el('div', 'sec ' + (i < 8 ? 'c' + (i + 1) : 'c1')), ring = el('div', 'sring'), bar = el('div', 'bar'), chips = el('div', 'chips');
    ring.style.setProperty('--val', Math.max(0, Math.min(100, x.percent)));
    ring.append(el('b', '', fmt(x.percent) + '%'), el('span', '', 'marks'));
    ['right', 'wrong', 'check', 'skip'].forEach(k => { const part = el('i', k); part.style.width = 100 * x[k] / x.total + '%'; bar.append(part); });
    [['right', `✓ ${x.right} correct`], ['wrong', `✕ ${x.wrong} wrong`], ['skip', `– ${x.skip} skipped`]].forEach(([k, label]) => chips.append(el('span', k, label)));
    if (x.check) chips.append(el('span', 'check', `${x.check} to check`));
    box.append(el('h3', '', x.name), ring, el('p', 'smarks', `${fmt(x.score)} / ${fmt(x.max)}`), el('p', 'sattempt', `✍️ Attempted ${x.attempted} / ${x.total} (${fmt(x.attemptRate)}%)`), bar, chips,
      el('small', '', `${fmt(x.accuracy)}% accuracy${x.qualifying ? ' · Qualifying only (not in total)' : ''}`));
    return box;
  }));
  $('qmap').replaceChildren(...qs.map((q, i) => {
    const mark = { right: '✓', wrong: '✕', skip: '–', check: '?' }[q.result];
    const b = el('button', q.result); b.type = 'button';
    b.append(el('b', '', q.no), el('span', '', mark));
    b.setAttribute('aria-label', `Question ${q.no}: ${{ right: 'correct', wrong: 'wrong', skip: 'skipped', check: 'to check' }[q.result]}`);
    b.onclick = () => openQuestion(i);
    return b;
  }));

  paintQuestionMap(qs, stats);

  // donut: share of questions by result
  const split = [['right', 'Correct', t.right], ['wrong', 'Wrong', t.wrong], ['skip', 'Skipped', t.skip], ['check', 'To check', t.check]].filter(p => p[2]);
  let from = 0;
  $('donut').style.background = `conic-gradient(${split.map(([c, , n]) => { const a = from; from += 100 * n / t.total; return `var(--${c}-fill) ${a}% ${from}%`; }).join(', ')})`;
  $('donut').setAttribute('aria-label', split.map(p => `${p[1]} ${p[2]}`).join(', '));
  $('donutText').textContent = `${t.total} Qs`;
  $('donutLegend').replaceChildren(...split.map(([c, label, n]) => {
    const line = el('span', c); line.append(el('em', '', label), el('b', '', `${n} (${fmt(100 * n / t.total)}%)`)); return line;
  }));
  // one colour per section, in fixed order; beyond eight they share the first colour
  $('chart').replaceChildren(...stats.map((x, i) => {
    const row = el('div', 'cbar ' + (i < 8 ? 'c' + (i + 1) : 'c1')), head = el('div', 'sec-head'), track = el('div'), fill = el('i');
    head.append(el('span', '', x.name + (x.qualifying ? ' (qualifying)' : '')), el('b', '', fmt(x.percent) + '%'));
    fill.style.width = Math.max(0, Math.min(100, x.percent)) + '%'; track.append(fill); row.append(head, track);
    row.title = `${x.name}: ${fmt(x.score)} of ${fmt(x.max)} marks`;
    return row;
  }));

  const b = breakdown(merit);
  const parts = [['right', 'Marks from correct answers', b.gained], ['wrong', 'Marks missed on wrong answers', b.wrong],
    ['skip', 'Marks left on skipped questions', b.skipped], ['check', 'Not checked automatically', b.unchecked]].filter(p => p[2]);
  const bar = el('div', 'bar'), legend = el('div', 'legend');
  parts.forEach(([c, label, v]) => {
    const i = el('i', c); i.style.width = 100 * v / t.max + '%'; bar.append(i);
    const line = el('span', c); line.append(el('em', '', label), el('b', '', fmt(v))); legend.append(line);
  });
  const lines = [el('small', '', `Total ${fmt(t.max)} marks. Negative marking then removed ${fmt(b.negative)} from your correct-answer marks.`)];
  $('breakdown').replaceChildren(bar, legend, ...lines);

  table('compare', ['Section', 'Questions', 'Tried', 'Correct', 'Wrong', 'Skipped', 'Attempt %', 'Accuracy %', 'Gained', 'Negative', 'Score', 'Out of'],
    [...stats.map(x => [x.name + (x.qualifying ? ' (qualifying)' : ''), x.total, x.attempted, x.right, x.wrong, x.skip, fmt(x.attemptRate), fmt(x.accuracy), fmt(x.gained), fmt(x.lost), fmt(x.score), fmt(x.max)]),
      ['Total (scoring sections)', t.total, t.total - t.skip, t.right, t.wrong, t.skip, fmt(100 * (t.total - t.skip) / (t.total || 1)), fmt(t.accuracy), fmt(t.gained), fmt(t.lost), fmt(t.score), fmt(t.max)]]);
  table('blocks', ['Questions', 'Correct', 'Wrong', 'Skipped', 'Accuracy %', 'Score'],
    blocks(qs).map(x => [x.label, x.right, x.wrong, x.skip, fmt(x.accuracy), fmt(x.score)]));

  const marked = qs.filter(q => /marked (for )?review/i.test(q.status));
  $('reviewCard').hidden = !marked.length;
  const m = tally(marked);
  table('reviewed', null, [['Questions marked', m.total], ['Answered and correct', m.right], ['Answered and wrong', m.wrong], ['Not counted or unanswered', m.skip + m.check]]);

  const opts = optionPattern(qs);
  $('optionCard').hidden = !opts.length;
  table('options', ['Option', 'You picked', 'Your correct picks', 'Correct answer in paper'], opts.map(o => [o.option, o.picked, o.pickedRight, o.correct]));
}
if (typeof module !== 'undefined') module.exports = { sectionStats, breakdown, whatIf, blocks, optionPattern };
