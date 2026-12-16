import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { FOCUS_ALLOWED_EFFECTS, resolveMotionState } from '../utils/motionState';

export { FOCUS_ALLOWED_EFFECTS, resolveMotionState };

export function useMotion() {
  const { settings, isFocusMode } = useApp();
  const location = useLocation();
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setPrefersReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isResultRoute = location.pathname.endsWith('/result');

  const motionState = useMemo(
    () =>
      resolveMotionState({
        visualEffects: settings.visualEffects,
        prefersReduced,
        isFocusMode,
        isResultRoute,
        companionMotion: settings.companionMotion !== false,
        celebrationEffects: settings.celebrationEffects !== false,
      }),
    [
      settings.visualEffects,
      prefersReduced,
      isFocusMode,
      isResultRoute,
      settings.companionMotion,
      settings.celebrationEffects,
    ]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.motion = motionState.effectiveLevel;
  }, [motionState.effectiveLevel]);

  return motionState;
}
