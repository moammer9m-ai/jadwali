// One-series line chart, time running right to left like the rest of the app.
import { esc } from './ui.js';
const W = 340, H = 150, L = 8, R = 40, T = 12, B = 22;
/* Arabic with a number inside must read right to left in the drawing too. */
const rt = (s) => (/[\u0600-\u06ff]/.test(s) ? '\u200f' : '') + esc(s);
let n = 0; const DATA = {};
export function lineChart(pts, { fmt = (v) => v, max, min = 0, goal, label = '' } = {}) {
  const ok = pts.filter((p) => p.y !== null && p.y !== undefined);
  if (ok.length < 2) return '<p class="empty">الرسم يظهر بعد ما تسجل مرتين على الأقل.</p>';
  const ys = ok.map((p) => p.y).concat(goal ?? []); let hi = max ?? Math.max(...ys), lo = min ?? Math.min(...ys);
  if (min === null) { const s = [1, 2, 3, 5, 10, 15, 20, 25, 50, 100, 200, 500].find((k) => Math.floor(lo / k) * k + 2 * k >= hi) ?? hi - lo; lo = Math.floor(lo / s) * s; hi = lo + 2 * s; } if (hi === lo) hi = lo + 1;
  const X = (i) => W - R - (i / (pts.length - 1)) * (W - L - R), Y = (v) => H - B - ((v - lo) / (hi - lo)) * (H - T - B);
  const id = 'c' + ++n % 50; let d = '', pen = false;
  pts.forEach((p, i) => { if (p.y === null || p.y === undefined) { pen = false; return; } d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.y).toFixed(1)}`; pen = true; });
  const tk = [lo, (lo + hi) / 2, hi], last = pts.findLastIndex((p) => p.y !== null && p.y !== undefined);
  DATA[id] = pts.map((p, i) => ({ x: X(i) / W, y: p.y === null || p.y === undefined ? null : Y(p.y) / H, l: p.l, v: p.y === null || p.y === undefined ? null : fmt(p.y) }));
  return `<figure class="chart" id="${id}" data-chart="${id}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${tk.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${W - 2}" y="${Y(v) + 4}" text-anchor="end" direction="ltr">${rt(fmt(v))}</text>`).join('')}${goal !== undefined && goal !== null ? `<line x1="${L}" x2="${W - R}" y1="${Y(goal)}" y2="${Y(goal)}" class="tgt"/>` : ''}<path d="${d}" class="ln"/><circle cx="${X(last)}" cy="${Y(pts[last].y)}" r="4.5" class="pt"/><text x="${X(0)}" y="${H - 4}" text-anchor="end" direction="ltr">${rt(pts[0].l)}</text><text x="${L}" y="${H - 4}" text-anchor="start" direction="ltr">${rt(pts.at(-1).l)}</text></svg><i class="cur" hidden></i><output class="tip" hidden></output></figure><details class="tbl"><summary>الأرقام في جدول</summary><table>${pts.filter((p) => p.y !== null && p.y !== undefined).map((p) => `<tr><td>${esc(p.l)}</td><td><bdi>${esc(fmt(p.y))}</bdi></td></tr>`).reverse().join('')}</table></details>`;
}
function move(e) {
  const f = e.target.closest?.('[data-chart]'); document.querySelectorAll('.chart .tip:not([hidden])').forEach((t) => { if (t.parentNode !== f) { t.hidden = true; t.parentNode.querySelector('.cur').hidden = true; } });
  if (!f) return; const a = DATA[f.dataset.chart], b = f.getBoundingClientRect(), x = (e.clientX - b.left) / b.width; let k = null;
  a.forEach((p) => { if (p.y !== null && (!k || Math.abs(p.x - x) < Math.abs(k.x - x))) k = p; }); if (!k) return;
  const tip = f.querySelector('.tip'), c = f.querySelector('.cur'); tip.hidden = c.hidden = false; tip.textContent = `${k.v}  ${k.l}`; c.style.left = k.x * 100 + '%'; c.style.setProperty('--y', k.y * 100 + '%'); tip.style.left = Math.max(18, Math.min(82, k.x * 100)) + '%';
}
document.addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerdown', move, { passive: true });
