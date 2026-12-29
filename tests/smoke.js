// Headless smoke test for eval-bench: mounts every view by clicking through
// the real page in jsdom, and fails loudly on any render crash.
//
// Exists because of a real incident (2026-07-04): a temporal-dead-zone bug
// crashed the A/B bench on every mount, silently — node --check can't catch
// runtime errors, and the demo path looked fine. This walks the routes.
//
// Run:  npm install && npm test

const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

const failures = [];
const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  url: 'https://kirahancock.com/eval-bench',
  pretendToBeVisual: true,
  beforeParse(window) {
    window.fetch = () => Promise.reject(new Error('no network in smoke test'));
    window.addEventListener('error', e => failures.push('window error: ' + e.message));
  },
});
process.on('uncaughtException', e => { failures.push('uncaught: ' + e.message); finish(); });

const { document } = dom.window;
const headings = () => [...document.querySelectorAll('h1,h2')].map(e => (e.textContent || '').trim());
const click = (txt) => {
  const b = [...document.querySelectorAll('button')].find(x => (x.textContent || '').includes(txt));
  if (!b) { failures.push(`button not found: "${txt}"`); return; }
  try { b.click(); } catch (e) { failures.push(`click "${txt}" threw: ${e.message}`); }
};
const expectHeading = (step, frag) => {
  if (!headings().some(h => h.includes(frag))) {
    failures.push(`${step}: expected a heading containing "${frag}", got: ${JSON.stringify(headings())}`);
  } else {
    console.log(`ok — ${step}`);
  }
};
const tick = (fn) => new Promise(r => setTimeout(() => { fn(); r(); }, 150));

function finish() {
  if (failures.length) {
    console.error('\nSMOKE TEST FAILED:\n- ' + failures.join('\n- '));
    process.exit(1);
  }
  console.log('\nSMOKE TEST PASSED — all views mount cleanly.');
  process.exit(0);
}

(async () => {
  await tick(() => expectHeading('boot: demo bench renders', 'Triage support tickets'));
  click('See why it won');
  await tick(() => expectHeading('teach view mounts', 'Five skills'));
  click('Test your own prompt');
  await tick(() => expectHeading('exam mounts (fresh browser)', 'an eye exam, not a form'));
  click('Skip to the A/B bench');
  await tick(() => expectHeading('A/B bench mounts', 'Measure your own task'));
  click('Take the 3-tap exam instead');
  await tick(() => expectHeading('exam remounts from A/B', 'an eye exam, not a form'));
  click('Watch the demo');
  await tick(() => expectHeading('back to demo bench', 'Triage support tickets'));
  finish();
})();
