import { useEffect, useState } from 'react';
import { dataset, datasetErrors } from './data';
import { Icon, PrismMark } from './components/ui';
import { shortDate } from './lib/format';
import { href, useRoute, type RouteId } from './lib/router';
import { Compare } from './views/Compare';
import { Costs } from './views/Costs';
import { Decide } from './views/Decide';
import { Explore } from './views/Explore';
import { Method } from './views/Method';
import { Overview } from './views/Overview';
import { StyleGuide } from './views/StyleGuide';

const NAV: { id: RouteId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'explore', label: 'Explore' },
  { id: 'compare', label: 'Compare' },
  { id: 'decide', label: 'Decision lab' },
  { id: 'costs', label: 'Cost calculator' },
  { id: 'method', label: 'Methodology' },
];

const TITLES: Record<string, string> = {
  overview: 'PRISM — compare AI models with the evidence in view',
  explore: 'Explore · PRISM',
  compare: 'Compare · PRISM',
  decide: 'Decision lab · PRISM',
  costs: 'Cost calculator · PRISM',
  method: 'Methodology · PRISM',
  style: 'Style guide · PRISM',
  missing: 'Page not found · PRISM',
};

export default function App() {
  const route = useRoute();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    document.title = TITLES[route.id];
    setMenu(false);
  }, [route.id]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [route.id]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  let view;
  if (datasetErrors.length) {
    view = (
      <div className="wrap page-head" role="alert">
        <h1>The data file has problems</h1>
        <p className="lede">PRISM stopped instead of showing wrong numbers. Fix these and run npm run data:build:</p>
        <ul>{datasetErrors.map((e) => <li key={e}>{e}</li>)}</ul>
      </div>
    );
  } else {
    switch (route.id) {
      case 'explore': view = <Explore />; break;
      case 'compare': view = <Compare />; break;
      case 'decide': view = <Decide />; break;
      case 'costs': view = <Costs />; break;
      case 'method': view = <Method />; break;
      case 'style': view = <StyleGuide />; break;
      case 'overview': view = <Overview />; break;
      default:
        view = (
          <div className="wrap page-head">
            <p className="eyebrow">404</p>
            <h1>This page doesn’t exist</h1>
            <p className="lede">The link may be old or mistyped.</p>
            <a className="btn btn-primary" style={{ marginTop: 'var(--s-5)' }} href={href('overview')}>Go to the overview</a>
          </div>
        );
    }
  }

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <header className={`topbar${scrolled ? ' scrolled' : ''}`}>
        <div className="wrap topbar-inner">
          <a className="brand" href={href('overview')} aria-label="PRISM home">
            <PrismMark />
            <span>
              PRISM
              <small style={{ display: 'block' }}>AI model intelligence</small>
            </span>
          </a>
          <button type="button" className="btn btn-sm menu-btn" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>
            <Icon name={menu ? 'close' : 'menu'} size={14} /> Menu
          </button>
          <nav id="nav" className={`nav${menu ? ' open' : ''}`} aria-label="Main">
            {NAV.map((n) => (
              <a key={n.id} href={href(n.id)} aria-current={route.id === n.id ? 'page' : undefined}>
                {n.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
        {view}
      </main>
      <footer>
        <div className="wrap cols">
          <div>
            <p style={{ color: 'var(--ink)', fontWeight: 600 }}>PRISM</p>
            <p>An independent, self-initiated portfolio project by Sofía Giraudo. Not affiliated with any AI lab or data source.</p>
          </div>
          <div>
            <p>Data snapshot: <span className="num">{shortDate(dataset.snapshot.accessed)}</span>.</p>
            <p>
              Benchmarks: <a href="https://artificialanalysis.ai/" target="_blank" rel="noreferrer">Artificial Analysis</a>. Votes: <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset" target="_blank" rel="noreferrer">LMArena</a> (CC BY 4.0).
            </p>
          </div>
          <div>
            <p>Photos from Unsplash (Maxim Berg, Franck V., Katja Ano, Aideal Hwa).</p>
            <p><a href={href('method')}>Methodology</a> · <a href={href('style')}>Style guide</a></p>
          </div>
        </div>
      </footer>
    </>
  );
}
