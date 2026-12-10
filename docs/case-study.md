# PRISM — case study

> **Self-initiated, AI-assisted conceptual product.** This is not client work. No users were interviewed or tested, and there are no usage metrics. Research, design explorations and code were produced with an AI coding assistant working from a brief written by Sofía Giraudo. Decisions marked **(pending review)** are AI proposals that Sofía has not yet confirmed.

![Overview at 1440px](screens/1440-overview.png)

## Problem

Choosing an AI model means reading three kinds of pages that don't talk to each other:
- Provider price lists, each with its own units, tiers and footnotes.
- Lab benchmarks, which give one index across many tasks.
- Human-preference leaderboards, whose rankings look strict even when the gaps are within the margin of error.

People end up paying for "the top model" when a cheaper one is statistically tied with it, or they compare numbers that were never meant to be compared.

## Evidence and its limits

I used only public sources, accessed on 9 Dec 2026 (details in [research.md](research.md)):
- **Official price pages** from Anthropic, OpenAI, Google and DeepSeek.
- **Artificial Analysis Intelligence Index v5.0.2**, copied by hand with attribution.
- **LMArena** ratings with 95% intervals, imported by script from the CC BY 4.0 dataset.

The data is a dated snapshot of 11 models, and it is intentionally imperfect:
- One model has no benchmark score.
- Five have no vision rating.
- One provider's Arena snapshot differs from what its API serves.

The product had to handle those gaps honestly, not hide them.

## Who it's for (hypotheses)

- **A product lead** who needs a defensible shortlist and a monthly cost range.
- **A cost-sensitive developer** who cares about context limits, tiers and price changes.

## Information architecture

Overview (task first) → Explore (trade-offs) → Compare (≤3) → Decision lab (weights) → Cost calculator → Methodology. All state is kept in the URL, so any view can be shared. Comparison tables and estimates export to CSV.

## Key decisions

1. **Ties stay ties.** The signature feature. Arena ratings are drawn as intervals and grouped into "statistically tied" tiers: a model joins the leader's group if its upper bound reaches the leader's lower bound. In Compare, each row says "Tied at the top" or "Clearly ahead".
2. **Sources never blend.** Benchmarks, people's votes and prices sit side by side. Text, vision and WebDev arenas are never compared with each other. The only place they are combined is the Decision lab, and only because the user sets the weights; it is labelled as a personal heuristic, and the formula is shown.
3. **Missing means missing.** "No data" is written out, left out of the chart, and left out of the math. The Decision lab shows how much of your weighting each score rests on, and warns below 70%.
4. **The calculator shows its edges.** It applies the tiers that exist (Haiku's long-prompt rate, DeepSeek off-peak, Gemini 3.8 Flash's 2027 price) and lists seven things it does not count: caching, batch, tools, residency, long-context surcharges, tokenizer differences and thinking tokens.
5. **Task-first entry.** Unlike leaderboards, the Overview starts with "What do you need it for?" and maps each task to the Arena categories that actually measure it.

| Explore | Compare (mobile) | Costs |
|---|---|---|
| ![Explore](screens/1440-explore.png) | ![Compare mobile](screens/390-compare-full.png) | ![Costs](screens/1440-costs.png) |

## Iterations (actually made during the build)

- The first chart palette failed the chroma check for teal, and a navy series failed the lightness band. I re-stepped the palette until it passed the colour-blind and contrast checks, then added shapes as a second encoding.
- Scatter labels overlapped where models share a price (Sonnet 5.5 and GPT-6.2 Sol). Labels now try right, then left, then nudge, and they avoid other marks.
- The hero chip said "1 models tied at the top" when the leader was clear of the rest. The copy now branches: a clear leader is called a clear leader.
- The Arena import hit 504s from the datasets server, so I added retries with backoff.
- A web-search summary gave the wrong benchmark version (v5.0.1). I checked the methodology page and used v5.0.2.

## Design system

The "Clear light" direction was chosen over a dark terminal and an editorial magazine ([design.md](design.md)):
- An icy canvas, ink navy and one petrol UI accent.
- Iridescent photography of humans and machines carries the "prism" idea, while the data surfaces stay white.
- Instrument Sans for UI and headings, Instrument Serif for one accent, JetBrains Mono for numbers only.

A live style guide is at `#/style`.

## Implementation

- **Stack:** React 19, TypeScript and Vite. Custom SVG charts with d3-scale; no charting library or router dependency. Static hosting on GitHub Pages.
- **Data pipeline:** `data/sources.json` (curated) plus `scripts/import-arena.mjs` (reproducible) feed `scripts/build-data.mjs`, which validates and writes `src/data/dataset.json`. The app re-validates at start-up and refuses to render bad data.
- **Tests:** 17 unit tests cover the validator, calculator tiers, filters, ties, scoring, router and CSV. 10 Playwright journeys run against the production build. A screenshot script checks horizontal overflow and console errors at three widths.

## Trade-offs

- A snapshot instead of live data: no backend and no terms violations, but the data goes stale. The date is shown on every screen.
- Only 11 models, so every value can be verified by hand.
- The tie rule is conservative and simple, not a formal significance test. This is stated in Methodology.

## Awaiting Sofía's review

- The final visual direction, hero copy and photo choices **(pending review)**.
- Default Decision lab weights (3/3/2/1/0/0) and the 70% coverage warning threshold **(pending review)**.
- The task-to-category mapping, e.g. "Analysis" = hard prompts, math and expert **(pending review)**.
- Whether to add more models, especially open-weight ones **(pending review)**.
