// How often does the verdict say "Real" when nothing changed, and does it still see a real change?
// Simulated scores, fixed seed. Runs the page's own deltaVerdict.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = src.indexOf('const T_CRIT'), b = src.indexOf('// ── PRIMITIVES');
if (a < 0 || b < a) { console.error('verdict code not found'); process.exit(2); }
const round = (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d;
const verdict = new Function('round', src.slice(a, b) + ';return deltaVerdict')(round);
let s = 3;
const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const N = 20000; let bad = 0;
const rate = (n, shift) => { const c = {}; for (let t = 0; t < N; t++) { const x = [], y = []; for (let i = 0; i < n; i++) { const m = .6 + .1 * g(); x.push({ overall: m + .1 * g() }); y.push({ overall: m + shift + .1 * g() }); } const v = verdict({ rows: x }, { rows: y }).confidence; c[v] = (c[v] || 0) + 1; } return k => 100 * (c[k] || 0) / N; };
for (const n of [5, 6, 10, 20]) {
  const none = rate(n, 0), some = rate(n, .2);
  console.log(`${n} examples | no change: Real ${none('Real').toFixed(1)}%, Probably real ${none('Probably real').toFixed(1)}% | 20-point change: Real ${some('Real').toFixed(1)}%`);
  if (none('Real') > 6) bad++;
  if (n >= 10 && some('Real') < 80) bad++;
}
if (rate(4, .2)('Too few examples') !== 100) bad++;
console.log(bad ? 'VERDICT TEST FAILED' : 'VERDICT TEST PASSED'); process.exit(bad ? 1 : 0);
