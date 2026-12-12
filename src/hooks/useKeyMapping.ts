import { useCallback, useMemo, useState } from 'react';
import { SECOND_HOLE_ID, isDoubleHole, keySlots, type Hole } from '../instruments/types';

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

  // Uma entrada por tecla: orifícios duplos têm duas (ver keySlots)
  const defaultSlots = useMemo(() => keySlots(defaults), [defaults]);

  const slots = useMemo(
    () =>
      defaultSlots.map((s) => (overrides[s.id] ? { ...s, code: overrides[s.id].code, keyLabel: overrides[s.id].label } : s)),
    [defaultSlots, overrides],
  );

  /** Os orifícios com as teclas escolhidas aplicadas (inclusive a do furo menor). */
  const holes = useMemo(
    () =>
      defaults.map((h) => {
        const main = slots.find((s) => s.id === h.id)!;
        const withMain = { ...h, code: main.code, keyLabel: main.keyLabel };
        if (!isDoubleHole(h)) return withMain;
        const second = slots.find((s) => s.id === SECOND_HOLE_ID(h.id))!;
        return { ...withMain, code2: second.code, keyLabel2: second.keyLabel };
      }),
    [defaults, slots],
  );

  /** Define a tecla de uma posição. Se outra já usava essa tecla, as duas trocam. */
  const setKey = useCallback(
    (slotId: number, code: string, label: string) => {
      const current = slots.find((s) => s.id === slotId)!;
      const other = slots.find((s) => s.code === code && s.id !== slotId);
      const next: Overrides = { ...overrides, [slotId]: { code, label } };
      if (other) next[other.id] = { code: current.code, label: current.keyLabel };
      setOverrides(next);
      save(storageKey, next);
    },
    [slots, overrides, storageKey],
  );

  const reset = useCallback(() => {
    setOverrides({});
    save(storageKey, {});
  }, [storageKey]);

  const isDefault = Object.keys(overrides).every((id) => {
    const d = defaultSlots.find((s) => s.id === Number(id));
    return d && d.code === overrides[Number(id)].code;
  });

  return { holes, slots, defaultSlots, setKey, reset, isDefault };
}
