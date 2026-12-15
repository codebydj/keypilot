import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

export function useVisualEffects() {
  const { settings } = useApp();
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

  const configured = settings.visualEffects || 'full';
  const effectiveLevel = prefersReduced ? 'off' : configured;

  return {
    configured,
    prefersReduced,
    effectiveLevel, // 'full' | 'reduced' | 'off'
  };
}
