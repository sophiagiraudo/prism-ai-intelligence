import { dataset, models, PROVIDER_COLOR } from '../data';
import { Guide } from '../components/Guide';
import { Icon, ModelName, PageHead } from '../components/ui';
import { downloadText, toCsv } from '../lib/analysis';
import { estimate, exclusions, PRESETS, type Workload } from '../lib/cost';
import { money, num, shortDate } from '../lib/format';
import { useParamSetter, useRoute } from '../lib/router';
import { t } from '../lib/i18n';

const clampInt = (v: string | null, def: number, max: number) => {
  const n = Math.round(Number(v));
  return v !== null && Number.isFinite(n) && n >= 0 ? Math.min(n, max) : def;
};

const SCHEDULE_DATE = '2027-01-01';

export function Costs() {
  const { params } = useRoute();
  const set = useParamSetter('costs');
  const w: Workload = {
    inputTokens: clampInt(params.get('in'), PRESETS[0].workload.inputTokens, 10_000_000),
    outputTokens: clampInt(params.get('out'), PRESETS[0].workload.outputTokens, 1_000_000),
    requestsPerMonth: clampInt(params.get('req'), PRESETS[0].workload.requestsPerMonth, 1_000_000_000),
    offPeak: params.get('offpeak') === '1',
    date: params.get('from') === 'next' ? SCHEDULE_DATE : dataset.snapshot.accessed,
  };

  const results = models.map((m) => estimate(m, w)).sort((a, b) => a.monthly - b.monthly);
  const max = Math.max(...results.map((r) => r.monthly), 0.0001);
  const preset = PRESETS.find((p) => p.workload.inputTokens === w.inputTokens && p.workload.outputTokens === w.outputTokens && p.workload.requestsPerMonth === w.requestsPerMonth);

  const numberField = (key: 'in' | 'out' | 'req', label: string, value: number, hint: string) => (
    <label className="field">
      <span>{label}</span>
      <input className="input num" type="number" inputMode="numeric" min={0} step={key === 'req' ? 100 : 100} value={value} onChange={(e) => set({ [key]: e.target.value === '' ? '0' : e.target.value })} />
      <span className="muted xs">{hint}</span>
    </label>
  );

  const exportCsv = () => {
    const header = ['model', 'input $/1M used', 'output $/1M used', 'cost per request', 'cost per month', 'fits limits', 'notes'];
    downloadText('prism-cost-estimate.csv', toCsv([header, ...results.map((r) => [r.model.name, r.inputRate, r.outputRate, r.perRequest.toFixed(6), r.monthly.toFixed(2), r.fit, r.notes.join(' ')])]));
  };

  return (
    <div className="wrap">
      <PageHead eyebrow={t('Cost calculator', 'Costos')} title={t('What would a month cost?', '¿Cuánto costaría un mes?')} lede={t('Describe a typical request and how many per month. PRISM does the math for every model.', 'Describí un pedido típico y cuántos hacés por mes. PRISM hace la cuenta para cada modelo.')} />
      <Guide page="costs" />

      <div className="panel">
        <div className="row" role="group" aria-label={t('Example workloads', 'Ejemplos de uso')} style={{ marginBottom: 'var(--s-4)' }} data-step="1">
          <span className="small muted">{t('Start from an example:', 'Empezá con un ejemplo:')}</span>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="pill" aria-pressed={preset?.id === p.id} onClick={() => set({ in: String(p.workload.inputTokens), out: String(p.workload.outputTokens), req: String(p.workload.requestsPerMonth) })}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid-3" data-step="2">
          {numberField('in', t('Tokens sent per request', 'Tokens enviados por pedido'), w.inputTokens, t('Your prompt and documents. 1,000 tokens ≈ 750 words.', 'Tu pedido y documentos. 1.000 tokens ≈ 750 palabras.'))}
          {numberField('out', t('Tokens written per request', 'Tokens escritos por pedido'), w.outputTokens, t('The answer, including thinking.', 'La respuesta, incluido el razonamiento.'))}
          {numberField('req', t('Requests per month', 'Pedidos por mes'), w.requestsPerMonth, t(`About ${num(w.requestsPerMonth / 30)} a day.`, `Unos ${num(w.requestsPerMonth / 30)} por día.`))}
        </div>
        <div className="row" style={{ marginTop: 'var(--s-4)' }}>
          <label className="check">
            <input type="checkbox" checked={w.offPeak} onChange={(e) => set({ offpeak: e.target.checked ? '1' : null })} />
            {t('DeepSeek at off-peak hours (half price)', 'DeepSeek fuera de hora pico (mitad de precio)')}
          </label>
          <label className="check">
            <input type="checkbox" checked={w.date === SCHEDULE_DATE} onChange={(e) => set({ from: e.target.checked ? 'next' : null })} />
            {t(`Use prices from ${shortDate(SCHEDULE_DATE)} (Gemini 3.8 Flash goes up)`, `Usar precios desde el ${shortDate(SCHEDULE_DATE)} (sube Gemini 3.8 Flash)`)}
          </label>
        </div>
      </div>

      <div className="spread" style={{ marginTop: 'var(--s-5)', alignItems: 'center' }}>
        <h2 style={{ fontSize: 'var(--t-xl)' }} data-step="3">{t('Estimated monthly bill', 'Costo mensual estimado')}</h2>
        <button type="button" className="btn btn-sm" onClick={exportCsv}>
          <Icon name="download" size={14} /> {t('Download estimate (CSV)', 'Descargar estimación (CSV)')}
        </button>
      </div>
      <div className="table-wrap" style={{ marginTop: 'var(--s-3)' }}>
        <table>
          <caption className="sr-only">{t('Monthly cost by model, cheapest first', 'Costo mensual por modelo, del más barato al más caro')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('Model', 'Modelo')}</th>
              <th scope="col" style={{ width: '34%' }}>
                <span className="sr-only">{t('Bar', 'Barra')}</span>
              </th>
              <th scope="col" className="r">{t('Per month', 'Por mes')}</th>
              <th scope="col" className="r">{t('Per request', 'Por pedido')}</th>
              <th scope="col">{t('Notes', 'Notas')}</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.model.id}>
                <td>
                  <ModelName model={r.model} />
                  <span className="muted xs num" style={{ display: 'block', marginLeft: 20 }}>
                    {money(r.inputRate)} {t('in', 'entrada')} · {money(r.outputRate)} {t('out', 'salida')}
                  </span>
                </td>
                <td style={{ verticalAlign: 'middle' }}>
                  <div className="hbar-track" aria-hidden="true">
                    <div className="hbar" style={{ width: `${(r.monthly / max) * 100}%`, background: PROVIDER_COLOR[r.model.provider] }} />
                  </div>
                </td>
                <td className="r num" style={{ fontWeight: 600 }}>{money(r.monthly, { compact: true })}</td>
                <td className="r num">{money(r.perRequest)}</td>
                <td className="small" style={{ minWidth: 200 }}>
                  {r.fit === 'too-long' && (
                    <span className="tag tag-warn" style={{ marginBottom: 4 }}>
                      <Icon name="alert" size={12} /> {t('Over the limit', 'Supera el límite')}
                    </span>
                  )}
                  {r.fit === 'unknown' && <span className="tag" style={{ marginBottom: 4 }}>{t('Limits unconfirmed', 'Límites sin confirmar')}</span>}
                  <span className="muted" style={{ display: 'block' }}>{(r.fit === 'fits' ? r.notes : r.notes.slice(0, -1)).join(' ')}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid-2" style={{ marginTop: 'var(--s-5)', alignItems: 'start' }}>
        <div className="panel">
          <h2>{t('Not included', 'No incluye')}</h2>
          <ul className="prose small">
            {exclusions().map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <h2>{t('How it’s calculated', 'Cómo se calcula')}</h2>
          <p className="small" style={{ marginTop: 8 }}>
            <code>{t('(tokens sent × input price + tokens written × output price) ÷ 1,000,000 × requests', '(tokens enviados × precio entrada + tokens escritos × precio salida) ÷ 1.000.000 × pedidos')}</code>
          </p>
          <p className="muted small" style={{ marginTop: 10 }}>
            {t(`Official US-dollar list prices from ${shortDate(dataset.snapshot.accessed)}. Special tiers apply when your inputs trigger them.`, `Precios oficiales en dólares al ${shortDate(dataset.snapshot.accessed)}. Las tarifas especiales se aplican cuando tus datos las activan.`)}
          </p>
        </div>
      </div>
    </div>
  );
}
