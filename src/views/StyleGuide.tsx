import { useState } from 'react';
import { PROVIDER_COLOR, PROVIDERS, providerName } from '../data';
import { Icon, PageHead, ProviderGlyph } from '../components/ui';

const SWATCHES = [
  ['--canvas', 'Canvas'],
  ['--surface', 'Surface'],
  ['--surface-2', 'Surface 2'],
  ['--line', 'Line'],
  ['--ink', 'Ink'],
  ['--ink-2', 'Ink 2'],
  ['--ink-3', 'Ink 3 (min text)'],
  ['--accent', 'Accent (UI only)'],
  ['--accent-soft', 'Accent soft'],
  ['--warn-soft', 'Warning'],
  ['--ok-soft', 'Positive'],
  ['--bad-soft', 'Problem'],
];

export function StyleGuide() {
  const [pressed, setPressed] = useState(true);
  return (
    <div className="wrap">
      <PageHead eyebrow="Internal" title="PRISM style guide" lede="Tokens and component states used across the app. Kept as a live page so design and code can’t drift apart." />

      <section className="section">
        <h2>Colour</h2>
        <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {SWATCHES.map(([v, label]) => (
            <div key={v}>
              <div className="swatch" style={{ background: `var(${v})` }} />
              <p className="small" style={{ marginTop: 6 }}>{label}</p>
              <code>{v}</code>
            </div>
          ))}
        </div>
        <h3 style={{ marginTop: 'var(--s-5)', marginBottom: 'var(--s-2)' }}>Provider series</h3>
        <p className="muted small" style={{ marginBottom: 'var(--s-3)' }}>
          Fixed order, never cycled. Validated for lightness band, chroma, colour-blind separation (worst adjacent ΔE 10.8) and 3:1 contrast on white. Each also has a shape, so identity never relies on colour.
        </p>
        <div className="row">
          {PROVIDERS.map((p) => (
            <span key={p} className="tag" style={{ padding: '6px 12px' }}>
              <ProviderGlyph provider={p} size={14} /> {providerName(p)} <code>{PROVIDER_COLOR[p]}</code>
            </span>
          ))}
        </div>
        <div className="swatch" style={{ background: 'var(--prism)', marginTop: 'var(--s-4)', maxWidth: 420 }} />
        <p className="muted small" style={{ marginTop: 6 }}>Prism gradient: brand mark and image overlays only, never data.</p>
      </section>

      <section className="section">
        <h2>Type</h2>
        <div className="panel stack">
          <p style={{ fontSize: 'var(--t-display)', lineHeight: 1, letterSpacing: '-0.035em', fontWeight: 600 }}>
            Display <span className="serif">italic</span>
          </p>
          <p style={{ fontSize: 'var(--t-2xl)', fontWeight: 600 }}>Page title — Instrument Sans 600</p>
          <p style={{ fontSize: 'var(--t-xl)', fontWeight: 600 }}>Section title</p>
          <p style={{ fontSize: 'var(--t-lg)' }}>Lede text for one plain sentence per screen.</p>
          <p>Body text, 16px, line-height 1.55.</p>
          <p className="num">Numbers only: JetBrains Mono $12.50 · 1,421 ±6</p>
        </div>
      </section>

      <section className="section">
        <h2>Controls and states</h2>
        <div className="panel stack">
          <div className="row">
            <button className="btn btn-primary" type="button">Primary</button>
            <button className="btn" type="button">Secondary</button>
            <button className="btn btn-ghost" type="button">Ghost</button>
            <button className="btn" type="button" disabled>Disabled</button>
            <button className="btn btn-sm" type="button"><Icon name="download" size={14} /> Small</button>
          </div>
          <div className="pills">
            <button className="pill" type="button" aria-pressed={pressed} onClick={() => setPressed(!pressed)}>Toggle (click me)</button>
            <button className="pill" type="button" aria-pressed="false">Off</button>
          </div>
          <div className="grid-3">
            <label className="field">
              <span>Select</span>
              <select className="select" defaultValue="a"><option value="a">Option</option></select>
            </label>
            <label className="field">
              <span>Number input</span>
              <input className="input num" type="number" defaultValue={2000} />
            </label>
            <label className="field">
              <span>Weight</span>
              <input type="range" min={0} max={5} defaultValue={3} />
            </label>
          </div>
          <div className="row">
            <span className="tag">Neutral</span>
            <span className="tag tag-accent">Accent</span>
            <span className="tag tag-ok">Clearly ahead</span>
            <span className="tag tag-warn">Price changes</span>
          </div>
          <p className="note"><Icon name="info" /> <span>Neutral note for missing data.</span></p>
          <p className="note note-warn"><Icon name="alert" /> <span>Warning note, always with an icon and words.</span></p>
          <p className="small muted">Focus: every control shows a 2px accent ring on keyboard focus. Motion: 180ms ease, disabled under reduced motion.</p>
        </div>
      </section>
    </div>
  );
}
