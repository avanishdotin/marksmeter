/* Colourful scorecard drawn on a canvas. It is ScoreMeter's own estimate, never an official result.
   Prints the candidate and exam names from the input boxes; no roll number or other details. */
function drawCard(canvas, r) {
  const W = 1240, rowH = 92, top = 1010, H = Math.max(1754, top + (r.sections.length + 1) * rowH + 370);
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  const colors = ['#257de0', '#f47230', '#00a888', '#e59a00', '#e24d8b', '#008a17', '#6a4ce2', '#dc3c3d'];
  const text = (value, x, y, size, color = '#1e1b4b', align = 'center', max = 1100, weight = 700) => {
    c.font = `${weight} ${size}px Outfit, Inter, system-ui, sans-serif`; c.fillStyle = color; c.textAlign = align; c.fillText(value, x, y, max);
  };
  const box = (x, y, w, h, radius, fill, stroke) => {
    c.beginPath(); c.moveTo(x + radius, y);
    [[x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y], [x, y, x + w, y]].forEach(p => c.arcTo(...p, radius));
    c.closePath(); c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  };
  const gradient = (x1, y1, x2, y2, stops) => {
    const g = c.createLinearGradient(x1, y1, x2, y2); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g;
  };
  const glow = (x, y, radius, color) => {
    const g = c.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, radius, 0, 2 * Math.PI); c.fill();
  };
  const share = Math.max(0, Math.min(1, r.max ? r.score / r.max : 0));
  const badge = share >= .75 ? '🏆 EXCELLENT' : share >= .6 ? '★ GOOD SCORE' : share >= .4 ? '👍 FAIR ATTEMPT' : '💪 KEEP GOING';

  // page and header band
  c.fillStyle = '#f6f5ff'; c.fillRect(0, 0, W, H);
  c.save(); c.beginPath(); c.rect(0, 0, W, 640); c.clip();
  c.fillStyle = gradient(0, 0, W, 640, ['#1e1b6e', '#5b21b6', '#be185d']); c.fillRect(0, 0, W, 640);
  glow(1130, 40, 380, '#f472b666'); glow(60, 620, 420, '#22d3ee55');
  c.restore();
  text('ScoreMeter', 70, 92, 46, '#ffffff', 'left');
  text('SCORECARD', 70, 136, 26, '#ffd23f', 'left');
  box(W - 400, 56, 330, 66, 33, '#ffffff24', '#ffffff55');
  text('UNOFFICIAL ESTIMATE', W - 235, 99, 25, '#ffffff', 'center', 300);
  text(r.exam, W / 2, 230, 62, '#ffffff');
  if (r.name) text(r.name, W / 2, 286, 36, '#e0e7ff');

  // score ring
  const cx = 360, cy = 470;
  c.lineWidth = 32; c.lineCap = 'round';
  const arc = (part, color) => { c.beginPath(); c.arc(cx, cy, 135, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * part); c.strokeStyle = color; c.stroke(); };
  arc(1, '#ffffff2e'); if (share) arc(share, '#ffd23f');
  text(fmt(r.score), cx, cy + 20, 82, '#ffffff', 'center', 220, 800);
  text(`out of ${fmt(r.max)}`, cx, cy + 66, 28, '#e0e7ff');
  text(`${fmt(r.max ? 100 * r.score / r.max : 0)}%`, 840, 465, 124, '#ffffff', 'center', 520, 800);
  text('of total marks', 840, 510, 30, '#e0e7ff');
  box(655, 540, 370, 70, 35, '#ffd23f');
  text(badge, 840, 586, 32, '#3b0764', 'center', 340);

  // stat tiles, overlapping the header
  [['Correct', r.right, '#008a17'], ['Wrong', r.wrong, '#dc2626'], ['Skipped', r.skip, '#64748b'],
    ['Accuracy', fmt(r.accuracy) + '%', '#257de0'], ['Marks gained', fmt(r.gained), '#00896f'], ['Negative marks', fmt(r.lost), '#d9540f']
  ].forEach(([label, v, color], i) => {
    const x = 60 + (i % 3) * 380, y = 668 + Math.floor(i / 3) * 140;
    box(x, y, 360, 122, 24, '#ffffff', color + '55');
    box(x + 20, y + 22, 12, 78, 6, color);
    text(String(v), x + 196, y + 68, 52, color, 'center', 290, 800);
    text(label, x + 196, y + 103, 25, '#475569');
  });

  // section table
  box(60, top - 30, W - 120, (r.sections.length + 1) * rowH + 110, 28, '#ffffff', '#ddd6fe');
  const cols = [['Attempt', 500], ['Correct', 608], ['Wrong', 708], ['Skip', 790], ['Accuracy', 905], ['Marks', 1070]];
  text('Subject-wise marks', 95, top + 32, 33, '#1e1b4b', 'left', 340);
  const acc = (right, wrong) => right + wrong ? `${fmt(100 * right / (right + wrong))}%` : '—';
  cols.forEach(([label, x]) => text(label, x, top + 32, 24, '#6b7280'));
  r.sections.forEach((s, i) => {
    const y = top + 100 + i * rowH, color = colors[i % 8];
    text(s.name + (s.qualifying ? ' (qualifying)' : ''), 95, y, 29, '#1e1b4b', 'left', 345);
    [[s.total - s.skip, '#257de0'], [s.right, '#008a17'], [s.wrong, '#dc2626'], [s.skip, '#64748b']].forEach(([v, col], k) => text(String(v), cols[k][1], y, 30, col));
    text(acc(s.right, s.wrong), cols[4][1], y, 30, '#6a4ce2', 'center', 115);
    text(`${fmt(s.score)} / ${fmt(s.max)}`, cols[5][1], y, 30, '#1e1b4b', 'center', 170);
    box(95, y + 18, 930, 14, 7, color + '22');
    const width = 930 * Math.max(0, Math.min(100, s.percent)) / 100;
    if (width >= 1) box(95, y + 18, Math.max(width, 14), 14, 7, color);
    text(`${fmt(s.percent)}% marks`, 1155, y + 32, 20, color, 'right', 115);
  });

  // total row (scoring sections only)
  const ty = top + 100 + r.sections.length * rowH;
  box(80, ty - 40, W - 160, 70, 18, '#ede9fe');
  text('Total', 95, ty + 6, 32, '#1e1b4b', 'left', 345, 800);
  [[r.total - r.skip, '#257de0'], [r.right, '#008a17'], [r.wrong, '#dc2626'], [r.skip, '#64748b']].forEach(([v, col], k) => text(String(v), cols[k][1], ty + 6, 34, col, 'center', 100, 800));
  text(acc(r.right, r.wrong), cols[4][1], ty + 6, 32, '#6a4ce2', 'center', 115, 800);
  text(`${fmt(r.score)} / ${fmt(r.max)}`, cols[5][1], ty + 6, 32, '#1e1b4b', 'center', 170, 800);

  // footer
  const foot = H - 240;
  if (r.best) {
    box(60, foot, W - 120, 74, 22, '#ede9fe');
    text(`💪 Best: ${r.best}      📌 Improve: ${r.weak}`, W / 2, foot + 48, 29, '#4c1d95', 'center', 1060);
  }
  text(`Marking: ${r.marking}`, W / 2, foot + 120, 24, '#475569', 'center', 1100, 500);
  text(`Generated on ${r.date}. Not issued by any exam body. Official marks may differ.`, W / 2, foot + 156, 23, '#475569', 'center', 1100, 500);
  c.fillStyle = gradient(0, 0, W, 0, ['#5b3df5', '#c026d3', '#db2777']); c.fillRect(0, H - 58, W, 58);
  text(`${r.demo ? 'DEMO DATA  ·  ' : ''}Developed by Avanish Maurya`, W / 2, H - 20, 27, '#ffffff');
}
