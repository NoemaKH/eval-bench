// A copy opened away from the website must not offer free runs or call the website's relay,
// and must run on the user's own key. Network is stubbed; no real key is used.
const { JSDOM } = require('jsdom'); const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const bad = [], calls = []; const ok = (n, c) => c ? console.log('ok — ' + n) : bad.push(n);
const tick = (ms = 150) => new Promise(r => setTimeout(r, ms));
const open = key => new JSDOM(html, { runScripts: 'dangerously', url: 'http://localhost:8000/', pretendToBeVisual: true, beforeParse(w) {
  if (key) w.localStorage.setItem('evalbench.key', key);
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.addEventListener('error', e => bad.push('window error: ' + e.message));
  w.fetch = (u, o) => { calls.push(String(u)); const c = JSON.parse(o.body).messages[0].content; let t = c.startsWith('PB') ? 'out FROM-PB' : 'out FROM-PA';
    if (c.includes('strict eval judge')) t = JSON.stringify({ winner: c.split('OUTPUT_1:')[1].split('OUTPUT_2:')[0].includes('FROM-PB') ? '1' : '2', why: 'x' });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ content: [{ type: 'text', text: t }], usage: { input_tokens: 1, output_tokens: 1 } }) }); };
} });
(async () => {
  for (const key of [null, 'test-key']) {
    const d = open(key), doc = d.window.document; await tick();
    const text = () => doc.getElementById('root').textContent;
    const click = t => { const b = [...doc.querySelectorAll('button')].find(x => x.textContent.includes(t)); if (!b) return bad.push('no button: ' + t); b.click(); };
    const type = (p, v) => { const e = [...doc.querySelectorAll('textarea')].find(x => (x.placeholder || '').includes(p)); if (!e) return bad.push('no field: ' + p); e.value = v; e.dispatchEvent(new d.window.Event('input', { bubbles: true })); };
    ok('page mounts', text().includes('Triage support tickets'));
    click('Test your own prompt'); await tick();
    if (!key) ok('exam asks for a key', text().includes('Needs your own API key'));
    click('Skip to the A/B bench'); await tick();
    ok('no free-run wording', !/free run|on the house|left today|free relay/i.test(text()));
    type('Paste the prompt you use today', 'PA'); type('A variation to test', 'PB');
    type('The raw material your prompt works on', 'src'); type('A real past answer', 'ref'); await tick();
    const run = [...doc.querySelectorAll('button')].find(x => /Run the A\/B eval|Add your key above to run/.test(x.textContent));
    ok(key ? 'runs with a key' : 'cannot run without a key', run && run.disabled === !key);
    if (key && run) { run.click(); await tick(900); ok('own-key run finishes', text().includes('Your challenger (B) is ahead')); }
  }
  ok('calls go only to Anthropic', calls.length === 4 && calls.every(u => u === 'https://api.anthropic.com/v1/messages'));
  if (bad.length) { console.error('STANDALONE TEST FAILED:\n- ' + bad.join('\n- ')); process.exit(1); }
  console.log('STANDALONE TEST PASSED'); process.exit(0);
})();
