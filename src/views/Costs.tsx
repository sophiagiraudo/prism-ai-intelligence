import { dataset, models, PROVIDER_COLOR } from '../data';
import { Icon, ModelName, PageHead } from '../components/ui';
import { downloadText, toCsv } from '../lib/analysis';
import { estimate, EXCLUSIONS, PRESETS, type Workload } from '../lib/cost';
import { money, num, shortDate } from '../lib/format';
import { useParamSetter, useRoute } from '../lib/router';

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
      <PageHead eyebrow="Cost calculator" title="What would a month of use cost?" lede="Describe a typical request and how many you expect per month. PRISM multiplies it out at each model’s official list price." />

      <div className="panel">
        <div className="row" role="group" aria-label="Example workloads" style={{ marginBottom: 'var(--s-4)' }}>
          <span className="small muted">Start from an example:</span>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="pill" aria-pressed={preset?.id === p.id} onClick={() => set({ in: String(p.workload.inputTokens), out: String(p.workload.outputTokens), req: String(p.workload.requestsPerMonth) })}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid-3">
          {numberField('in', 'Tokens sent per request', w.inputTokens, 'Your prompt, instructions and any documents. 1,000 tokens ≈ 750 English words.')}
          {numberField('out', 'Tokens written per request', w.outputTokens, 'The answer, including any thinking the model bills as output.')}
          {numberField('req', 'Requests per month', w.requestsPerMonth, `About ${num(w.requestsPerMonth / 30)} a day.`)}
        </div>
        <div className="row" style={{ marginTop: 'var(--s-4)' }}>
          <label className="check">
            <input type="checkbox" checked={w.offPeak} onChange={(e) => set({ offpeak: e.target.checked ? '1' : null })} />
            DeepSeek at off-peak hours (half price)
          </label>
          <label className="check">
            <input type="checkbox" checked={w.date === SCHEDULE_DATE} onChange={(e) => set({ from: e.target.checked ? 'next' : null })} />
            Use prices from {shortDate(SCHEDULE_DATE)} (Gemini 3.8 Flash goes up)
          </label>
        </div>
      </div>

      <div className="spread" style={{ marginTop: 'var(--s-5)', alignItems: 'center' }}>
        <h2 style={{ fontSize: 'var(--t-xl)' }}>Estimated monthly bill</h2>
        <button type="button" className="btn btn-sm" onClick={exportCsv}>
          <Icon name="download" size={14} /> Download estimate (CSV)
        </button>
      </div>
      <div className="table-wrap" style={{ marginTop: 'var(--s-3)' }}>
        <table>
          <caption className="sr-only">Monthly cost by model, cheapest first</caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col" style={{ width: '34%' }}>
                <span className="sr-only">Bar</span>
              </th>
              <th scope="col" className="r">Per month</th>
              <th scope="col" className="r">Per request</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.model.id}>
                <td>
                  <ModelName model={r.model} />
                  <span className="muted xs num" style={{ display: 'block', marginLeft: 20 }}>
                    {money(r.inputRate)} in · {money(r.outputRate)} out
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
                      <Icon name="alert" size={12} /> Over the limit
                    </span>
                  )}
                  {r.fit === 'unknown' && <span className="tag" style={{ marginBottom: 4 }}>Limits unconfirmed</span>}
                  <span className="muted" style={{ display: 'block' }}>{r.notes.filter((n) => !n.startsWith('This request') && !n.startsWith('Context or')).join(' ')}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid-2" style={{ marginTop: 'var(--s-5)', alignItems: 'start' }}>
        <div className="panel">
          <h2>Not included in these numbers</h2>
          <ul className="prose small">
            {EXCLUSIONS.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <h2>How it’s calculated</h2>
          <p className="small" style={{ marginTop: 8 }}>
            <code>(tokens sent × input price + tokens written × output price) ÷ 1,000,000 × requests</code>
          </p>
          <p className="muted small" style={{ marginTop: 10 }}>
            Prices are list prices in US dollars from each provider’s page, collected on {shortDate(dataset.snapshot.accessed)}. Tiered prices (long prompts, off-peak hours, announced changes) are applied when your inputs trigger them. Real bills also depend on how many tokens your text turns into, which differs between models.
          </p>
        </div>
      </div>
    </div>
  );
}
