import { useEffect, useRef } from 'react';
import type { NoteResult } from '../instruments/types';

/** Tempo que uma nota precisa ficar estável para contar como "tocada". */
const STABLE_MS = 140;
/** Tempo de silêncio para permitir repetir a mesma nota. */
const SILENCE_MS = 100;

/**
 * Detecta quando o usuário "toca" uma nota.
 *
 * Ao trocar de dedilhado os dedos não se movem todos ao mesmo tempo, então
 * passam por dedilhados intermediários por alguns milissegundos. Por isso
 * a nota só conta depois de ficar estável por STABLE_MS. Para repetir a
 * mesma nota é preciso parar o som (soltar as teclas) e tocar de novo.
 */
export function useNoteOnsets(sounding: boolean, note: NoteResult, onOnset: (note: NoteResult) => void) {
  const lastKey = useRef<string | null>(null);
  const callback = useRef(onOnset);
  callback.current = onOnset;

  useEffect(() => {
    if (!sounding) {
      const t = setTimeout(() => {
        lastKey.current = null;
      }, SILENCE_MS);
      return () => clearTimeout(t);
    }
    const key = `${note.midi}:${note.approximate}`;
    const t = setTimeout(() => {
      if (lastKey.current === key) return;
      lastKey.current = key;
      callback.current(note);
    }, STABLE_MS);
    return () => clearTimeout(t);
  }, [sounding, note]);
}
