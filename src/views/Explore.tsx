import { useMemo, useState } from 'react';
import { dataset, models, PROVIDERS, providerName } from '../data';
import type { ProviderId } from '../data/schema';
import { Scatter } from '../components/Scatter';
import { Icon, ModelName, PageHead, ProviderGlyph, ProviderLegend } from '../components/ui';
import { downloadText, filterModels, toCsv } from '../lib/analysis';
import { blendedPrice } from '../lib/cost';
import { money, num } from '../lib/format';
import { COST_MEASURES, getMeasure, QUALITY_MEASURES, SOURCE_LABEL } from '../lib/measures';
import { href, useParamSetter, useRoute } from '../lib/router';

const PRICE_STEPS = [0.5, 1, 2, 5, 10, 20];

export function Explore() {
  const { params } = useRoute();
  const set = useParamSetter('explore');

  const y = getMeasure(params.get('y') ?? 'aa.index');
  const x = getMeasure(params.get('x') === 'aa.cost' ? 'aa.cost' : 'price.blended');
  const logX = params.get('log') !== '0';
  const providers = (params.get('p')?.split(',').filter((p): p is ProviderId => PROVIDERS.includes(p as ProviderId)) ?? PROVIDERS) as ProviderId[];
  const imageInput = params.get('img') === '1';
  const openWeights = params.get('ow') === '1';
  const maxBlended = params.get('max') ? Number(params.get('max')) : null;
  const selected = (params.get('sel')?.split(',') ?? []).filter((id) => models.some((m) => m.id === id)).slice(0, 3);
  const [sort, setSort] = useState<{ key: 'y' | 'x' | 'name'; dir: 1 | -1 }>({ key: 'y', dir: -1 });

  const visible = useMemo(() => filterModels(models, { providers, imageInput, openWeights, maxBlended }), [providers, imageInput, openWeights, maxBlended]);
  const missingY = visible.filter((m) => y.get(m) === null || x.get(m) === null);

  const rows = useMemo(() => {
    const val = (m: (typeof models)[number]) => (sort.key === 'y' ? y.get(m) : sort.key === 'x' ? x.get(m) : null);
    return [...visible].sort((a, b) => {
      if (sort.key === 'name') return a.name.localeCompare(b.name) * sort.dir;
      const va = val(a);
      const vb = val(b);
      if (va === null) return 1;
      if (vb === null) return -1;
      return (va - vb) * sort.dir;
    });
  }, [visible, sort, x, y]);

  const toggleProvider = (p: ProviderId) => {
    const next = providers.includes(p) ? providers.filter((q) => q !== p) : [...providers, p];
    set({ p: next.length === PROVIDERS.length ? null : next.join(',') || 'none' });
  };
  const toggleSelect = (id: string) => {
    const next = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id].slice(-3);
    set({ sel: next.join(',') || null });
  };
  const filtersActive = providers.length !== PROVIDERS.length || imageInput || openWeights || maxBlended !== null;

  const exportCsv = () => {
    const header = ['model', 'provider', `${y.label} (${y.unit})`, 'y 95% low', 'y 95% high', `${x.label} (${x.unit})`, 'input $/1M', 'output $/1M', 'source', 'snapshot'];
    const body = rows.map((m) => {
      const ci = y.arena?.(m);
      return [m.name, providerName(m.provider), y.get(m), ci?.lower, ci?.upper, x.get(m), m.pricing.input, m.pricing.output, `${SOURCE_LABEL[y.source]}; ${SOURCE_LABEL[x.source]}`, dataset.snapshot.accessed];
    });
    downloadText(`prism-${y.id}-vs-${x.id}.csv`, toCsv([header, ...body]));
  };

  const sortBtn = (key: 'y' | 'x' | 'name', label: string) => (
    <button type="button" className="th-btn" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === 'name' ? 1 : -1 }))}>
      {label} {sort.key === key ? (sort.dir === 1 ? '↑' : '↓') : ''}
    </button>
  );

  return (
    <div className="wrap">
      <PageHead eyebrow="Explore" title="Quality against price, model by model" lede="Choose what to measure on each axis. Click a point or a row to pick up to three models to compare." />

      <div className="panel panel-tight" role="group" aria-label="Chart settings and filters">
        <div className="grid-3" style={{ gap: 'var(--s-4)' }}>
          <label className="field">
            <span>Up: quality measure</span>
            <select className="select" value={y.id} onChange={(e) => set({ y: e.target.value })}>
              <optgroup label="Lab benchmark (Artificial Analysis)">
                {QUALITY_MEASURES.filter((m) => m.source === 'aa').map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="People’s preference (LMArena)">
                {QUALITY_MEASURES.filter((m) => m.source === 'arena').map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="field">
            <span>Across: cost measure</span>
            <select className="select" value={x.id} onChange={(e) => set({ x: e.target.value === 'aa.cost' ? 'aa.cost' : null })}>
              {COST_MEASURES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Most you’d pay (blended, per 1M tokens)</span>
            <select className="select" value={maxBlended ?? ''} onChange={(e) => set({ max: e.target.value || null })}>
              <option value="">Any price</option>
              {PRICE_STEPS.map((p) => (
                <option key={p} value={p}>
                  Up to {money(p)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="spread" style={{ marginTop: 'var(--s-4)', alignItems: 'center' }}>
          <div className="pills" role="group" aria-label="Providers">
            {PROVIDERS.map((p) => (
              <button key={p} type="button" className="pill" aria-pressed={providers.includes(p)} onClick={() => toggleProvider(p)}>
                <ProviderGlyph provider={p} /> {providerName(p)}
              </button>
            ))}
          </div>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={imageInput} onChange={(e) => set({ img: e.target.checked ? '1' : null })} /> Accepts images
            </label>
            <label className="check">
              <input type="checkbox" checked={openWeights} onChange={(e) => set({ ow: e.target.checked ? '1' : null })} /> Open weights
            </label>
            <label className="check">
              <input type="checkbox" checked={logX} onChange={(e) => set({ log: e.target.checked ? null : '0' })} /> Log scale
            </label>
            {filtersActive && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => set({ p: null, img: null, ow: null, max: null })}>
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      <section className="panel" style={{ marginTop: 'var(--s-4)' }} aria-labelledby="chart-title">
        <div className="spread" style={{ marginBottom: 'var(--s-3)' }}>
          <div>
            <h2 id="chart-title">
              {y.label} <span className="muted">vs</span> {x.label}
            </h2>
            <p className="muted small">
              {y.description} {y.source === 'arena' && 'Vertical lines show the 95% range of each rating.'}
            </p>
          </div>
          <ProviderLegend providers={PROVIDERS} />
        </div>
        {visible.length === 0 ? (
          <div className="empty" role="status">
            No models match these filters.{' '}
            <button type="button" className="btn btn-sm" onClick={() => set({ p: null, img: null, ow: null, max: null })}>
              Clear filters
            </button>
          </div>
        ) : (
          <Scatter models={visible} x={x} y={y} logX={logX} selected={selected} onToggle={toggleSelect} />
        )}
        {missingY.length > 0 && visible.length > 0 && (
          <p className="note" style={{ marginTop: 'var(--s-3)' }}>
            <Icon name="info" />
            <span>
              Not plotted, no data for this pair of measures: {missingY.map((m) => m.name).join(', ')}.
            </span>
          </p>
        )}
        {y.source !== 'arena' && x.id === 'aa.cost' && <p className="muted xs" style={{ marginTop: 8 }}>Both axes come from the same Artificial Analysis run.</p>}
      </section>

      <div className="spread" style={{ marginTop: 'var(--s-5)', alignItems: 'center' }}>
        <p className="small">
          <b>{selected.length}</b> of 3 selected{selected.length > 0 && `: ${selected.map((id) => models.find((m) => m.id === id)!.name).join(', ')}`}
        </p>
        <div className="row">
          <button type="button" className="btn btn-sm" onClick={exportCsv}>
            <Icon name="download" size={14} /> Download table (CSV)
          </button>
          <a className="btn btn-sm btn-primary" href={href('compare', { m: selected.join(',') })} aria-disabled={selected.length < 2}>
            Compare selected <Icon name="arrow" size={14} />
          </a>
        </div>
      </div>

      <div className="table-wrap" style={{ marginTop: 'var(--s-3)' }}>
        <table>
          <caption className="sr-only">Same values as the chart, for {visible.length} models</caption>
          <thead>
            <tr>
              <th scope="col">Pick</th>
              <th scope="col">{sortBtn('name', 'Model')}</th>
              <th scope="col" className="r">
                {sortBtn('y', y.label)}
              </th>
              <th scope="col" className="r">
                {sortBtn('x', x.label)}
              </th>
              <th scope="col" className="r">Input / output per 1M</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => {
              const yv = y.get(m);
              const xv = x.get(m);
              const ci = y.arena?.(m);
              const sel = selected.includes(m.id);
              return (
                <tr key={m.id} className={sel ? 'is-selected' : undefined}>
                  <td>
                    <input type="checkbox" checked={sel} onChange={() => toggleSelect(m.id)} aria-label={`Select ${m.name} for comparison`} style={{ width: 18, height: 18, accentColor: 'var(--ink)' }} />
                  </td>
                  <td>
                    <ModelName model={m} sub />
                  </td>
                  <td className="r num">
                    {yv === null ? <span className="muted">No data</span> : y.unit.startsWith('US$') ? money(yv) : y.unit.startsWith('min') ? `${num(yv, 1)} min` : num(yv)}
                    {ci && <span className="muted xs" style={{ display: 'block' }}>±{num((ci.upper - ci.lower) / 2)} · {num(ci.votes)} votes</span>}
                  </td>
                  <td className="r num">{xv === null ? <span className="muted">No data</span> : money(xv)}</td>
                  <td className="r num">
                    {money(m.pricing.input)} / {money(m.pricing.output)}
                    <span className="muted xs" style={{ display: 'block' }}>blended {money(blendedPrice(m))}</span>
                  </td>
                  <td className="small" style={{ minWidth: 180 }}>
                    {m.openWeights && <span className="tag tag-accent">Open weights</span>} {m.pricing.scheduled && <span className="tag tag-warn">Price changes {m.pricing.scheduled.from}</span>}{' '}
                    {m.pricing.offPeak && <span className="tag">Off-peak discount</span>} {m.pricing.longPrompt && <span className="tag">Long-prompt tier</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
