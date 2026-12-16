import { useState, useEffect } from 'react';

/**
 * Tracks mobile breakpoint (< 768px) and live window.visualViewport dimensions
 * so practice screens fit cleanly above on-screen phone keyboards within 100dvh.
 */
export function useVisualViewport(mobileMaxWidth = 767) {
  const [viewport, setViewport] = useState(() => {
    if (typeof window === 'undefined') {
      return {
        height: null,
        offsetTop: 0,
        isMobileViewport: false,
        isKeyboardOpen: false,
      };
    }
    const vv = window.visualViewport;
    const isMobileViewport = window.innerWidth <= mobileMaxWidth;
    const height = vv ? Math.round(vv.height) : window.innerHeight;
    const offsetTop = vv ? Math.round(vv.offsetTop) : 0;
    const isKeyboardOpen = isMobileViewport && window.innerHeight - height > 120;
    return { height, offsetTop, isMobileViewport, isKeyboardOpen };
  });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const readViewport = () => {
      const vv = window.visualViewport;
      const isMobileViewport = window.innerWidth <= mobileMaxWidth;
      const height = vv ? Math.round(vv.height) : window.innerHeight;
      const offsetTop = vv ? Math.round(vv.offsetTop) : 0;
      const isKeyboardOpen = isMobileViewport && window.innerHeight - height > 120;

      setViewport((prev) => {
        if (
          prev.height === height &&
          prev.offsetTop === offsetTop &&
          prev.isMobileViewport === isMobileViewport &&
          prev.isKeyboardOpen === isKeyboardOpen
        ) {
          return prev;
        }
        return { height, offsetTop, isMobileViewport, isKeyboardOpen };
      });
    };

    readViewport();
    const vv = window.visualViewport;
    window.addEventListener('resize', readViewport);
    window.addEventListener('orientationchange', readViewport);
    vv?.addEventListener('resize', readViewport);
    vv?.addEventListener('scroll', readViewport);

    return () => {
      window.removeEventListener('resize', readViewport);
      window.removeEventListener('orientationchange', readViewport);
      vv?.removeEventListener('resize', readViewport);
      vv?.removeEventListener('scroll', readViewport);
    };
  }, [mobileMaxWidth]);

  return viewport;
}
