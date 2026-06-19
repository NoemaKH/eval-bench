# The Eval Bench

**The first skill to build when adopting AI is the one that tells you whether it's working.**

A runnable evaluation harness for non-experts. Define what "good" means for an AI task, score outputs against it, and see whether a change *actually* moved the number — or just felt like it did. Works instantly in any browser with a built-in worked example; bring your own task with an API key when you're ready.

[**▶ Live demo**](https://noemakh.github.io/eval-bench/)

---

## Why this exists

Almost nobody measures their prompts. So they can't tell a real improvement from a lucky run — and, more expensively, they can't safely switch to cheaper, lighter models, because they have no way to confirm quality held. Measurement is the instrument that unlocks every other optimization.

This tool teaches that by doing it. You watch a naive prompt score **61**, watch one change (adding length + format constraints) take it to **99**, and — crucially — see a verdict on whether that **+38** is a real signal or within the run-to-run noise. That noise check is the single most important eval lesson most people never learn.

It's framed as **skill #2 of 5** in a small framework for making AI cheaper, better, and lighter at once. The other four (context engineering, model routing, workflow decomposition, output specification) are explained in the in-app teaching layer.

## What's in the box

- **Offline bench** — a transparent, deterministic rubric scores 6 golden examples of a summarization task. No API key, no network, fully reproducible, so the lesson always lands the same way.
- **Per-example drilldown** — tap any score to see the source, the ideal answer, and the per-criterion breakdown.
- **A real verdict** — compares the delta between two prompt versions to the noise, and tells you whether to trust it.
- **Live mode** — paste your own prompt, input, and ideal answer; connect an Anthropic API key and the bench runs the real loop (one call generates, a second call judges) on your data.
- **The 5-skill teaching layer** — each skill anchored to what you just watched happen.

## Run it

It's a single self-contained HTML file. Three ways:

1. **Just open it.** Download `index.html` and double-click. That's the whole offline experience.
2. **Serve it locally** (recommended if you'll use live mode):
   ```bash
   python3 -m http.server 8000
   # then visit http://localhost:8000
   ```
3. **GitHub Pages.** Already set up — live at `https://noemakh.github.io/eval-bench/`. To self-host your own fork: Settings → Pages → deploy from `main` / root.

## Live mode & your API key

Live mode calls the Anthropic API directly from your browser.

- Your key is stored **only** in your browser's `localStorage` and sent **only** to `api.anthropic.com`. Nothing is logged or proxied. Clear it by emptying the field and saving.
- Some browsers block direct API calls (CORS). If that happens the offline bench still works fully; for live mode, serve from `localhost` or run it inside a desktop context that permits the request.
- The model used for generation and judging is configurable in `index.html` (search for `model:` in the `callClaude` function).

## How the offline scoring works

The offline scorer is a keyword-and-length heuristic, **not** a model — deliberately, so the worked lesson is identical every time. It teaches the *method* (rubric → score → delta → noise check), not your real task quality. For real quality measurement, use live mode. Both share the same loop.

The four rubric criteria for the example task (summarizing a support ticket), with weights:

| Criterion | Weight | What it checks |
|---|---|---|
| Covers the core issue | 40% | Names the actual problem |
| No invented details | 30% | Adds nothing the source didn't say |
| One tight line | 20% | ≤20 words, no preamble |
| Triage-ready | 10% | An agent could route it without reading the thread |

## Honest limits

- Offline numbers measure the method, not your task (see above).
- The "is the delta real?" check is a deliberately simple signal-to-noise heuristic, not a formal significance test — enough to teach the lesson of *don't trust an unstable delta*, not a substitute for proper statistics on high-stakes decisions.
- On the wider framework: anchor any public efficiency claims on **token reduction** (precisely measurable), not specific energy figures, which vary too much by model and infrastructure to cite responsibly.

## Tech

No build step, no dependencies to install. Preact + HTM are vendored inline; fonts and icons load from CDNs. Everything is in one file so it's trivial to read, fork, and host.

## Contributing

Ideas that would genuinely help: additional worked tasks (a classification or extraction example so the offline mode teaches more than summarization), a small proxy option for live mode to sidestep CORS, and better golden sets. See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

MIT — see [`LICENSE`](LICENSE).
