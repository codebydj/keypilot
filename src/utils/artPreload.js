import { ART_MANIFEST, getArtEntry, getSceneIdForTheme } from '../data/art/artManifest.js';

const preloadedSceneUrls = new Set();

export function resolveSchemeForSystem() {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function getScenePreloadUrl(theme, resolvedScheme = resolveSchemeForSystem(), viewportWidth = null) {
  const sceneId = getSceneIdForTheme(theme, resolvedScheme);
  const entry = ART_MANIFEST[sceneId];
  if (!entry || !entry.available) {
    return { sceneId, url: null, entry: null };
  }
  const vw =
    viewportWidth ??
    (typeof window !== 'undefined' ? window.innerWidth : 1366);
  const useSmall = Boolean(entry.smSrc && vw > 0 && vw <= 768);
  return {
    sceneId,
    url: useSmall ? entry.smSrc : entry.src,
    entry,
  };
}

export function buildArtImageSpec(id, variant = 'auto') {
  const entry = getArtEntry(id);
  if (!entry) return null;

  if (!entry.available) {
    return { ...entry, resolvedSrc: null, srcSet: undefined };
  }

  let resolvedSrc = entry.src;
  let width = entry.width;
  let height = entry.height;

  if (variant === 'thumb' && entry.thumbSrc) {
    resolvedSrc = entry.thumbSrc;
    width = entry.thumbWidth || Math.round(entry.width * (256 / Math.max(1, entry.height)));
    height = entry.thumbHeight || 256;
  } else if (variant === 'sm' && entry.smSrc) {
    resolvedSrc = entry.smSrc;
    width = entry.smWidth || 960;
    height = entry.smHeight || 540;
  }

  let srcSet;
  if (variant === 'auto' && entry.smSrc && entry.smWidth && entry.width) {
    srcSet = `${entry.smSrc} ${entry.smWidth}w, ${entry.src} ${entry.width}w`;
  }

  return {
    ...entry,
    resolvedSrc,
    width,
    height,
    srcSet,
  };
}

/**
 * Idempotently preloads ONLY the active theme's scene on browser idle.
 * Never preloads scenes for inactive themes.
 */
export function preloadActiveThemeScene(theme, resolvedScheme = resolveSchemeForSystem()) {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return () => {};
  }
  if (typeof navigator !== 'undefined' && navigator.connection?.saveData) {
    return () => {};
  }

  const { sceneId, url } = getScenePreloadUrl(theme, resolvedScheme);
  if (!url || preloadedSceneUrls.has(url)) {
    return () => {};
  }

  let cancelled = false;

  const startLoad = () => {
    if (cancelled || document.hidden || preloadedSceneUrls.has(url)) return;
    preloadedSceneUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  };

  if (typeof window.requestIdleCallback === 'function') {
    const idleId = window.requestIdleCallback(startLoad, { timeout: 2000 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback?.(idleId);
    };
  }

  const timerId = window.setTimeout(startLoad, 350);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}

export function getPreloadedSceneUrls() {
  return Array.from(preloadedSceneUrls);
}

export function resetPreloadedSceneUrlsForTest() {
  preloadedSceneUrls.clear();
}
