import { useCallback, useMemo, useState } from 'react';
import type { Hole } from '../instruments/types';

interface KeyBinding {
  code: string;
  label: string;
}

type Overrides = Record<number, KeyBinding>;

/** Teclas que não podem ser usadas nos orifícios. */
export const RESERVED_CODES = new Set([
  'Space', // soprar
  'ShiftLeft', // meio furo do polegar
  'ShiftRight',
  'Escape', // cancelar a escolha
  'Tab',
  'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'CapsLock',
]);

function load(storageKey: string): Overrides {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as Overrides) : {};
  } catch {
    return {};
  }
}

function save(storageKey: string, overrides: Overrides) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(overrides));
  } catch {
    // sem armazenamento (aba anônima etc.): vale só até fechar a página
  }
}

/** Texto amigável para uma tecla a partir do KeyboardEvent. */
export function keyLabelFromEvent(e: KeyboardEvent): string {
  const arrows: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
  if (arrows[e.code]) return arrows[e.code];
  if (e.code === 'Space') return 'Espaço';
  if (e.key.length === 1) return e.key.toUpperCase();
  return e.key;
}

/**
 * Permite que o usuário escolha a tecla de cada orifício.
 * A escolha fica salva no navegador.
 */
export function useKeyMapping(defaults: Hole[], storageKey: string) {
  const [overrides, setOverrides] = useState<Overrides>(() => load(storageKey));

  const holes = useMemo(
    () => defaults.map((h) => (overrides[h.id] ? { ...h, code: overrides[h.id].code, keyLabel: overrides[h.id].label } : h)),
    [defaults, overrides],
  );

  /** Define a tecla de um orifício. Se outra já usava essa tecla, as duas trocam. */
  const setKey = useCallback(
    (holeId: number, code: string, label: string) => {
      const current = holes.find((h) => h.id === holeId)!;
      const other = holes.find((h) => h.code === code && h.id !== holeId);
      const next: Overrides = { ...overrides, [holeId]: { code, label } };
      if (other) next[other.id] = { code: current.code, label: current.keyLabel };
      setOverrides(next);
      save(storageKey, next);
    },
    [holes, overrides, storageKey],
  );

  const reset = useCallback(() => {
    setOverrides({});
    save(storageKey, {});
  }, [storageKey]);

  const isDefault = Object.keys(overrides).every((id) => {
    const d = defaults.find((h) => h.id === Number(id));
    return d && d.code === overrides[Number(id)].code;
  });

  return { holes, setKey, reset, isDefault };
}
