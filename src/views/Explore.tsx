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
import { Guide, NextStep } from '../components/Guide';
import { t } from '../lib/i18n';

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
      <PageHead eyebrow={t('Explore', 'Explorar')} title={t('Quality against price', 'Calidad contra precio')} lede={t('Each dot is a model. Higher is better, further left is cheaper.', 'Cada punto es un modelo. Más arriba es mejor, más a la izquierda es más barato.')} />
      <Guide page="explore" />

      <div className="panel panel-tight" role="group" aria-label={t('Chart settings and filters', 'Ajustes y filtros del gráfico')}>
        <div className="grid-3" style={{ gap: 'var(--s-4)' }}>
          <label className="field" data-step="1">
            <span>{t('Up: quality', 'Arriba: calidad')}</span>
            <select className="select" value={y.id} onChange={(e) => set({ y: e.target.value })}>
              <optgroup label={t('Lab benchmark (Artificial Analysis)', 'Prueba de laboratorio (Artificial Analysis)')}>
                {QUALITY_MEASURES.filter((m) => m.source === 'aa').map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t('People’s preference (LMArena)', 'Preferencia de la gente (LMArena)')}>
                {QUALITY_MEASURES.filter((m) => m.source === 'arena').map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="field">
            <span>{t('Across: cost', 'Horizontal: costo')}</span>
            <select className="select" value={x.id} onChange={(e) => set({ x: e.target.value === 'aa.cost' ? 'aa.cost' : null })}>
              {COST_MEASURES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('Max price (per 1M tokens)', 'Precio máximo (por 1M tokens)')}</span>
            <select className="select" value={maxBlended ?? ''} onChange={(e) => set({ max: e.target.value || null })}>
              <option value="">{t('Any price', 'Cualquier precio')}</option>
              {PRICE_STEPS.map((p) => (
                <option key={p} value={p}>
                  {t('Up to', 'Hasta')} {money(p)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="spread" style={{ marginTop: 'var(--s-4)', alignItems: 'center' }}>
          <div className="pills" role="group" aria-label={t('Providers', 'Empresas')} data-step="2">
            {PROVIDERS.map((p) => (
              <button key={p} type="button" className="pill" aria-pressed={providers.includes(p)} onClick={() => toggleProvider(p)}>
                <ProviderGlyph provider={p} /> {providerName(p)}
              </button>
            ))}
          </div>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={imageInput} onChange={(e) => set({ img: e.target.checked ? '1' : null })} /> {t('Accepts images', 'Acepta imágenes')}
            </label>
            <label className="check">
              <input type="checkbox" checked={openWeights} onChange={(e) => set({ ow: e.target.checked ? '1' : null })} /> {t('Open weights', 'Pesos abiertos')}
            </label>
            <label className="check">
              <input type="checkbox" checked={logX} onChange={(e) => set({ log: e.target.checked ? null : '0' })} /> {t('Log scale', 'Escala logarítmica')}
            </label>
            {filtersActive && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => set({ p: null, img: null, ow: null, max: null })}>
                {t('Clear filters', 'Limpiar filtros')}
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
              {y.description} {y.source === 'arena' && t('Vertical lines show the 95% range.', 'Las líneas verticales muestran el rango de 95%.')}
            </p>
          </div>
          <ProviderLegend providers={PROVIDERS} />
        </div>
        {visible.length === 0 ? (
          <div className="empty" role="status">
            {t('No models match these filters.', 'Ningún modelo cumple estos filtros.')}{' '}
            <button type="button" className="btn btn-sm" onClick={() => set({ p: null, img: null, ow: null, max: null })}>
              {t('Clear filters', 'Limpiar filtros')}
            </button>
          </div>
        ) : (
          <div data-step="3"><Scatter models={visible} x={x} y={y} logX={logX} selected={selected} onToggle={toggleSelect} /></div>
        )}
        {missingY.length > 0 && visible.length > 0 && (
          <p className="note" style={{ marginTop: 'var(--s-3)' }}>
            <Icon name="info" />
            <span>
              {t('Not plotted (no data)', 'Sin graficar (sin datos)')}: {missingY.map((m) => m.name).join(', ')}.
            </span>
          </p>
        )}
        {y.source !== 'arena' && x.id === 'aa.cost' && <p className="muted xs" style={{ marginTop: 8 }}>{t('Both axes come from the same Artificial Analysis run.', 'Los dos ejes vienen de la misma corrida de Artificial Analysis.')}</p>}
      </section>

      <div className="spread" style={{ marginTop: 'var(--s-5)', alignItems: 'center' }}>
        <p className="small">
          <b>{selected.length}</b> {t('of 3 selected', 'de 3 elegidos')}{selected.length > 0 && `: ${selected.map((id) => models.find((m) => m.id === id)!.name).join(', ')}`}
        </p>
        <div className="row">
          <button type="button" className="btn btn-sm" onClick={exportCsv}>
            <Icon name="download" size={14} /> {t('Download table (CSV)', 'Descargar tabla (CSV)')}
          </button>
          <a className="btn btn-sm btn-primary" href={href('compare', { m: selected.join(',') })} aria-disabled={selected.length < 2}>
            {t('Compare selected', 'Comparar elegidos')} <Icon name="arrow" size={14} />
          </a>
        </div>
      </div>

      <div className="table-wrap" style={{ marginTop: 'var(--s-3)' }}>
        <table>
          <caption className="sr-only">{t(`Same values as the chart, for ${visible.length} models`, `Los mismos valores del gráfico, para ${visible.length} modelos`)}</caption>
          <thead>
            <tr>
              <th scope="col">{t('Pick', 'Elegir')}</th>
              <th scope="col">{sortBtn('name', t('Model', 'Modelo'))}</th>
              <th scope="col" className="r">
                {sortBtn('y', y.label)}
              </th>
              <th scope="col" className="r">
                {sortBtn('x', x.label)}
              </th>
              <th scope="col" className="r">{t('Input / output per 1M', 'Entrada / salida por 1M')}</th>
              <th scope="col">{t('Notes', 'Notas')}</th>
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
                    <input type="checkbox" checked={sel} onChange={() => toggleSelect(m.id)} aria-label={t(`Select ${m.name} for comparison`, `Elegir ${m.name} para comparar`)} style={{ width: 18, height: 18, accentColor: 'var(--ink)' }} />
                  </td>
                  <td>
                    <ModelName model={m} sub />
                  </td>
                  <td className="r num">
                    {yv === null ? <span className="muted">{t('No data', 'Sin datos')}</span> : y.unit.startsWith('US$') ? money(yv) : y.unit.startsWith('min') ? `${num(yv, 1)} min` : num(yv)}
                    {ci && <span className="muted xs" style={{ display: 'block' }}>±{num((ci.upper - ci.lower) / 2)} · {num(ci.votes)} {t('votes', 'votos')}</span>}
                  </td>
                  <td className="r num">{xv === null ? <span className="muted">{t('No data', 'Sin datos')}</span> : money(xv)}</td>
                  <td className="r num">
                    {money(m.pricing.input)} / {money(m.pricing.output)}
                    <span className="muted xs" style={{ display: 'block' }}>{t('blended', 'combinado')} {money(blendedPrice(m))}</span>
                  </td>
                  <td className="small" style={{ minWidth: 180 }}>
                    {m.openWeights && <span className="tag tag-accent">{t('Open weights', 'Pesos abiertos')}</span>} {m.pricing.scheduled && <span className="tag tag-warn">{t('Price changes', 'Cambia de precio el')} {m.pricing.scheduled.from}</span>}{' '}
                    {m.pricing.offPeak && <span className="tag">{t('Off-peak discount', 'Descuento fuera de pico')}</span>} {m.pricing.longPrompt && <span className="tag">{t('Long-prompt tier', 'Tarifa para textos largos')}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <NextStep page="explore" />
    </div>
  );
}
