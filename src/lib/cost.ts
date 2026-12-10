import type { Model, PriceSet } from '../data/schema';
import { t } from './i18n';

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
    notes.push(t(`Uses the price that starts on ${p.scheduled.from}.`, `Usa el precio que empieza el ${p.scheduled.from}.`));
  } else if (p.scheduled) {
    notes.push(t(`Price changes on ${p.scheduled.from} to $${p.scheduled.input} input / $${p.scheduled.output} output.`, `El ${p.scheduled.from} pasa a $${p.scheduled.input} entrada / $${p.scheduled.output} salida.`));
  }
  if (p.offPeak) {
    if (w.offPeak) {
      rates = p.offPeak;
      notes.push(t('Off-peak rate (half price).', 'Tarifa fuera de pico (mitad de precio).'));
    } else notes.push(t('Peak rate. Off-peak hours cost half.', 'Tarifa pico. Fuera de pico cuesta la mitad.'));
  }
  if (p.longPrompt && w.inputTokens > p.longPrompt.thresholdTokens) {
    rates = { input: p.longPrompt.input, output: p.longPrompt.output, cachedInput: rates.cachedInput };
    notes.push(t(`Prompts over ${p.longPrompt.thresholdTokens.toLocaleString('en-US')} tokens use the higher long-prompt rate.`, `Los prompts de más de ${p.longPrompt.thresholdTokens.toLocaleString('es-AR')} tokens usan la tarifa más alta.`));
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
  if (fit === 'too-long') notes.push(t('This request is longer than the documented limits for this model.', 'Este pedido supera los límites documentados del modelo.'));
  if (fit === 'unknown') notes.push(t('Context or output limit not confirmed by the sources reviewed.', 'Límite de contexto o salida no confirmado por las fuentes.'));

  return { model: m, inputRate: rates.input, outputRate: rates.output, perRequest, monthly, fit, notes };
}

export const PRESETS: { id: string; label: string; workload: Pick<Workload, 'inputTokens' | 'outputTokens' | 'requestsPerMonth'> }[] = [
  { id: 'support', get label() {
      return t('Support chatbot', 'Chatbot de soporte');
    }, workload: { inputTokens: 2_000, outputTokens: 400, requestsPerMonth: 100_000 } },
  { id: 'documents', get label() {
      return t('Long-document review', 'Revisar documentos largos');
    }, workload: { inputTokens: 150_000, outputTokens: 2_000, requestsPerMonth: 2_000 } },
  { id: 'coding', get label() {
      return t('Coding assistant', 'Asistente de código');
    }, workload: { inputTokens: 30_000, outputTokens: 4_000, requestsPerMonth: 20_000 } },
];

/** Things the calculator deliberately leaves out, shown next to every result. */
export const exclusions = () => [
  t('Prompt caching discounts (hit rates vary too much to assume).', 'Descuentos por caché (el ahorro varía demasiado para suponerlo).'),
  t('Batch discounts (usually 50% off for work that can wait 24 hours).', 'Descuentos por lote (suele ser 50% si puede esperar 24 horas).'),
  t('Built-in tools like web search, billed separately.', 'Herramientas como búsqueda web, que se cobran aparte.'),
  t('Regional or data-residency surcharges.', 'Recargos por región o residencia de datos.'),
  t('OpenAI pricing above 272K tokens of context.', 'Precios de OpenAI para más de 272K tokens de contexto.'),
  t('Tokenizer differences: the same text can count as more tokens on one model.', 'Diferencias de tokenizador: el mismo texto puede contar más tokens en un modelo.'),
  t('Thinking tokens, billed as output and dependent on effort setting.', 'Tokens de razonamiento, que se cobran como salida y dependen del nivel de esfuerzo.'),
];
