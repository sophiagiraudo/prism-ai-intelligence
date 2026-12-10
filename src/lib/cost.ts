import type { Model, PriceSet } from '../data/schema';

/** 3 input tokens for every output token, a common convention for comparing list prices. */
export const blendedPrice = (m: Model) => (3 * m.pricing.input + m.pricing.output) / 4;

export interface Workload {
  inputTokens: number;
  outputTokens: number;
  requestsPerMonth: number;
  /** DeepSeek bills half price outside peak hours. */
  offPeak: boolean;
  /** ISO date used to pick scheduled price changes. */
  date: string;
}

export type Fit = 'fits' | 'too-long' | 'unknown';

export interface Estimate {
  model: Model;
  inputRate: number;
  outputRate: number;
  perRequest: number;
  monthly: number;
  fit: Fit;
  notes: string[];
}

export function ratesFor(m: Model, w: Workload): { rates: PriceSet; notes: string[] } {
  const p = m.pricing;
  const notes: string[] = [];
  let rates: PriceSet = { input: p.input, output: p.output, cachedInput: p.cachedInput };
  if (p.scheduled && w.date >= p.scheduled.from) {
    rates = p.scheduled;
    notes.push(`Uses the price that starts on ${p.scheduled.from}.`);
  } else if (p.scheduled) {
    notes.push(`Price changes on ${p.scheduled.from} to $${p.scheduled.input} input / $${p.scheduled.output} output.`);
  }
  if (p.offPeak) {
    if (w.offPeak) {
      rates = p.offPeak;
      notes.push('Off-peak rate (half price).');
    } else notes.push('Peak rate. Off-peak hours cost half.');
  }
  if (p.longPrompt && w.inputTokens > p.longPrompt.thresholdTokens) {
    rates = { input: p.longPrompt.input, output: p.longPrompt.output, cachedInput: rates.cachedInput };
    notes.push(`Prompts over ${p.longPrompt.thresholdTokens.toLocaleString('en-US')} tokens use the higher long-prompt rate.`);
  }
  return { rates, notes };
}

export function estimate(m: Model, w: Workload): Estimate {
  const { rates, notes } = ratesFor(m, w);
  const inTok = Math.max(0, w.inputTokens);
  const outTok = Math.max(0, w.outputTokens);
  const perRequest = (inTok * rates.input + outTok * rates.output) / 1_000_000;
  const monthly = perRequest * Math.max(0, w.requestsPerMonth);

  let fit: Fit = 'fits';
  const ctx = m.spec.contextTokens;
  const maxOut = m.spec.maxOutputTokens;
  if (ctx === null || maxOut === null) fit = 'unknown';
  if ((ctx !== null && inTok + outTok > ctx) || (maxOut !== null && outTok > maxOut)) fit = 'too-long';
  if (fit === 'too-long') notes.push('This request is longer than the documented limits for this model.');
  if (fit === 'unknown') notes.push('Context or output limit not confirmed by the sources reviewed.');

  return { model: m, inputRate: rates.input, outputRate: rates.output, perRequest, monthly, fit, notes };
}

export const PRESETS: { id: string; label: string; workload: Pick<Workload, 'inputTokens' | 'outputTokens' | 'requestsPerMonth'> }[] = [
  { id: 'support', label: 'Support chatbot', workload: { inputTokens: 2_000, outputTokens: 400, requestsPerMonth: 100_000 } },
  { id: 'documents', label: 'Long-document review', workload: { inputTokens: 150_000, outputTokens: 2_000, requestsPerMonth: 2_000 } },
  { id: 'coding', label: 'Coding assistant', workload: { inputTokens: 30_000, outputTokens: 4_000, requestsPerMonth: 20_000 } },
];

/** Things the calculator deliberately leaves out, shown next to every result. */
export const EXCLUSIONS = [
  'Prompt caching discounts (cached input prices are listed in Compare, but cache hit rates vary too much to assume).',
  'Batch processing discounts (usually 50% off for work that can wait up to 24 hours).',
  'Built-in tools such as web search or code execution, which are billed separately.',
  'Regional or data-residency surcharges (for example +10% on some providers).',
  'OpenAI long-context pricing above 272K tokens of context, which is not listed for every model.',
  'Tokenizer differences: the same text can count as more tokens on one model than another (Anthropic notes about 30% more on its newer tokenizer).',
  'Thinking tokens a model spends before answering, which are billed as output and vary by effort setting.',
];
