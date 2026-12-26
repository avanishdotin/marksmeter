// Builds a fake demo response sheet (for the demo button and tests)
const q = (id, ans, chosen, status = 'Answered') => `<div class="question-pnl"><table class="questionPnlTbl"><tr><td><table class="questionRowTbl"><tr><td class="bold">Q.${id - 1000}</td><td class="bold">Demo question ${id - 1000}: which option is correct?</td></tr><tr><td>Ans</td></tr>${[1,2,3,4].map(n => `<tr><td class="${n === ans ? 'rightAns' : 'wrngAns'}">${n}. Demo option ${n}</td></tr>`).join('')}</table></td><td><table class="menu-tbl"><tr><td>Question Type :</td><td class="bold">MCQ</td></tr><tr><td>Question ID :</td><td class="bold">${id}</td></tr><tr><td>Status :</td><td class="bold">${status}</td></tr><tr><td>Chosen Option :</td><td class="bold">${chosen}</td></tr></table></td></tr></table></div>`;
let id = 1000;
const section = (name, right, wrong, skip) => {
  let out = '';
  for (let i = 0; i < right + wrong + skip; i++) {
    const a = 1 + i % 4;
    out += i < right ? q(++id, a, a) : i < right + wrong ? q(++id, a, a % 4 + 1) : q(++id, a, ' -- ', 'Not Answered');
  }
  return `<div class="section-cntnr"><div class="section-lbl"><span>Section : </span><span class="bold">${name}</span></div>${out}</div>`;
};
module.exports = `<html><body><div class="main-info-pnl"><table><tr><td>Candidate Name</td><td>Sample Student</td></tr><tr><td>Subject</td><td>SSC CGL Tier I (Demo)</td></tr></table></div><div class="grp-cntnr">${section('Reasoning', 18, 4, 3)}${section('General Awareness', 12, 8, 5)}${section('Maths', 15, 5, 5)}${section('English', 20, 3, 2)}</div></body></html>`;
if (require.main === module) require('fs').writeFileSync(__dirname + '/../public/demo.html', module.exports);
