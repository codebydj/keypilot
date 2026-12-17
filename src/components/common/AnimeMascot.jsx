  import { motion, useReducedMotion } from 'framer-motion';
import { buildArtImageSpec } from '../../utils/artPreload';
import { resolveCharacterArt } from '../../data/companion/companionAssets';

const EXPRESSION_ASSET_FALLBACKS = {
  anger: 'worried',
  chibi: 'surprised',
  curious: 'surprised',
};

export function AnimeMascot({ size = 84, expression = 'idle', powerUp = false, className = '' }) {
  const prefersReducedMotion = useReducedMotion();
  const artExpression = EXPRESSION_ASSET_FALLBACKS[expression] || expression;
  const resolvedArt = resolveCharacterArt({ character: 'hana', expression: artExpression });
  const variant = size <= 96 ? 'thumb' : 'main';
  const selectedArt = buildArtImageSpec(resolvedArt.id, variant);
  const hanaArt = selectedArt?.resolvedSrc
    ? selectedArt
    : buildArtImageSpec('hana.idle', variant);
  const sparkleArt =
    powerUp || expression === 'celebrate'
      ? buildArtImageSpec('sticker.sparkle', 'thumb')
      : null;

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
      className={`relative inline-flex items-center justify-center select-none ${
        expression === 'idle' && !prefersReducedMotion ? 'kp-hana-idle-float' : ''
      } ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {hanaArt?.resolvedSrc && (
        <img
          src={hanaArt.resolvedSrc}
          width={hanaArt.width}
          height={hanaArt.height}
          alt=""
          aria-hidden="true"
          draggable="false"
          decoding="async"
          className="max-h-full max-w-full select-none object-contain"
        />
      )}
      {sparkleArt?.resolvedSrc && (
        <img
          src={sparkleArt.resolvedSrc}
          width={sparkleArt.width}
          height={sparkleArt.height}
          alt=""
          aria-hidden="true"
          draggable="false"
          decoding="async"
          className="pointer-events-none absolute -right-1 -top-1 h-auto w-[34%] object-contain"
        />
      )}
    </motion.div>
  );
}
