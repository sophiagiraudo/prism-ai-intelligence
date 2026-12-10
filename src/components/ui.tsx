import { type CSSProperties, type ReactNode } from 'react';
import { dataset, PROVIDER_COLOR, PROVIDER_SHAPE, providerName } from '../data';
import type { Model, ProviderId } from '../data/schema';
import { t } from '../lib/i18n';

/** SVG path for a provider shape centred on (0,0) with radius r — shared by charts and legends. */
export function shapePath(provider: ProviderId, r: number): string {
  switch (PROVIDER_SHAPE[provider]) {
    case 'square':
      return `M${-r * 0.88},${-r * 0.88}h${r * 1.76}v${r * 1.76}h${-r * 1.76}z`;
    case 'diamond':
      return `M0,${-r * 1.2}L${r * 1.2},0L0,${r * 1.2}L${-r * 1.2},0z`;
    case 'triangle':
      return `M0,${-r * 1.15}L${r * 1.1},${r * 0.8}L${-r * 1.1},${r * 0.8}z`;
    default:
      return `M${r},0A${r},${r} 0 1 1 ${-r},0A${r},${r} 0 1 1 ${r},0z`;
  }
}

export function ProviderGlyph({ provider, size = 12 }: { provider: ProviderId; size?: number }) {
  return (
    <svg className="dot" width={size} height={size} viewBox="-7 -7 14 14" aria-hidden="true" style={{ width: size, height: size }}>
      <path d={shapePath(provider, 5.5)} fill={PROVIDER_COLOR[provider]} />
    </svg>
  );
}

export function ModelName({ model, sub }: { model: Model; sub?: boolean }) {
  return (
    <span className="model-id">
      <ProviderGlyph provider={model.provider} />
      <span>
        <b>{model.name}</b>
        {sub && <span className="muted xs" style={{ display: 'block' }}>{providerName(model.provider)}</span>}
      </span>
    </span>
  );
}

export function ProviderLegend({ providers }: { providers: ProviderId[] }) {
  return (
    <div className="legend" aria-label={t('Provider legend', 'Referencia de empresas')}>
      {providers.map((p) => (
        <span key={p}>
          <ProviderGlyph provider={p} />
          {providerName(p)}
        </span>
      ))}
    </div>
  );
}

export function PageHead({ eyebrow, title, lede, children }: { eyebrow: string; title: ReactNode; lede: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="lede">{lede}</p>
      {children}
    </header>
  );
}

export function SourceLink({ id, children }: { id: string; children?: ReactNode }) {
  const s = dataset.sources[id];
  if (!s) return null;
  return (
    <a href={s.url} target="_blank" rel="noreferrer" title={`${s.name} — ${t('accessed', 'consultado')} ${s.accessed}`}>
      {children ?? s.name}
    </a>
  );
}

export const Missing = ({ why }: { why?: string }) => (
  <span className="muted" title={why ?? t('Not published by the sources reviewed', 'No lo publican las fuentes revisadas')}>
    {t('No data', 'Sin datos')}
  </span>
);

type IconName = 'info' | 'alert' | 'arrow' | 'download' | 'link' | 'menu' | 'close' | 'check' | 'scale';
const ICONS: Record<IconName, ReactNode> = {
  info: (
    <>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 7.2v4M8 4.8v.1" />
    </>
  ),
  alert: (
    <>
      <path d="M8 1.8l6.5 11.4H1.5z" />
      <path d="M8 6.3v3.2M8 11.4v.1" />
    </>
  ),
  arrow: <path d="M2.5 8h11M9.5 4l4 4-4 4" />,
  download: <path d="M8 2v8.5M4.5 7l3.5 3.5L11.5 7M2.5 13.5h11" />,
  link: <path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.6 2.6 0 013.6 3.6L10.6 8M9 11.5l-1.2 1.2a2.6 2.6 0 01-3.6-3.6L5.4 8" />,
  menu: <path d="M2 4.5h12M2 8h12M2 11.5h12" />,
  close: <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />,
  check: <path d="M3 8.5l3 3 7-7" />,
  scale: <path d="M8 2v12M3 5h10M3 5l-1.8 4.5a2 2 0 003.6 0zM13 5l-1.8 4.5a2 2 0 003.6 0z" />,
};

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/** Brand colours, sampled from the iridescent hero photo: pink, lilac, sky, blue, aqua. */
export const HOLO = ['#f6c3ea', '#c9b0f6', '#8ecdf8', '#5fb4f2', '#bdf1ec'];

/** The mark: a liquid iridescent orb with a small glass pyramid set into it.
    No outlines: the pyramid reads through light and shade alone, like a soft relief.
    The liquid turns underneath while the pyramid stays still, so the light seems to move across it. */
/* Kaleidoscope cut: 12 mirrored wedges, each split into gem facets. No lines, only light (white) and shade (navy). */
const KALEIDO = (() => {
  const pt = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
  };
  // tone > 0 lights the facet, tone < 0 shades it; odd wedges mirror their neighbours
  const facets: { d: string; tone: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const a0 = i * 30 - 90;
    const a1 = a0 + 30;
    const m = i % 2 === 1;
    const in0 = pt(i % 2 ? 15 : 25, a0);
    const in1 = pt(i % 2 ? 25 : 15, a1);
    const mid = pt(47, a0 + 15);
    const out0 = pt(76, a0);
    const out1 = pt(76, a1);
    const side = (light: number, dark: number) => (m ? dark : light);
    facets.push({ d: `M50 50L${in0}L${in1}z`, tone: m ? 0.12 : 0.5 });
    facets.push({ d: `M${in0}L${mid}L${in1}z`, tone: m ? 0.42 : -0.15 });
    facets.push({ d: `M${in0}L${out0}L${mid}z`, tone: side(0.3, -0.35) });
    facets.push({ d: `M${in1}L${mid}L${out1}z`, tone: side(-0.35, 0.3) });
    facets.push({ d: `M${out0}L${out1}L${mid}z`, tone: m ? -0.1 : 0.18 });
  }
  return facets.map((f) => ({
    d: f.d,
    fill: f.tone > 0 ? '#fff' : '#2c3f8f',
    opacity: +(f.tone > 0 ? f.tone * 0.55 : -f.tone * 0.4).toFixed(3),
  }));
})();

export function PrismMark({ size, className = '' }: { size?: number; className?: string }) {
  const style = size ? ({ '--pm': `${size}px` } as CSSProperties) : undefined;
  return (
    <span className={`prism-mark ${className}`} style={style} aria-hidden="true">
      <svg className="pm-facets" viewBox="0 0 100 100">
        {KALEIDO.map((f) => (
          <path key={f.d} d={f.d} fill={f.fill} fillOpacity={f.opacity} />
        ))}
      </svg>
    </span>
  );
}

/** "prism" set in the brand weight. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`}>
      prism
    </span>
  );
}
