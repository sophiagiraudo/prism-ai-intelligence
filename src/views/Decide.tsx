import { models, providerName } from '../data';
import { Icon, ModelName, PageHead } from '../components/ui';
import { CRITERIA, DEFAULT_WEIGHTS, scoreModels, type CriterionId, type Weights } from '../lib/analysis';
import { num } from '../lib/format';
import { TASKS, taskById } from '../lib/measures';
import { href, useParamSetter, useRoute } from '../lib/router';
import { Guide, NextStep } from '../components/Guide';
import { t } from '../lib/i18n';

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
        eyebrow={t('Decision lab', 'Decidir')}
        title={t('Rank models by what matters to you', 'Ordená los modelos según lo que te importa')}
        lede={t('Move the sliders. The list reorders itself. It’s a personal shortlist, not a benchmark.', 'Mové los controles y la lista se reordena. Es un ranking personal, no una prueba oficial.')}
      />
      <Guide page="decide" />

      <div className="grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', alignItems: 'start' }}>
        <div className="panel stack" role="group" aria-label={t('Weights', 'Pesos')}>
          <label className="field" data-step="1">
            <span>{t('Your task', 'Tu tarea')}</span>
            <select className="select" value={task.id} onChange={(e) => set({ task: e.target.value })}>
              {TASKS.map((tk) => (
                <option key={tk.id} value={tk.id}>
                  {tk.label}
                </option>
              ))}
            </select>
          </label>
          {CRITERIA.map((c, ci) => (
            <div key={c.id} className="field">
              <div className="spread" style={{ alignItems: 'center' }}>
                <label htmlFor={`w-${c.id}`} data-step={ci === 0 ? '2' : undefined} style={{ fontWeight: 600, fontSize: 'var(--t-sm)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: PART_COLOR[c.id], border: '1px solid var(--line-strong)' }} aria-hidden="true" />
                  {c.label}
                </label>
                <span className="num small" aria-hidden="true">
                  {weights[c.id] === 0 ? t('off', 'no') : `×${weights[c.id]}`}
                </span>
              </div>
              <input id={`w-${c.id}`} type="range" min={0} max={5} step={1} value={weights[c.id]} onChange={(e) => setWeight(c.id, Number(e.target.value))} aria-valuetext={weights[c.id] === 0 ? t('off', 'apagado') : t(`weight ${weights[c.id]} of 5`, `peso ${weights[c.id]} de 5`)} />
              <span className="muted xs">{c.help}</span>
            </div>
          ))}
          <div className="row">
            <button type="button" className="btn btn-sm" onClick={() => set({ w: null })}>
              {t('Reset weights', 'Restablecer')}
            </button>
          </div>
        </div>

        <div>
          {total === 0 ? (
            <div className="panel empty" role="status">
              {t('All sliders are off. Turn one up to rank the models.', 'Todos los controles están apagados. Subí alguno para ordenar los modelos.')}
            </div>
          ) : (
            <ol className="panel" style={{ listStyle: 'none', margin: 0, padding: 'var(--s-4) var(--s-5)' }} aria-label={t('Ranked shortlist', 'Ranking')} data-step="3">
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
                          return w > 0 ? <span key={p.criterion} style={{ width: `${w}%`, background: PART_COLOR[p.criterion] }} title={`${CRITERIA.find((c) => c.id === p.criterion)!.label}: ${num(w, 1)} ${t('points', 'puntos')}`} /> : null;
                        })}
                    </div>
                    {low && (
                      <p className="xs" style={{ marginTop: 6, marginLeft: 30, color: 'var(--warn)', display: 'flex', gap: 6, alignItems: 'center' }}>
                        <Icon name="alert" size={13} /> {t(`Based on ${Math.round(s.coverage * 100)}% of your weights. Missing:`, `Basado en el ${Math.round(s.coverage * 100)}% de tus pesos. Falta:`)}{' '}
                        {s.parts.filter((p) => p.weight > 0 && p.normalized === null).map((p) => CRITERIA.find((c) => c.id === p.criterion)!.label.toLowerCase()).join(', ')}.
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
          <details className="panel" style={{ marginTop: 'var(--s-4)' }}>
            <summary>{t('How the score is calculated', 'Cómo se calcula el puntaje')}</summary>
            <div className="prose small" style={{ marginTop: 'var(--s-3)' }}>
              <p>
                <code>{t('score = Σ(weight × rescaled value) ÷ Σ(weights of measures the model has) × 100', 'puntaje = Σ(peso × valor reescalado) ÷ Σ(pesos de las medidas que tiene el modelo) × 100')}</code>
              </p>
              <ul>
                <li>{t(`Each measure goes from 0 (worst of the ${models.length}) to 1 (best). Price and context use a log scale.`, `Cada medida va de 0 (el peor de los ${models.length}) a 1 (el mejor). Precio y contexto usan escala logarítmica.`)}</li>
                <li>{t('Missing values are skipped, never guessed.', 'Los datos que faltan se saltean, nunca se inventan.')}</li>
                <li>{t('Scores only mean something next to these models and weights.', 'Los puntajes solo tienen sentido con estos modelos y estos pesos.')}</li>
                <li>
                  {t('Only here are benchmarks and votes combined, because you asked with the sliders.', 'Solo acá se combinan pruebas y votos, porque lo pediste con los controles.')} <a href={href('method')}>{t('Read the method', 'Ver la metodología')}</a>.
                </li>
              </ul>
            </div>
          </details>
        </div>
      </div>
      <NextStep page="decide" />
    </div>
  );
}
