import { useSyncExternalStore } from 'react';
import { t } from '../lib/i18n';
import { href, type RouteId } from '../lib/router';
import { Icon } from './ui';

// On/off switch for the step-by-step hints, remembered between visits.
const KEY = 'prism-guide';
const listeners = new Set<() => void>();
const read = () => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};
let on = typeof window === 'undefined' ? true : read();

export function setGuide(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, next ? 'on' : 'off');
  } catch {
    /* keep for this visit */
  }
  listeners.forEach((l) => l());
}

export function useGuide() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => on,
    () => true,
  );
}

type GuidePage = 'overview' | 'explore' | 'compare' | 'decide' | 'costs';

const STEPS: Record<GuidePage, () => { steps: string[]; next?: { id: RouteId; label: string } }> = {
  overview: () => ({
    steps: [t('Pick what you need the AI for.', 'Elegí para qué querés la IA.'), t('See which models people prefer for it.', 'Mirá qué modelos prefiere la gente para eso.'), t('Compare the top ones or check the price.', 'Compará los mejores o calculá el costo.')],
    next: { id: 'explore', label: t('Explore all models', 'Explorar todos los modelos') },
  }),
  explore: () => ({
    steps: [t('Choose what to measure.', 'Elegí qué medir.'), t('Filter by company or price.', 'Filtrá por empresa o precio.'), t('Click up to 3 dots or rows.', 'Tocá hasta 3 puntos o filas.')],
    next: { id: 'compare', label: t('Compare your picks', 'Comparar los elegidos') },
  }),
  compare: () => ({
    steps: [t('Choose 2 or 3 models.', 'Elegí 2 o 3 modelos.'), t('Read strengths and limits.', 'Leé fortalezas y límites.'), t('Check the tables below.', 'Revisá las tablas de abajo.')],
    next: { id: 'decide', label: t('Rank them by your priorities', 'Ordenarlos según tus prioridades') },
  }),
  decide: () => ({
    steps: [t('Pick your task.', 'Elegí tu tarea.'), t('Move the sliders: what matters most?', 'Mové los controles: ¿qué te importa más?'), t('Read your shortlist.', 'Mirá tu ranking.')],
    next: { id: 'costs', label: t('Estimate the monthly bill', 'Calcular el costo mensual') },
  }),
  costs: () => ({
    steps: [t('Start from an example.', 'Empezá con un ejemplo.'), t('Adjust size and volume.', 'Ajustá tamaño y cantidad.'), t('Compare the monthly bill.', 'Compará el costo mensual.')],
  }),
};

/** Numbered how-to card. Matching numbers appear on the controls marked with data-step. */
export function Guide({ page }: { page: GuidePage }) {
  const visible = useGuide();
  if (!visible) return null;
  const { steps } = STEPS[page]();
  return (
    <aside className="guide" aria-label={t('How to use this page', 'Cómo usar esta página')}>
      <span className="guide-title">
        <Icon name="info" size={15} /> {t('How it works', 'Cómo se usa')}
      </span>
      <ol>
        {steps.map((s, i) => (
          <li key={s}>
            <span className="step-n">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
      <button type="button" className="guide-close" onClick={() => setGuide(false)} aria-label={t('Hide the guide', 'Ocultar la guía')}>
        <Icon name="close" size={14} />
      </button>
    </aside>
  );
}

/** "What's next" link at the end of a page, so the user always has a way forward. */
export function NextStep({ page }: { page: GuidePage }) {
  const { next } = STEPS[page]();
  if (!next) return null;
  return (
    <div className="next-step">
      <span className="muted small">{t('Next step', 'Siguiente paso')}</span>
      <a className="btn btn-primary" href={href(next.id)}>
        {next.label} <Icon name="arrow" />
      </a>
    </div>
  );
}
