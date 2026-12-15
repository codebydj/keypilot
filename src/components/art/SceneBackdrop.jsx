import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';
import { getSceneIdForTheme } from '../../data/art/artManifest';
import { canShowScene } from '../../utils/artworkPolicy';
import { resolveSchemeForSystem } from '../../utils/artPreload';
import { Art } from './Art';

export function SceneBackdrop({
  sceneId = null,
  opacity = 0.62,
  priority = false,
  className = '',
}) {
  const { theme } = useTheme();
  const { settings, isFocusMode } = useApp();

  if (isFocusMode || !canShowScene(settings?.artworkLevel || 'full')) {
    return null;
  }

  const resolvedId = sceneId || getSceneIdForTheme(theme, resolveSchemeForSystem());

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      <Art
        id={resolvedId}
        variant="auto"
        decorative
        priority={priority}
        className="w-full h-full object-cover object-center kp-scene-bg"
        style={{ opacity }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, color-mix(in srgb, var(--kp-bg-elevated) 88%, transparent) 0%, color-mix(in srgb, var(--kp-bg-elevated) 72%, transparent) 48%, color-mix(in srgb, var(--kp-bg-elevated) 22%, transparent) 100%)',
        }}
      />
    </div>
  );
}

export default SceneBackdrop;
