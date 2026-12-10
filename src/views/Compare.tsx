import type { ReactNode } from 'react';
import { models, modelById, providerName } from '../data';
import type { Model } from '../data/schema';
import { Icon, Missing, ModelName, PageHead, SourceLink } from '../components/ui';
import { arenaIntervals, intervalsOverlap, tieGroups } from '../lib/analysis';
import { blendedPrice } from '../lib/cost';
import { money, num, shortDate, tokens } from '../lib/format';
import { MEASURES, type Measure } from '../lib/measures';
import { useParamSetter, useRoute } from '../lib/router';

const ARENA_MEASURES = MEASURES.filter((m) => m.source === 'arena');

/** Plain-language strengths and limits, derived only from the dataset. */
function profile(m: Model) {
  const strengths: string[] = [];
  const limits: string[] = [];
  const topIn = ARENA_MEASURES.filter((ms) => tieGroups(arenaIntervals(models, ms.id))[0]?.some((e) => e.id === m.id)).map((ms) => ms.label);
  if (topIn.length) strengths.push(`In the top group for ${topIn.length} of ${ARENA_MEASURES.length} preference categories (${topIn.slice(0, 3).join(', ')}${topIn.length > 3 ? '…' : ''}).`);
  const byPrice = [...models].sort((a, b) => blendedPrice(a) - blendedPrice(b));
  const pos = byPrice.findIndex((x) => x.id === m.id);
  if (pos < 3) strengths.push(`One of the three lowest list prices of the ${models.length} models.`);
  if (pos >= models.length - 3) limits.push(`One of the three highest list prices of the ${models.length} models.`);
  const aaRank = [...models].filter((x) => x.aa).sort((a, b) => b.aa!.index - a.aa!.index).findIndex((x) => x.id === m.id);
  if (aaRank >= 0 && aaRank < 3) strengths.push(`Top-three benchmark index (${m.aa!.index}).`);
  if (m.openWeights) strengths.push('Open weights: can be run on your own hardware.');
  if (!m.aa) limits.push('Not tested by Artificial Analysis, so there’s no benchmark score.');
  const unrated = (['text', 'vision', 'webdev'] as const).filter((a) => !m.arenaScores[a]);
  if (unrated.length) limits.push(`No people’s-preference rating in: ${unrated.map((a) => ({ text: 'text chat', vision: 'image understanding', webdev: 'web apps' })[a]).join(', ')}.`);
  if (!m.spec.imageInput) limits.push('Doesn’t accept images.');
  if (m.spec.contextTokens === null) limits.push('Context window not confirmed.');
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
            {ms.arenaId === 'text' ? 'Text arena' : ms.arenaId === 'vision' ? 'Vision arena' : 'WebDev arena'}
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
                {clearLead && <span className="tag tag-ok">Clearly ahead</span>}
                {isBest && !clearLead && valid.length > 1 && <span className="tag">Tied at the top</span>}
                {tiedWithBest && <span className="tag">Tied at the top</span>}
              </div>
            </td>
          );
        })}
      </tr>
    );
  };

  return (
    <div className="wrap">
      <PageHead eyebrow="Compare" title="Two or three models, side by side" lede="Prices, limits, benchmark results and people’s ratings in one table. “Tied” means the margins of error overlap." />

      <div className="grid-3" role="group" aria-label="Models to compare">
        {Array.from({ length: slots }, (_, i) => (
          <label className="field" key={i}>
            <span>Model {i + 1}</span>
            <select className="select" value={ids[i] ?? ''} onChange={(e) => setSlot(i, e.target.value)}>
              <option value="">{ids[i] ? 'Remove this model' : 'Choose a model…'}</option>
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
          <p>Choose at least two models to see them side by side.</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 'var(--s-4)' }}>
            <button type="button" className="btn btn-sm" onClick={() => set({ m: 'claude-sonnet-5-5,gpt-6-2-sol,gemini-4-hydrogen' })}>
              Try three mid-priced models
            </button>
            <button type="button" className="btn btn-sm" onClick={() => set({ m: 'claude-haiku-5-5,gpt-6-luna,deepseek-v4-1-flash' })}>
              Try three budget models
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid-3" style={{ marginTop: 'var(--s-5)' }}>
            {picked.map((m) => {
              const p = profile(m);
              return (
                <article className="panel" key={m.id}>
                  <ModelName model={m} sub />
                  <p className="small" style={{ marginTop: 10 }}>{m.tagline}</p>
                  <h3 className="eyebrow" style={{ marginTop: 'var(--s-4)', marginBottom: 6 }}>Strengths in this data</h3>
                  {p.strengths.length ? (
                    <ul className="prose small" style={{ marginTop: 0 }}>
                      {p.strengths.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  ) : (
                    <p className="muted small">No standout result in this snapshot.</p>
                  )}
                  <h3 className="eyebrow" style={{ marginTop: 'var(--s-4)', marginBottom: 6 }}>Limits and gaps</h3>
                  {p.limits.length ? (
                    <ul className="prose small" style={{ marginTop: 0 }}>
                      {p.limits.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  ) : (
                    <p className="muted small">None flagged.</p>
                  )}
                  {m.caveats?.map((c) => (
                    <p className="note note-warn" key={c} style={{ marginTop: 'var(--s-3)' }}>
                      <Icon name="alert" />
                      <span>{c}</span>
                    </p>
                  ))}
                </article>
              );
            })}
          </div>

          <section className="section" aria-labelledby="t-price">
            <h2 id="t-price">Price and limits</h2>
            <p className="lede">US dollars per million tokens, from each provider’s official price page.</p>
            <div className="table-wrap">
              <table className="fixed">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    {picked.map((m) => <th scope="col" key={m.id}>{m.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <tr><th scope="row">Input</th>{picked.map((m) => <Cell key={m.id}>{money(m.pricing.input)}</Cell>)}</tr>
                  <tr><th scope="row">Output</th>{picked.map((m) => <Cell key={m.id}>{money(m.pricing.output)}</Cell>)}</tr>
                  <tr><th scope="row">Cached input</th>{picked.map((m) => <Cell key={m.id}>{m.pricing.cachedInput === null ? <Missing /> : money(m.pricing.cachedInput)}</Cell>)}</tr>
                  <tr><th scope="row">Blended (3:1)</th>{picked.map((m) => <Cell key={m.id}>{money(blendedPrice(m))}</Cell>)}</tr>
                  <tr>
                    <th scope="row">Pricing notes</th>
                    {picked.map((m) => (
                      <td key={m.id} className="small">
                        {[m.pricing.note, m.pricing.longPrompt?.note, m.pricing.scheduled && `From ${shortDate(m.pricing.scheduled.from)}: ${money(m.pricing.scheduled.input)} input / ${money(m.pricing.scheduled.output)} output.`].filter(Boolean).join(' ') || '—'}
                      </td>
                    ))}
                  </tr>
                  <tr><th scope="row">Context window</th>{picked.map((m) => <Cell key={m.id}>{m.spec.contextTokens === null ? <Missing /> : tokens(m.spec.contextTokens)}</Cell>)}</tr>
                  <tr><th scope="row">Max output</th>{picked.map((m) => <Cell key={m.id}>{m.spec.maxOutputTokens === null ? <Missing /> : tokens(m.spec.maxOutputTokens)}</Cell>)}</tr>
                  <tr><th scope="row">Accepts images</th>{picked.map((m) => <td key={m.id}>{m.spec.imageInput ? 'Yes' : 'No'}</td>)}</tr>
                  <tr><th scope="row">Open weights</th>{picked.map((m) => <td key={m.id}>{m.openWeights ? 'Yes' : 'No'}</td>)}</tr>
                  <tr><th scope="row">Knowledge cutoff</th>{picked.map((m) => <td key={m.id}>{m.spec.knowledgeCutoff ? shortDate(m.spec.knowledgeCutoff) : <Missing />}</td>)}</tr>
                  <tr>
                    <th scope="row">Sources</th>
                    {picked.map((m) => (
                      <td key={m.id} className="small">
                        <SourceLink id={m.pricing.source}>Prices</SourceLink> · <SourceLink id={m.spec.source}>Specs</SourceLink>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="section" aria-labelledby="t-aa">
            <h2 id="t-aa">Benchmark results</h2>
            <p className="lede">
              Artificial Analysis runs the same nine tests on every model. <SourceLink id="aa-index">Source</SourceLink>
            </p>
            <div className="table-wrap">
              <table className="fixed">
                <thead>
                  <tr>
                    <th scope="col">Measure</th>
                    {picked.map((m) => <th scope="col" key={m.id}>{m.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <tr><th scope="row">Intelligence Index</th>{picked.map((m) => <Cell key={m.id}>{m.aa ? m.aa.index : <Missing why="Not on the Artificial Analysis leaderboard" />}</Cell>)}</tr>
                  <tr><th scope="row">Cost per index task</th>{picked.map((m) => <Cell key={m.id}>{m.aa ? money(m.aa.costPerTask) : <Missing />}</Cell>)}</tr>
                  <tr><th scope="row">Minutes per task</th>{picked.map((m) => <Cell key={m.id}>{m.aa ? num(m.aa.minutesPerTask, 1) : <Missing />}</Cell>)}</tr>
                  <tr><th scope="row">Setting tested</th>{picked.map((m) => <td key={m.id} className="small">{m.aa?.variant ?? '—'}</td>)}</tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="section" aria-labelledby="t-arena">
            <h2 id="t-arena">People’s preference</h2>
            <p className="lede">
              LMArena ratings from blind votes, with ± the 95% margin. Ratings from different arenas use different scales, so compare across a row, not down a column. <SourceLink id="arena">Source</SourceLink>
            </p>
            <div className="table-wrap">
              <table className="fixed">
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    {picked.map((m) => <th scope="col" key={m.id}>{m.name}</th>)}
                  </tr>
                </thead>
                <tbody>{ARENA_MEASURES.map(arenaRow)}</tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
