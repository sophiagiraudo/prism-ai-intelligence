// Minimal hash router: "#/explore?y=aa.index&p=anthropic,google".
// Hash routing keeps deep links working on GitHub Pages without server rewrites.
import { useCallback, useSyncExternalStore } from 'react';

export type RouteId = 'overview' | 'explore' | 'compare' | 'decide' | 'costs' | 'method' | 'style';
export const ROUTES: RouteId[] = ['overview', 'explore', 'compare', 'decide', 'costs', 'method', 'style'];

export interface Route {
  id: RouteId | 'missing';
  params: URLSearchParams;
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '');
  const [path, query = ''] = clean.split('?');
  const id = (path || 'overview') as RouteId;
  return { id: ROUTES.includes(id) ? id : 'missing', params: new URLSearchParams(query) };
}

export function href(id: RouteId, params?: Record<string, string | null | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) if (v !== null && v !== undefined && v !== '') q.set(k, v);
  const s = q.toString();
  return `#/${id}${s ? `?${s.replace(/%2C/g, ',')}` : ''}`;
}

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
const snapshot = () => window.location.hash;

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, snapshot, () => '');
  return parseHash(hash);
}

/** Updates query params of the current view without adding a history entry. */
export function useParamSetter(id: RouteId) {
  return useCallback(
    (patch: Record<string, string | null>) => {
      const current = parseHash(window.location.hash).params;
      const next: Record<string, string | null> = Object.fromEntries(current.entries());
      Object.assign(next, patch);
      const url = href(id, next);
      window.history.replaceState(null, '', url);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    },
    [id],
  );
}
