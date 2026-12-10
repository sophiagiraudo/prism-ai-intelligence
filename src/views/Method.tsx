import { dataset, models } from '../data';
import { Icon, PageHead } from '../components/ui';
import { shortDate } from '../lib/format';
import { t, tx } from '../lib/i18n';
import { MEASURES, SOURCE_LABEL } from '../lib/measures';

export function Method() {
  const a = dataset.arena;
  const published = [...new Set(Object.values(a.arenas).flatMap((x) => Object.values(x.categories).map((c) => c.publishDate)))].map(shortDate).join(t(' and ', ' y '));
  return (
    <div className="wrap">
      <PageHead
        eyebrow={t('Methodology', 'Metodología')}
        title={t('Where the numbers come from', 'De dónde salen los números')}
        lede={t('Every value comes from a public page or dataset. Here is what each source measures, and what it can’t tell you.', 'Cada valor sale de una página o dataset público. Acá está qué mide cada fuente y qué no puede decirte.')}
      />

      <p className="note note-warn" style={{ maxWidth: 820 }}>
        <Icon name="alert" />
        <span>
          <b>{t(`A snapshot from ${shortDate(dataset.snapshot.accessed)}.`, `Datos al ${shortDate(dataset.snapshot.accessed)}.`)}</b>{' '}
          {t('Prices and rankings change every few weeks: confirm with the provider before deciding. Independent project, not affiliated with any lab or source.', 'Precios y rankings cambian cada pocas semanas: confirmá con el proveedor antes de decidir. Proyecto independiente, sin relación con ningún laboratorio ni fuente.')}
        </span>
      </p>

      <section className="section grid-2" style={{ alignItems: 'start' }}>
        <div className="panel prose">
          <h2>{t('Lab benchmarks', 'Pruebas de laboratorio')}</h2>
          <p className="small muted">Artificial Analysis Intelligence Index v5.0.2</p>
          <p>{t('The same nine tests on every model, averaged into a 0–100 index: knowledge work, coding, science and reasoning. Mostly English, text only.', 'Las mismas nueve pruebas en cada modelo, promediadas en un índice de 0 a 100: trabajo de conocimiento, programación, ciencia y razonamiento. Casi todo en inglés y solo texto.')}</p>
          <p>{t('It also records what each run cost, which catches models that spend many extra tokens “thinking”.', 'También registra cuánto costó cada corrida, lo que deja ver a los modelos que gastan muchos tokens extra “pensando”.')}</p>
          <p className="small">
            {t('Copied by hand from the public leaderboard. Attribution:', 'Copiado a mano del ranking público. Atribución:')}{' '}
            <a href="https://artificialanalysis.ai/" target="_blank" rel="noreferrer">
              artificialanalysis.ai
            </a>
            .
          </p>
        </div>
        <div className="panel prose">
          <h2>{t('People’s preference', 'Preferencia de la gente')}</h2>
          <p className="small muted">LMArena leaderboard dataset · {a.license}</p>
          <p>{t('People read two anonymous answers and vote for the better one. Votes become a rating with a 95% range, adjusted so longer answers don’t win just for looking nicer.', 'La gente lee dos respuestas anónimas y vota la mejor. Los votos se vuelven una nota con un rango de 95%, ajustada para que las respuestas largas no ganen solo por verse mejor.')}</p>
          <p>{t('If a model’s range overlaps the leader’s, PRISM calls it a tie.', 'Si el rango de un modelo se superpone con el del líder, PRISM lo marca como empate.')}</p>
          <p className="small">
            {t('Text, vision and WebDev are separate arenas with separate scales, never compared with each other.', 'Texto, imágenes y WebDev son arenas separadas con escalas distintas: nunca se comparan entre sí.')} {t('Imported', 'Importado el')} {shortDate(a.importedAt)} {t('by', 'con')} <code>scripts/import-arena.mjs</code>; {t('published', 'publicado')} {published}.
          </p>
        </div>
      </section>

      <section className="section">
        <h2>{t('How ties are found', 'Cómo se detectan los empates')}</h2>
        <div className="panel prose small">
          <p>{t('Models are sorted by rating. Each one joins the leader’s group if its upper bound reaches the leader’s lower bound; the first that doesn’t starts the next group.', 'Los modelos se ordenan por nota. Cada uno entra al grupo del líder si su límite superior alcanza el límite inferior del líder; el primero que no llega arma el grupo siguiente.')}</p>
          <p>{t('A conservative reading for choosing, not a formal statistical test.', 'Es una lectura prudente para elegir, no una prueba estadística formal.')}</p>
        </div>
      </section>

      <section className="section">
        <h2>{t('Every measure', 'Todas las medidas')}</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t('Measure', 'Medida')}</th>
                <th scope="col">{t('Source', 'Fuente')}</th>
                <th scope="col">{t('Better', 'Mejor')}</th>
                <th scope="col">{t('What it means', 'Qué significa')}</th>
                <th scope="col" className="r">{t('Models with data', 'Modelos con datos')}</th>
              </tr>
            </thead>
            <tbody>
              {MEASURES.map((m) => (
                <tr key={m.id}>
                  <th scope="row">{m.label}</th>
                  <td>{SOURCE_LABEL[m.source]}</td>
                  <td>{m.better === 'higher' ? t('Higher', 'Más alto') : t('Lower', 'Más bajo')}</td>
                  <td className="small" style={{ minWidth: 260 }}>{m.description}</td>
                  <td className="r num">
                    {models.filter((x) => m.get(x) !== null).length} / {models.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>{t('Sources', 'Fuentes')}</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t('Source', 'Fuente')}</th>
                <th scope="col">{t('Kind', 'Tipo')}</th>
                <th scope="col">{t('Accessed', 'Consultado')}</th>
                <th scope="col">{t('Terms and notes', 'Términos y notas')}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(dataset.sources).map(([id, s]) => (
                <tr key={id}>
                  <td>
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.name}
                    </a>
                    {s.methodology && (
                      <a className="xs" style={{ display: 'block' }} href={s.methodology} target="_blank" rel="noreferrer">
                        {t('Methodology', 'Metodología')}
                      </a>
                    )}
                  </td>
                  <td className="small">{s.kind.replace(/-/g, ' ')}</td>
                  <td className="num small">{s.accessed}</td>
                  <td className="small muted">{s.terms ? tx(s.terms) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section grid-2" style={{ alignItems: 'start' }}>
        <div className="panel prose small">
          <h2>{t('Known limitations', 'Limitaciones conocidas')}</h2>
          <ul>
            <li>{t('Eleven models from four providers, so the snapshot can be checked by hand.', 'Once modelos de cuatro empresas, para poder verificar todo a mano.')}</li>
            <li>{t('Models are tested at a specific effort setting (shown next to each result).', 'Cada modelo se prueba con un nivel de esfuerzo específico (se muestra junto al resultado).')}</li>
            <li>{t('DeepSeek’s ratings come from an earlier version than its API serves now.', 'Las notas de DeepSeek son de una versión anterior a la que sirve hoy su API.')}</li>
            <li>{t('Gemini 3.8 Flash has no benchmark score or confirmed context window.', 'Gemini 3.8 Flash no tiene puntaje en pruebas ni ventana de contexto confirmada.')}</li>
            <li>{t('Arena voters are self-selected and mostly write in English.', 'Quienes votan en Arena se eligen solos y escriben mayormente en inglés.')}</li>
            <li>{t('The blended price assumes 3 input tokens per output token.', 'El precio combinado supone 3 tokens de entrada por cada uno de salida.')}</li>
          </ul>
        </div>
        <div className="panel prose small">
          <h2>{t('Updating the data', 'Cómo actualizar los datos')}</h2>
          <ul>
            <li>
              {t('Edit prices and specs in', 'Editá precios y fichas en')} <code>data/sources.json</code>.
            </li>
            <li>
              {t('Run', 'Corré')} <code>npm run data:arena</code> {t('then', 'y después')} <code>npm run data:build</code>.
            </li>
            <li>{t('The build validates every record and stops on errors.', 'El build valida cada registro y se detiene si hay errores.')}</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
