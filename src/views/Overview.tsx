import { dataset, models } from '../data';
import { Guide } from '../components/Guide';
import { Intro, useIntro } from '../components/Intro';
import { LiquidImage } from '../components/LiquidImage';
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
  const primary = getMeasure(task.measures[0]);

  const groups = tieGroups(arenaIntervals(models, primary.id));
  const top = groups[0]?.map((e) => models.find((m) => m.id === e.id)!) ?? [];
  const cheapestTop = [...top].sort((a, b) => blendedPrice(a) - blendedPrice(b))[0];
  const priciestTop = [...top].sort((a, b) => blendedPrice(b) - blendedPrice(a))[0];
  const aaTop = [...models].filter((m) => m.aa).sort((a, b) => b.aa!.index - a.aa!.index)[0];
  const totalVotes = models.reduce((s, m) => s + (m.arenaScores.text?.overall?.votes ?? 0), 0);
  const tiedAtTop = groups[0]?.length ?? 0;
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
            <span className="big">{num(totalVotes)}</span>
            {t('blind votes from people', 'votos a ciegas de personas')}
          </div>
          <p className="credit">
            {t('Photo', 'Foto')}:{' '}
            <a href="https://unsplash.com/photos/OL6-oFdPNZ4" target="_blank" rel="noreferrer">
              Maxim Berg / Unsplash
            </a>
          </p>
        </div>
      </section>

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

        <section className="section" aria-labelledby="how-title">
          <h2 id="how-title">{t('Three honest rules', 'Tres reglas honestas')}</h2>
          <div className="grid-3" style={{ marginTop: 'var(--s-4)' }}>
            {[
              { icon: 'scale' as const, title: t('Ties stay ties', 'Un empate es un empate'), body: t('If the margins of error overlap, there is no winner.', 'Si los márgenes de error se superponen, no hay ganador.') },
              { icon: 'info' as const, title: t('Sources never blend', 'Las fuentes no se mezclan'), body: t('Benchmarks and votes sit side by side, never averaged.', 'Pruebas y votos van lado a lado, nunca promediados.') },
              { icon: 'alert' as const, title: t('Gaps are shown', 'Los huecos se ven'), body: t('Missing data says “No data”. Nothing is guessed.', 'Si falta un dato dice “Sin datos”. Nada se inventa.') },
            ].map((r) => (
              <div className="panel" key={r.title}>
                <Icon name={r.icon} size={22} />
                <h3 style={{ marginTop: 12, fontSize: 'var(--t-lg)' }}>{r.title}</h3>
                <p className="muted small" style={{ marginTop: 6 }}>
                  {r.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="photo-band">
            <img src={img('robot-hand-white-sm.webp')} srcSet={`${img('robot-hand-white-sm.webp')} 800w, ${img('robot-hand-white.webp')} 1600w`} sizes="100vw" alt={t('A white robotic hand reaching toward a human hand.', 'Una mano robótica blanca que se acerca a una mano humana.')} loading="lazy" />
            <div className="float">
              <b>{t('A snapshot, not a live feed', 'Una foto del momento, no datos en vivo')}</b>
              {t(`Collected on ${shortDate(dataset.snapshot.accessed)}. Check the provider before you commit.`, `Relevado el ${shortDate(dataset.snapshot.accessed)}. Confirmá con el proveedor antes de decidir.`)}{' '}
              <a href={href('method')}>{t('How the data was collected', 'Cómo se relevaron los datos')}</a>
            </div>
            <p className="credit">
              {t('Photo', 'Foto')}:{' '}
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
