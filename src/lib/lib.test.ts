import { describe, expect, it } from 'vitest';
import raw from '../data/dataset.json';
import { models, modelById } from '../data';
import { validateDataset } from '../data/schema';
import { DEFAULT_WEIGHTS, filterModels, scoreModels, tieGroups, toCsv } from './analysis';
import { blendedPrice, estimate, type Workload } from './cost';
import { parseHash, href } from './router';

const base: Workload = { inputTokens: 1_000_000, outputTokens: 1_000_000, requestsPerMonth: 1, offPeak: false, date: '2026-12-09' };
const m = (id: string) => modelById.get(id)!;

describe('dataset', () => {
  it('passes validation', () => {
    expect(validateDataset(raw)).toEqual([]);
    expect(models).toHaveLength(11);
  });

  it('reports broken records instead of accepting them', () => {
    const broken = structuredClone(raw) as { models: { pricing: { input: unknown } }[] };
    broken.models[0].pricing.input = 'free';
    expect(validateDataset(broken).join(' ')).toMatch(/price/);
    expect(validateDataset(null)).toHaveLength(1);
  });
});

describe('cost calculator', () => {
  it('charges input and output separately at list price', () => {
    const e = estimate(m('claude-sonnet-5-5'), base);
    expect(e.perRequest).toBeCloseTo(2 + 10);
  });

  it('multiplies by monthly requests', () => {
    const e = estimate(m('gpt-6-luna'), { ...base, inputTokens: 2_000, outputTokens: 500, requestsPerMonth: 100_000 });
    expect(e.perRequest).toBeCloseTo((2_000 * 0.1 + 500 * 0.5) / 1e6);
    expect(e.monthly).toBeCloseTo(e.perRequest * 100_000);
  });

  it('applies the long-prompt tier only above the threshold', () => {
    const haiku = m('claude-haiku-5-5');
    expect(estimate(haiku, { ...base, inputTokens: 100_000, outputTokens: 0 }).inputRate).toBe(0.1);
    expect(estimate(haiku, { ...base, inputTokens: 100_001, outputTokens: 0 }).inputRate).toBe(0.5);
  });

  it('uses DeepSeek off-peak prices only when asked', () => {
    const ds = m('deepseek-v4-1-flash');
    expect(estimate(ds, base).inputRate).toBe(0.3);
    expect(estimate(ds, { ...base, offPeak: true }).inputRate).toBe(0.15);
  });

  it('switches to scheduled prices from their start date', () => {
    const flash = m('gemini-3-8-flash');
    expect(estimate(flash, { ...base, date: '2026-12-31' }).inputRate).toBe(0.75);
    expect(estimate(flash, { ...base, date: '2027-01-01' }).inputRate).toBe(1.5);
  });

  it('flags requests beyond documented limits and unknown limits', () => {
    expect(estimate(m('claude-haiku-5-5'), { ...base, inputTokens: 2_000_000, outputTokens: 10 }).fit).toBe('too-long');
    expect(estimate(m('gemini-3-8-flash'), { ...base, inputTokens: 10, outputTokens: 10 }).fit).toBe('unknown');
    expect(estimate(m('gpt-6-luna'), { ...base, inputTokens: 10, outputTokens: 10 }).fit).toBe('fits');
  });

  it('treats negative inputs as zero', () => {
    expect(estimate(m('gpt-6-luna'), { ...base, inputTokens: -5, outputTokens: -5, requestsPerMonth: -1 }).monthly).toBe(0);
  });

  it('blends price 3:1', () => {
    expect(blendedPrice(m('claude-sonnet-5-5'))).toBeCloseTo((3 * 2 + 10) / 4);
  });
});

describe('filters', () => {
  const all = { providers: ['anthropic', 'openai', 'google', 'deepseek'] as const, imageInput: false, openWeights: false, maxBlended: null };

  it('keeps everything with no constraints', () => {
    expect(filterModels(models, { ...all, providers: [...all.providers] })).toHaveLength(11);
  });

  it('filters by provider, open weights and price', () => {
    expect(filterModels(models, { ...all, providers: ['google'] }).map((x) => x.provider)).toEqual(['google', 'google', 'google']);
    expect(filterModels(models, { ...all, providers: [...all.providers], openWeights: true }).map((x) => x.id)).toEqual(['deepseek-v4-1-flash']);
    const cheap = filterModels(models, { ...all, providers: [...all.providers], maxBlended: 1 });
    expect(cheap.every((x) => blendedPrice(x) <= 1)).toBe(true);
    expect(cheap.length).toBeGreaterThan(0);
  });
});

describe('ties', () => {
  it('groups overlapping intervals with the leader', () => {
    const groups = tieGroups([
      { id: 'a', rating: 1500, lower: 1490, upper: 1510 },
      { id: 'b', rating: 1495, lower: 1485, upper: 1505 },
      { id: 'c', rating: 1470, lower: 1460, upper: 1480 },
    ]);
    expect(groups.map((g) => g.map((e) => e.id))).toEqual([['a', 'b'], ['c']]);
  });
});

describe('decision lab scoring', () => {
  it('ranks within 0–100 and reports coverage for missing data', () => {
    const scored = scoreModels(models, DEFAULT_WEIGHTS, 'general');
    for (const s of scored) {
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(100);
    }
    const flash = scored.find((s) => s.model.id === 'gemini-3-8-flash')!;
    // No Artificial Analysis data: quality (3) and speed (1) are skipped out of 9.
    expect(flash.coverage).toBeCloseTo(5 / 9);
  });

  it('puts the cheapest model first when only price matters', () => {
    const scored = scoreModels(models, { quality: 0, preference: 0, price: 1, speed: 0, context: 0, images: 0 }, 'general');
    const cheapest = [...models].sort((a, b) => blendedPrice(a) - blendedPrice(b))[0];
    expect(blendedPrice(scored[0].model)).toBe(blendedPrice(cheapest));
    expect(scored[0].score).toBe(100);
  });
});

describe('router and csv', () => {
  it('parses and builds hash routes', () => {
    const r = parseHash('#/explore?y=aa.index&p=anthropic,google');
    expect(r.id).toBe('explore');
    expect(r.params.get('p')).toBe('anthropic,google');
    expect(parseHash('#/nope').id).toBe('missing');
    expect(parseHash('').id).toBe('overview');
    expect(href('compare', { m: 'a,b', x: null })).toBe('#/compare?m=a,b');
  });

  it('escapes csv values', () => {
    expect(toCsv([['a,b', 'say "hi"', null, 3]])).toBe('"a,b","say ""hi""",,3');
  });
});
