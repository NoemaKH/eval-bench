// Your-task results: a winner may be called only when luck is an unlikely explanation,
// and a saved API key can be removed. Network is stubbed; no real key is used.
// Run:  npm install && npm test
const { JSDOM } = require('jsdom'); const fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.env.EVALBENCH_HTML || path.join(__dirname, '..', 'index.html'), 'utf8');
const bad = []; const ok = (n, c) => c ? console.log('ok — ' + n) : bad.push(n);
const tick = (ms = 120) => new Promise(r => setTimeout(r, ms));
const done = () => { if (bad.length) { console.error('\nVERDICT TEST FAILED:\n- ' + bad.join('\n- ')); process.exit(1); } console.log('\nVERDICT TEST PASSED'); process.exit(0); };

// 1. The arithmetic, against published binomial values
const i = html.indexOf('function winVerdict'), j = html.indexOf('// ── PRIMITIVES');
if (i < 0 || j < i) { bad.push('winVerdict not found'); done(); }
const win = new Function(html.slice(i, j) + ';return winVerdict')();
const near = (x, y) => Math.abs(x - y) < 1e-9;
ok('5-0 is not clear (p = 0.0625)', near(win(0, 5).p, .0625) && !win(0, 5).clear && win(0, 5).need === 1);
ok('6-0 is clear (p = 0.03125)', near(win(0, 6).p, .03125) && win(0, 6).clear && win(6, 0).lead === 'A');
ok('8-1 clear, 7-1 not', near(win(1, 8).p, 20 / 512) && win(1, 8).clear && near(win(1, 7).p, 18 / 256) && !win(1, 7).clear);
ok('no wins and even splits have no leader', win(0, 0).p === 1 && win(3, 3).lead === null && !win(3, 3).clear);

// 2. Exact chance of calling a winner when there is no difference (no ties)
const C = (n, k) => { let c = 1; for (let q = 0; q < k; q++) c = c * (n - q) / (q + 1); return c; };
let worst = 0; for (let n = 1; n <= 40; n++) { let f = 0; for (let b = 0; b <= n; b++) if (win(n - b, b).clear) f += C(n, b) / 2 ** n; worst = Math.max(worst, f); }
console.log(`false winners, worst case over 1-40 examples: ${(100 * worst).toFixed(1)}%`); ok('never above 5%', worst <= .05);

// 3. The page itself
const page = async (n, bWins, key) => {
  const d = new JSDOM(html, { runScripts: 'dangerously', url: 'https://kirahancock.com/eval-bench', pretendToBeVisual: true, beforeParse(w) {
    w.localStorage.setItem('evalbench.key', key);
    w.localStorage.setItem('evalbench.yourtask.ab', JSON.stringify({ v: 2, promptA: 'PA', promptB: 'PB', examples: Array.from({ length: n }, (_, k) => ({ src: `src${k}.`, ref: 'ref' })) }));
    w.HTMLElement.prototype.scrollIntoView = () => {}; w.addEventListener('error', e => bad.push('window error: ' + e.message));
    w.fetch = (u, o) => { const c = JSON.parse(o.body).messages[0].content; let t = c.startsWith('PB') ? 'FROM-PB' : 'FROM-PA';
      if (c.includes('strict eval judge')) { const k = +c.match(/src(\d+)\./)[1], b1 = c.split('OUTPUT_1:')[1].split('OUTPUT_2:')[0].includes('FROM-PB'); t = JSON.stringify({ winner: (k < bWins) === b1 ? '1' : '2', why: 'x' }); }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ content: [{ type: 'text', text: t }], usage: { input_tokens: 1, output_tokens: 1 } }) }); };
  } });
  const doc = d.window.document, btn = t => [...doc.querySelectorAll('button')].find(x => x.textContent.includes(t)), text = () => doc.getElementById('root').textContent;
  await tick(); btn('Test your own prompt').click(); await tick();
  return { d, doc, btn, text };
};
(async () => {
  for (const [n, b, want, not] of [[5, 5, 'is ahead — too close to call', '(B) wins'], [5, 3, 'is ahead — too close to call', '(B) wins'], [6, 6, 'Your challenger (B) wins', 'too close'], [6, 0, 'Your current prompt (A) holds', 'too close'], [6, 6, 'lopsided about 3% of the time', 'less than'], [9, 9, 'lopsided less than 1% of the time', 'about less'], [4, 2, 'Split decision', '(B) wins']]) {
    const p = await page(n, b, 'test-key'); p.btn('Run the A/B eval').click();
    for (let q = 0; q < 60 && !p.text().includes('Run receipt'); q++) await tick(60);
    const t = p.text(); ok(`${b} of ${n}: "${want}"`, t.includes(want) && !t.includes(not) && !t.includes('you can act on')); p.d.window.close();
  }
  const p = await page(1, 1, 'test-key'), store = p.d.window.localStorage;
  ok('Remove key offered', !!p.btn('Remove key')); p.btn('Remove key')?.click(); await tick();
  ok('key gone from the browser and the box', store.getItem('evalbench.key') === null && p.doc.querySelector('input[type=password]').value === '' && p.text().includes('Key removed'));
  ok('drafts kept, button gone', !!store.getItem('evalbench.yourtask.ab') && !p.btn('Remove key'));
  // 4. Agreement is reported as a count, with no promise that the judge can work alone
  const q = await page(6, 6, 'test-key'); q.btn('Run the A/B eval').click();
  for (let k = 0; k < 60 && !q.text().includes('Run receipt'); k++) await tick(60);
  await tick(200);
  for (let k = 0; k < 6; k++) { [...q.doc.querySelectorAll('button')].filter(b => b.textContent.trim() === 'A')[k]?.click(); await tick(40); }
  const at = q.text(); ok('align check shows the count', at.includes('Align check:') && at.includes('0 of 6'));
  // 5. Confirming the judge counts as agreement; changing it counts as disagreement; a second tap replaces the first
  const z = await page(6, 6, 'test-key'); z.btn('Run the A/B eval').click();
  for (let k = 0; k < 60 && !z.text().includes('Run receipt'); k++) await tick(60);
  await tick(200);
  const tap = async (l, k) => { [...z.doc.querySelectorAll('button')].filter(b => b.textContent.trim() === l)[k].click(); await tick(40); };
  ok('no calls, no align check', !z.text().includes('Align check:'));
  for (const k of [0, 1, 2]) await tap('B', k);
  ok('three confirmations: 3 of 3', z.text().includes('on 3 of 3 this run') && z.text().includes('you agreed'));
  await tap('A', 3); ok('one change: 3 of 4', z.text().includes('on 3 of 4 this run'));
  await tap('B', 3); ok('changed back: 4 of 4', z.text().includes('on 4 of 4 this run') && !z.text().includes('human-corrected'));
  ok('saved with the run', JSON.parse(z.d.window.localStorage.getItem('evalbench.yourtask.history'))[0].align.m === 4);
  ok('no trust promise anywhere', at.includes('not proof the judge can work without you') && !/trust threshold/i.test(html));
  done();
})();
