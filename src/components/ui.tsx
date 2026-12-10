import type { ReactNode } from 'react';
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

const RAYS = ['#ff8a7a', '#ffc46b', '#7fdcb4', '#6fb6f5', '#b38df0'];

/** Logo: a beam of light enters the prism and leaves as a spectrum. Animated unless the user asks for less motion. */
export function PrismMark({ size = 34 }: { size?: number }) {
  return (
    <svg className="prism-mark" viewBox="0 0 52 32" width={(size * 52) / 32} height={size} aria-hidden="true">
      <defs>
        <linearGradient id="pm-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd9c7" />
          <stop offset=".35" stopColor="#c9f2e3" />
          <stop offset=".7" stopColor="#bcdcfb" />
          <stop offset="1" stopColor="#e3d0f7" />
        </linearGradient>
        <linearGradient id="pm-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="pm-clip">
          <path d="M22 4L35 27H9z" />
        </clipPath>
      </defs>
      {/* incoming beam */}
      <path className="pm-beam" d="M0 22.5L15.1 16.4" />
      {/* spectrum, fanning out of the right face */}
      <g className="pm-rays">
        {RAYS.map((c, i) => (
          <path key={c} className="pm-ray" style={{ animationDelay: `${i * 0.18}s` }} d={`M27.6 ${15.2 + i * 0.9}L52 ${8 + i * 4.4}`} stroke={c} />
        ))}
      </g>
      <path d="M22 4L35 27H9z" fill="url(#pm-glass)" />
      <g clipPath="url(#pm-clip)">
        <rect className="pm-shine" x="-14" y="0" width="12" height="32" fill="url(#pm-shine)" transform="skewX(-20)" />
      </g>
      <path d="M22 4L35 27H9z" fill="none" stroke="#0d1b2e" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M15.1 16.4L28.3 15.6" stroke="#0d1b2e" strokeWidth="1" opacity=".35" />
    </svg>
  );
}
