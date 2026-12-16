import { useApp } from '../../context/AppContext';
import { canShowBanner } from '../../utils/artworkPolicy';
import { Art } from './Art';

export function BannerStrip({
  bannerId,
  quiet = false,
  mode = 'header', // 'header' | 'chapter'
  heightClass = 'min-h-24 py-3',
  className = '',
  children = null,
}) {
  const { settings, isFocusMode } = useApp();
  const showArtwork = !isFocusMode && canShowBanner(settings?.artworkLevel || 'full');

  if (!showArtwork || !bannerId) {
    return children ? <div className={className}>{children}</div> : null;
  }

  const scrimGradient =
    mode === 'chapter'
      ? 'linear-gradient(180deg, color-mix(in srgb, var(--kp-bg-elevated) 14%, transparent) 0%, color-mix(in srgb, var(--kp-bg-elevated) 26%, transparent) 68%, color-mix(in srgb, var(--kp-bg-elevated) 68%, transparent) 100%)'
      : 'linear-gradient(92deg, color-mix(in srgb, var(--kp-bg-elevated) 86%, transparent) 0%, color-mix(in srgb, var(--kp-bg-elevated) 66%, transparent) 50%, color-mix(in srgb, var(--kp-bg-elevated) 18%, transparent) 100%)';

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border transition-shadow duration-200 ${heightClass} ${className}`}
      style={{
        borderColor: 'var(--kp-glass-border)',
        backgroundColor: 'var(--kp-bg-subtle)',
      }}
    >
      <Art
        id={bannerId}
        variant="main"
        decorative
        className="absolute inset-0 w-full h-full object-cover object-center select-none transition-opacity duration-200 group-hover:opacity-95"
        style={{ opacity: quiet ? 0.56 : 0.9 }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-200 group-hover:opacity-90"
        style={{ background: scrimGradient }}
      />
      {children && (
        <div
          className={`relative z-10 h-full w-full flex px-3.5 ${
            mode === 'chapter' ? 'items-start pt-2.5' : 'items-center'
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export default BannerStrip;
