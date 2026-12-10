import { useEffect, useState, type CSSProperties } from 'react';
import { dataset, datasetErrors } from './data';
import { Aurora, Ticker } from './components/Ambient';
import { setGuide, useGuide } from './components/Guide';
import { Icon, PrismMark, Wordmark } from './components/ui';
import { shortDate } from './lib/format';
import { setLang, t, useLang } from './lib/i18n';
import { href, useRoute, type RouteId } from './lib/router';
import { Compare } from './views/Compare';
import { Costs } from './views/Costs';
import { Decide } from './views/Decide';
import { Explore } from './views/Explore';
import { Method } from './views/Method';
import { Overview } from './views/Overview';
import { StyleGuide } from './views/StyleGuide';

const nav = (): { id: RouteId; label: string }[] => [
  { id: 'overview', label: t('Overview', 'Inicio') },
  { id: 'explore', label: t('Explore', 'Explorar') },
  { id: 'compare', label: t('Compare', 'Comparar') },
  { id: 'decide', label: t('Decision lab', 'Decidir') },
  { id: 'costs', label: t('Cost calculator', 'Costos') },
  { id: 'method', label: t('Methodology', 'Metodología') },
];

const titles = (): Record<string, string> => ({
  overview: t('PRISM — compare AI models with the evidence in view', 'PRISM — compará modelos de IA con la evidencia a la vista'),
  explore: t('Explore · PRISM', 'Explorar · PRISM'),
  compare: t('Compare · PRISM', 'Comparar · PRISM'),
  decide: t('Decision lab · PRISM', 'Decidir · PRISM'),
  costs: t('Cost calculator · PRISM', 'Costos · PRISM'),
  method: t('Methodology · PRISM', 'Metodología · PRISM'),
  style: t('Style guide · PRISM', 'Guía de estilo · PRISM'),
  missing: t('Page not found · PRISM', 'Página no encontrada · PRISM'),
});

/** Re-mounts the whole app when the language changes, so every t() call re-runs. */
export default function Root() {
  const lang = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <App key={lang} />;
}

function App() {
  const route = useRoute();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const guide = useGuide();
  const lang = useLang();

  useEffect(() => {
    document.body.classList.toggle('guide-on', guide);
  }, [guide]);

  useEffect(() => {
    document.title = titles()[route.id];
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
        <h1>{t('The data file has problems', 'El archivo de datos tiene problemas')}</h1>
        <p className="lede">{t('PRISM stopped instead of showing wrong numbers. Fix these and run npm run data:build:', 'PRISM se detuvo para no mostrar números incorrectos. Corregí esto y corré npm run data:build:')}</p>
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
            <h1>{t('This page doesn’t exist', 'Esta página no existe')}</h1>
            <p className="lede">{t('The link may be old or mistyped.', 'El enlace puede ser viejo o tener un error.')}</p>
            <a className="btn btn-primary" style={{ marginTop: 'var(--s-5)' }} href={href('overview')}>{t('Go to the overview', 'Ir al inicio')}</a>
          </div>
        );
    }
  }

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        {t('Skip to content', 'Ir al contenido')}
      </a>
      <Aurora />
      <header className={`topbar${scrolled ? ' scrolled' : ''}`}>
        <div className="wrap topbar-inner">
          <a className="brand" href={href('overview')} aria-label={t('PRISM home', 'Inicio de PRISM')}>
            <PrismMark />
            <Wordmark />
          </a>
          <button type="button" className="btn btn-sm menu-btn" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>
            <Icon name={menu ? 'close' : 'menu'} size={14} /> {t('Menu', 'Menú')}
          </button>
          <nav id="nav" className={`nav${menu ? ' open' : ''}`} aria-label={t('Main', 'Principal')}>
            {nav().map((n) => (
              <a key={n.id} href={href(n.id)} aria-current={route.id === n.id ? 'page' : undefined}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="top-tools">
            <button type="button" className="tool-btn" aria-pressed={guide} onClick={() => setGuide(!guide)} title={t('Show or hide the step-by-step guide', 'Mostrar u ocultar la guía paso a paso')}>
              ? <span>{t('Guide', 'Guía')}</span>
            </button>
            <div className="lang" role="group" aria-label={t('Language', 'Idioma')}>
              <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
                EN
              </button>
              <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')}>
                ES
              </button>
            </div>
          </div>
        </div>
      </header>
      <Ticker />
      <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
        {view}
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-card">
            <div className="footer-top">
              <div>
                <a className="brand" href={href('overview')} aria-label={t('PRISM home', 'Inicio de PRISM')}>
                  <PrismMark size={24} />
                  <Wordmark />
                </a>
                <p>{t('Compare AI models by price, tests and people’s votes.', 'Compará modelos de IA por precio, pruebas y votos de la gente.')}</p>
              </div>
              <nav aria-label={t('Footer', 'Pie de página')}>
                <p className="footer-h">{t('Explore', 'Explorá')}</p>
                <ul>
                  {nav().map((n) => (
                    <li key={n.id}>
                      <a href={href(n.id)}>{n.label}</a>
                    </li>
                  ))}
                </ul>
              </nav>
              <div>
                <p className="footer-h">{t('Sources', 'Fuentes')}</p>
                <p>
                  <a href="https://artificialanalysis.ai/" target="_blank" rel="noreferrer">Artificial Analysis</a> · <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset" target="_blank" rel="noreferrer">LMArena</a> (CC BY 4.0)
                </p>
                <p>
                  {t('Arena ratings from', 'Rankings de Arena al')} {shortDate(dataset.arena.importedAt)}
                  <br />
                  {t('Prices checked on', 'Precios revisados el')} {shortDate(dataset.snapshot.accessed)}
                </p>
                <p>
                  {t('A snapshot, not a live feed: check the provider before you commit.', 'Es una foto del momento, no datos en vivo: confirmá con el proveedor antes de decidir.')}{' '}
                  <a href={href('method')}>{t('How the data was collected', 'Cómo se relevaron los datos')}</a>
                </p>
              </div>
            </div>
            <div className="footer-giant" aria-hidden="true" style={{ '--giant-img': `url(${import.meta.env.BASE_URL}images/iridescent-face-sm.webp)` } as CSSProperties}>
              <PrismMark className="giant-mark" />
              <Wordmark />
            </div>
            <div className="footer-bottom">
              <span>{t('Independent portfolio project by Sofía Giraudo. Not affiliated with any AI lab.', 'Proyecto de portfolio independiente de Sofía Giraudo. Sin relación con ningún laboratorio de IA.')}</span>
              <span>
                {t('Photos', 'Fotos')}: Unsplash (Maxim Berg, Franck V., Katja Ano, Aideal Hwa) · <a href={href('style')}>{t('Style guide', 'Guía de estilo')}</a>
              </span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
