import { motion, useReducedMotion } from 'framer-motion';

export function Card({
  children,
  className = '',
  style = {},
  as = 'div',
  interactive = false,
  ...props
}) {
  const prefersReducedMotion = useReducedMotion();
  const baseStyle = {
    backgroundColor: 'var(--kp-bg-elevated)',
    borderColor: 'var(--kp-border-strong)',
    borderWidth: 'var(--kp-outline-width)',
    borderRadius: 'var(--kp-radius-card)',
    boxShadow: 'var(--kp-offset-shadow)',
    ...style,
  };

  if (interactive && !prefersReducedMotion) {
    const MotionTag = motion[as] || motion.div;
    return (
      <MotionTag
        whileHover={{ y: -2, scale: 1.008 }}
        whileTap={{ y: 1, scale: 0.99 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className={`border-solid transition-colors kp-tilt-card ${className}`}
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
      className={`border-solid transition-colors ${className}`}
      style={baseStyle}
      {...props}
    >
      {children}
    </Component>
  );
}
