# Questions to be ready for

Prepare your own answers. The notes after each arrow are pointers, not scripts.

1. **Why not one overall score?** → Different scales and constructs; a single number invents precision. Point to the Decision lab as the opt-in exception.
2. **How do you decide two models are "tied"?** → 95% intervals; join the leader's group when the upper bound reaches the leader's lower bound. Know why it's conservative and not a formal test.
3. **What does the Arena rating measure, and what doesn't it?** → Blind pairwise preference with style control. It doesn't measure correctness on your data, latency or cost.
4. **What is in the Artificial Analysis index?** → v5.0.2: 9 evals, 4 categories × 25%, mostly English and text-only.
5. **How do you handle missing data?** → Not imputed: shown as text, left out of charts and math, plus a coverage warning.
6. **Why did you build custom SVG instead of using a chart library?** → 11 points, interval bars, shapes, keyboard access, bundle size.
7. **How would you keep the data fresh?** → Re-run the importer and edit the registry; validation in the build. Next step: a scheduled GitHub Action that opens a PR with the diff.
8. **What did the AI do and what did you do?** → Be specific and honest. Cover what you reviewed, changed or rejected, and which "(pending review)" items in the case study you have decided since.
9. **Who is the user and how would you validate it?** → The personas are hypotheses. Describe the first 5 interviews or the usability test you would run, and what you'd measure.
10. **What's the riskiest assumption?** → For example, that people trust a tie-aware view more than a strict ranking, or that a 3:1 blended price is a useful default.
11. **Accessibility: what did you check?** → Contrast, the colour-blind palette check, shapes as a second encoding, table alternatives, keyboard selection on the chart, reduced motion, 375px layouts.
12. **Licensing and ethics of the data and images?** → AA attribution, Arena CC BY 4.0, Unsplash License, no scraping, no bot-check bypass.
13. **What would you cut or add next?** → Add caching/batch modelling and more open models. Cut nothing from the honesty features.
