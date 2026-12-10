/* Previous cutoffs and minimum qualifying marks, checked on 1 December 2026.
   Update this file when a new result is declared. Never add a number without a source.
   lists: marks from one declared result. pct: minimum qualifying percentage. none: why there is no number. */
const CUTOFFS_CHECKED = '1 December 2026';
const CUTOFFS = (() => {
  const row = (names, values) => Object.fromEntries(names.map((n, i) => [n, values[i]]).filter(p => p[1] != null));
  const lists = (names, table) => Object.fromEntries(Object.entries(table).map(([k, v]) => [k, row(names, v)]));
  const src = (label, url) => ({ label, url });
  const NORM = 'The cutoff is in normalised marks and your score here is raw, so the real difference can change by several marks.';
  const out = {};

  const SSC8 = ['UR', 'OBC', 'EWS', 'SC', 'ST', 'ESM', 'OH', 'HH', 'VH', 'Other PwBD'];
  out.cgl1 = { year: 'SSC CGL 2025, Tier 1', outOf: 200, listLabel: 'Post list', note: NORM,
    source: src('Coaching sites reporting the SSC result notice', 'https://gsmitra.in/ssc-cgl-cut-off/'),
    lists: lists(SSC8, {
      'Other posts': [136.40215, 130.36617, 127.4163, 115.02843, 106.38576, 92.8204, 100.87394, 68.79973, 72.05369, 40.17527],
      'JSO': [153.46108, 153.46108, 151.58638, 137.29518, 136.40211, null, 125.1613, 104.04315, 134.1585, 91.01367],
      'SI Grade-II': [152.47231, 150.51402, 152.14666, 137.16184, 130.16987, null, 127.48052, 112.62423] }) };
  out.chsl1 = { year: 'SSC CHSL 2025, Tier 1', outOf: 200, listLabel: 'Post', note: NORM,
    source: src('Karmasandhan, citing the SSC notice of 27 February 2026', 'https://www.karmasandhan.com/ssc-chsl-tier-1-cut-off-2025/'),
    lists: lists(SSC8, {
      'LDC / JSA': [144.25858, 143.83055, 141.42492, 125.4025, 115.25399, 68.26439, 112.15049, 75.38893, 82.7293, 55.33338],
      'DEO (Science)': [169.54438, 169.49507, 169.54438, 157.72055, 152.78518, 128.52723, null, 118.61338],
      'DEO (other than Science)': [165.26551, 165.26551, 163.76792, 158.6339, 150.43132, 112.53459, null, 120.21716, null, 108.00288] }) };
  const CAT6 = ['UR', 'OBC', 'EWS', 'SC', 'ST', 'ESM'];
  out.cpo1 = { year: 'SSC CPO 2025, Paper I', outOf: 200, listLabel: 'Male / Female', note: NORM,
    source: src('Physics Wallah (coaching site)', 'https://www.pw.live/news/ssc-cpo-cut-off-2025-26-released-check-category-wise-marks-male-female'),
    lists: lists(CAT6, {
      Male: [119.47517, 115.02519, 114.60115, 88.95164, 89.06234, 40],
      Female: [128.0161, 124.22057, 126.55856, 100.91972, 95.19641, 40] }) };
  out.sscje1 = { year: 'SSC JE 2025, Paper 1', outOf: 200, listLabel: 'Branch', note: NORM,
    source: src('Careers360 Hindi (news report)', 'https://hindinews.careers360.com/ssc-released-junior-engineer-paper-1-result-2025-download-pdf-at-sscgovin-category-wise-cut-off-details-minimum-qualifying-marks'),
    lists: lists(['UR', 'OBC', 'EWS', 'SC', 'ST', 'Other PwD'], {
      'Civil': [127.22748, 124.45815, 117.90628, 109.24462, 106.8521, 40.013],
      'Electrical / Mechanical': [127.3012, 127.3012, 115.36583, 112.05213, 102.86832, 44.18208] }) };
  out.steno = { year: 'SSC Stenographer 2025, CBT', outOf: 200, listLabel: 'Grade', note: NORM,
    source: src('Careers360 (news report)', 'https://news.careers360.com/ssc-stenographer-2025-result-declared-for-group-c-d-31080-qualify-skill-test-cut-offs-out-vacancies-link-debar-rejected-withheld'),
    lists: lists(SSC8, {
      'Grade C': [142.42577, 141.77465, 137.83071, 135.44087, 120.37748, null, 119.93641, 73.62062, 95.27935],
      'Grade D': [132.30789, 129.22305, 125.1331, 117.77426, 105.75225, 40.27012, 107.44537, 40.20009, 80.23427, 51.94828] }) };
  out.jht = { year: 'SSC JHT 2025', outOf: 200, listLabel: 'List',
    note: 'The source does not clearly say that these are Paper 1 marks. Please verify with the SSC result notice.',
    source: src('Physics Wallah (coaching site)', 'https://www.pw.live/ssc/exams/ssc-jht-cut-off'),
    lists: lists(SSC8, { 'Paper 1': [119.25, 105.75, 86.25, 84.25, 42.5, null, 99.75, 41, 40.5, 52.25] }) };

  const CAT5 = ['UR', 'OBC', 'EWS', 'SC', 'ST'];
  out.dpc = { year: 'Delhi Police Constable (Executive) 2025, CBT', outOf: 100, listLabel: 'Male / Female', note: NORM,
    source: src('FreeJobAlert, result of 19 June 2026', 'https://www.freejobalert.com/articles/delhi-police-constable-cut-off-2026-3054837'),
    lists: lists(CAT5, {
      Male: [70.05181, 70.05181, 68.54551, 62.83696, 60.08088],
      Female: [63.52622, 63.05564, 61.55681, 54.60305, 49.06871] }) };
  out.dphc = { year: 'Delhi Police Head Constable (Ministerial) 2025, CBT', outOf: 100, listLabel: 'Male / Female',
    note: NORM + ' These are for the Ministerial post only, not AWO/TPO.',
    source: src('Physics Wallah (coaching site)', 'https://www.pw.live/news/delhi-police-head-constable-ministerial-result-2025-out'),
    lists: lists(['UR', 'OBC', 'EWS', 'SC', 'ST', 'OH'], {
      Male: [82.68883, 82.23493, 82.45562, 75.80478, 75.23629, 54.29567],
      Female: [75.97928, 74.78426, 75.97928, 65.79382, 66.18663, 30.70125] }) };
  out.dpdriver = { year: 'Delhi Police Constable (Driver) 2025, CBT', outOf: 100, listLabel: 'List', note: NORM,
    source: src('Physics Wallah (coaching site)', 'https://www.pw.live/ssc/exams/delhi-police-driver-cut-off'),
    lists: lists(['UR', 'OBC', 'EWS', 'SC', 'ST', 'ESM'], { 'Open': [83.40374, 83.19193, 83.40374, 78.09459, 74.29263, 30] }) };

  // CSIR NET June 2026: published as a percentage of 200 marks
  const marks = values => values.map(v => Math.round(v * 2000) / 1000);
  const csir = (jrf, ap, phd) => lists(['UR', 'EWS', 'OBC', 'SC', 'ST', 'PwD'], { 'JRF': marks(jrf), 'Assistant Professor': marks(ap), 'PhD admission only': marks(phd) });
  Object.entries({
    life: csir([66.5, 59.25, 58, 49.5, 44.75, 30.75], [59.85, 53.325, 52.2, 44.55, 40.275, 27.675], [50.25, 40.5, 42, 36.5, 33, 25]),
    chem: csir([62.25, 56.25, 55, 43.5, 38.5, 27.75], [56.025, 50.625, 49.5, 39.15, 34.65, 25], [46.25, 37.75, 38.5, 30.25, 28.25, 25]),
    phy: csir([45.875, 40.125, 41.25, 34.438, 34.563, 25.625], [41.288, 36.113, 37.125, 30.994, 31.107, 25], [34.938, 33, 33, 25, 25, 25]),
    math: csir([43, 37.625, 37.5, 30.25, 27.375, 25.25], [38.7, 33.863, 33.75, 27.225, 25, 25], [33, 33, 33, 25, 25.5, 25]),
    earth: csir([71.02, 64.7, 65.38, 55.54, 57.61, 33.65], [63.918, 58.23, 58.842, 49.986, 51.849, 30.285], [54.88, 44.99, 48.24, 40.83, 42.81, 25.47])
  }).forEach(([id, table]) => { out['csir' + id] = { year: 'CSIR NET June 2026', outOf: 200, listLabel: 'Award', lists: table,
    note: 'Published as a percentage and shown here as marks out of 200.',
    source: src('Adda247 and KollegeApply (not the official PDF)', 'https://www.adda247.com/teaching-jobs-exam/csir-ugc-net-cut-off-marks/') }; });

  // GATE 2026: [General, OBC-NCL / EWS, SC / ST / PwD]
  const gate = 'AE:25,22.5,16.6 AG:25,22.5,16.6 AR:40,36,26.6 BM:25,22.5,16.6 BT:25.8,23.2,17.2 CE:28.7,25.8,19.1 CH:25,22.5,16.6 CS:30,27,20 CY:25,22.5,16.6 DA:26.4,23.7,17.5 EC:26.4,23.7,17.5 EE:27.7,24.9,18.4 ES:30,27,20 EY:40,36,26.6 GE:25,22.5,16.6 GG-1:39.3,35.3,26.1 GG-2:37.1,33.3,24.7 IN:39.8,35.8,26.5 MA:34.7,31.2,23.1 ME:25.2,22.6,16.7 MN:29.5,26.5,19.6 MT:40,36,26.6 NM:33.7,30.3,22.4 PE:40,36,26.6 PH:25.5,22.9,17 PI:36,32.4,24 ST:30.4,27.3,20.2 TF:31.5,28.3,21 XE:35.2,31.6,23.4 XH-C1:35.7,32.1,23.8 XH-C2:40,36,26.6 XH-C3:37.4,33.6,24.9 XH-C4:38.3,34.4,25.5 XH-C5:39.3,35.3,26.1 XH-C6:40,36,26.6 XL:36.3,32.6,24.1';
  out.gate = { year: 'GATE 2026 qualifying marks', outOf: 100, listLabel: 'Paper', defaultList: 'CS',
    note: 'These are marks needed to qualify, not admission or PSU cutoffs. Papers held in more than one session use normalised marks.',
    source: src('Official: GATE 2026, IIT Guwahati', 'https://gate2026.iitg.ac.in/cut-off.html'),
    lists: Object.fromEntries(gate.split(' ').map(p => { const [code, v] = p.split(':'); return [code, row(['General', 'OBC-NCL / EWS', 'SC / ST / PwD'], v.split(',').map(Number))]; })) };

  // Qualify-only exams: passing is the only goal, so the minimum percentage is the cutoff
  const min = (ids, pct, source, note) => ids.split(' ').forEach(id => { out[id] = { pct, source, note }; });
  min('stet1 stet2', { 'General': 50, 'BC': 45.5, 'EBC': 42.5, 'SC / ST / PwD / Female': 40 },
    src('Careers360, Bihar STET 2025 result', 'https://news.careers360.com/bihar-stet-result-2025-out-for-4-42-lakh-candidates-download-on-bsebstet-org-paper-1-2-57-96-percent-qualify-passing-marks'),
    'This is the pass mark of the eligibility test, so there is no merit cutoff above it.');

  // Earlier results, oldest first. The newest result is in .lists and the estimate leans towards it.
  const gateTable = text => Object.fromEntries(text.split(' ').map(p => { const [code, v] = p.split(':'); return [code, row(['General', 'OBC-NCL / EWS', 'SC / ST / PwD'], v.split(',').map(Number))]; }));
  out.cgl1.hist = [{ year: '2024', source: src('Careers360', 'https://news.careers360.com/ssc-cgl-tier-1-result-2024-out-186509-declared-qualified-category-wise-cut-offs-for-all-posts/amp'),
    lists: lists(SSC8, {
      'Other posts': [153.18981, 146.26291, 142.01963, 126.45554, 111.8893, 69.92674, 113.10008, 64.79156, 102.97465, 45.74],
      'JSO': [167.02061, 160.65216, 161.73406, 143.53855, 135.23007, null, 133.35717, 95.45162, 122.51903],
      'SI Grade-II': [170.65672, 161.13462, 163.50858, null, 134.49545, null, null, 60.66162, 92.05218, 40.30795] }) }];
  out.chsl1.hist = [{ year: '2024', source: src('Physics Wallah', 'https://www.pw.live/ssc/exams/ssc-chsl-cut-off'),
    lists: lists(SSC8, { 'LDC / JSA': [157.36168, 156.61665, 150.51731, 139.68408, 129.44568] }) }];
  out.cpo1.hist = [{ year: '2024', source: src('Careers360', 'https://news.careers360.com/ssc-cpo-2024-paper-1-result-out-at-sscgovin-category-wise-cut-off-marks/amp'),
    lists: lists(CAT6, {
      Male: [119.80335, 113.50911, 111.4352, 89.8581, 82.6568, 40.07024],
      Female: [135.27003, 128.64348, 127.40295, 106.75022, 98.10614, 42.69427] }) }];
  out.gate.hist = [
    { year: '2024', source: src('Careers360', 'https://news.careers360.com/gate-cut-off-2025-qualifying-marks-increase-for-civil-chemical-engineering-branch-wise-cut-offs-mtech-admission/amp'),
      lists: gateTable('AE:33.3,29.9,22.1 AG:25,22.5,16.6 AR:41.5,37.3,27.6 BM:25,22.5,16.6 BT:38.9,35,25.9 CE:28.3,25.4,18.8 CH:25,22.5,16.6 CS:27.6,24.8,18.4 CY:25.2,22.6,16.7 DA:37.1,33.3,24.7 EC:25,22.5,16.6 EE:25.7,23.1,17.1 ES:37.9,34.1,25.2 EY:35.8,32.2,23.8 GE:41.1,36.9,27.4 GG-1:42,37.8,28 GG-2:49,44.1,32.6 IN:32.7,29.4,21.8 MA:25,22.5,16.6 ME:28.6,25.7,19 MN:25,22.5,16.6 MT:41,36.9,27.3 NM:25.1,22.5,16.7 PE:42.6,38.3,28.4 PH:32,28.8,21.3 PI:30.5,27.4,20.3 ST:26.6,23.9,17.7 TF:28.1,25.2,18.7 XE:36.2,32.5,24.1 XH-C1:37,33.3,24.6 XH-C2:48,43.2,32 XH-C3:49.7,44.7,33.1 XH-C4:39.3,35.3,26.1 XH-C5:52.7,47.4,35.1 XH-C6:36,32.4,24 XL:29.3,26.3,19.5') },
    { year: '2025', source: src('Careers360 (only 7 papers found)', 'https://news.careers360.com/gate-cut-off-2025-qualifying-marks-increase-for-civil-chemical-engineering-branch-wise-cut-offs-mtech-admission/amp'),
      lists: gateTable('CE:29.3,26.4,19.8 CH:27.7,24.9,18.4 CS:29.2,26.2,19.4 CY:25,22.5,16.6 DA:29,26.1,19.3 EC:25,22.5,16.6 XH-C1:40,36,26.6') }];
  Object.values(out).forEach(c => { if (c.lists) c.yr = c.year.match(/\d{4}/)[0]; });

  // No usable previous cutoff: say why, and the visitor can still type their own number
  const none = (ids, why) => ids.split(' ').forEach(id => { out[id] = { none: why }; });
  const NOPREV = 'We do not have a confirmed previous-year cutoff for this exam yet, so no estimate is shown. You can type your own expected cutoff below.';
  none('cgl2 chsl2 cpo2 sscje2 selpost imd1 imd2', NOPREV);
  none('mts', 'SSC MTS cutoffs differ by state or region and age group, so there is no single number. Type your own cutoff below.');
  none('gd', 'SSC GD cutoffs are state-wise and differ for male, female and each category, so there is no single number. Type your state\'s cutoff below.');
  none('ntpc1 ntpc2 alp1 alp2 rrbje1 rrbje2 rrbtech rrbpara groupd', 'RRB cutoffs differ for every zone and post, so there is no single number. Type your zone\'s cutoff below.');
  none('rpf rpfsi ibacio ibsa upco dsssbprt dsssb dsssbpgt tre4', NOPREV);
  none('isrosc isrota isrotech drdo1 drdo2', NOPREV);
  none('ugcnet', 'UGC NET cutoffs are percentile based and change in every session, so we do not estimate them.');
  none('dpmts ibmts', NOPREV);
  none('bhelet sailmt iocl pgcildt aaiatc cilmt ntpcae belpe hpclje ongccbt nalco fciag3',
    'These cutoffs change with the discipline, post, zone and recruitment, and we do not have a confirmed figure. Type your own cutoff below.');
  none('cuetug cuetpg', 'CUET has no common cutoff. Each university and course sets its own.');
  none('jee cat', 'This exam publishes percentile cutoffs, which cannot be compared directly with marks.');
  return out;
})();

// Expected cutoff = weighted average of the past results (newest counts most). Range = lowest to highest past value.
function estimateCutoff(c, list, category) {
  const latest = c.lists[list]?.[category];
  if (latest == null) return null;
  const points = [...(c.hist || []).map(h => ({ year: h.year, value: h.lists[list]?.[category] })), { year: c.yr, value: latest }].filter(p => p.value != null);
  let weight = 0, sum = 0;
  points.forEach((p, i) => { weight += i + 1; sum += (i + 1) * p.value; });
  const values = points.map(p => p.value);
  return { expected: sum / weight, low: Math.min(...values), high: Math.max(...values), points };
}

// What to compare with: the visitor's own number, the pass mark (qualify-only exams) or the expected cutoff
function compareCutoff(score, max, id, list, category, own) {
  if (own !== '' && own != null && Number.isFinite(Number(own))) return { kind: 'own', cutoff: Number(own), diff: score - Number(own) };
  const c = CUTOFFS[id];
  if (!c || c.none) return null;
  if (c.pct) {
    const pct = c.pct[category];
    if (pct == null) return null;
    const cutoff = max * pct / 100;
    return { kind: 'min', cutoff, pct, diff: score - cutoff };
  }
  const e = estimateCutoff(c, list, category);
  if (!e) return null;
  return { kind: 'merit', cutoff: e.expected, low: e.low, high: e.high, points: e.points, diff: score - e.expected, mismatch: Math.abs(max - c.outOf) > .01 };
}

if (typeof module !== 'undefined') module.exports = { CUTOFFS, CUTOFFS_CHECKED, compareCutoff, estimateCutoff };
