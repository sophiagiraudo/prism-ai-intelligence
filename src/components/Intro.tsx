import { useEffect, useState } from 'react';
import { PrismMark, Wordmark } from './ui';

const KEY = 'prism-intro';

/** Plays once per browser session, never with reduced motion. */
function shouldPlay() {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (sessionStorage.getItem(KEY)) return false;
    sessionStorage.setItem(KEY, '1');
    return true;
  } catch {
    return false;
  }
}

/** Entry animation: the orb appears, then blooms into the page and the hero photo. */
export function useIntro() {
  const [playing] = useState(shouldPlay);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => setDone(true), 2200);
    return () => window.clearTimeout(id);
  }, [playing]);
  return { playing, overlay: playing && !done };
}

export function Intro() {
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-lockup">
        <PrismMark size={84} className="intro-mark" />
        <Wordmark className="intro-word" />
      </div>
    </div>
  );
}
