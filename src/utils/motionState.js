export const FOCUS_ALLOWED_EFFECTS = [
  'combo-flame',
  'key-ripple',
  'word-pop',
  'smooth-caret',
  'error-cross',
  'combo-sfx',
];

const FOCUS_ALLOWED_SET = new Set(FOCUS_ALLOWED_EFFECTS);

export function resolveMotionState({
  visualEffects = 'full',
  prefersReduced = false,
  isFocusMode = false,
  isResultRoute = false,
  companionMotion = true,
  celebrationEffects = true,
} = {}) {
  const configured = ['full', 'reduced', 'off'].includes(visualEffects) ? visualEffects : 'full';
  const effectiveLevel =
    configured === 'off' ? 'off' : prefersReduced ? 'reduced' : configured;

  const isOff = effectiveLevel === 'off';
  const isFull = effectiveLevel === 'full';
  const isPracticeOrResult = Boolean(isFocusMode || isResultRoute);

  return {
    configured,
    prefersReduced: Boolean(prefersReduced),
    effectiveLevel,
    isFocusMode: Boolean(isFocusMode),
    isResultRoute: Boolean(isResultRoute),
    allowAmbient: !isPracticeOrResult && isFull,
    allowParallax: !isPracticeOrResult && isFull,
    allowTilt: !isPracticeOrResult && isFull,
    allowAuraAndRibbons: !isPracticeOrResult && !isOff && celebrationEffects !== false,
    allowPageTransitions: !isPracticeOrResult && isFull,
    allowCompanionMotion: !isFocusMode && !isOff && companionMotion !== false,
    allowCelebrations: !isOff && celebrationEffects !== false,
    allowResultEntrance: Boolean(isResultRoute) && !isOff && celebrationEffects !== false,
    allowFocusEffects: !isOff,
    allowedFocusEffectNames: FOCUS_ALLOWED_EFFECTS,
    isFocusEffectAllowed(effectName) {
      return !isOff && FOCUS_ALLOWED_SET.has(effectName);
    },
    isNonFocusEffectAllowed(effectName) {
      if (isPracticeOrResult || isOff) return false;
      if (['ambient', 'parallax', 'tilt', 'page-transition'].includes(effectName)) {
        return isFull;
      }
      return true;
    },
  };
}
