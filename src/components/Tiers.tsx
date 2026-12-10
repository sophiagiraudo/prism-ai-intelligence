import { PROVIDER_COLOR } from '../data';
import type { Model } from '../data/schema';
import { arenaIntervals, tieGroups } from '../lib/analysis';
import { num } from '../lib/format';
import { getMeasure } from '../lib/measures';
import { ModelName } from './ui';

/**
 * Arena ratings drawn as 95% intervals and grouped into "statistically tied" tiers.
 * The scale is shared across tiers so distances stay honest.
 */
export function Tiers({ models, measureId, compact }: { models: Model[]; measureId: string; compact?: boolean }) {
  const measure = getMeasure(measureId);
  const entries = arenaIntervals(models, measureId);
  const missing = models.filter((m) => !entries.some((e) => e.id === m.id));
  if (!entries.length) return <p className="muted">No Arena data for this category.</p>;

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
            <span>{i === 0 ? 'Top group' : `Group ${i + 1}`} · {g.length === 1 ? 'clear of the next' : `${g.length} models statistically tied`}</span>
            <span>Rating · 95% range</span>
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
                <span className="num r" style={{ textAlign: 'right' }} aria-label={`${num(e.rating)}, 95% range ${num(e.lower)} to ${num(e.upper)}`}>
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
      {compact && groups.length > 2 && <p className="muted small" style={{ marginTop: 8 }}>{groups.length - 2} more group{groups.length - 2 > 1 ? 's' : ''} below.</p>}
      {missing.length > 0 && (
        <p className="muted small" style={{ marginTop: 10 }}>
          Not rated in “{measure.label}”: {missing.map((m) => m.name).join(', ')}.
        </p>
      )}
    </div>
  );
}
