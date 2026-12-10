import { models } from '../data';
import { blendedPrice } from '../lib/cost';
import { money } from '../lib/format';
import { t } from '../lib/i18n';

const byRating = [...models].sort((a, b) => (b.arenaScores.text?.overall?.rating ?? 0) - (a.arenaScores.text?.overall?.rating ?? 0));

/** Thin strip above the header: every model with its blended price, scrolling slowly. */
export function Ticker() {
  if (!byRating.length) return null;
  return (
    <div className="ticker" aria-label={t('Models in this comparison', 'Modelos en esta comparación')}>
      {[0, 1].map((copy) => (
        <ul key={copy} className="ticker-track" aria-hidden={copy === 1 || undefined}>
          {byRating.map((m) => (
            <li key={m.id}>
              <b>{m.name}</b>
              <span className="num">{money(blendedPrice(m))} / 1M</span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

/** Soft iridescent light drifting behind the whole page. Decorative only. */
export function Aurora() {
  return (
    <div className="aurora" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}
