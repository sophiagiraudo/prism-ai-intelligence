import { scaleLinear, scaleLog } from 'd3-scale';
import { useLayoutEffect, useRef, useState } from 'react';
import { PROVIDER_COLOR } from '../data';
import type { Model } from '../data/schema';
import { money, num } from '../lib/format';
import type { Measure } from '../lib/measures';
import { shapePath } from './ui';
import { t as tr } from '../lib/i18n';

interface Props {
  models: Model[];
  x: Measure;
  y: Measure;
  logX: boolean;
  selected: string[];
  onToggle: (id: string) => void;
}

const fmt = (m: Measure, v: number) => (m.unit.startsWith('US$') ? money(v) : m.unit.startsWith('min') ? `${num(v, 1)} min` : num(v, m.source === 'arena' ? 0 : 0));

export function Scatter({ models, x, y, logX, selected, onToggle }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [hover, setHover] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(300, Math.round(e.contentRect.width))));
    ro.observe(el);
    setWidth(Math.max(300, el.clientWidth || 800));
    return () => ro.disconnect();
  }, []);

  const narrow = width < 560;
  const height = narrow ? 340 : 440;
  const m = { top: 20, right: narrow ? 16 : 28, bottom: 52, left: narrow ? 48 : 60 };

  const pts = models.flatMap((mod) => {
    const xv = x.get(mod);
    const yv = y.get(mod);
    return xv !== null && yv !== null && (!logX || xv > 0) ? [{ mod, xv, yv, ci: y.arena?.(mod) ?? null }] : [];
  });

  if (pts.length === 0) {
    return (
      <div className="empty panel" role="status">
        {tr(`None of these models have both “${x.label}” and “${y.label}”. Try another measure or clear a filter.`, `Ninguno de estos modelos tiene “${x.label}” y “${y.label}” a la vez. Probá otra medida o limpiá un filtro.`)}
      </div>
    );
  }

  const xs = pts.map((p) => p.xv);
  const ys = pts.flatMap((p) => (p.ci ? [p.ci.lower, p.ci.upper] : [p.yv]));
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const xScale = (logX ? scaleLog() : scaleLinear())
    .domain(logX ? [xMin / 1.6, xMax * 1.6] : [0, xMax * 1.08])
    .range([m.left, width - m.right])
    .nice();
  const yPad = (Math.max(...ys) - Math.min(...ys)) * 0.12 || 5;
  const yScale = scaleLinear()
    .domain([Math.min(...ys) - yPad, Math.max(...ys) + yPad])
    .range([height - m.bottom, m.top])
    .nice();

  const xTicks = logX ? xScale.ticks(narrow ? 4 : 6).filter((t, i, a) => a.length < 8 || [1, 2, 5].includes(+String(t)[0]) || i === 0) : xScale.ticks(narrow ? 4 : 6);
  const yTicks = yScale.ticks(narrow ? 4 : 6);
  const hovered = pts.find((p) => p.mod.id === hover);

  // Direct labels: try right, then left of the point, then nudge down; avoid other labels and marks.
  const placed: { x0: number; x1: number; y: number }[] = [];
  const marks = pts.map((p) => ({ x: xScale(p.xv), y: yScale(p.yv) }));
  const labels = [...pts]
    .sort((a, b) => yScale(a.yv) - yScale(b.yv))
    .map((p) => {
      const px = xScale(p.xv);
      const py = yScale(p.yv);
      const w = p.mod.name.length * 6.4;
      const free = (x0: number, x1: number, y: number) =>
        x0 > m.left && x1 < width - m.right && !placed.some((q) => x0 < q.x1 && x1 > q.x0 && Math.abs(q.y - y) < 14) && !marks.some((k) => k.x > x0 - 6 && k.x < x1 + 6 && Math.abs(k.y - (y - 4)) < 10);
      const options: [number, number, 'start' | 'end'][] = [];
      for (const dy of [4, -12, 18, -26, 32]) {
        options.push([px + 12, py + dy, 'start'], [px - 12, py + dy, 'end']);
      }
      const pick = options.find(([x, y, a]) => (a === 'start' ? free(x, x + w, y) : free(x - w, x, y))) ?? options[0];
      const [x, y, anchor] = pick;
      placed.push(anchor === 'start' ? { x0: x, x1: x + w, y } : { x0: x - w, x1: x, y });
      return { p, x, y, anchor };
    });

  return (
    <div className="chart" ref={box}>
      <svg width={width} height={height} role="img" aria-label={tr(`Scatter chart: ${y.label} against ${x.label}, ${pts.length} models. The table below lists the same values.`, `Gráfico de dispersión: ${y.label} contra ${x.label}, ${pts.length} modelos. La tabla de abajo tiene los mismos valores.`)}>
        <g className="grid">
          {yTicks.map((t) => (
            <line key={t} x1={m.left} x2={width - m.right} y1={yScale(t)} y2={yScale(t)} />
          ))}
        </g>
        <g className="axis">
          {yTicks.map((t) => (
            <text key={t} x={m.left - 10} y={yScale(t) + 4} textAnchor="end">
              {fmt(y, t)}
            </text>
          ))}
          {xTicks.map((t) => (
            <text key={t} x={xScale(t)} y={height - m.bottom + 18} textAnchor="middle">
              {fmt(x, t)}
            </text>
          ))}
          <line x1={m.left} x2={width - m.right} y1={height - m.bottom} y2={height - m.bottom} stroke="#b4c3d2" />
        </g>
        <text className="axis-title" x={(m.left + width - m.right) / 2} y={height - 10} textAnchor="middle">
          {x.label} ({x.better === 'lower' ? tr('lower is cheaper', 'menos es más barato') : x.unit}
          {logX ? tr(', log scale', ', escala log.') : ''}) →
        </text>
        <text className="axis-title" transform={`translate(14 ${(m.top + height - m.bottom) / 2}) rotate(-90)`} textAnchor="middle">
          ↑ {y.label}
        </text>

        {pts.map(({ mod, xv, ci }) =>
          ci ? (
            <line key={mod.id + 'ci'} x1={xScale(xv)} x2={xScale(xv)} y1={yScale(ci.lower)} y2={yScale(ci.upper)} stroke={PROVIDER_COLOR[mod.provider]} strokeWidth={2} strokeLinecap="round" opacity={hover && hover !== mod.id ? 0.15 : 0.5} />
          ) : null,
        )}

        {pts.map(({ mod, xv, yv }) => {
          const sel = selected.includes(mod.id);
          return (
            <g
              key={mod.id}
              className={`mark${sel ? ' selected' : ''}${hover && hover !== mod.id ? ' dim' : ''}`}
              transform={`translate(${xScale(xv)} ${yScale(yv)})`}
              tabIndex={0}
              role="button"
              aria-pressed={sel}
              aria-label={`${mod.name}: ${y.label} ${fmt(y, yv)}, ${x.label} ${fmt(x, xv)}. ${sel ? tr('Selected for comparison.', 'Elegido para comparar.') : tr('Press Enter to select for comparison.', 'Enter para elegirlo y comparar.')}`}
              onMouseEnter={() => setHover(mod.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(mod.id)}
              onBlur={() => setHover(null)}
              onClick={() => onToggle(mod.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggle(mod.id);
                }
              }}
            >
              <circle r={16} fill="transparent" />
              <path d={shapePath(mod.provider, 9)} className="ring" transform="scale(1.45)" />
              <path d={shapePath(mod.provider, 7)} fill={PROVIDER_COLOR[mod.provider]} stroke="#fff" strokeWidth={2} />
            </g>
          );
        })}
        {!narrow &&
          labels.map(({ p, x: lx, y: ly, anchor }) => (
            <text key={p.mod.id + 'l'} className="label" x={lx} y={ly} textAnchor={anchor as 'start' | 'end'} opacity={hover && hover !== p.mod.id ? 0.25 : 1}>
              {p.mod.name}
            </text>
          ))}
      </svg>
      {hovered && (
        <div className="tooltip" style={{ left: xScale(hovered.xv), top: yScale(hovered.yv) }} role="presentation">
          <b>{hovered.mod.name}</b>
          <div>
            {y.label}: <span className="num">{fmt(y, hovered.yv)}</span>
            {hovered.ci && (
              <span className="num">
                {' '}
                ({tr('95% range', 'rango 95%')} {num(hovered.ci.lower)}–{num(hovered.ci.upper)})
              </span>
            )}
          </div>
          <div>
            {x.label}: <span className="num">{fmt(x, hovered.xv)}</span>
          </div>
          {hovered.ci && <div className="xs">{tr('Measured as', 'Medido como')} {hovered.ci.variant}</div>}
        </div>
      )}
    </div>
  );
}
