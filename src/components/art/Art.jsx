import { useEffect, useRef, useState } from 'react';
import { AnimeMascot } from '../common/AnimeMascot';
import { buildArtImageSpec, preloadActiveThemeScene } from '../../utils/artPreload';

export { preloadActiveThemeScene };

function isReducedMotionPreferred() {
  if (typeof document !== 'undefined' && document.documentElement?.dataset?.motion === 'off') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export function Art({
  id,
  variant = 'auto',
  alt,
  decorative = false,
  priority = false,
  sizes,
  className = '',
  style,
  fallbackPlaceholder = null,
  fallbackSize = 84,
  draggable = false,
  onLoad,
  onError,
  ...rest
}) {
  const spec = buildArtImageSpec(id, variant);
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  const src = spec?.resolvedSrc || null;

  useEffect(() => {
    setErrored(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  if (!spec || !spec.available || !src) {
    return fallbackPlaceholder;
  }

  if (errored) {
    if (typeof id === 'string' && id.startsWith('hana.')) {
      const expression = id.split('.')[1] || 'idle';
      return <AnimeMascot expression={expression} size={fallbackSize} className={className} />;
    }
    return null;
  }

  const reducedMotion = isReducedMotionPreferred();
  const resolvedAlt = decorative ? '' : (alt ?? spec.label ?? '');
  const resolvedSizes = sizes || (spec.srcSet ? '(max-width: 768px) 100vw, 100vw' : undefined);

  return (
    <img
      ref={imgRef}
      src={src}
      srcSet={spec.srcSet}
      sizes={resolvedSizes}
      width={spec.width}
      height={spec.height}
      alt={resolvedAlt}
      aria-hidden={decorative ? 'true' : undefined}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      draggable={draggable}
      className={className}
      style={{
        backgroundColor: loaded ? 'transparent' : spec.placeholder,
        opacity: loaded || priority || reducedMotion ? 1 : 0.01,
        transition: reducedMotion || priority ? 'none' : 'opacity 180ms ease-out',
        ...style,
      }}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        setErrored(true);
        onError?.(e);
      }}
      {...rest}
    />
  );
}

export default Art;
