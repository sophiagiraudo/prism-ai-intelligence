import { dataset, models } from '../data';
import { Icon, PageHead } from '../components/ui';
import { shortDate } from '../lib/format';
import { MEASURES, SOURCE_LABEL } from '../lib/measures';

export function Method() {
  const a = dataset.arena;
  return (
    <div className="wrap">
      <PageHead eyebrow="Methodology" title="Where the numbers come from" lede="Every value in PRISM comes from a public page or dataset, collected by hand or by a script you can rerun. Here is what each source measures, and what it can’t tell you." />

      <p className="note note-warn" style={{ maxWidth: 820 }}>
        <Icon name="alert" />
        <span>
          <b>This is a static snapshot from {shortDate(dataset.snapshot.accessed)}.</b> AI prices and rankings change every few weeks. Treat PRISM as a starting point and confirm on the provider’s page before you decide. PRISM is an independent portfolio project, not affiliated with any AI lab or with the sources below.
        </span>
      </p>

      <section className="section grid-2" style={{ alignItems: 'start' }}>
        <div className="panel prose">
          <h2>Lab benchmarks</h2>
          <p className="small muted">Artificial Analysis Intelligence Index v5.0.2</p>
          <p>Artificial Analysis runs the same nine evaluations on every model and averages them into one index from 0 to 100. Four equal parts: knowledge work, coding, science, and general reasoning and knowledge. The tests are mostly in English and text-only.</p>
          <p>It also records what running the index cost and how long it took. That captures something list prices miss: some models spend many more tokens “thinking” to reach the same answer.</p>
          <p className="small">
            Values were copied by hand from the public leaderboard. Free reuse requires attribution:{' '}
            <a href="https://artificialanalysis.ai/" target="_blank" rel="noreferrer">
              artificialanalysis.ai
            </a>
            .
          </p>
        </div>
        <div className="panel prose">
          <h2>People’s preference</h2>
          <p className="small muted">LMArena leaderboard dataset · {a.license}</p>
          <p>People type a prompt, read two anonymous answers and vote for the better one. Thousands of votes become a rating (Bradley–Terry model), with “style control” so longer or more decorated answers don’t win just for looking nicer.</p>
          <p>Every rating comes with a 95% range. PRISM shows that range and never ranks two models whose ranges overlap with the leader: they are grouped as statistically tied.</p>
          <p className="small">
            Text, vision and WebDev are separate arenas with separate voters and scales, so PRISM never compares a rating from one with a rating from another. Imported {shortDate(a.importedAt)} by <code>scripts/import-arena.mjs</code>; leaderboards published{' '}
            {[...new Set(Object.values(a.arenas).flatMap((x) => Object.values(x.categories).map((c) => c.publishDate)))].map(shortDate).join(' and ')}.
          </p>
        </div>
      </section>

      <section className="section">
        <h2>How ties are found</h2>
        <div className="panel prose small">
          <p>For each category, models are sorted by rating. The first model leads the top group. Each following model joins the group if its upper 95% bound reaches the leader’s lower bound. The first model that doesn’t starts the next group, and so on.</p>
          <p>This is a conservative reading meant for choosing, not a formal statistical test. In Compare, two models are marked “tied” when their ranges overlap at all.</p>
        </div>
      </section>

      <section className="section">
        <h2>Every measure</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Measure</th>
                <th scope="col">Source</th>
                <th scope="col">Better</th>
                <th scope="col">What it means</th>
                <th scope="col" className="r">Models with data</th>
              </tr>
            </thead>
            <tbody>
              {MEASURES.map((m) => (
                <tr key={m.id}>
                  <th scope="row">{m.label}</th>
                  <td>{SOURCE_LABEL[m.source]}</td>
                  <td>{m.better === 'higher' ? 'Higher' : 'Lower'}</td>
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
        <h2>Sources</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">Kind</th>
                <th scope="col">Accessed</th>
                <th scope="col">Terms and notes</th>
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
                        Methodology
                      </a>
                    )}
                  </td>
                  <td className="small">{s.kind.replace(/-/g, ' ')}</td>
                  <td className="num small">{s.accessed}</td>
                  <td className="small muted">{s.terms ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section grid-2" style={{ alignItems: 'start' }}>
        <div className="panel prose small">
          <h2>Known limitations</h2>
          <ul>
            <li>Eleven models from four providers. Many good models, especially open-weight ones, are left out to keep the snapshot verifiable by hand.</li>
            <li>A model is often tested at a specific effort setting (“High”, “Max”). The setting is shown next to each result; your results at another setting will differ.</li>
            <li>DeepSeek’s text and vision ratings were measured on an earlier snapshot than the one its API serves now.</li>
            <li>Gemini 3.8 Flash isn’t on the Artificial Analysis leaderboard and its context window wasn’t confirmed, so those cells read “No data”.</li>
            <li>Arena voters are self-selected and mostly write in English. Benchmarks are mostly English, text-only tasks.</li>
            <li>The blended price assumes 3 input tokens per output token. Use the cost calculator for your own mix.</li>
          </ul>
        </div>
        <div className="panel prose small">
          <h2>Updating the data</h2>
          <ul>
            <li>Edit prices and specs in <code>data/sources.json</code>, with a new access date.</li>
            <li>
              Run <code>npm run data:arena</code> to re-import Arena ratings, then <code>npm run data:build</code>.
            </li>
            <li>The build validates every record and stops on a broken reference. The app validates again at start-up.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
