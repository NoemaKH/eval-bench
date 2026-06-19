# Five skills for effective, efficient, low-footprint AI use

The framework behind The Eval Bench. Five skills that, unusually, improve quality, cost, *and* energy use at the same time — "three wins, one move." Build **Evals** first: it's the instrument that proves the other four are working.

> **Honest caveat on the eco framing:** per-query energy figures vary widely by model and infrastructure and are hard to pin down. Anchor public claims on *token reduction* (which you can measure precisely) and treat energy as the directional benefit it implies, rather than citing watt-hour numbers you can't verify.

Ratings are on a 1–10 scale and reflect a practitioner's rough estimate of impact, not measured benchmarks.

---

## 1. Context Engineering

**What it is:** Structuring what goes into the model's context window — ordering, compression, retrieval, pruning — so the model gets exactly what it needs and nothing it doesn't. The successor concept to "prompt engineering": the prompt is one slice, the whole context is the system.

**Why it matters:** Token count drives cost, latency, and energy linearly. A bloated 8K-token prompt that could be 1.5K wastes most of its compute on every call. Worse, irrelevant context degrades quality ("context rot"), so trimming improves accuracy *and* footprint at once.

| Effectiveness | Efficiency | Eco / cost | Ease to learn |
|---|---|---|---|
| 9 | 10 | 10 | 6 |

**Adjacent skills:** retrieval-augmented generation (RAG), tokenizer literacy, semantic chunking, prompt caching.

**Example project:** Build a "context budget" linter that flags any prompt over a token threshold and suggests cuts. Refactor your three most-used prompts to cut tokens 40%+ without quality loss — measured.

---

## 2. Evaluation & Measurement (build this first)

**What it is:** Lightweight, repeatable tests that score outputs against your real criteria, so you can tell whether a change actually helped instead of guessing. **This is what The Eval Bench teaches.**

**Why it matters:** Without evals, every optimization is vibes. Measurement is also what lets you safely downshift to smaller/cheaper models — you'll *know* when quality holds, which is where most efficiency and eco gains live.

| Effectiveness | Efficiency | Eco / cost | Ease to learn |
|---|---|---|---|
| 10 | 8 | 7 | 7 |

**Adjacent skills:** LLM-as-judge scoring, golden-dataset curation, regression testing, A/B prompt comparison, knowing when a difference is noise.

**Example project:** Create a 20-example golden set for your most common task and a script that scores any prompt version against it. Run your task on a large vs. small model across the set; adopt the smaller one wherever scores tie.

---

## 3. Model & Mode Routing

**What it is:** Matching each task to the cheapest model and mode that clears your quality bar — small models for classification/extraction, large models reserved for genuine reasoning, and knowing when to turn extended thinking on or off.

**Why it matters:** Most people use one large model for everything — the single biggest source of waste. Routing the easy 70% of calls to a small model cuts cost and energy by an order of magnitude with no quality loss.

| Effectiveness | Efficiency | Eco / cost | Ease to learn |
|---|---|---|---|
| 7 | 10 | 10 | 5 |

**Adjacent skills:** task taxonomy, cascade/fallback design, latency budgeting, cost-per-task tracking.

**Example project:** Audit a week of your AI calls, bucket them by difficulty, assign each bucket a target model. Build a cascade that tries a small model first and only escalates on low confidence.

---

## 4. Workflow & Agent Decomposition

**What it is:** Breaking complex requests into structured steps — chaining, parallelization, tool use — instead of one giant prompt doing everything at once.

**Why it matters:** Decomposed workflows are more accurate (each step is simpler), more debuggable (you see where it broke), and cheaper (you can cache, parallelize, and route each step, and re-run only the part that failed).

| Effectiveness | Efficiency | Eco / cost | Ease to learn |
|---|---|---|---|
| 9 | 8 | 7 | 7 |

**Adjacent skills:** structured output (JSON schemas), tool/function calling, parallelization, state management, failure recovery.

**Example project:** Convert a one-shot "research and write a report" prompt into a retrieve → outline → draft → critique pipeline. Add a step that only re-runs the failed sub-task instead of the whole chain.

---

## 5. Output Specification

**What it is:** Precisely specifying the shape, length, and format of outputs up front — schemas, length limits, format templates — so the model produces usable results on the first try. **This is the change The Eval Bench's v2 prompt demonstrates.**

**Why it matters:** The output-side twin of context engineering. Unbounded outputs are the priciest tokens (generation costs more than input), and vague specs cause re-prompting loops where you pay 2–4x to converge. A tight spec collapses that to one clean call and makes outputs directly consumable downstream.

| Effectiveness | Efficiency | Eco / cost | Ease to learn |
|---|---|---|---|
| 8 | 9 | 9 | 4 |

**Adjacent skills:** JSON/schema enforcement, few-shot formatting, stop sequences and max-token discipline, rubric-driven prompting.

**Example project:** Add explicit length and format constraints to your five most-used prompts; measure the drop in re-prompts. Define a strict output schema and validate every response against it programmatically.

---

## How they fit together

They compound rather than stack: **Context Engineering** trims inputs, **Output Specification** trims outputs, **Routing** runs each call on the cheapest viable model, **Decomposition** structures the work so all three apply per-step, and **Evals** verifies none of it cost you quality. Build evals first — it's the instrument that proves the rest are working.
