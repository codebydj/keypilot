export function IconButton({
  label,
  icon: Icon,
  onClick,
  className = '',
  style = {},
  children,
  ...props
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${className}`}
      style={{
        backgroundColor: 'var(--kp-bg-subtle)',
        borderColor: 'var(--kp-border)',
        color: 'var(--kp-text)',
        ...style,
      }}
      {...props}
    >
      {Icon ? <Icon className="w-5 h-5" aria-hidden="true" /> : children}
    </button>
  );
}
