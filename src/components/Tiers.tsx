import { PROVIDER_COLOR } from '../data';
import type { Model } from '../data/schema';
import { arenaIntervals, tieGroups } from '../lib/analysis';
import { num } from '../lib/format';
import { getMeasure } from '../lib/measures';
import { ModelName } from './ui';
import { t } from '../lib/i18n';

/**
 * Arena ratings drawn as 95% intervals and grouped into "statistically tied" tiers.
 * The scale is shared across tiers so distances stay honest.
 */
export function Tiers({ models, measureId, compact }: { models: Model[]; measureId: string; compact?: boolean }) {
  const measure = getMeasure(measureId);
  const entries = arenaIntervals(models, measureId);
  const missing = models.filter((m) => !entries.some((e) => e.id === m.id));
  if (!entries.length) return <p className="muted">{t('No Arena data for this category.', 'No hay datos de Arena para esta categoría.')}</p>;

  const groups = tieGroups(entries);
  const lo = Math.min(...entries.map((e) => e.lower)) - 6;
  const hi = Math.max(...entries.map((e) => e.upper)) + 6;
  const pct = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const byId = new Map(models.map((m) => [m.id, m]));
  const shown = compact ? groups.slice(0, 2) : groups;

  return (
    <div>
      {shown.map((g, i) => (
        <div className="tier" key={g[0].id}>
          <div className="tier-head">
            <span>{i === 0 ? t('Top group', 'Grupo líder') : `${t('Group', 'Grupo')} ${i + 1}`} · {g.length === 1 ? t('clear of the next', 'separado del resto') : t(`${g.length} models tied`, `${g.length} modelos empatados`)}</span>
            <span>{t('Rating · 95% range', 'Nota · rango 95%')}</span>
          </div>
          {g.map((e) => {
            const m = byId.get(e.id)!;
            return (
              <div className="ci-row" key={e.id}>
                <ModelName model={m} />
                <div className="ci-track" aria-hidden="true">
                  <span className="bar" style={{ left: pct(e.lower), width: `calc(${pct(e.upper)} - ${pct(e.lower)})`, background: PROVIDER_COLOR[m.provider] }} />
                  <span className="pt" style={{ left: pct(e.rating), background: PROVIDER_COLOR[m.provider] }} />
                </div>
                <span className="num r" style={{ textAlign: 'right' }} aria-label={t(`${num(e.rating)}, 95% range ${num(e.lower)} to ${num(e.upper)}`, `${num(e.rating)}, rango 95% de ${num(e.lower)} a ${num(e.upper)}`)}>
                  {num(e.rating)}
                  <span className="muted xs" style={{ display: 'block' }}>
                    ±{num((e.upper - e.lower) / 2)}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      ))}
      {compact && groups.length > 2 && <p className="muted small" style={{ marginTop: 8 }}>{t(`${groups.length - 2} more group${groups.length - 2 > 1 ? 's' : ''} below.`, `${groups.length - 2} grupo${groups.length - 2 > 1 ? 's' : ''} más abajo.`)}</p>}
      {missing.length > 0 && (
        <p className="muted small" style={{ marginTop: 10 }}>
          {t('Not rated in', 'Sin nota en')} “{measure.label}”: {missing.map((m) => m.name).join(', ')}.
        </p>
      )}
    </div>
  );
}
