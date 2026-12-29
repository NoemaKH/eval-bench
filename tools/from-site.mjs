// Builds index.html from the page served at kirahancock.com/eval-bench.
//   node tools/from-site.mjs <saved-live-page.html>           write index.html
//   node tools/from-site.mjs <saved-live-page.html> --check   say whether index.html is current
// Every edit below must match the exact number of times stated, or nothing is written.
import fs from 'node:fs';
const [src, flag] = process.argv.slice(2);
if (!src) { console.error('usage: from-site.mjs <saved-live-page.html> [--check]'); process.exit(2); }
let h = fs.readFileSync(src, 'utf8');
const edit = (why, from, to, times = 1) => {
  const n = h.split(from).length - 1;
  if (n !== times) { console.error(`STOP (${why}): expected ${times} match(es), found ${n}. The live page has changed; update this edit.`); process.exit(1); }
  h = h.split(from).join(to);
};
// 1. Files that exist only on the website
edit('fonts', '<link rel="stylesheet" href="/assets/fonts/fonts.css">', '<link rel="stylesheet" href="fonts/fonts.css">');
h = h.replace(/<link rel="(icon|apple-touch-icon)" href="\/[^>]*>\n/g, '');
// 2. Links to sibling pages go to the website
h = h.replace(/href="\/(tools\/methodology|tools|router|prompt-check|water)"/g, 'href="https://kirahancock.com/$1"');
edit('footer', '<a href="/" style="color:inherit;">kirahancock.com</a> &nbsp;·&nbsp; <a href="/privacy" style="color:inherit;">Privacy</a>', '<a href="https://kirahancock.com/eval-bench" style="color:inherit;">Hosted version</a>');
// 3. Free runs need the website's own relay, so a standalone copy does not offer them
edit('flag', 'const FREE_DAILY=3, FREE_MAX_EXAMPLES=2;', "// Free runs exist only on the hosted page; any other copy runs on the user's own key.\nconst HOSTED=/(^|\\.)kirahancock\\.com$/.test(location.hostname);\nconst FREE_DAILY=HOSTED?3:0, FREE_MAX_EXAMPLES=2;");
edit('static text', 'Then A/B your own task live: a few free runs a day on the house (relayed through this site to Anthropic, nothing stored), or bring your own API key for unlimited runs straight from your browser.', 'Then A/B your own task live with your own API key, straight from your browser to Anthropic.');
edit('heading', '>Two ways to run</span>', ">${HOSTED?'Two ways to run':'Add your key to run'}</span>");
const card = "        <div style=${{padding:'11px 13px',background:key?'var(--paper)':'var(--signal-wash)'";
edit('free card open', card, '        ${HOSTED&&html`' + card.trimStart());
edit('free card close', '${freeLeft} left today.</strong></div>\n        </div>', '${freeLeft} left today.</strong></div>\n        </div>`}');
edit('model note', '(model comparison needs your own key — the free relay is Haiku-pinned by design)', "(model comparison needs your own key${HOSTED?' — the free relay is Haiku-pinned by design':''})");
edit('A/B button', 'html`Free runs used for today — add a key for unlimited`', "(HOSTED?'Free runs used for today — add a key for unlimited':'Add your key above to run')");
edit('exam button', "'Free runs used for today — they reset at your local midnight'", "(HOSTED?'Free runs used for today — they reset at your local midnight':'Needs your own API key')");
if (/(href|src)="\/(?!\/)/.test(h)) { console.error('STOP: a website-only path is left in the page.'); process.exit(1); }
const out = new URL('../index.html', import.meta.url);
if (flag === '--check') {
  const same = fs.readFileSync(out, 'utf8') === h;
  console.log(same ? 'index.html matches the live page.' : 'index.html is OUT OF DATE with the live page.');
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(out, h);
console.log('index.html written.');
