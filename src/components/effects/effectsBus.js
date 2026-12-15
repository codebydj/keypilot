const listeners = new Set();

export const effectsBus = {
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  emit(event) {
    for (const fn of listeners) {
      try {
        fn(event);
      } catch {
        // Never allow an effect handler error to impact typing
      }
    }
  },
};
