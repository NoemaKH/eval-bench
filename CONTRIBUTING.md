# Contributing

Thanks for considering a contribution. This project values clarity over cleverness — it's a teaching tool first.

## Principles

- **The offline lesson must stay reproducible.** Any change to the offline scorer or golden set should keep the worked example deterministic and the v1→v2 delta clearly "real."
- **Honesty over polish.** Don't add claims the tool can't back up (especially energy/efficiency numbers). Keep the stated limits accurate.
- **One file, no build.** The app is a single self-contained `index.html`. Keep it that way unless there's a strong reason not to.

## Good first contributions

- A second worked task (classification or extraction) so offline mode teaches beyond summarization.
- A tiny optional proxy for live mode to sidestep browser CORS.
- Stronger or additional golden examples.
- Accessibility and reduced-motion improvements.

## How to propose a change

1. Fork and branch.
2. Test the offline bench still tells a clean story (v1 clearly below v2, delta judged "Real").
3. Open a PR describing what you changed and why.
