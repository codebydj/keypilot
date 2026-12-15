export function Badge({ children, color = 'var(--kp-accent)', bg = 'var(--kp-bg-subtle)', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-2 text-[11px] font-extrabold tracking-wide ${className}`}
      style={{
        backgroundColor: bg,
        borderColor: 'var(--kp-border-strong)',
        color,
      }}
    >
      {children}
    </span>
  );
}
