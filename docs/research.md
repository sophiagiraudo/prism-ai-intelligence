# Research

All sources were opened in a real browser on **2026-12-09**, unless noted otherwise. Values were copied by hand, or imported with a script from an openly licensed dataset. Nothing was scraped from a site that restricts it.

## 1. Sources used for data

| Source | URL | What it gives | Access | Reuse terms |
|---|---|---|---|---|
| Anthropic pricing | https://platform.claude.com/docs/en/about-claude/pricing | Input / output / cache prices; Haiku 5.5 >100K-token prompt tier | 2026-12-09, manual | Public price list |
| Anthropic models overview | https://platform.claude.com/docs/en/about-claude/models/overview | Context window, max output, knowledge cutoff, image input | 2026-12-09, manual | Public docs |
| OpenAI pricing | https://openai.com/api/pricing/ | Prices; note that prices shown apply below 272K tokens of context | 2026-12-09, manual | Public price list |
| OpenAI model docs | https://developers.openai.com/api/docs/models | Context, max output, cutoff, modalities | 2026-12-09, manual | Public docs |
| Google Gemini API pricing | https://ai.google.dev/gemini-api/docs/pricing | Prices; Gemini 3.8 Flash promo price ends 2026-12-31 | 2026-12-09, manual | Public price list |
| Google Gemini models | https://ai.google.dev/gemini-api/docs/models | Specs | 2026-12-09, manual | Public docs |
| DeepSeek pricing | https://api-docs.deepseek.com/quick_start/pricing | Peak / off-peak prices, cache prices, context, max output | 2026-12-09, manual | Public price list |
| DeepSeek weights | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash | MIT open weights | 2026-12-09, manual | MIT |
| Artificial Analysis | https://artificialanalysis.ai/leaderboards/models | Intelligence Index v5.0.2, cost to run the index, time per task | 2026-12-09, manual | Free use **with attribution** to artificialanalysis.ai |
| LMArena leaderboard dataset | https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset | Bradley–Terry ratings, 95% CI, votes, rank, category, publish date | Imported 2026-12-10 UTC by `scripts/import-arena.mjs` | CC BY 4.0 |

Exact URLs used for each model are stored in `data/sources.json`. The app links to them from Compare and Methodology.

### Benchmark definitions

**Artificial Analysis Intelligence Index v5.0.2.** Nine evaluations in four categories, each worth 25%:
- Knowledge work: AA-Briefcase v1.1 (15%), AutomationBench-AA (5%), GDP.pdf (5%).
- Coding: FrontierCode-AA 2.0 (15%), Terminal-Bench 4.1 (10%).
- Science: Terminal-Bench-Science and CritPt v2 Hard.
- General: AA-Omniscience v1.1 and HLE-Diamond.

The tests are mostly English and text-only. AA also publishes what running the index cost and how long it took per task. That captures "thinking" tokens, which list prices don't show. A web-search summary claimed the index was at v5.0.1; the methodology page showed v5.0.2, which is the version used here.

**LMArena.** People compare two anonymous answers and vote. Ratings come from a Bradley–Terry model, and since 2025-05-16 the default view applies *style control*, which discounts length and markdown. Each rating has a 95% confidence interval. Text, vision and WebDev are separate arenas. Their voters, prompts and scales differ, so their ratings are not comparable to each other. Leaderboards used: text and vision published 2026-11-22 and 2026-11-25, WebDev published 2026-12-08.

### Known limitations of the evidence

- Arena voters are self-selected and their prompts are skewed to English. Category labels are assigned automatically.
- Some category ratings for the same model rest on few votes, so the intervals are wide. PRISM shows the interval instead of hiding it.
- Models are tested at specific effort settings ("High", "Max", "xHigh"). The same model at another setting can score differently. PRISM stores the setting next to every value.
- **DeepSeek V4.1 Flash:** its Arena text and vision ratings come from the 2026-09-10 snapshot, while the API now serves the 2026-10-17 snapshot. This is flagged in the app.
- **Gemini 3.8 Flash** is not on the AA leaderboard, and its context window wasn't confirmed on the pages reviewed. It shows as "No data", never estimated.
- Vision ratings exist for only 6 of the 11 models.
- Aggregator sites showed prices that conflicted with the official pages. Only official pages were used.

### Access notes

- arena.ai shows a bot check. PRISM didn't try to get around it; it used the official CC BY dataset on Hugging Face instead.
- The Hugging Face datasets-server returned an intermittent 504. The importer retries with backoff.
- The Hugging Face Open LLM Leaderboard space loaded but rendered blank (Gradio), and it covers open models only. It was not used as a data source.

## 2. UX observations of comparators

| Product | What works | What gets in the way | PRISM's differentiating decision |
|---|---|---|---|
| **Artificial Analysis** | Light, dense and serious. Insight cards above tables. Price-vs-intelligence charts with a "most attractive quadrant". | Dozens of models and charts; a newcomer doesn't know where to start. One headline index hides how differently models do by task. | **Start from the task, not the leaderboard.** The Overview asks what you need it for, then shows only the measures that test that task. |
| **LMArena** | Huge vote base, a rating per category, a Pareto view with "Frontier / Daily driver / Efficient" picks. | The table reads as a strict ranking even when intervals overlap. Prices sit in a different place from quality. | **Ties stay ties.** Models whose 95% intervals overlap the leader's are grouped as statistically tied, and every rating carries its ± margin. |
| **Hugging Face leaderboards** | Open, reproducible, community-run. | Open models only; technical vocabulary; heavy UI (and a blank render in our session). | **Plain language and provenance on the surface.** Each screen opens with one sentence saying what it's for, and every number links to its source and access date. |
| **Provider price pages** | Authoritative and detailed. | Different units, tiers and footnotes per provider. Cross-provider comparison is manual. | **One calculator with tiers applied and exclusions listed**: long-prompt tiers, off-peak hours, announced price changes, and an explicit list of what isn't counted. |

## 3. Users (hypotheses, not interviewed)

These personas are assumptions made for design. No users were interviewed or tested.

**Persona A — Product lead choosing a model for a feature.** Technical enough to read a price table, but not an ML researcher.
- *Job to be done:* "When I'm scoping an AI feature, I want a defensible shortlist and a monthly cost range, so that I can get budget approval without overpromising."
- *Worries:* paying for the top model when a cheaper one is just as good; a surprise bill.

**Persona B — Developer or indie builder.** Cost-sensitive, open to open-weight models, often builds coding or document tools.
- *Job to be done:* "When my prompts get long or my traffic grows, I want to see which models still fit my limits and budget, so that I can switch before costs spike."
- *Worries:* context limits, long-prompt pricing tiers, scheduled price changes.

## 4. Primary journeys

1. **Task → shortlist** (A): Overview → pick "Coding" → see the tied top group and the cheapest model in it → Compare the top group.
2. **Trade-off exploration → share** (A, B): Explore → change the quality measure → filter by price or open weights → select 2–3 points → Compare → copy the URL or download the CSV.
3. **Budget check** (B): Cost calculator → "Long-document review" preset → see the Haiku long-prompt tier and over-limit flags → toggle DeepSeek off-peak and the 2027 prices → download the estimate.

## 5. Information architecture

```
Overview  (task picker · tie-aware top groups · plain findings · snapshot notice)
├── Explore         (scatter + accessible table · filters · selection → Compare · CSV)
├── Compare         (≤3 models · derived strengths/limits · price & limits · benchmarks · Arena with tie tags)
├── Decision lab    (weights → ranked shortlist · coverage warnings · formula)
├── Cost calculator (presets · tiers · exclusions · CSV)
├── Methodology     (sources · definitions · tie rule · every measure with coverage · limitations · update steps)
└── Style guide     (internal; linked from the footer)
```
All state that matters lives in the URL hash, so every view can be shared.

## 6. Alternatives considered

- **A single blended "PRISM score".** Rejected: it would merge incomparable scales and invent precision. The Decision lab offers weighting only as an explicit, user-controlled heuristic.
- **Live data via APIs.** Rejected: the brief rules out a backend and paid APIs, and live scraping would break provider and source terms. A dated snapshot and a reproducible import script were used instead.
- **Charting library (Recharts / ECharts / Observable Plot).** Rejected for ~11 points: custom SVG with d3-scale gives control over interval bars, shapes, labels and keyboard access, in a smaller bundle.
- **An AI assistant that recommends a model.** Excluded: it would need paid inference, and it would hide the evidence the product is meant to show.

## 7. MVP exclusions

No accounts, saved comparisons, alerts or live prices. No latency or throughput measurements (other than AA's time per task). No open-weight self-hosting costs. No caching or batch modelling in the calculator (listed as exclusions). No more than 11 models, and no translations.
