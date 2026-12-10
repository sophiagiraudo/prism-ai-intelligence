import { dataset, models } from '../data';
import { Tiers } from '../components/Tiers';
import { Icon, ModelName } from '../components/ui';
import { arenaIntervals, tieGroups } from '../lib/analysis';
import { blendedPrice } from '../lib/cost';
import { money, num, shortDate } from '../lib/format';
import { getMeasure, TASKS, taskById } from '../lib/measures';
import { href, useParamSetter, useRoute } from '../lib/router';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

export function Overview() {
  const { params } = useRoute();
  const set = useParamSetter('overview');
  const task = taskById(params.get('task'));
  const primary = getMeasure(task.measures[0]);

  const groups = tieGroups(arenaIntervals(models, primary.id));
  const top = groups[0]?.map((e) => models.find((m) => m.id === e.id)!) ?? [];
  const cheapestTop = [...top].sort((a, b) => blendedPrice(a) - blendedPrice(b))[0];
  const priciestTop = [...top].sort((a, b) => blendedPrice(b) - blendedPrice(a))[0];
  const aaTop = [...models].filter((m) => m.aa).sort((a, b) => b.aa!.index - a.aa!.index)[0];
  const totalVotes = models.reduce((s, m) => s + (m.arenaScores.text?.overall?.votes ?? 0), 0);
  const tiedAtTop = groups[0]?.length ?? 0;

  return (
    <>
      <section className="hero wrap" aria-labelledby="hero-title">
        <div>
          <p className="eyebrow">Independent AI model comparison · data from {shortDate(dataset.snapshot.accessed)}</p>
          <h1 id="hero-title">
            Pick an AI model <span className="serif">with the evidence</span> in view.
          </h1>
          <p className="lede">
            PRISM puts official prices next to two independent kinds of evidence — lab benchmarks and blind votes from people — so you can see which model fits your task and budget, and where the results are too close to call.
          </p>
          <div className="row hero-cta">
            <a className="btn btn-primary" href={href('explore')}>
              Explore the models <Icon name="arrow" />
            </a>
            <a className="btn" href={href('costs')}>
              Estimate a monthly bill
            </a>
          </div>
        </div>
        <div className="hero-art">
          <img src={img('iridescent-face.webp')} srcSet={`${img('iridescent-face-sm.webp')} 800w, ${img('iridescent-face.webp')} 1600w`} sizes="(max-width: 900px) 100vw, 46vw" alt="Portrait of a person lit by iridescent, prism-like light." />
          {aaTop?.aa && (
            <div className="float" style={{ top: '7%', left: '6%' }}>
              Highest benchmark score
              <span className="big">{aaTop.aa.index}</span>
              <b>{aaTop.name}</b>
              <span className="xs">Artificial Analysis index</span>
            </div>
          )}
          <div className="float" style={{ bottom: '12%', right: '6%' }}>
            {tiedAtTop > 1 ? (
              <>
                <b>{tiedAtTop} models tied at the top</b>
                for “{primary.label}” once the margin of error is counted.
              </>
            ) : (
              <>
                <b>{top[0]?.name} leads on its own</b>
                in “{primary.label}”, even counting the margin of error.
              </>
            )}
          </div>
          <div className="float" style={{ bottom: '33%', left: '6%' }}>
            <span className="big">{num(totalVotes)}</span>
            blind votes behind these {models.length} models’ overall ratings
          </div>
          <p className="credit">
            Photo:{' '}
            <a href="https://unsplash.com/photos/OL6-oFdPNZ4" target="_blank" rel="noreferrer">
              Maxim Berg / Unsplash
            </a>
          </p>
        </div>
      </section>

      <div className="wrap">
        <section className="section" aria-labelledby="task-title">
          <h2 id="task-title">What do you need it for?</h2>
          <p className="lede">Pick a task. PRISM shows the people’s-choice ratings that actually measure it, grouped so near-ties stay ties.</p>
          <div className="grid-3" role="group" aria-label="Task">
            {TASKS.map((t) => (
              <button key={t.id} type="button" className="task-card" aria-pressed={t.id === task.id} onClick={() => set({ task: t.id })}>
                <b>{t.label}</b>
                <span className="muted small" style={{ display: 'block' }}>
                  {t.blurb}
                </span>
              </button>
            ))}
          </div>

          <div className="grid-2" style={{ marginTop: 'var(--s-5)', alignItems: 'start' }}>
            <div className="panel">
              <div className="spread" style={{ marginBottom: 'var(--s-3)' }}>
                <div>
                  <h2>{primary.label}</h2>
                  <p className="muted small">{primary.description}</p>
                </div>
              </div>
              <Tiers models={models} measureId={primary.id} compact />
              <a className="btn btn-sm" style={{ marginTop: 'var(--s-4)' }} href={href('explore', { y: primary.id })}>
                See all categories in Explore <Icon name="arrow" size={14} />
              </a>
            </div>
            <div className="stack">
              <div className="panel">
                <p className="eyebrow">What this means</p>
                {top.length > 0 && cheapestTop && priciestTop && (
                  <ul className="prose" style={{ paddingLeft: '1.1em', margin: 0 }}>
                    <li>
                      {top.length > 1 ? (
                        <>
                          The top group has <b>{top.length}</b> models. Their 95% ranges overlap, so the data can’t say which one people prefer most.
                        </>
                      ) : (
                        <>
                          <b>{top[0].name}</b> is ahead of every other model here, even counting the margin of error. The next group is shown below it.
                        </>
                      )}
                    </li>
                    {top.length > 1 && (
                      <li>
                        Inside that group, list prices range from <span className="num">{money(blendedPrice(cheapestTop))}</span> ({cheapestTop.name}) to <span className="num">{money(blendedPrice(priciestTop))}</span> ({priciestTop.name}) per million tokens, blended.
                      </li>
                    )}
                    {task.measures.length > 1 && <li>Other categories that matter here: {task.measures.slice(1).map((id) => getMeasure(id).label).join(', ')}.</li>}
                  </ul>
                )}
              </div>
              <div className="panel">
                <p className="eyebrow">{top.length > 1 ? 'Cheapest in the top group' : 'Top-rated model'}</p>
                {cheapestTop ? (
                  <div className="spread">
                    <ModelName model={cheapestTop} sub />
                    <span className="num">{money(blendedPrice(cheapestTop))} / 1M</span>
                  </div>
                ) : (
                  <p className="muted">No rated models.</p>
                )}
                <div className="row" style={{ marginTop: 'var(--s-4)' }}>
                  <a className="btn btn-sm" href={href('compare', { m: (top.length > 1 ? top : [...top, ...(groups[1] ?? []).map((e) => models.find((m) => m.id === e.id)!)]).slice(0, 3).map((m) => m.id).join(',') })}>
                    {top.length > 1 ? 'Compare the top group' : 'Compare it with the next group'}
                  </a>
                  <a className="btn btn-sm btn-ghost" href={href('decide', { task: task.id })}>
                    Weigh price vs quality
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="how-title">
          <h2 id="how-title">How PRISM reads the evidence</h2>
          <p className="lede">Three rules, applied everywhere in the app.</p>
          <div className="grid-3">
            <div className="panel">
              <Icon name="scale" size={22} />
              <h3 style={{ marginTop: 12, fontSize: 'var(--t-lg)' }}>Ties stay ties</h3>
              <p className="muted small" style={{ marginTop: 6 }}>
                Vote-based ratings come with a margin of error. When two ranges overlap, PRISM groups the models instead of inventing a winner.
              </p>
            </div>
            <div className="panel">
              <Icon name="info" size={22} />
              <h3 style={{ marginTop: 12, fontSize: 'var(--t-lg)' }}>Sources never blend</h3>
              <p className="muted small" style={{ marginTop: 6 }}>
                Lab benchmarks and people’s votes measure different things on different scales. They sit side by side, never averaged into one fake score.
              </p>
            </div>
            <div className="panel">
              <Icon name="alert" size={22} />
              <h3 style={{ marginTop: 12, fontSize: 'var(--t-lg)' }}>Gaps are shown</h3>
              <p className="muted small" style={{ marginTop: 6 }}>
                If a source hasn’t tested a model, PRISM says “No data” and leaves it out of the math. Nothing is estimated to fill the hole.
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="photo-band">
            <img src={img('robot-hand-white-sm.webp')} srcSet={`${img('robot-hand-white-sm.webp')} 800w, ${img('robot-hand-white.webp')} 1600w`} sizes="100vw" alt="A white robotic hand reaching toward a human hand." loading="lazy" />
            <div className="float">
              <b>A snapshot, not a live feed</b>
              Prices and scores were collected on {shortDate(dataset.snapshot.accessed)} from public pages, with each value linked to its source. Check the provider before you commit to a budget.{' '}
              <a href={href('method')}>How the data was collected</a>
            </div>
            <p className="credit">
              Photo:{' '}
              <a href="https://unsplash.com/photos/jIBMSMs4_kA" target="_blank" rel="noreferrer">
                Franck V. / Unsplash
              </a>
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
