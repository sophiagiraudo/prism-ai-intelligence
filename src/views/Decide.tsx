import { models, providerName } from '../data';
import { Icon, ModelName, PageHead } from '../components/ui';
import { CRITERIA, DEFAULT_WEIGHTS, scoreModels, type CriterionId, type Weights } from '../lib/analysis';
import { num } from '../lib/format';
import { TASKS, taskById } from '../lib/measures';
import { href, useParamSetter, useRoute } from '../lib/router';

// Neutral ink steps for stacked contributions (part-to-whole within one bar, not identity).
const PART_COLOR: Record<CriterionId, string> = {
  quality: '#0d1b2e',
  preference: '#33547a',
  price: '#5f86ad',
  speed: '#8fb0cf',
  context: '#b7cde2',
  images: '#d6e3ef',
};

function readWeights(raw: string | null): Weights {
  const parts = raw?.split(',').map(Number);
  if (!parts || parts.length !== CRITERIA.length || parts.some((n) => !Number.isFinite(n) || n < 0 || n > 5)) return DEFAULT_WEIGHTS;
  return Object.fromEntries(CRITERIA.map((c, i) => [c.id, Math.round(parts[i])])) as Weights;
}

export function Decide() {
  const { params } = useRoute();
  const set = useParamSetter('decide');
  const task = taskById(params.get('task'));
  const weights = readWeights(params.get('w'));
  const total = CRITERIA.reduce((s, c) => s + weights[c.id], 0);
  const scored = total ? scoreModels(models, weights, task.id) : [];

  const setWeight = (id: CriterionId, v: number) => {
    const next = { ...weights, [id]: v };
    const isDefault = CRITERIA.every((c) => next[c.id] === DEFAULT_WEIGHTS[c.id]);
    set({ w: isDefault ? null : CRITERIA.map((c) => next[c.id]).join(',') });
  };

  return (
    <div className="wrap">
      <PageHead
        eyebrow="Decision lab"
        title="Rank the models by what matters to you"
        lede="Move the sliders to say how much each thing matters. This is a personal shortlist tool, not a benchmark: it rescales each measure from worst (0) to best (1) among these models and averages them with your weights."
      />

      <div className="grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', alignItems: 'start' }}>
        <div className="panel stack" role="group" aria-label="Weights">
          <label className="field">
            <span>Your task (sets which people’s-preference category is used)</span>
            <select className="select" value={task.id} onChange={(e) => set({ task: e.target.value })}>
              {TASKS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          {CRITERIA.map((c) => (
            <div key={c.id} className="field">
              <div className="spread" style={{ alignItems: 'center' }}>
                <label htmlFor={`w-${c.id}`} style={{ fontWeight: 600, fontSize: 'var(--t-sm)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: PART_COLOR[c.id], border: '1px solid var(--line-strong)' }} aria-hidden="true" />
                  {c.label}
                </label>
                <span className="num small" aria-hidden="true">
                  {weights[c.id] === 0 ? 'off' : `×${weights[c.id]}`}
                </span>
              </div>
              <input id={`w-${c.id}`} type="range" min={0} max={5} step={1} value={weights[c.id]} onChange={(e) => setWeight(c.id, Number(e.target.value))} aria-valuetext={weights[c.id] === 0 ? 'off' : `weight ${weights[c.id]} of 5`} />
              <span className="muted xs">{c.help}</span>
            </div>
          ))}
          <div className="row">
            <button type="button" className="btn btn-sm" onClick={() => set({ w: null })}>
              Reset weights
            </button>
          </div>
        </div>

        <div>
          {total === 0 ? (
            <div className="panel empty" role="status">
              All weights are off. Turn at least one slider up to rank the models.
            </div>
          ) : (
            <ol className="panel" style={{ listStyle: 'none', margin: 0, padding: 'var(--s-4) var(--s-5)' }} aria-label="Ranked shortlist">
              {scored.map((s, i) => {
                const low = s.coverage < 0.7;
                return (
                  <li key={s.model.id} style={{ padding: '12px 0', borderBottom: i < scored.length - 1 ? '1px solid var(--line)' : 0 }}>
                    <div className="spread" style={{ alignItems: 'center' }}>
                      <span className="row" style={{ gap: 10 }}>
                        <span className="num muted" style={{ width: 20 }}>{i + 1}</span>
                        <ModelName model={s.model} />
                        <span className="sr-only">{providerName(s.model.provider)}</span>
                      </span>
                      <span className="num">{num(s.score)}<span className="muted xs"> / 100</span></span>
                    </div>
                    <div className="stacked" style={{ marginTop: 8, marginLeft: 30 }} aria-hidden="true">
                      {s.parts
                        .filter((p) => p.normalized !== null && p.weight > 0)
                        .map((p) => {
                          const covered = s.parts.filter((q) => q.normalized !== null && q.weight > 0).reduce((a, q) => a + q.weight, 0);
                          const w = ((p.normalized! * p.weight) / covered) * 100;
                          return w > 0 ? <span key={p.criterion} style={{ width: `${w}%`, background: PART_COLOR[p.criterion] }} title={`${CRITERIA.find((c) => c.id === p.criterion)!.label}: ${num(w, 1)} points`} /> : null;
                        })}
                    </div>
                    {low && (
                      <p className="xs" style={{ marginTop: 6, marginLeft: 30, color: 'var(--warn)', display: 'flex', gap: 6, alignItems: 'center' }}>
                        <Icon name="alert" size={13} /> Based on {Math.round(s.coverage * 100)}% of your weights. Missing:{' '}
                        {s.parts.filter((p) => p.weight > 0 && p.normalized === null).map((p) => CRITERIA.find((c) => c.id === p.criterion)!.label.toLowerCase()).join(', ')}.
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
          <details className="panel" style={{ marginTop: 'var(--s-4)' }}>
            <summary>How the score is calculated</summary>
            <div className="prose small" style={{ marginTop: 'var(--s-3)' }}>
              <p>
                <code>score = Σ(weight × rescaled value) ÷ Σ(weights of measures the model has) × 100</code>
              </p>
              <ul>
                <li>Each measure is rescaled from 0 (worst of the {models.length} models) to 1 (best). Price and context window are rescaled on a log scale, because they span more than 50×.</li>
                <li>A missing value is skipped, never guessed. The warning shows how much of your weighting a model’s score rests on.</li>
                <li>Scores only mean something relative to these {models.length} models and these weights. Adding or removing a model changes them.</li>
                <li>
                  Benchmarks and people’s votes are combined here because you asked for it with the sliders. Elsewhere PRISM keeps them apart. <a href={href('method')}>Read the method</a>.
                </li>
              </ul>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
