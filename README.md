# The Eval Bench

**The first skill to build when adopting AI is the one that tells you whether it's working.**

A runnable evaluation harness for non-experts. Define what "good" means for an AI task, score outputs against it, and see whether a change *actually* moved the number — or just felt like it did. Works instantly in any browser with a built-in worked example; bring your own task with an API key when you're ready.

[**▶ Hosted version**](https://kirahancock.com/eval-bench)

---

## Why this exists

Almost nobody measures their prompts. So they can't tell a real improvement from a lucky run — and, more expensively, they can't safely switch to cheaper, lighter models, because they have no way to confirm quality held. Measurement is the instrument that unlocks every other optimization.

This tool teaches that by doing it. You watch a naive prompt score **61**, watch one change (adding length + format constraints) take it to **99**, and — crucially — see a verdict on whether that **+38** is a real signal or within the example-to-example spread. That check is the single most important eval lesson most people never learn.

It's framed as **skill #2 of 5** in a small framework for making AI cheaper, better, and lighter at once. The other four (context engineering, model routing, workflow decomposition, output specification) are explained in the in-app teaching layer.

## What's in the box

- **Four worked demos**: support tickets, meeting actions, customer emails and changelog entries. Each scores six fixed examples with a readable rubric. No API key needed, and the scores are the same every time.
- **A verdict you can inspect**: a paired t-test on the per-example differences, with the arithmetic shown.
- **The exam**: paste one prompt, pick the answers you would rather receive, and your picks become the "ideal answers".
- **Your own A/B test**: two prompts (or one prompt on two models) on your examples, judged twice with the order swapped. A win counts only if both orders agree, and a winner is named only when luck is an unlikely explanation.
- **The five-skill teaching layer.**

## Run it

There is nothing to install or build. Keep `index.html` and `fonts/` together, then:

1. **Open `index.html`.** The demos work offline.
2. **Serve it locally** if you will use your own API key:
   ```bash
   python3 -m http.server 8000 --bind 127.0.0.1
   # then visit http://localhost:8000
   ```

## Live mode & your API key

Live mode calls the Anthropic API directly from your browser.

- Your key is stored **only** in your browser's `localStorage` and sent **only** to `api.anthropic.com`. Nothing is logged or proxied. The **Remove key** button deletes it.
- Some browsers block direct API calls (CORS). If that happens the offline bench still works fully; for live mode, serve from `localhost` or run it inside a desktop context that permits the request.
- The models are listed near `MODEL_IDS` in `index.html`.
- The free daily runs exist only on the hosted version, which sends them through its own relay. This copy does not offer them.

## How the offline scoring works

The offline scorer is a keyword-and-length heuristic, **not** a model — deliberately, so the worked lesson is identical every time. It teaches the *method* (rubric → score → difference → verdict), not your real task quality. For real quality measurement, use live mode. Both share the same loop.

The four rubric criteria for the example task (summarizing a support ticket), with weights:

| Criterion | Weight | What it checks |
|---|---|---|
| Covers the core issue | 40% | Names the actual problem |
| No invented details | 30% | Adds nothing the source didn't say |
| One tight line | 20% | ≤20 words, no preamble |
| Triage-ready | 10% | An agent could route it without reading the thread |

## Honest limits

- Offline numbers measure the method, not your task (see above).
- "Real" means the difference passed a 95% paired t-test on these examples. It does not prove the change will hold on other inputs. In simulated runs where nothing had changed, the verdict still said "Real" about 5% of the time and "Probably real" 10–16% of the time (`node tests/verdict.js`).
- The simulation uses bell-shaped scores. Real rubric scores are lumpier, and six examples is a small sample.
- Your own A/B test uses an exact two-sided sign test on the wins, leaving out ties. If the two prompts are equally good, it names a winner at most 5% of the time in any one run (`node tests/own-verdict.js`). It needs at least 6 wins to 0, or 9 of 10.
- It misses real improvements when there are few examples. A prompt that truly wins 80% of the time is named about 4 times in 10 with 10 examples, and about 8 in 10 with 20. "Too close to call" does not mean the two are equal.
- Choose the number of examples before you run. Adding more until one side wins makes luck look like a result.
- The judge is an AI model from the same family as the writer. Its agreement with people has not been measured here. The page's "align check" is only a count of the answers you confirmed or changed, and you see the judge's answer first, which can sway you.
- On the wider framework: anchor any public efficiency claims on **token reduction** (precisely measurable), not specific energy figures, which vary too much by model and infrastructure to cite responsibly.

## Tech

No build step, no dependencies to install. Preact, HTM and the icons are inline; the fonts are in `fonts/`. The app loads nothing from other sites until you run your own test.

`index.html` is built from the hosted page. To update it, save that page and run:

```bash
curl -sL https://kirahancock.com/eval-bench/ -o /tmp/live.html
node tools/from-site.mjs /tmp/live.html          # or add --check to compare only
npm install && npm test
```

The script stops if the hosted page has changed in a way it does not recognise.

## Contributing

Ideas that would genuinely help: a way to make your own call before seeing the judge's, and better golden sets. See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

MIT — see [`LICENSE`](LICENSE). The fonts are under the SIL Open Font License: see [`fonts/LICENSES.md`](fonts/LICENSES.md).
