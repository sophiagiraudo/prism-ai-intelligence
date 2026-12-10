import raw from './dataset.json';
import { validateDataset, type Dataset, type Model, type ProviderId } from './schema';

export const datasetErrors = validateDataset(raw);
export const dataset = raw as unknown as Dataset;
export const models: Model[] = datasetErrors.length ? [] : dataset.models;
export const modelById = new Map(models.map((m) => [m.id, m]));

export const PROVIDERS: ProviderId[] = ['anthropic', 'openai', 'google', 'deepseek'];

/** Categorical provider colours. Validated (lightness, chroma, CVD, contrast) for a white surface. */
export const PROVIDER_COLOR: Record<ProviderId, string> = {
  anthropic: '#C2603A',
  openai: '#3A5BA9',
  google: '#008F78',
  deepseek: '#B5861A',
};
/** Secondary encoding so provider identity never relies on colour alone. */
export const PROVIDER_SHAPE: Record<ProviderId, 'circle' | 'square' | 'diamond' | 'triangle'> = {
  anthropic: 'circle',
  openai: 'square',
  google: 'diamond',
  deepseek: 'triangle',
};

export const providerName = (id: ProviderId) => dataset.providers[id]?.name ?? id;
