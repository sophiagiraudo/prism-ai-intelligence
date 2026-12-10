# Design

## Three directions explored

I explored all three directions on paper and in tokens before building anything. Only C was built.

### A — "Terminal ledger"
A dark, monospace-led, dense data-terminal look, close to Bloomberg-style tables.
- *Good for:* density and a serious tone; it fits expert users.
- *Against:* it reads as "built for engineers", and the product lead persona would bounce. Monospace everywhere breaks the plain-language goal. Dark charts with four provider hues and interval bars lose contrast quickly.

### B — "Editorial magazine"
Warm off-white paper, a large serif, long-form findings, charts as figures inside an article.
- *Good for:* storytelling and a distinctive look.
- *Against:* the main task is comparing and deciding, not reading. Long-form layout pushes the controls and tables below the fold, and a static article fights with interactive filtering.

### C — "Clear light" (selected)
An icy blue-grey canvas, deep ink navy and one petrol accent. Iridescent photography of people and machines carries the "prism" idea. The data surfaces stay white and quiet.
- *Good for:* calm, high-contrast reading surfaces for charts and tables. Photography gives emotion and memorability without colouring the data. It matches the references Sofía shared: pale-blue canvas, dark pill CTAs, floating stat chips over a photo.
- *Risks I managed:* glassmorphism is used only on chips that sit over photographs, never on data panels. The iridescent gradient appears only in the brand mark and images, never in charts. Radii are small on data surfaces (10–16px); pills are kept for controls.

**Why C:** the main job is to read numbers and make a choice. C keeps the data on neutral white with strict colour roles, and puts the personality in the photography and type.

## Tokens (see `src/styles/tokens.css` and the live `#/style` page)

| Role | Token | Value |
|---|---|---|
| Canvas | `--canvas` | `#eaf0f5` |
| Data surface | `--surface` | `#ffffff` |
| Ink / secondary / minimum text | `--ink` / `--ink-2` / `--ink-3` | `#0d1b2e` / `#33445a` / `#56657a` |
| UI accent (links, focus, sliders) | `--accent` | `#0b5f7a` (never a chart series) |
| Status | `--warn`, `--ok`, `--bad` + soft fills | Always paired with an icon or words |

**Type.**
- Instrument Sans (variable) for UI and headings.
- Instrument Serif italic for one editorial accent in the hero.
- JetBrains Mono only for numbers, so digits line up in tables.

**Spacing.** 4px base (4 → 72).

**Motion.** 180ms ease, set to 0 under `prefers-reduced-motion`.

### Chart colour

Each provider has a fixed categorical colour, in a fixed order:

| Provider | Colour | Shape |
|---|---|---|
| Anthropic | `#C2603A` | circle |
| OpenAI | `#3A5BA9` | square |
| Google | `#008F78` | diamond |
| DeepSeek | `#B5861A` | triangle |

The palette was validated with a palette checker on a white surface, and it passes all five checks:
- Lightness band.
- Chroma floor. An earlier teal (`#0E8C7F`) failed and was replaced.
- Colour-blind separation: worst adjacent pair ΔE 10.8.
- Normal-vision separation: ΔE 18.5.
- 3:1 contrast against the surface.

A dark navy candidate for OpenAI failed the lightness and chroma checks and was dropped. Every series also has its own **shape**, so identity never relies on colour alone.

The Decision lab bars show parts of a whole within one model, so they use one navy ramp instead of the provider hues.

## Components and states

| Component | States |
|---|---|
| Buttons (primary / secondary / ghost / small) | hover, active, focus ring, disabled |
| Pills | off / pressed (`aria-pressed`) |
| Select, number input, range slider | hover, focus |
| Tags | neutral, accent, positive, warning |
| Notes | neutral, warning |

There are also panels, task cards, tie tiers, interval rows, the scatter chart (hover tooltip, focus ring, selected ring, dimmed), and the stacked score bar. Every one is shown on `#/style`.

## Accessibility decisions

- Each chart has a full data table. The scatter's points are focusable buttons with descriptive labels, toggled by Enter or Space. The table checkboxes do the same job.
- There is a skip link, and focus moves to `main` when the route changes. There is a visible focus ring everywhere.
- Text colours reach at least 4.5:1, with `--ink-3` as the lightest text colour.
- Status is always written in words. "No data" is text, not a blank cell.
- Layouts are responsive from 375px up. Tables scroll inside their own container; the page itself never scrolls sideways (checked by `scripts/screens.mjs` at 1440, 768 and 390).

## Imagery

All images are from Unsplash under the Unsplash License, and each licence was checked on the photo's own page. They were converted to WebP at 1600px and 800px. Credit is shown on the image and in the README.
- Hero: iridescent face by Maxim Berg.
- Band: white robot hand by Franck V.
- Extras on disk: iridescent back by Maxim Berg, a child touching a robot by Katja Ano, a robot with a lotus by Aideal Hwa.

I didn't use Pinterest, because its images carry no reuse licence. I rejected clichés (handshake shots) and dark or orange images that clashed with the palette.
