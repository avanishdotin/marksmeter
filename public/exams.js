/* Exam marking schemes. Verify against the latest official notification; edit here to update.
   plus / minus = marks per correct / wrong answer. questions = expected total (used for a warning only).
   rules = section overrides, matched on the section name in the response sheet. */
const THIRD = 1 / 3;
const qualifyingComputer = [{ match: /computer/i, qualifying: true }];
const EXAMS = [
  { id: 'cgl1', group: 'SSC', name: 'SSC CGL Tier 1', plus: 2, minus: .5, questions: 100 },
  { id: 'cgl2', group: 'SSC', name: 'SSC CGL Tier 2 (Paper I)', plus: 3, minus: 1, questions: 150, rules: qualifyingComputer },
  { id: 'chsl1', group: 'SSC', name: 'SSC CHSL Tier 1', plus: 2, minus: .5, questions: 100 },
  { id: 'chsl2', group: 'SSC', name: 'SSC CHSL Tier 2', plus: 3, minus: 1, questions: 135, rules: qualifyingComputer },
  { id: 'mts', group: 'SSC', name: 'SSC MTS (Session 1 + 2)', plus: 3, minus: 1, questions: 90,
    rules: [{ match: /numerical|mathematic|reasoning|problem/i, minus: 0 }] },
  { id: 'gd', group: 'SSC', name: 'SSC GD Constable', plus: 2, minus: .25, questions: 80 },
  { id: 'cpo1', group: 'SSC', name: 'SSC CPO Paper I', plus: 1, minus: .25 },
  { id: 'cpo2', group: 'SSC', name: 'SSC CPO Paper II', plus: 2, minus: .5 },
  { id: 'sscje1', group: 'SSC', name: 'SSC JE Paper 1', plus: 1, minus: .25, questions: 200 },
  { id: 'sscje2', group: 'SSC', name: 'SSC JE Paper 2', plus: 3, minus: 1, questions: 100 },
  { id: 'selpost', group: 'SSC', name: 'SSC Selection Post', plus: 2, minus: .5, questions: 100 },
  { id: 'steno', group: 'SSC', name: 'SSC Stenographer', plus: 1, minus: .25, questions: 200 },
  { id: 'imd1', group: 'SSC', name: 'SSC Scientific Assistant (IMD) Paper 1', plus: 1, minus: .25, questions: 200 },
  { id: 'imd2', group: 'SSC', name: 'SSC Scientific Assistant (IMD) Paper 2', plus: 3, minus: 1, questions: 100 },
  { id: 'jht', group: 'SSC', name: 'SSC JHT Paper 1', plus: 1, minus: .25, questions: 200 },
  { id: 'ntpc1', group: 'Railway', name: 'RRB NTPC CBT 1', plus: 1, minus: THIRD, questions: 100 },
  { id: 'ntpc2', group: 'Railway', name: 'RRB NTPC CBT 2', plus: 1, minus: THIRD, questions: 120 },
  { id: 'groupd', group: 'Railway', name: 'RRB Group D', plus: 1, minus: THIRD, questions: 100 },
  { id: 'alp1', group: 'Railway', name: 'RRB ALP CBT 1', plus: 1, minus: THIRD, questions: 75 },
  { id: 'alp2', group: 'Railway', name: 'RRB ALP CBT 2', plus: 1, minus: THIRD,
    rules: [{ match: /part[\s-]*b\b/i, qualifying: true }] },
  { id: 'rrbje1', group: 'Railway', name: 'RRB JE CBT 1', plus: 1, minus: THIRD, questions: 100 },
  { id: 'rrbje2', group: 'Railway', name: 'RRB JE CBT 2', plus: 1, minus: THIRD, questions: 150 },
  { id: 'rpf', group: 'Railway', name: 'RPF Constable', plus: 1, minus: THIRD, questions: 120 },
  { id: 'rpfsi', group: 'Railway', name: 'RPF Sub-Inspector', plus: 1, minus: THIRD, questions: 120,
    note: 'Sources differ on negative marking. Please verify.' },
  { id: 'rrbtech', group: 'Railway', name: 'RRB Technician', plus: 1, minus: THIRD },
  { id: 'rrbpara', group: 'Railway', name: 'RRB Paramedical', plus: 1, minus: THIRD, questions: 100 },
  { id: 'dpc', group: 'Police and Intelligence', name: 'Delhi Police Constable', plus: 1, minus: .25, questions: 100 },
  { id: 'dphc', group: 'Police and Intelligence', name: 'Delhi Police Head Constable', plus: 1, minus: .5, questions: 100,
    note: 'Negative marking can differ by post. Please verify.' },
  { id: 'ibacio', group: 'Police and Intelligence', name: 'IB ACIO Tier 1', plus: 1, minus: .25, questions: 100 },
  { id: 'dpdriver', group: 'Police and Intelligence', name: 'Delhi Police Constable (Driver)', plus: 1, minus: .25, questions: 100 },
  { id: 'dpmts', group: 'Police and Intelligence', name: 'Delhi Police MTS', plus: 1, minus: 0, questions: 100, note: 'Please verify with the SSC notice.' },
  { id: 'ibsa', group: 'Police and Intelligence', name: 'IB Security Assistant Tier 1', plus: 1, minus: .25, questions: 100 },
  { id: 'ibmts', group: 'Police and Intelligence', name: 'IB MTS Tier 1', plus: 1, minus: .25, questions: 100 },
  { id: 'upco', group: 'Police and Intelligence', name: 'UP Police Computer Operator', plus: 1.25, minus: 0, questions: 160,
    note: 'Based on coaching-site summaries. Please verify with the UPPRPB notice.' },
  { id: 'dsssbprt', group: 'Teaching', name: 'DSSSB PRT', plus: 1, minus: .25, questions: 200 },
  { id: 'dsssb', group: 'Teaching', name: 'DSSSB TGT (One Tier)', plus: 1, minus: .25, questions: 200 },
  { id: 'dsssbpgt', group: 'Teaching', name: 'DSSSB PGT', plus: 1, minus: .25, questions: 300 },
  ...[[1, 'Class 9-10'], [2, 'Class 11-12']].map(([n, level]) => ({ id: 'stet' + n, group: 'Teaching', name: `Bihar STET Paper ${n} (${level})`, plus: 1, minus: 0, questions: 150 })),
  { id: 'tre4', group: 'Teaching', name: 'BPSC TRE 4', plus: 1, minus: THIRD, questions: 150, rules: [{ match: /language|भाषा/i, qualifying: true }],
    note: 'Language is qualifying only. This is an OMR exam, so there may be no online response sheet. Leaving all bubbles blank (without marking E) may also be penalised; this is not counted here. Please verify with the BPSC notice.' },
  ...[['bhelet', 'BHEL Engineer Trainee', 240, .25], ['sailmt', 'SAIL Management Trainee', 200, 0], ['iocl', 'IOCL Non-Executive', 100, 0],
    ['pgcildt', 'POWERGRID Diploma Trainee', 170, .25], ['aaiatc', 'AAI Junior Executive (ATC)', 120, 0],
    ['cilmt', 'Coal India Management Trainee', 200, 0], ['ntpcae', 'NTPC Assistant Executive', 100, 0], ['belpe', 'BEL Probationary Engineer', 125, .25],
    ['hpclje', 'HPCL Junior Executive', 170, .25], ['ongccbt', 'ONGC Engineer / Geologist CBT', 85, 0], ['nalco', 'NALCO Non-Executive', 100, 0],
    ['fciag3', 'FCI Assistant Grade 3 Phase 1', 100, .25]].map(([id, name, questions, minus]) => ({
    id, group: 'PSU', name, plus: 1, minus, questions, note: (id === 'fciag3' ? 'Sources differ on negative marking (1/4 or 1/3). ' : '') + 'The pattern can change between recruitments. Please verify with the official notice.' })),
  ...[
    ['isrosc', 'ISRO ICRB Scientist/Engineer SC', 1, THIRD, 95, 'Part I (1 mark each) and Part II (2 marks each) make up the 20-mark aptitude part, with no negative marking.',
      [{ match: /part[\s_-]*ii\b/i, plus: 2, minus: 0 }, { match: /part[\s_-]*i\b/i, plus: 1, minus: 0 },
        { match: /part[\s_-]*b\b|aptitude/i, plus: 20 / 15, minus: 0 }]],
    ['isrota', 'ISRO Technical / Scientific Assistant', 1, .33, 80],
    ['isrotech', 'ISRO Technician B / Draughtsman B', 1, .33, 80],
    ['drdo1', 'DRDO CEPTAM Tier 1 (STA-B / Technician A)', 1, .25, 150, 'Sources differ on negative marking.'],
    ['drdo2', 'DRDO CEPTAM Tier 2 (STA-B)', 1, .25, 120, 'Sources differ on negative marking.']
  ].map(([id, name, plus, minus, questions, note = '', rules]) => ({
    id, group: 'ISRO and DRDO', name, plus, minus, questions, rules, note: (note + ' Please verify with the official notice.').trim() })),
  { id: 'ugcnet', group: 'NET (UGC / CSIR)', name: 'UGC NET (Paper 1 + 2)', plus: 2, minus: 0, questions: 150, needsKey: true },
  // CSIR NET: [id, name, questions on the paper, Part A/B/C as [marks, negative, questions to attempt]]
  ...[['life', 'Life Sciences', 145, [2, .5, 15], [2, .5, 35], [4, 1, 25]],
    ['chem', 'Chemical Sciences', 120, [2, .5, 15], [2, .5, 35], [4, 1, 25]],
    ['phy', 'Physical Sciences', 75, [2, .5, 15], [3.5, .875, 20], [5, 1.25, 20]],
    ['math', 'Mathematical Sciences', 120, [2, .5, 15], [3, .75, 25], [4.75, 0, 20]],
    ['earth', 'Earth Sciences', 150, [2, .5, 15], [2, .5, 35], [4, 1.32, 25]]].map(([id, name, questions, ...parts]) => ({
    id: 'csir' + id, group: 'NET (UGC / CSIR)', name: `CSIR NET ${name}`, plus: 2, minus: .5, questions, needsKey: true,
    rules: parts.map(([plus, minus, limit], i) => ({ match: new RegExp(`part[\\s_-]*['"(]?${'abc'[i]}\\b`, 'i'), plus, minus, limit })),
    note: `Parts A, B and C have different marks, and only ${parts.map(p => p[2]).join(', ')} questions count in them. Please verify with the NTA bulletin.` })),
  { id: 'gate', group: 'GATE', name: 'GATE (single paper, 100 marks)', plus: 1, minus: THIRD, questions: 65, gate: true, needsKey: true },
  { id: 'cuetug', group: 'Entrance', name: 'CUET UG (one paper)', plus: 5, minus: 1, questions: 50, needsKey: true },
  { id: 'cuetpg', group: 'Entrance', name: 'CUET PG (one paper)', plus: 4, minus: 1, questions: 75, needsKey: true },
  { id: 'jee', group: 'Entrance', name: 'JEE Main Paper 1', plus: 4, minus: 1, questions: 75, needsKey: true,
    note: 'Numerical questions also carry negative marking. Please verify.' },
  { id: 'cat', group: 'Entrance', name: 'CAT', plus: 3, minus: 1, numericMinus: 0, questions: 68 },
  ...[[1, .25], [1, THIRD], [1, 0], [2, .5], [2, 0], [3, 1], [4, 1], [5, 1]].map(([p, m], i) => ({
    id: 't' + i, group: 'Other', name: `Any exam: +${p} / ${m === 0 ? 'no negative' : '−' + (m === THIRD ? '1/3' : m)}`, plus: p, minus: m }))
];

if (typeof module !== 'undefined') module.exports = { EXAMS };
