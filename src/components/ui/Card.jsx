import { motion, useReducedMotion } from 'framer-motion';

export function Card({
  children,
  className = '',
  style = {},
  as = 'div',
  level = 'flat', // 'flat' | 'raised' | 'hero'
  interactive = false,
  ...props
}) {
  const prefersReducedMotion = useReducedMotion();
  const levelClass =
    level === 'hero'
      ? 'kp-glass-hero'
      : level === 'raised'
      ? 'kp-glass-raised'
      : 'kp-glass-panel';

  const baseStyle = {
    ...style,
  };

  if (interactive && !prefersReducedMotion) {
    const MotionTag = motion[as] || motion.div;
    return (
      <MotionTag
        whileHover={{ y: -2, scale: 1.008 }}
        whileTap={{ y: 1, scale: 0.99 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className={`${levelClass} border-solid transition-colors kp-tilt-card ${className}`}
        style={baseStyle}
        {...props}
      >
        {children}
      </MotionTag>
    );
  }

  const Component = as;
  return (
    <Component
      className={`${levelClass} border-solid transition-colors ${className}`}
      style={baseStyle}
      {...props}
    >
      {children}
    </Component>
  );
}
