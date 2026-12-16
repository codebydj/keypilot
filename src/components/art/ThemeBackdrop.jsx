import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';
import { getSceneIdForTheme } from '../../data/art/artManifest';
import { canShowScene } from '../../utils/artworkPolicy';
import { resolveSchemeForSystem } from '../../utils/artPreload';
import { Art } from './Art';

/**
 * Full-page theme background atmosphere:
 * 1. Theme-mapped anime scene (Full artwork mode)
 * 2. Readability scrim keeping background art visible behind glass cards
 */
export function ThemeBackdrop() {
  const { theme } = useTheme();
  const { settings, isFocusMode } = useApp();

  if (isFocusMode) return null;

  const artworkLevel = settings?.artworkLevel || 'full';
  if (artworkLevel === 'off') return null;

  const sceneId = getSceneIdForTheme(theme, resolveSchemeForSystem());
  const showFullScene = canShowScene(artworkLevel);

  return (
    <div
      aria-hidden="true"
      className="kp-theme-backdrop fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {showFullScene ? (
        <>
          <Art
            id={sceneId}
            variant="auto"
            decorative
            priority
            className="w-full h-full object-cover kp-scene-page"
            style={{ opacity: 0.22 }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(160deg, color-mix(in srgb, var(--kp-bg) 78%, transparent) 0%, color-mix(in srgb, var(--kp-bg) 82%, transparent) 52%, color-mix(in srgb, var(--kp-bg) 88%, transparent) 100%)',
            }}
          />
        </>
      ) : (
        <div
          className="absolute inset-0"
          style={{ background: 'var(--kp-hero-gradient)', opacity: 0.9 }}
        />
      )}
    </div>
  );
}

export default ThemeBackdrop;
