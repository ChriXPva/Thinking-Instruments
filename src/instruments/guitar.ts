import type { Hole, StringInstrument } from './types';

export const ELECTRIC_GUITAR: StringInstrument = {
  id: 'guitarra',
  name: 'Guitarra',
  subtitle: 'Elétrica · afinação padrão (Mi Lá Ré Sol Si Mi)',
  body: 'eletrica',
  tone: 'eletrica',
  amp: true,
};

export const ACOUSTIC_GUITAR: StringInstrument = {
  id: 'violao',
  name: 'Violão',
  subtitle: 'Cordas de nylon · afinação padrão (Mi Lá Ré Sol Si Mi)',
  body: 'violao',
  tone: 'nylon',
  amp: false,
};

/**
 * Guitarra no teclado, desenhada em pé como num diagrama de acordes:
 * as cordas são colunas e as casas são linhas.
 *
 * Mão esquerda — braço (cada COLUNA do teclado é uma corda):
 *
 *            corda: 6  5  4  3  2  1
 *   1ª fileira:     1  2  3  4  5  6     ← casa mais perto da cabeça
 *   2ª fileira:     Q  W  E  R  T  Y
 *   3ª fileira:     A  S  D  F  G  H
 *   4ª fileira:     Z  X  C  V  B  N
 *
 * Mão direita — tocar cada corda: J K L Ç ~ ]  (corda 6 → corda 1)
 * Espaço = palhetada em todas as cordas · Enter = abafar · ← → = mudar de posição
 */

/** Afinação padrão, da corda 6 (Mi grave) à corda 1 (Mi agudo). */
export const GUITAR_TUNING = [40, 45, 50, 55, 59, 64];
export const STRING_COUNT = 6;
/** Quantas casas cabem na janela do braço ao mesmo tempo. */
export const FRET_ROWS = 4;
export const MAX_POSITION = 12; // janela pode ir até as casas 12–15

const GRID_CODES: [string, string][][] = [
  [['Digit1', '1'], ['KeyQ', 'Q'], ['KeyA', 'A'], ['KeyZ', 'Z']],
  [['Digit2', '2'], ['KeyW', 'W'], ['KeyS', 'S'], ['KeyX', 'X']],
  [['Digit3', '3'], ['KeyE', 'E'], ['KeyD', 'D'], ['KeyC', 'C']],
  [['Digit4', '4'], ['KeyR', 'R'], ['KeyF', 'F'], ['KeyV', 'V']],
  [['Digit5', '5'], ['KeyT', 'T'], ['KeyG', 'G'], ['KeyB', 'B']],
  [['Digit6', '6'], ['KeyY', 'Y'], ['KeyH', 'H'], ['KeyN', 'N']],
];

const PLUCK_CODES: [string, string][] = [
  ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'], ['Semicolon', 'Ç'], ['Quote', '~'], ['Backslash', ']'],
];

/** Número da corda como os guitarristas contam (6 = mais grave). */
export const stringNumber = (s: number) => STRING_COUNT - s;

/** id da posição do braço: corda s (0 = corda 6), fileira r (0 = mais perto da cabeça). */
export const gridId = (s: number, r: number) => s * FRET_ROWS + r;
/** id da tecla que toca a corda s. */
export const pluckId = (s: number) => STRING_COUNT * FRET_ROWS + s;

export const GUITAR_SLOTS: Hole[] = [
  ...GRID_CODES.flatMap((column, s) =>
    column.map(([code, keyLabel], r) => ({
      id: gridId(s, r),
      name: `Corda ${stringNumber(s)} · fileira ${r + 1}`,
      code,
      keyLabel,
      x: 0,
      r: 0,
    })),
  ),
  ...PLUCK_CODES.map(([code, keyLabel], s) => ({
    id: pluckId(s),
    name: `Tocar corda ${stringNumber(s)}`,
    code,
    keyLabel,
    x: 0,
    r: 0,
  })),
];

/** Ordem do painel de teclas: braço fileira por fileira, depois as cordas. */
export const GUITAR_SLOT_ORDER: number[] = [
  ...Array.from({ length: FRET_ROWS }, (_, r) => Array.from({ length: STRING_COUNT }, (_, s) => gridId(s, r))).flat(),
  ...Array.from({ length: STRING_COUNT }, (_, s) => pluckId(s)),
];

/**
 * Casa pressionada em cada corda: como no instrumento de verdade, se dois
 * dedos estão na mesma corda vale o mais perto do corpo (casa maior).
 * 0 = corda solta.
 */
export function frettedPositions(isDown: (slotId: number) => boolean, position: number): number[] {
  return Array.from({ length: STRING_COUNT }, (_, s) => {
    for (let r = FRET_ROWS - 1; r >= 0; r--) if (isDown(gridId(s, r))) return position + r;
    return 0;
  });
}

/** Notas aceitas no editor de sequências: Mi2 (corda 6 solta) até Dó5. */
export const GUITAR_SEQUENCE_RANGE = Array.from({ length: 72 - 40 + 1 }, (_, i) => 40 + i);

/** Escala de Dó maior na primeira posição */
export const GUITAR_EXAMPLE = [48, 50, 52, 53, 55, 57, 59, 60];

/** Onde tocar uma nota dentro da janela atual (casa mais baixa primeiro). */
export function findPosition(midi: number, position: number): { string: number; fret: number }[] {
  const found: { string: number; fret: number }[] = [];
  GUITAR_TUNING.forEach((open, s) => {
    const fret = midi - open;
    if (fret === 0 || (fret >= position && fret < position + FRET_ROWS)) found.push({ string: s, fret });
  });
  return found.sort((a, b) => a.fret - b.fret);
}
