// Every number the app can plot or rank lives here, with its source, direction and
// a plain-English description. Measures from different sources are never combined
// into one score except in the Decision lab, which is labelled as a personal heuristic.
import type { ArenaId, ArenaScore, Model } from '../data/schema';
import { blendedPrice } from './cost';

export type MeasureSource = 'aa' | 'arena' | 'price';

export interface Measure {
  id: string;
  label: string;
  source: MeasureSource;
  better: 'higher' | 'lower';
  unit: string;
  description: string;
  get: (m: Model) => number | null;
  /** Arena only: the full score with its 95% confidence interval. */
  arena?: (m: Model) => ArenaScore | null;
  arenaId?: ArenaId;
  category?: string;
}

const ARENA_LABELS: Record<string, { label: string; description: string }> = {
  'text.overall': { label: 'Overall chat preference', description: 'Which answer people preferred in blind, side-by-side chats, across all prompts.' },
  'text.coding': { label: 'Coding chats', description: 'Blind preference votes on prompts that ask for code.' },
  'text.creative_writing': { label: 'Creative writing', description: 'Blind preference votes on stories, poems and other creative prompts.' },
  'text.hard_prompts': { label: 'Hard prompts', description: 'Blind preference votes on prompts tagged as complex, specific and demanding.' },
  'text.math': { label: 'Math', description: 'Blind preference votes on math prompts.' },
  'text.instruction_following': { label: 'Following instructions', description: 'Blind preference votes on prompts with explicit constraints to respect.' },
  'text.multi_turn': { label: 'Long conversations', description: 'Blind preference votes on chats with more than one turn.' },
  'text.longer_query': { label: 'Long questions', description: 'Blind preference votes on prompts of 500 tokens or more.' },
  'text.non_english': { label: 'Non-English prompts', description: 'Blind preference votes on prompts written in languages other than English.' },
  'text.expert': { label: 'Expert questions', description: 'Blind preference votes on prompts that need professional-level knowledge.' },
  'vision.overall': { label: 'Understanding images', description: 'Blind preference votes on prompts that include an image (separate vision arena).' },
  'webdev.overall': { label: 'Building web apps', description: 'Blind preference votes on generated, runnable web apps (separate WebDev arena).' },
};

function arenaMeasure(arenaId: ArenaId, category: string): Measure {
  const key = `${arenaId}.${category}`;
  const meta = ARENA_LABELS[key];
  const arena = (m: Model) => m.arenaScores[arenaId]?.[category] ?? null;
  return {
    id: `arena.${key}`,
    label: meta.label,
    source: 'arena',
    better: 'higher',
    unit: 'Arena rating',
    description: meta.description,
    get: (m) => arena(m)?.rating ?? null,
    arena,
    arenaId,
    category,
  };
}

export const MEASURES: Measure[] = [
  {
    id: 'aa.index',
    label: 'Intelligence Index',
    source: 'aa',
    better: 'higher',
    unit: 'index, 0–100',
    description: 'Artificial Analysis Intelligence Index v5.0.2: nine evaluations of knowledge work, coding, science and general reasoning, run by the same lab on every model.',
    get: (m) => m.aa?.index ?? null,
  },
  {
    id: 'aa.cost',
    label: 'Cost to run the index',
    source: 'aa',
    better: 'lower',
    unit: 'US$ per task',
    description: 'What Artificial Analysis paid, on average, per task while running its index. Includes the tokens a model spends thinking.',
    get: (m) => m.aa?.costPerTask ?? null,
  },
  {
    id: 'aa.time',
    label: 'Time per index task',
    source: 'aa',
    better: 'lower',
    unit: 'minutes per task',
    description: 'Average minutes per task while Artificial Analysis ran its index.',
    get: (m) => m.aa?.minutesPerTask ?? null,
  },
  ...Object.keys(ARENA_LABELS).map((k) => {
    const [a, c] = k.split('.') as [ArenaId, string];
    return arenaMeasure(a, c);
  }),
  {
    id: 'price.blended',
    label: 'Blended list price',
    source: 'price',
    better: 'lower',
    unit: 'US$ per 1M tokens',
    description: 'List price for 3 input tokens and 1 output token, averaged. A convention for comparing; your real mix may differ.',
    get: (m) => blendedPrice(m),
  },
  {
    id: 'price.input',
    label: 'Input price',
    source: 'price',
    better: 'lower',
    unit: 'US$ per 1M tokens',
    description: 'Official list price for tokens you send.',
    get: (m) => m.pricing.input,
  },
  {
    id: 'price.output',
    label: 'Output price',
    source: 'price',
    better: 'lower',
    unit: 'US$ per 1M tokens',
    description: 'Official list price for tokens the model writes.',
    get: (m) => m.pricing.output,
  },
];

export const measureById = new Map(MEASURES.map((m) => [m.id, m]));
export const getMeasure = (id: string) => measureById.get(id) ?? MEASURES[0];
export const QUALITY_MEASURES = MEASURES.filter((m) => m.source !== 'price' && m.better === 'higher');
export const COST_MEASURES = MEASURES.filter((m) => m.id === 'price.blended' || m.id === 'aa.cost');

export interface Task {
  id: string;
  label: string;
  blurb: string;
  measures: string[];
}

/** Use cases mapped to the Arena categories that actually measure them. */
export const TASKS: Task[] = [
  { id: 'general', label: 'Everyday assistant', blurb: 'Questions, summaries, drafting and back-and-forth chat.', measures: ['arena.text.overall', 'arena.text.instruction_following', 'arena.text.multi_turn', 'arena.text.longer_query'] },
  { id: 'coding', label: 'Coding', blurb: 'Writing, fixing and explaining code, or building small web apps.', measures: ['arena.text.coding', 'arena.webdev.overall'] },
  { id: 'writing', label: 'Writing', blurb: 'Stories, copy and other creative text.', measures: ['arena.text.creative_writing'] },
  { id: 'analysis', label: 'Analysis', blurb: 'Hard reasoning, math and expert-level questions.', measures: ['arena.text.hard_prompts', 'arena.text.math', 'arena.text.expert'] },
  { id: 'images', label: 'Images', blurb: 'Reading charts, screenshots and photos.', measures: ['arena.vision.overall'] },
  { id: 'languages', label: 'Other languages', blurb: 'Prompts written in languages other than English.', measures: ['arena.text.non_english'] },
];
export const taskById = (id: string | null) => TASKS.find((t) => t.id === id) ?? TASKS[0];

export const SOURCE_LABEL: Record<MeasureSource, string> = {
  aa: 'Artificial Analysis',
  arena: 'LMArena',
  price: 'Official price lists',
};
