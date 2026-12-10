// Every number the app can plot or rank lives here, with its source, direction and
// a plain-English description. Measures from different sources are never combined
// into one score except in the Decision lab, which is labelled as a personal heuristic.
import type { ArenaId, ArenaScore, Model } from '../data/schema';
import { blendedPrice } from './cost';
import { t } from './i18n';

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

type Text = [en: string, es: string];
const ARENA_LABELS: Record<string, { label: Text; description: Text }> = {
  'text.overall': { label: ['Overall chat preference', 'Preferencia general en chat'], description: ['Which answer people preferred in blind, side-by-side chats.', 'Qué respuesta prefirió la gente en chats a ciegas, lado a lado.'] },
  'text.coding': { label: ['Coding chats', 'Chats de programación'], description: ['Blind votes on prompts that ask for code.', 'Votos a ciegas en pedidos de código.'] },
  'text.creative_writing': { label: ['Creative writing', 'Escritura creativa'], description: ['Blind votes on stories, poems and other creative prompts.', 'Votos a ciegas en cuentos, poemas y otros textos creativos.'] },
  'text.hard_prompts': { label: ['Hard prompts', 'Pedidos difíciles'], description: ['Blind votes on complex, demanding prompts.', 'Votos a ciegas en pedidos complejos y exigentes.'] },
  'text.math': { label: ['Math', 'Matemática'], description: ['Blind votes on math prompts.', 'Votos a ciegas en pedidos de matemática.'] },
  'text.instruction_following': { label: ['Following instructions', 'Seguir instrucciones'], description: ['Blind votes on prompts with explicit rules to respect.', 'Votos a ciegas en pedidos con reglas explícitas.'] },
  'text.multi_turn': { label: ['Long conversations', 'Conversaciones largas'], description: ['Blind votes on chats with more than one turn.', 'Votos a ciegas en chats de más de un turno.'] },
  'text.longer_query': { label: ['Long questions', 'Preguntas largas'], description: ['Blind votes on prompts of 500 tokens or more.', 'Votos a ciegas en pedidos de 500 tokens o más.'] },
  'text.non_english': { label: ['Non-English prompts', 'Pedidos en otros idiomas'], description: ['Blind votes on prompts not written in English.', 'Votos a ciegas en pedidos que no están en inglés.'] },
  'text.expert': { label: ['Expert questions', 'Preguntas de experto'], description: ['Blind votes on prompts that need professional knowledge.', 'Votos a ciegas en pedidos que requieren saber profesional.'] },
  'vision.overall': { label: ['Understanding images', 'Entender imágenes'], description: ['Blind votes on prompts that include an image.', 'Votos a ciegas en pedidos que incluyen una imagen.'] },
  'webdev.overall': { label: ['Building web apps', 'Crear apps web'], description: ['Blind votes on generated, runnable web apps.', 'Votos a ciegas en apps web generadas y funcionando.'] },
};

function arenaMeasure(arenaId: ArenaId, category: string): Measure {
  const key = `${arenaId}.${category}`;
  const meta = ARENA_LABELS[key];
  const arena = (m: Model) => m.arenaScores[arenaId]?.[category] ?? null;
  return {
    id: `arena.${key}`,
    get label() {
      return t(...meta.label);
    },
    source: 'arena',
    better: 'higher',
    get unit() {
      return t('Arena rating', 'nota de Arena');
    },
    get description() {
      return t(...meta.description);
    },
    get: (m) => arena(m)?.rating ?? null,
    arena,
    arenaId,
    category,
  };
}

export const MEASURES: Measure[] = [
  {
    id: 'aa.index',
    get label() {
      return t('Intelligence Index', 'Índice de inteligencia');
    },
    source: 'aa',
    better: 'higher',
    get unit() {
      return t('index, 0–100', 'índice, 0–100');
    },
    get description() {
      return t('Nine tests of knowledge work, coding, science and reasoning, run by Artificial Analysis on every model.', 'Nueve pruebas de trabajo de conocimiento, programación, ciencia y razonamiento, que Artificial Analysis corre en cada modelo.');
    },
    get: (m) => m.aa?.index ?? null,
  },
  {
    id: 'aa.cost',
    get label() {
      return t('Cost to run the index', 'Costo de correr el índice');
    },
    source: 'aa',
    better: 'lower',
    get unit() {
      return t('US$ per task', 'US$ por tarea');
    },
    get description() {
      return t('Average cost per task, including the tokens a model spends thinking.', 'Costo promedio por tarea, incluidos los tokens que el modelo gasta pensando.');
    },
    get: (m) => m.aa?.costPerTask ?? null,
  },
  {
    id: 'aa.time',
    get label() {
      return t('Time per index task', 'Tiempo por tarea');
    },
    source: 'aa',
    better: 'lower',
    get unit() {
      return t('minutes per task', 'minutos por tarea');
    },
    get description() {
      return t('Average minutes per task in the Artificial Analysis run.', 'Minutos promedio por tarea en la corrida de Artificial Analysis.');
    },
    get: (m) => m.aa?.minutesPerTask ?? null,
  },
  ...Object.keys(ARENA_LABELS).map((k) => {
    const [a, c] = k.split('.') as [ArenaId, string];
    return arenaMeasure(a, c);
  }),
  {
    id: 'price.blended',
    get label() {
      return t('Blended list price', 'Precio combinado');
    },
    source: 'price',
    better: 'lower',
    get unit() {
      return t('US$ per 1M tokens', 'US$ por 1M tokens');
    },
    get description() {
      return t('List price for 3 input tokens per 1 output token. Your real mix may differ.', 'Precio de lista para 3 tokens de entrada por 1 de salida. Tu uso real puede variar.');
    },
    get: (m) => blendedPrice(m),
  },
  {
    id: 'price.input',
    get label() {
      return t('Input price', 'Precio de entrada');
    },
    source: 'price',
    better: 'lower',
    get unit() {
      return t('US$ per 1M tokens', 'US$ por 1M tokens');
    },
    get description() {
      return t('Official price for tokens you send.', 'Precio oficial de los tokens que enviás.');
    },
    get: (m) => m.pricing.input,
  },
  {
    id: 'price.output',
    get label() {
      return t('Output price', 'Precio de salida');
    },
    source: 'price',
    better: 'lower',
    get unit() {
      return t('US$ per 1M tokens', 'US$ por 1M tokens');
    },
    get description() {
      return t('Official price for tokens the model writes.', 'Precio oficial de los tokens que escribe el modelo.');
    },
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
const task = (id: string, label: Text, blurb: Text, measures: string[]): Task => ({
  id,
  get label() {
    return t(...label);
  },
  get blurb() {
    return t(...blurb);
  },
  measures,
});

export const TASKS: Task[] = [
  task('general', ['Everyday assistant', 'Asistente diario'], ['Questions, summaries and drafts.', 'Preguntas, resúmenes y borradores.'], ['arena.text.overall', 'arena.text.instruction_following', 'arena.text.multi_turn', 'arena.text.longer_query']),
  task('coding', ['Coding', 'Programar'], ['Write, fix and explain code.', 'Escribir, corregir y explicar código.'], ['arena.text.coding', 'arena.webdev.overall']),
  task('writing', ['Writing', 'Escribir'], ['Stories, copy and creative text.', 'Cuentos, textos y contenido creativo.'], ['arena.text.creative_writing']),
  task('analysis', ['Analysis', 'Analizar'], ['Hard reasoning, math, expert questions.', 'Razonamiento difícil, matemática, preguntas de experto.'], ['arena.text.hard_prompts', 'arena.text.math', 'arena.text.expert']),
  task('images', ['Images', 'Imágenes'], ['Read charts, screenshots and photos.', 'Leer gráficos, capturas y fotos.'], ['arena.vision.overall']),
  task('languages', ['Other languages', 'Otros idiomas'], ['Prompts not written in English.', 'Pedidos que no están en inglés.'], ['arena.text.non_english']),
];
export const taskById = (id: string | null) => TASKS.find((t) => t.id === id) ?? TASKS[0];

export const SOURCE_LABEL: Record<MeasureSource, string> = {
  aa: 'Artificial Analysis',
  arena: 'LMArena',
  get price() {
    return t('Official price lists', 'Precios oficiales');
  },
};
