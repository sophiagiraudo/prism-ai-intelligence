// Pure functions behind Explore, Compare and the Decision lab. Covered by unit tests.
import type { Model, ProviderId } from '../data/schema';
import { blendedPrice } from './cost';
import { t } from './i18n';
import { getMeasure, taskById } from './measures';

/* ---------- Ties ---------- */

export interface Interval {
  id: string;
  rating: number;
  lower: number;
  upper: number;
}

/**
 * Groups models whose Arena 95% intervals overlap the group leader's interval.
 * Sorted by rating; a model joins the current group when its upper bound reaches
 * the leader's lower bound. Otherwise it starts the next group.
 */
export function tieGroups(entries: Interval[]): Interval[][] {
  const sorted = [...entries].sort((a, b) => b.rating - a.rating);
  const groups: Interval[][] = [];
  for (const e of sorted) {
    const current = groups[groups.length - 1];
    if (current && e.upper >= current[0].lower) current.push(e);
    else groups.push([e]);
  }
  return groups;
}

export const intervalsOverlap = (a: Interval, b: Interval) => a.lower <= b.upper && b.lower <= a.upper;

export function arenaIntervals(models: Model[], measureId: string): Interval[] {
  const measure = getMeasure(measureId);
  if (!measure.arena) return [];
  return models.flatMap((m) => {
    const s = measure.arena!(m);
    return s ? [{ id: m.id, rating: s.rating, lower: s.lower, upper: s.upper }] : [];
  });
}

/* ---------- Filters ---------- */

export interface Filters {
  providers: ProviderId[];
  imageInput: boolean;
  openWeights: boolean;
  maxBlended: number | null;
}

export function filterModels(models: Model[], f: Filters): Model[] {
  return models.filter(
    (m) =>
      f.providers.includes(m.provider) &&
      (!f.imageInput || m.spec.imageInput) &&
      (!f.openWeights || m.openWeights) &&
      (f.maxBlended === null || blendedPrice(m) <= f.maxBlended),
  );
}

/* ---------- Decision lab ---------- */

export type CriterionId = 'quality' | 'preference' | 'price' | 'speed' | 'context' | 'images';

export interface Criterion {
  id: CriterionId;
  label: string;
  help: string;
  better: 'higher' | 'lower';
  log?: boolean;
  get: (m: Model, taskId: string) => number | null;
}

const crit = (id: CriterionId, label: [string, string], help: [string, string], rest: Omit<Criterion, 'id' | 'label' | 'help'>): Criterion => ({
  id,
  get label() {
    return t(...label);
  },
  get help() {
    return t(...help);
  },
  ...rest,
});

export const CRITERIA: Criterion[] = [
  crit('quality', ['Benchmark results', 'Resultados en pruebas'], ['Artificial Analysis Intelligence Index.', 'Índice de inteligencia de Artificial Analysis.'], { better: 'higher', get: (m) => m.aa?.index ?? null }),
  crit('preference', ['People’s preference for your task', 'Preferencia de la gente para tu tarea'], ['LMArena rating for the task you picked.', 'Nota de LMArena para la tarea que elegiste.'], {
    better: 'higher',
    get: (m, taskId) => getMeasure(taskById(taskId).measures[0]).get(m),
  }),
  crit('price', ['Low price', 'Precio bajo'], ['Blended list price, on a log scale.', 'Precio combinado, en escala logarítmica.'], { better: 'lower', log: true, get: (m) => blendedPrice(m) }),
  crit('speed', ['Speed', 'Velocidad'], ['Minutes per benchmark task.', 'Minutos por tarea de prueba.'], { better: 'lower', get: (m) => m.aa?.minutesPerTask ?? null }),
  crit('context', ['Long inputs', 'Textos largos'], ['Context window, on a log scale.', 'Ventana de contexto, en escala logarítmica.'], { better: 'higher', log: true, get: (m) => m.spec.contextTokens }),
  crit('images', ['Accepts images', 'Acepta imágenes'], ['Whether it can read images.', 'Si puede leer imágenes.'], { better: 'higher', get: (m) => (m.spec.imageInput ? 1 : 0) }),
];

export type Weights = Record<CriterionId, number>;
export const DEFAULT_WEIGHTS: Weights = { quality: 3, preference: 3, price: 2, speed: 1, context: 0, images: 0 };

export interface ScorePart {
  criterion: CriterionId;
  weight: number;
  raw: number | null;
  normalized: number | null;
}

export interface ScoredModel {
  model: Model;
  score: number;
  coverage: number;
  parts: ScorePart[];
}

/**
 * score = Σ(weight × normalized) / Σ(weight of criteria with data).
 * normalized is min–max within the models shown (0 worst, 1 best).
 * Missing values are skipped, not imputed; coverage reports how much weight had data.
 */
export function scoreModels(models: Model[], weights: Weights, taskId: string): ScoredModel[] {
  const active = CRITERIA.filter((c) => weights[c.id] > 0);
  const totalWeight = active.reduce((s, c) => s + weights[c.id], 0);

  const ranges = new Map<CriterionId, [number, number]>();
  for (const c of active) {
    const vals = models.map((m) => c.get(m, taskId)).filter((v): v is number => v !== null).map((v) => (c.log ? Math.log10(v) : v));
    if (vals.length) ranges.set(c.id, [Math.min(...vals), Math.max(...vals)]);
  }

  return models
    .map((model) => {
      let sum = 0;
      let covered = 0;
      const parts: ScorePart[] = CRITERIA.map((c) => {
        const raw = c.get(model, taskId);
        const range = ranges.get(c.id);
        if (!active.includes(c) || raw === null || !range) return { criterion: c.id, weight: weights[c.id], raw, normalized: null };
        const v = c.log ? Math.log10(raw) : raw;
        const [lo, hi] = range;
        let n = hi === lo ? 1 : (v - lo) / (hi - lo);
        if (c.better === 'lower') n = hi === lo ? 1 : 1 - n;
        sum += n * weights[c.id];
        covered += weights[c.id];
        return { criterion: c.id, weight: weights[c.id], raw, normalized: n };
      });
      return {
        model,
        score: covered ? (sum / covered) * 100 : 0,
        coverage: totalWeight ? covered / totalWeight : 0,
        parts,
      };
    })
    .sort((a, b) => b.score - a.score || b.coverage - a.coverage);
}

/* ---------- CSV ---------- */

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows
    .map((r) =>
      r
        .map((v) => {
          if (v === null || v === undefined) return '';
          const s = String(v);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(','),
    )
    .join('\n');
}

export function downloadText(filename: string, text: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
