import type { CSSProperties } from 'react';
import { dataset, models } from '../data';
import { Guide } from '../components/Guide';
import { Intro, useIntro } from '../components/Intro';
import { LiquidImage } from '../components/LiquidImage';
import { CountUp, useReveal } from '../components/motion';
import { Tiers } from '../components/Tiers';
import { Icon, ModelName } from '../components/ui';
import { arenaIntervals, tieGroups } from '../lib/analysis';
import { blendedPrice } from '../lib/cost';
import { money, num, shortDate } from '../lib/format';
import { t } from '../lib/i18n';
import { getMeasure, TASKS, taskById } from '../lib/measures';
import { href, useParamSetter, useRoute } from '../lib/router';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const toTasks = (e: { preventDefault: () => void }) => {
  e.preventDefault();
  document.getElementById('task-title')?.scrollIntoView({ behavior: 'smooth' });
};

export function Overview() {
  const { params } = useRoute();
  const intro = useIntro();
  const set = useParamSetter('overview');
  const task = taskById(params.get('task'));
  useReveal([task.id]);
  const primary = getMeasure(task.measures[0]);

  const groups = tieGroups(arenaIntervals(models, primary.id));
  const top = groups[0]?.map((e) => models.find((m) => m.id === e.id)!) ?? [];
  const cheapestTop = [...top].sort((a, b) => blendedPrice(a) - blendedPrice(b))[0];
  const priciestTop = [...top].sort((a, b) => blendedPrice(b) - blendedPrice(a))[0];
  const aaTop = [...models].filter((m) => m.aa).sort((a, b) => b.aa!.index - a.aa!.index)[0];
  const totalVotes = models.reduce((s, m) => s + (m.arenaScores.text?.overall?.votes ?? 0), 0);
  const tiedAtTop = groups[0]?.length ?? 0;
  const labs = new Set(models.map((m) => m.provider)).size;
  const cheapest = [...models].sort((a, b) => blendedPrice(a) - blendedPrice(b))[0];
  const categories = Object.keys(dataset.arena.arenas.text?.categories ?? {}).length;
  const ticker = [...models].sort((a, b) => (b.arenaScores.text?.overall?.rating ?? 0) - (a.arenaScores.text?.overall?.rating ?? 0));
  const compareIds = (top.length > 1 ? top : [...top, ...(groups[1] ?? []).map((e) => models.find((m) => m.id === e.id)!)])
    .slice(0, 3)
    .map((m) => m.id)
    .join(',');

  const journey = [
    { n: 1, title: t('Pick a task', 'Elegí una tarea'), body: t('See who wins for what you need.', 'Mirá quién gana en lo que necesitás.'), to: '#task-title' },
    { n: 2, title: t('Compare models', 'Compará modelos'), body: t('Price, limits and scores side by side.', 'Precio, límites y notas lado a lado.'), to: href('explore') },
    { n: 3, title: t('Estimate the cost', 'Calculá el costo'), body: t('Your monthly bill on every model.', 'Tu factura mensual en cada modelo.'), to: href('costs') },
  ];

  return (
    <>
      {intro.overlay && <Intro />}
      <section className={`hero wrap${intro.playing ? ' entering' : ''}`} aria-labelledby="hero-title">
        <div>
          <p className="eyebrow">
            {t('Independent AI model comparison', 'Comparador independiente de IA')}
          </p>
          <h1 id="hero-title">
            {t('Pick an AI model', 'Elegí un modelo de IA')} <span className="serif">{t('with the evidence', 'con la evidencia')}</span> {t('in view.', 'a la vista.')}
          </h1>
          <p className="lede">
            {t('Prices, lab benchmarks and blind votes from people, side by side. See what fits your task and budget.', 'Precios, pruebas de laboratorio y votos a ciegas de personas, lado a lado. Mirá qué te conviene según tu tarea y presupuesto.')}
          </p>
          <div className="row hero-cta">
            <a className="btn btn-primary" href="#task-title" onClick={toTasks}>
              {t('Start here', 'Empezá acá')} <Icon name="arrow" />
            </a>
            <a className="btn" href={href('costs')}>
              {t('Estimate a monthly bill', 'Calcular un costo mensual')}
            </a>
          </div>
          <ol className="journey" aria-label={t('What you can do', 'Qué podés hacer')}>
            {journey.map((j) => (
              <li key={j.n}>
                <a href={j.to} onClick={j.n === 1 ? toTasks : undefined}>
                  <span className="step-n">{j.n}</span>
                  <span>
                    <b>{j.title}</b>
                    <span className="muted xs">{j.body}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <div className="hero-art">
          <LiquidImage
            src={img('iridescent-face.webp')}
            srcSet={`${img('iridescent-face-sm.webp')} 800w, ${img('iridescent-face.webp')} 1600w`}
            sizes="(max-width: 900px) 100vw, 46vw"
            alt={t('Portrait of a person lit by iridescent, prism-like light.', 'Retrato de una persona iluminada con luz iridiscente, como de prisma.')}
          />
          {aaTop?.aa && (
            <div className="float f1" style={{ top: '7%', left: '6%' }}>
              {t('Highest benchmark score', 'Mejor puntaje en pruebas')}
              <span className="big">{aaTop.aa.index}</span>
              <b>{aaTop.name}</b>
            </div>
          )}
          <div className="float f2" style={{ bottom: '12%', right: '6%' }}>
            <b>{tiedAtTop > 1 ? t(`${tiedAtTop} models tied at the top`, `${tiedAtTop} modelos empatados arriba`) : t(`${top[0]?.name} leads on its own`, `${top[0]?.name} lidera solo`)}</b>
            {t('in', 'en')} “{primary.label}”
          </div>
          <div className="float f3" style={{ bottom: '33%', left: '6%' }}>
            <CountUp className="big" value={totalVotes} format={num} />
            {t('blind votes from people', 'votos a ciegas de personas')}
          </div>
        </div>
      </section>

      {ticker.length > 0 && (
        <div className="ticker" aria-label={t('Models in this comparison', 'Modelos en esta comparación')}>
          {[0, 1].map((copy) => (
            <ul key={copy} className="ticker-track" aria-hidden={copy === 1 || undefined}>
              {ticker.map((m) => (
                <li key={m.id}>
                  <b>{m.name}</b>
                  <span className="num">{money(blendedPrice(m))} / 1M</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      )}

      <div className="wrap">
        <section className="section" aria-labelledby="task-title">
          <h2 id="task-title">{t('What do you need it for?', '¿Para qué lo necesitás?')}</h2>
          <p className="lede">{t('Pick a task to see which models people prefer for it.', 'Elegí una tarea y mirá qué modelos prefiere la gente.')}</p>
          <Guide page="overview" />
          <div className="grid-3" role="group" aria-label={t('Task', 'Tarea')} data-step="1">
            {TASKS.map((tk) => (
              <button key={tk.id} type="button" className="task-card" aria-pressed={tk.id === task.id} onClick={() => set({ task: tk.id })}>
                <b>{tk.label}</b>
                <span className="muted small" style={{ display: 'block' }}>
                  {tk.blurb}
                </span>
              </button>
            ))}
          </div>

          <div className="grid-2" style={{ marginTop: 'var(--s-5)', alignItems: 'start' }}>
            <div className="panel" data-step="2">
              <div style={{ marginBottom: 'var(--s-3)' }}>
                <h2>{primary.label}</h2>
                <p className="muted small">{t('Each bar is the 95% range of the rating. Overlapping bars mean a tie.', 'Cada barra es el rango de 95% de la nota. Si se superponen, es empate.')}</p>
              </div>
              <Tiers models={models} measureId={primary.id} compact />
              <a className="btn btn-sm" style={{ marginTop: 'var(--s-4)' }} href={href('explore', { y: primary.id })}>
                {t('See all categories', 'Ver todas las categorías')} <Icon name="arrow" size={14} />
              </a>
            </div>
            <div className="stack">
              {top.length > 0 && cheapestTop && priciestTop && (
                <div className="panel">
                  <p className="eyebrow">{t('In short', 'En pocas palabras')}</p>
                  <ul className="prose" style={{ paddingLeft: '1.1em', margin: 0 }}>
                    <li>
                      {top.length > 1
                        ? t(`${top.length} models share the top spot: the data can’t split them.`, `${top.length} modelos comparten el primer puesto: los datos no alcanzan para separarlos.`)
                        : t(`${top[0].name} is clearly ahead here.`, `${top[0].name} está claramente adelante acá.`)}
                    </li>
                    {top.length > 1 && (
                      <li>
                        {t('Their prices go from', 'Sus precios van de')} <span className="num">{money(blendedPrice(cheapestTop))}</span> {t('to', 'a')} <span className="num">{money(blendedPrice(priciestTop))}</span> {t('per million tokens.', 'por millón de tokens.')}
                      </li>
                    )}
                  </ul>
                </div>
              )}
              <div className="panel" data-step="3">
                <p className="eyebrow">{top.length > 1 ? t('Cheapest in the top group', 'El más barato del grupo líder') : t('Top-rated model', 'El mejor valorado')}</p>
                {cheapestTop ? (
                  <div className="spread">
                    <ModelName model={cheapestTop} sub />
                    <span className="num">{money(blendedPrice(cheapestTop))} / 1M</span>
                  </div>
                ) : (
                  <p className="muted">{t('No rated models.', 'No hay modelos con nota.')}</p>
                )}
                <div className="row" style={{ marginTop: 'var(--s-4)' }}>
                  <a className="btn btn-sm btn-primary" href={href('compare', { m: compareIds })}>
                    {top.length > 1 ? t('Compare the top group', 'Comparar el grupo líder') : t('Compare with the next ones', 'Comparar con los siguientes')}
                  </a>
                  <a className="btn btn-sm btn-ghost" href={href('decide', { task: task.id })}>
                    {t('Weigh price vs quality', 'Equilibrar precio y calidad')}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section numbers" aria-labelledby="numbers-title">
          <div className="hero-art art-tall" data-reveal>
            <LiquidImage
              src={img('iridescent-back.webp')}
              srcSet={`${img('iridescent-back-sm.webp')} 800w, ${img('iridescent-back.webp')} 1600w`}
              sizes="(max-width: 900px) 100vw, 40vw"
              alt={t('The back of a glass-like head shining in pink, lilac and blue.', 'La nuca de una cabeza de vidrio que brilla en rosa, lila y celeste.')}
            />
            {cheapest && (
              <div className="float f1" style={{ top: '7%', right: '6%' }}>
                {t('Cheapest model', 'El modelo más barato')}
                <span className="big">{money(blendedPrice(cheapest))}</span>
                <b>{cheapest.name}</b>
              </div>
            )}
            <div className="float f2" style={{ bottom: '9%', left: '6%' }}>
              <b>{t('Two sources, never mixed', 'Dos fuentes, nunca mezcladas')}</b>
              {t('Lab tests and people’s votes', 'Pruebas de laboratorio y votos de la gente')}
            </div>
          </div>
          <div>
            <p className="eyebrow" data-reveal>{t('By the numbers', 'En números')}</p>
            <h2 id="numbers-title" data-reveal>
              {t('Everything you need,', 'Todo lo que necesitás,')} <span className="serif">{t('in one place', 'en un solo lugar')}</span>
            </h2>
            <div className="stat-grid">
              {[
                { v: models.length, k: t('models compared', 'modelos comparados') },
                { v: labs, k: t('AI labs', 'laboratorios de IA') },
                { v: categories, k: t('task categories', 'categorías de tareas') },
                { v: totalVotes, k: t('blind votes from people', 'votos a ciegas de personas') },
              ].map((x, i) => (
                <div className="stat-tile" key={x.k} data-reveal style={{ '--d': `${i * 90}ms` } as CSSProperties}>
                  <CountUp className="v" value={x.v} format={num} />
                  <span className="k">{x.k}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section rules" aria-labelledby="how-title">
          <div className="rules-photo" data-reveal>
            <img src={img('robot-lotus-sm.webp')} srcSet={`${img('robot-lotus-sm.webp')} 800w, ${img('robot-lotus.webp')} 1600w`} sizes="(max-width: 900px) 100vw, 50vw" alt={t('A white robot sitting cross-legged, calm, in front of a round mirror.', 'Un robot blanco sentado con las piernas cruzadas, tranquilo, frente a un espejo redondo.')} loading="lazy" />
            <div className="float">
              <b>{t('No hype, just data', 'Sin humo, solo datos')}</b>
              {t('We show what is measured, and say what is not.', 'Mostramos lo que está medido y avisamos lo que no.')}
            </div>
          </div>
          <div>
            <h2 id="how-title" data-reveal>{t('Three honest rules', 'Tres reglas honestas')}</h2>
            <div className="stack" style={{ marginTop: 'var(--s-4)' }}>
              {[
                { icon: 'scale' as const, title: t('Ties stay ties', 'Un empate es un empate'), body: t('If the margins of error overlap, there is no winner.', 'Si los márgenes de error se superponen, no hay ganador.') },
                { icon: 'info' as const, title: t('Sources never blend', 'Las fuentes no se mezclan'), body: t('Benchmarks and votes sit side by side, never averaged.', 'Pruebas y votos van lado a lado, nunca promediados.') },
                { icon: 'alert' as const, title: t('Gaps are shown', 'Los huecos se ven'), body: t('Missing data says “No data”. Nothing is guessed.', 'Si falta un dato dice “Sin datos”. Nada se inventa.') },
              ].map((rr, i) => (
                <div className="panel rule" key={rr.title} data-reveal style={{ '--d': `${i * 110}ms` } as CSSProperties}>
                  <Icon name={rr.icon} size={22} />
                  <div>
                    <h3 style={{ fontSize: 'var(--t-lg)' }}>{rr.title}</h3>
                    <p className="muted small" style={{ marginTop: 4 }}>
                      {rr.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="photo-band" data-reveal>
            <img src={img('touch-child-sm.webp')} srcSet={`${img('touch-child-sm.webp')} 800w, ${img('touch-child.webp')} 1600w`} sizes="100vw" alt={t('A child touches the fingertip of a white robot hand.', 'Una nena toca con el dedo la mano de un robot blanco.')} loading="lazy" />
            <div className="float">
              <b>{t('A snapshot, not a live feed', 'Una foto del momento, no datos en vivo')}</b>
              {t(`Collected on ${shortDate(dataset.snapshot.accessed)}. Check the provider before you commit.`, `Relevado el ${shortDate(dataset.snapshot.accessed)}. Confirmá con el proveedor antes de decidir.`)}{' '}
              <a href={href('method')}>{t('How the data was collected', 'Cómo se relevaron los datos')}</a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
