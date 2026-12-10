// Types for the static dataset and a dependency-free runtime validator.
// The validator runs once at start-up (src/data/index.ts) and in the unit tests,
// so a hand-editing mistake in data/sources.json surfaces as a clear message
// instead of a silently wrong chart.

export type ProviderId = 'anthropic' | 'openai' | 'google' | 'deepseek';
export type ArenaId = 'text' | 'vision' | 'webdev';

export interface Source {
  name: string;
  url: string;
  kind: string;
  accessed: string;
  methodology?: string;
  terms?: string;
}

export interface PriceSet {
  input: number;
  output: number;
  cachedInput: number | null;
}

export interface Pricing extends PriceSet {
  source: string;
  note?: string;
  longPrompt?: { thresholdTokens: number; input: number; output: number; note: string };
  scheduled?: PriceSet & { from: string };
  offPeak?: PriceSet;
}

export interface Spec {
  contextTokens: number | null;
  maxOutputTokens: number | null;
  imageInput: boolean;
  knowledgeCutoff: string | null;
  source: string;
  note?: string;
}

export interface AAResult {
  variant: string;
  index: number;
  costPerTask: number;
  minutesPerTask: number;
}

export interface ArenaScore {
  rating: number;
  lower: number;
  upper: number;
  votes: number;
  rank: number;
  publishDate: string;
  variant: string;
}

export type ArenaScores = Record<ArenaId, Record<string, ArenaScore> | null>;

export interface Model {
  id: string;
  name: string;
  provider: ProviderId;
  tagline: string;
  openWeights: boolean;
  spec: Spec;
  pricing: Pricing;
  aa: AAResult | null;
  arena: Record<ArenaId, string | null>;
  arenaScores: ArenaScores;
  caveats?: string[];
}

export interface Dataset {
  generatedAt: string;
  snapshot: { accessed: string; note: string };
  sources: Record<string, Source>;
  providers: Record<ProviderId, { name: string }>;
  arena: {
    source: string;
    license: string;
    importedAt: string;
    arenas: Record<ArenaId, { config: string; categories: Record<string, { modelsRanked: number; publishDate: string }> }>;
  };
  models: Model[];
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isNumOrNull = (v: unknown) => v === null || isNum(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Returns a list of human-readable problems; an empty list means the dataset is usable. */
export function validateDataset(raw: unknown): string[] {
  const errors: string[] = [];
  const d = raw as Partial<Dataset> | null;
  if (!d || typeof d !== 'object') return ['Dataset is not an object.'];
  if (!d.snapshot || !isStr(d.snapshot.accessed)) errors.push('snapshot.accessed is missing.');
  if (!d.sources || typeof d.sources !== 'object') errors.push('sources is missing.');
  if (!d.providers || typeof d.providers !== 'object') errors.push('providers is missing.');
  if (!Array.isArray(d.models) || d.models.length === 0) return [...errors, 'models is empty.'];

  const ids = new Set<string>();
  for (const m of d.models) {
    const at = `model ${m?.id ?? '?'}`;
    if (!isStr(m.id) || !isStr(m.name)) errors.push(`${at}: id and name are required.`);
    if (ids.has(m.id)) errors.push(`${at}: duplicate id.`);
    ids.add(m.id);
    if (!d.providers?.[m.provider]) errors.push(`${at}: unknown provider "${m.provider}".`);

    const p = m.pricing;
    if (!p || !isNum(p.input) || !isNum(p.output) || p.input < 0 || p.output < 0) errors.push(`${at}: input/output price must be non-negative numbers.`);
    else {
      if (!isNumOrNull(p.cachedInput)) errors.push(`${at}: cachedInput must be a number or null.`);
      if (!d.sources?.[p.source]) errors.push(`${at}: pricing source "${p.source}" not registered.`);
      if (p.longPrompt && !(isNum(p.longPrompt.thresholdTokens) && isNum(p.longPrompt.input) && isNum(p.longPrompt.output))) errors.push(`${at}: longPrompt tier is incomplete.`);
      if (p.scheduled && !(isStr(p.scheduled.from) && isNum(p.scheduled.input) && isNum(p.scheduled.output))) errors.push(`${at}: scheduled price is incomplete.`);
      if (p.offPeak && !(isNum(p.offPeak.input) && isNum(p.offPeak.output))) errors.push(`${at}: offPeak price is incomplete.`);
    }

    const s = m.spec;
    if (!s || !isNumOrNull(s.contextTokens) || !isNumOrNull(s.maxOutputTokens) || typeof s.imageInput !== 'boolean') errors.push(`${at}: spec is malformed.`);
    else if (!d.sources?.[s.source]) errors.push(`${at}: spec source "${s.source}" not registered.`);

    if (m.aa !== null) {
      if (!m.aa || !isNum(m.aa.index) || !isNum(m.aa.costPerTask) || !isNum(m.aa.minutesPerTask)) errors.push(`${at}: aa must be null or complete.`);
      else if (m.aa.index < 0 || m.aa.index > 100) errors.push(`${at}: aa.index out of 0–100.`);
    }

    if (!m.arenaScores) errors.push(`${at}: arenaScores missing (run npm run data:build).`);
    else {
      for (const arena of ['text', 'vision', 'webdev'] as const) {
        const cats = m.arenaScores[arena];
        if (cats === null) continue;
        for (const [cat, sc] of Object.entries(cats ?? {})) {
          if (!isNum(sc.rating) || !isNum(sc.lower) || !isNum(sc.upper) || sc.lower > sc.rating || sc.upper < sc.rating) {
            errors.push(`${at}: arena ${arena}/${cat} has an invalid rating or interval.`);
          }
        }
      }
    }
  }
  return errors;
}
