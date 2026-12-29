// Headless LIVE-RUN test for eval-bench: drives a full free A/B run in jsdom
// with the network stubbed, then asserts on what the RESULT VIEW actually shows.
//
// The smoke test proves every view mounts; this proves the run pipeline works:
// judge JSON parsing (winner + per-lens criteria), order-swap consistency,
// mini-assert evaluation, the lens aggregate, markdown-lite output rendering,
// named golden sets, and cross-example pattern synthesis. Defects historically
// came from driving the tool live, not from mounting it — this drives it.
//
// Run:  npm install && npm test

const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const failures = [];
const ok = (name, cond) => { if (cond) console.log('ok — ' + name); else failures.push(name); };

// Distinct, markdown-bearing canned outputs so the stub judge can tell A from B
const OUT_A = '**Alpha** summary with `code` here. FROM-PA';
const OUT_B = '## Refund request\n- duplicate charge on order #88231\n- customer wants a refund\nFROM-PB';

const fakeFetch = (url, opts) => {
  if (!String(url).includes('/api/eval-run')) return Promise.reject(new Error('unexpected fetch: ' + url));
  const body = JSON.parse(opts.body);
  const content = body.messages.map(m => m.content).join('\n');
  let text;
  if (content.includes('strict eval judge')) {
    // Prefer the B output regardless of position; concision goes the other way; tone is even.
    const out1isB = content.indexOf('OUTPUT_1:') >= 0 && content.slice(content.indexOf('OUTPUT_1:')).split('OUTPUT_2:')[0].includes('FROM-PB');
    const w = out1isB ? '1' : '2';
    const l = out1isB ? '2' : '1'; // the A output
    text = JSON.stringify({ winner: w, why: 'Output ' + w + ' front-loads the key facts.', criteria: { substance: w, format: w, tone: 'tie', concision: l } });
  } else if (content.includes('eval analyst')) {
    text = JSON.stringify({ patterns: [{ insight: 'B consistently front-loads the key point.', examples: [1, 2], fix: 'Front-load the answer in one line.' }] });
  } else if (content.includes('careful prompt engineer')) {
    text = 'PC merged prompt: front-load the key point.';
  } else {
    text = content.startsWith('PB') ? OUT_B : OUT_A;
  }
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ text, usage: { input_tokens: 100, output_tokens: 50 } }) });
};

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  url: 'https://kirahancock.com/eval-bench',
  pretendToBeVisual: true,
  beforeParse(window) {
    window.fetch = fakeFetch;
    window.HTMLElement.prototype.scrollIntoView = function () {}; // jsdom doesn't implement it
    window.addEventListener('error', e => failures.push('window error: ' + e.message));
  },
});
process.on('uncaughtException', e => { failures.push('uncaught: ' + e.message); finish(); });

const { document } = dom.window;
const bodyText = () => document.body.textContent || '';
const click = (txt) => {
  const b = [...document.querySelectorAll('button')].find(x => (x.textContent || '').includes(txt));
  if (!b) { failures.push(`button not found: "${txt}"`); return false; }
  try { b.click(); return true; } catch (e) { failures.push(`click "${txt}" threw: ${e.message}`); return false; }
};
const type = (placeholder, value) => {
  const el = [...document.querySelectorAll('textarea,input')].find(x => (x.getAttribute('placeholder') || '').includes(placeholder));
  if (!el) { failures.push(`field not found: "${placeholder}"`); return; }
  el.value = value;
  el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
};
const tick = (ms = 120) => new Promise(r => setTimeout(r, ms));
const waitFor = async (name, cond, ms = 6000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (cond()) { console.log('ok — ' + name); return true; } await tick(60); }
  failures.push('timeout waiting for: ' + name);
  return false;
};

function finish() {
  if (failures.length) {
    console.error('\nLIVE-RUN TEST FAILED:\n- ' + failures.join('\n- '));
    process.exit(1);
  }
  console.log('\nLIVE-RUN TEST PASSED — the full A/B pipeline works against the stub.');
  process.exit(0);
}

(async () => {
  await tick(200);
  click('Test your own prompt');
  await tick();
  click('Skip to the A/B bench');
  await tick();
  ok('A/B bench mounted', bodyText().includes('Measure your own task'));

  type('Paste the prompt you use today', 'PA summarize this');
  type('A variation to test', 'PB summarize this, front-load the point');
  type('The raw material your prompt works on', 'Charged twice for May, order #88231, wants a refund.');
  type("A real past answer you were happy with", 'Duplicate charge on #88231 — refund the extra $40.');
  await tick();

  // Mini-assert: B's canned output contains "order #88231", A's does not
  click('+ add a check');
  await tick();
  type('a word or phrase', 'order #88231');
  await tick();

  ok('run button enabled', ![...document.querySelectorAll('button')].find(b => (b.textContent || '').includes('Run free on the house'))?.disabled);
  click('Run free on the house');
  await waitFor('run completed with B ahead', () => bodyText().includes('Your challenger (B) is ahead'));
  await tick(300); // let the post-run state (progress cleared, running=false) settle

  ok('per-lens chips rendered', bodyText().includes('substance: B') && bodyText().includes('concision: A') && bodyText().includes('tone: even'));
  ok('lens aggregate rendered', bodyText().includes('Where the wins come from'));
  ok('checks evaluated: A fails, B passes', bodyText().includes('A passed 0/1') && bodyText().includes('B passed 1/1'));
  ok('check chip marks the failure', bodyText().includes('A ✗') && bodyText().includes('B ✓'));
  const strongs = [...document.querySelectorAll('strong')].map(e => e.textContent);
  ok('markdown-lite: **bold** became <strong>', strongs.some(t => t === 'Alpha'));
  ok('markdown-lite: heading + bullets transformed', strongs.some(t => t === 'Refund request') && bodyText().includes('• duplicate charge'));
  ok('markdown-lite: no raw asterisks leak', !bodyText().includes('**Alpha**'));

  // Named golden set: save, then confirm it round-trips through localStorage
  type('name this set', 'refund-set');
  await tick();
  click('as a set');
  await tick();
  const sets = JSON.parse(dom.window.localStorage.getItem('evalbench.goldensets') || '{}');
  ok('golden set saved with its check', sets['refund-set'] && sets['refund-set'].examples.length === 1 && sets['refund-set'].examples[0].asserts.length === 1);

  // Cross-example patterns (needs >= 2 rows — add a second example and re-run)
  click('Add another example');
  await tick();
  const srcs = [...document.querySelectorAll('textarea')].filter(x => (x.getAttribute('placeholder') || '').includes('The raw material'));
  const refs = [...document.querySelectorAll('textarea')].filter(x => (x.getAttribute('placeholder') || '').includes('A real past answer'));
  srcs[1].value = 'Dashboard spins forever in Chrome since the update.';
  srcs[1].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  refs[1].value = 'Chrome-only load failure after update — blocking reports.';
  refs[1].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  await tick();
  click('Run free on the house');
  await waitFor('second run completed (2 examples)', () => bodyText().includes('B 2'));
  // Example 2 has no checks — a falsy-zero JSX slip would render a stray "0" text node in its card
  const strayZero = [...document.querySelectorAll('div')].some(d => [...d.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === '0'));
  ok('no stray falsy-zero renders on check-less rows', !strayZero);
  click('Find the pattern');
  await waitFor('patterns panel rendered', () => bodyText().includes('Patterns across examples') && bodyText().includes('front-loads the key point'));

  // Prompt C absorbs the patterns without crashing
  click('Suggest a merged prompt');
  await waitFor('prompt C drafted', () => bodyText().includes('PC merged prompt'));

  finish();
})();
