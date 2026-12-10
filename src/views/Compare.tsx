import type { ReactNode } from 'react';
import { models, modelById, providerName } from '../data';
import type { Model } from '../data/schema';
import { Icon, Missing, ModelName, PageHead, SourceLink } from '../components/ui';
import { arenaIntervals, intervalsOverlap, tieGroups } from '../lib/analysis';
import { blendedPrice } from '../lib/cost';
import { money, num, shortDate, tokens } from '../lib/format';
import { MEASURES, type Measure } from '../lib/measures';
import { useParamSetter, useRoute } from '../lib/router';
import { Guide, NextStep } from '../components/Guide';
import { t, tx } from '../lib/i18n';

const ARENA_MEASURES = MEASURES.filter((m) => m.source === 'arena');

/** Plain-language strengths and limits, derived only from the dataset. */
function profile(m: Model) {
  const strengths: string[] = [];
  const limits: string[] = [];
  const topIn = ARENA_MEASURES.filter((ms) => tieGroups(arenaIntervals(models, ms.id))[0]?.some((e) => e.id === m.id)).map((ms) => ms.label);
  if (topIn.length) strengths.push(t(`Top group in ${topIn.length} of ${ARENA_MEASURES.length} categories (${topIn.slice(0, 3).join(', ')}${topIn.length > 3 ? '…' : ''}).`, `Grupo líder en ${topIn.length} de ${ARENA_MEASURES.length} categorías (${topIn.slice(0, 3).join(', ')}${topIn.length > 3 ? '…' : ''}).`));
  const byPrice = [...models].sort((a, b) => blendedPrice(a) - blendedPrice(b));
  const pos = byPrice.findIndex((x) => x.id === m.id);
  if (pos < 3) strengths.push(t(`One of the 3 cheapest of ${models.length} models.`, `Uno de los 3 más baratos de ${models.length} modelos.`));
  if (pos >= models.length - 3) limits.push(t(`One of the 3 most expensive of ${models.length} models.`, `Uno de los 3 más caros de ${models.length} modelos.`));
  const aaRank = [...models].filter((x) => x.aa).sort((a, b) => b.aa!.index - a.aa!.index).findIndex((x) => x.id === m.id);
  if (aaRank >= 0 && aaRank < 3) strengths.push(t(`Top-3 benchmark score (${m.aa!.index}).`, `Top 3 en pruebas (${m.aa!.index}).`));
  if (m.openWeights) strengths.push(t('Open weights: runs on your own hardware.', 'Pesos abiertos: se puede correr en tu propio equipo.'));
  if (!m.aa) limits.push(t('No benchmark score (not tested by Artificial Analysis).', 'Sin puntaje en pruebas (Artificial Analysis no lo evaluó).'));
  const unrated = (['text', 'vision', 'webdev'] as const).filter((a) => !m.arenaScores[a]);
  if (unrated.length) limits.push(`${t('No people’s rating in', 'Sin nota de la gente en')}: ${unrated.map((a) => ({ text: t('text chat', 'chat de texto'), vision: t('images', 'imágenes'), webdev: t('web apps', 'apps web') })[a]).join(', ')}.`);
  if (!m.spec.imageInput) limits.push(t('Doesn’t accept images.', 'No acepta imágenes.'));
  if (m.spec.contextTokens === null) limits.push(t('Context window not confirmed.', 'Ventana de contexto sin confirmar.'));
  return { strengths, limits };
}

function Cell({ children }: { children: ReactNode }) {
  return <td className="num">{children}</td>;
}

export function Compare() {
  const { params } = useRoute();
  const set = useParamSetter('compare');
  const ids = (params.get('m')?.split(',') ?? []).filter((id) => modelById.has(id)).slice(0, 3);
  const picked = ids.map((id) => modelById.get(id)!);

  const setSlot = (i: number, id: string) => {
    const next = [...ids];
    if (id) next[i] = id;
    else next.splice(i, 1);
    set({ m: [...new Set(next)].join(',') || null });
  };

  const slots = Math.min(3, Math.max(2, ids.length + 1));

  const arenaRow = (ms: Measure) => {
    const scores = picked.map((m) => ms.arena!(m));
    const valid = scores.flatMap((s, i) => (s ? [{ i, id: picked[i].id, rating: s.rating, lower: s.lower, upper: s.upper }] : []));
    const best = [...valid].sort((a, b) => b.rating - a.rating)[0];
    return (
      <tr key={ms.id}>
        <th scope="row">
          {ms.label}
          <span className="muted xs" style={{ display: 'block', fontWeight: 400 }}>
            {ms.arenaId === 'text' ? t('Text arena', 'Arena de texto') : ms.arenaId === 'vision' ? t('Vision arena', 'Arena de imágenes') : t('WebDev arena', 'Arena WebDev')}
          </span>
        </th>
        {scores.map((s, i) => {
          if (!s) return <td key={i}><Missing /></td>;
          const me = valid.find((v) => v.i === i)!;
          const isBest = best && best.i === i;
          const tiedWithBest = best && !isBest && intervalsOverlap(me, best);
          const clearLead = isBest && valid.length > 1 && valid.every((v) => v.i === i || !intervalsOverlap(v, me));
          return (
            <td key={i} className="num">
              {num(s.rating)} <span className="muted xs">±{num((s.upper - s.lower) / 2)}</span>
              <div style={{ marginTop: 4 }}>
                {clearLead && <span className="tag tag-ok">{t('Clearly ahead', 'Claramente adelante')}</span>}
                {isBest && !clearLead && valid.length > 1 && <span className="tag">{t('Tied at the top', 'Empate arriba')}</span>}
                {tiedWithBest && <span className="tag">{t('Tied at the top', 'Empate arriba')}</span>}
              </div>
            </td>
          );
        })}
      </tr>
    );
  };

  return (
    <div className="wrap">
      <PageHead eyebrow={t('Compare', 'Comparar')} title={t('Models side by side', 'Modelos lado a lado')} lede={t('Prices, limits and scores in one place. “Tied” means the margins of error overlap.', 'Precios, límites y notas en un solo lugar. “Empate” quiere decir que los márgenes de error se superponen.')} />
      <Guide page="compare" />

      <div className="grid-3" role="group" aria-label={t('Models to compare', 'Modelos a comparar')} data-step="1">
        {Array.from({ length: slots }, (_, i) => (
          <label className="field" key={i}>
            <span>{t('Model', 'Modelo')} {i + 1}</span>
            <select className="select" value={ids[i] ?? ''} onChange={(e) => setSlot(i, e.target.value)}>
              <option value="">{ids[i] ? t('Remove this model', 'Quitar este modelo') : t('Choose a model…', 'Elegí un modelo…')}</option>
              {models.map((m) => (
                <option key={m.id} value={m.id} disabled={ids.includes(m.id) && ids[i] !== m.id}>
                  {m.name} — {providerName(m.provider)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {picked.length < 2 ? (
        <div className="panel empty" style={{ marginTop: 'var(--s-5)' }} role="status">
          <p>{t('Choose at least two models, or try an example:', 'Elegí al menos dos modelos, o probá con un ejemplo:')}</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 'var(--s-4)' }}>
            <button type="button" className="btn btn-sm" onClick={() => set({ m: 'claude-sonnet-5-5,gpt-6-2-sol,gemini-4-hydrogen' })}>
              {t('Three mid-priced models', 'Tres de precio medio')}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => set({ m: 'claude-haiku-5-5,gpt-6-luna,deepseek-v4-1-flash' })}>
              {t('Three budget models', 'Tres económicos')}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid-3" style={{ marginTop: 'var(--s-5)' }} data-step="2">
            {picked.map((m) => {
              const p = profile(m);
              return (
                <article className="panel" key={m.id}>
                  <ModelName model={m} sub />
                  <p className="small" style={{ marginTop: 10 }}>{tx(m.tagline)}</p>
                  <h3 className="eyebrow" style={{ marginTop: 'var(--s-4)', marginBottom: 6 }}>{t('Strengths', 'Fortalezas')}</h3>
                  {p.strengths.length ? (
                    <ul className="prose small" style={{ marginTop: 0 }}>
                      {p.strengths.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  ) : (
                    <p className="muted small">{t('Nothing stands out in this data.', 'Nada se destaca en estos datos.')}</p>
                  )}
                  <h3 className="eyebrow" style={{ marginTop: 'var(--s-4)', marginBottom: 6 }}>{t('Limits and gaps', 'Límites y huecos')}</h3>
                  {p.limits.length ? (
                    <ul className="prose small" style={{ marginTop: 0 }}>
                      {p.limits.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  ) : (
                    <p className="muted small">{t('None flagged.', 'Ninguno marcado.')}</p>
                  )}
                  {m.caveats?.map((c) => (
                    <p className="note note-warn" key={c} style={{ marginTop: 'var(--s-3)' }}>
                      <Icon name="alert" />
                      <span>{tx(c)}</span>
                    </p>
                  ))}
                </article>
              );
            })}
          </div>

          <section className="section" aria-labelledby="t-price" data-step="3">
            <h2 id="t-price">{t('Price and limits', 'Precio y límites')}</h2>
            <p className="lede">{t('US dollars per million tokens, official prices.', 'Dólares por millón de tokens, precios oficiales.')}</p>
            <div className="table-wrap">
              <table className="fixed">
                <thead>
                  <tr>
                    <th scope="col">{t('Item', 'Dato')}</th>
                    {picked.map((m) => <th scope="col" key={m.id}>{m.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <tr><th scope="row">{t('Input', 'Entrada')}</th>{picked.map((m) => <Cell key={m.id}>{money(m.pricing.input)}</Cell>)}</tr>
                  <tr><th scope="row">{t('Output', 'Salida')}</th>{picked.map((m) => <Cell key={m.id}>{money(m.pricing.output)}</Cell>)}</tr>
                  <tr><th scope="row">{t('Cached input', 'Entrada en caché')}</th>{picked.map((m) => <Cell key={m.id}>{m.pricing.cachedInput === null ? <Missing /> : money(m.pricing.cachedInput)}</Cell>)}</tr>
                  <tr><th scope="row">{t('Blended (3:1)', 'Combinado (3:1)')}</th>{picked.map((m) => <Cell key={m.id}>{money(blendedPrice(m))}</Cell>)}</tr>
                  <tr>
                    <th scope="row">{t('Pricing notes', 'Notas de precio')}</th>
                    {picked.map((m) => (
                      <td key={m.id} className="small">
                        {[m.pricing.note && tx(m.pricing.note), m.pricing.longPrompt?.note && tx(m.pricing.longPrompt.note), m.pricing.scheduled && t(`From ${shortDate(m.pricing.scheduled.from)}: ${money(m.pricing.scheduled.input)} input / ${money(m.pricing.scheduled.output)} output.`, `Desde el ${shortDate(m.pricing.scheduled.from)}: ${money(m.pricing.scheduled.input)} entrada / ${money(m.pricing.scheduled.output)} salida.`)].filter(Boolean).join(' ') || '—'}
                      </td>
                    ))}
                  </tr>
                  <tr><th scope="row">{t('Context window', 'Ventana de contexto')}</th>{picked.map((m) => <Cell key={m.id}>{m.spec.contextTokens === null ? <Missing /> : tokens(m.spec.contextTokens)}</Cell>)}</tr>
                  <tr><th scope="row">{t('Max output', 'Salida máxima')}</th>{picked.map((m) => <Cell key={m.id}>{m.spec.maxOutputTokens === null ? <Missing /> : tokens(m.spec.maxOutputTokens)}</Cell>)}</tr>
                  <tr><th scope="row">{t('Accepts images', 'Acepta imágenes')}</th>{picked.map((m) => <td key={m.id}>{m.spec.imageInput ? t('Yes', 'Sí') : 'No'}</td>)}</tr>
                  <tr><th scope="row">{t('Open weights', 'Pesos abiertos')}</th>{picked.map((m) => <td key={m.id}>{m.openWeights ? t('Yes', 'Sí') : 'No'}</td>)}</tr>
                  <tr><th scope="row">{t('Knowledge cutoff', 'Conocimiento hasta')}</th>{picked.map((m) => <td key={m.id}>{m.spec.knowledgeCutoff ? shortDate(m.spec.knowledgeCutoff) : <Missing />}</td>)}</tr>
                  <tr>
                    <th scope="row">{t('Sources', 'Fuentes')}</th>
                    {picked.map((m) => (
                      <td key={m.id} className="small">
                        <SourceLink id={m.pricing.source}>{t('Prices', 'Precios')}</SourceLink> · <SourceLink id={m.spec.source}>{t('Specs', 'Ficha')}</SourceLink>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="section" aria-labelledby="t-aa">
            <h2 id="t-aa">{t('Benchmark results', 'Resultados en pruebas')}</h2>
            <p className="lede">
              {t('The same nine tests on every model.', 'Las mismas nueve pruebas para cada modelo.')} <SourceLink id="aa-index">{t('Source', 'Fuente')}</SourceLink>
            </p>
            <div className="table-wrap">
              <table className="fixed">
                <thead>
                  <tr>
                    <th scope="col">{t('Measure', 'Medida')}</th>
                    {picked.map((m) => <th scope="col" key={m.id}>{m.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <tr><th scope="row">{t('Intelligence Index', 'Índice de inteligencia')}</th>{picked.map((m) => <Cell key={m.id}>{m.aa ? m.aa.index : <Missing why={t('Not on the Artificial Analysis leaderboard', 'No está en el ranking de Artificial Analysis')} />}</Cell>)}</tr>
                  <tr><th scope="row">{t('Cost per task', 'Costo por tarea')}</th>{picked.map((m) => <Cell key={m.id}>{m.aa ? money(m.aa.costPerTask) : <Missing />}</Cell>)}</tr>
                  <tr><th scope="row">{t('Minutes per task', 'Minutos por tarea')}</th>{picked.map((m) => <Cell key={m.id}>{m.aa ? num(m.aa.minutesPerTask, 1) : <Missing />}</Cell>)}</tr>
                  <tr><th scope="row">{t('Setting tested', 'Configuración probada')}</th>{picked.map((m) => <td key={m.id} className="small">{m.aa ? tx(m.aa.variant) : '—'}</td>)}</tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="section" aria-labelledby="t-arena">
            <h2 id="t-arena">{t('People’s preference', 'Preferencia de la gente')}</h2>
            <p className="lede">
              {t('Blind-vote ratings, ± the 95% margin. Compare across a row, not down a column.', 'Notas de votos a ciegas, ± el margen de 95%. Compará a lo largo de una fila, no de una columna.')} <SourceLink id="arena">{t('Source', 'Fuente')}</SourceLink>
            </p>
            <div className="table-wrap">
              <table className="fixed">
                <thead>
                  <tr>
                    <th scope="col">{t('Category', 'Categoría')}</th>
                    {picked.map((m) => <th scope="col" key={m.id}>{m.name}</th>)}
                  </tr>
                </thead>
                <tbody>{ARENA_MEASURES.map(arenaRow)}</tbody>
              </table>
            </div>
          </section>
          <NextStep page="compare" />
        </>
      )}
    </div>
  );
}
