// Two-language UI (English default, Spanish on demand).
// The language is a module-level value; the app root is keyed on it, so switching
// re-renders everything and plain `t(en, es)` calls stay hook-free.
import { useSyncExternalStore } from 'react';

export type Lang = 'en' | 'es';
const KEY = 'prism-lang';

function initial(): Lang {
  try {
    return localStorage.getItem(KEY) === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

let lang: Lang = typeof window === 'undefined' ? 'en' : initial();
const listeners = new Set<() => void>();

export const getLang = () => lang;
export const locale = () => (lang === 'es' ? 'es-AR' : 'en-US');

export function setLang(next: Lang) {
  if (next === lang) return;
  lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* private mode: keep it for this visit only */
  }
  document.documentElement.lang = next;
  listeners.forEach((l) => l());
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getLang,
    () => 'en',
  );
}

/** Pick the string for the current language. */
export const t = (en: string, es: string) => (lang === 'es' ? es : en);

/** Spanish for strings that live in the dataset (taglines, notes, caveats). */
const DATA_ES: Record<string, string> = {
  "Anthropic's most capable model, for demanding reasoning and long agentic work.": 'El modelo más capaz de Anthropic, para razonamiento exigente y tareas largas de agentes.',
  'For long-running agentic coding and knowledge work.': 'Para programación con agentes y trabajo de conocimiento de largo aliento.',
  "Anthropic's balance of speed and intelligence.": 'El equilibrio de Anthropic entre velocidad e inteligencia.',
  'For high-volume, latency-sensitive work such as classification and routing.': 'Para mucho volumen y respuesta rápida, como clasificar o derivar consultas.',
  'Prompts over 100,000 tokens are billed at $0.50 input / $2.50 output per million tokens.': 'Los prompts de más de 100.000 tokens se cobran $0,50 de entrada / $2,50 de salida por millón.',
  "OpenAI's most capable model for complex reasoning and coding.": 'El modelo más capaz de OpenAI para razonamiento complejo y programación.',
  'Standard processing for context under 272K tokens; longer contexts are priced differently and are not modelled here.': 'Precio estándar para contextos de menos de 272K tokens; los más largos tienen otro precio y no se calculan acá.',
  "OpenAI's everyday model, from coding to agents at scale.": 'El modelo de uso diario de OpenAI, de programación a agentes a escala.',
  "OpenAI's most efficient model for high-volume, focused tasks.": 'El modelo más eficiente de OpenAI para tareas puntuales en volumen.',
  "Google's most capable reasoning model.": 'El modelo de razonamiento más capaz de Google.',
  'Output price includes thinking tokens. Not available on the free tier.': 'El precio de salida incluye los tokens de razonamiento. No está en el plan gratis.',
  "Google's fast, efficient model for everyday coding and agents.": 'El modelo rápido y eficiente de Google para programar y agentes del día a día.',
  'Output price includes thinking tokens.': 'El precio de salida incluye los tokens de razonamiento.',
  "Google's previous-generation Flash model for agents and enterprise workflows.": 'El Flash de la generación anterior de Google, para agentes y flujos empresariales.',
  'Promotional price through 31 Dec 2026.': 'Precio promocional hasta el 31 dic 2026.',
  'Open-weights (MIT) model with low list prices and peak/off-peak billing.': 'Modelo de pesos abiertos (MIT), barato y con tarifa según horario.',
  'Arena text and vision ratings were measured on the 2026-09-10 snapshot; the API now serves the 2026-10-17 snapshot.': 'Las notas de texto e imágenes de Arena se midieron en la versión del 2026-09-10; la API hoy sirve la del 2026-10-17.',
  'Peak rate shown (01:00–04:00 and 06:00–10:00 UTC, Mon–Fri). Off-peak is half price.': 'Se muestra la tarifa pico (01:00–04:00 y 06:00–10:00 UTC, lun–vie). Fuera de pico cuesta la mitad.',
  'Free data requires attribution to https://artificialanalysis.ai/. Values transcribed by hand from the public leaderboard; no scraping or API key used.':
    'Los datos gratuitos piden citar https://artificialanalysis.ai/. Valores copiados a mano del ranking público; sin scraping ni API key.',
  'CC-BY-4.0. Imported through the Hugging Face datasets-server API.': 'CC-BY-4.0. Importado con la API datasets-server de Hugging Face.',
  'Max, default fallback': 'Max, alternativa por defecto',
};

/** Translate a dataset string when Spanish is on; unknown strings pass through. */
export const tx = (s: string) => (lang === 'es' ? (DATA_ES[s] ?? s) : s);
