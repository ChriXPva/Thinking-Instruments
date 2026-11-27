import { useEffect, useState } from 'react';

/**
 * Mantém o conjunto de teclas (KeyboardEvent.code) atualmente pressionadas,
 * considerando apenas os códigos informados.
 */
export function usePressedKeys(watched: string[]): Set<string> {
  const [pressed, setPressed] = useState<Set<string>>(new Set());
  const watchedKey = watched.join(',');

  useEffect(() => {
    const codes = new Set(watchedKey.split(','));

    const onDown = (e: KeyboardEvent) => {
      if (!codes.has(e.code) || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      if (e.repeat) return;
      setPressed((prev) => (prev.has(e.code) ? prev : new Set(prev).add(e.code)));
    };
    const onUp = (e: KeyboardEvent) => {
      if (!codes.has(e.code)) return;
      setPressed((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };
    const reset = () => setPressed(new Set());

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', reset);
    };
  }, [watchedKey]);

  return pressed;
}
