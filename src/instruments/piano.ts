import type { Hole, KeyInstrument } from './types';

/**
 * Teclado do computador como piano, em duas fileiras (como num piano de verdade,
 * as teclas pretas ficam "acima" das brancas):
 *
 *   fileira de baixo: Z X C V B N M , . ;   = teclas brancas
 *                      S D   G H J   L Ç    = teclas pretas
 *   fileira de cima:  Q W E R T Y U I O P   = teclas brancas (uma oitava acima)
 *                      2 3   5 6 7   9 0    = teclas pretas
 *
 * Cada posição guarda a distância em semitons (offset) da nota mais grave
 * da janela atual; as setas ← → mudam a oitava da janela inteira.
 */
const LOWER: [string, string, number][] = [
  ['KeyZ', 'Z', 0], ['KeyS', 'S', 1], ['KeyX', 'X', 2], ['KeyD', 'D', 3], ['KeyC', 'C', 4],
  ['KeyV', 'V', 5], ['KeyG', 'G', 6], ['KeyB', 'B', 7], ['KeyH', 'H', 8], ['KeyN', 'N', 9],
  ['KeyJ', 'J', 10], ['KeyM', 'M', 11], ['Comma', ',', 12], ['KeyL', 'L', 13], ['Period', '.', 14],
  ['Semicolon', 'Ç', 15], ['Slash', ';', 16],
];

const UPPER: [string, string, number][] = [
  ['KeyQ', 'Q', 12], ['Digit2', '2', 13], ['KeyW', 'W', 14], ['Digit3', '3', 15], ['KeyE', 'E', 16],
  ['KeyR', 'R', 17], ['Digit5', '5', 18], ['KeyT', 'T', 19], ['Digit6', '6', 20], ['KeyY', 'Y', 21],
  ['Digit7', '7', 22], ['KeyU', 'U', 23], ['KeyI', 'I', 24], ['Digit9', '9', 25], ['KeyO', 'O', 26],
  ['Digit0', '0', 27], ['KeyP', 'P', 28],
];

const REL_NAMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];

function slotName(row: '↓' | '↑', offset: number) {
  const primes = "'".repeat(Math.floor(offset / 12));
  return `${row} ${REL_NAMES[offset % 12]}${primes}`;
}

/** Posições do piano no formato usado pela configuração de teclas. */
export const PIANO_SLOTS: Hole[] = [
  ...LOWER.map(([code, keyLabel, offset], i) => ({ id: i, name: slotName('↓', offset), code, keyLabel, x: 0, r: 0 })),
  ...UPPER.map(([code, keyLabel, offset], i) => ({
    id: LOWER.length + i,
    name: slotName('↑', offset),
    code,
    keyLabel,
    x: 0,
    r: 0,
  })),
];

/** Offset (semitons acima da nota base) de cada posição, pelo id. */
export const PIANO_OFFSETS: number[] = [...LOWER, ...UPPER].map(([, , offset]) => offset);

/** Semitons cobertos pela janela do teclado (0..28 = Dó até o Mi duas oitavas acima). */
export const PIANO_SPAN = 28;

/** Nota base (Dó) para cada deslocamento de oitava: 0 → Dó3. */
export const PIANO_BASE_MIDI = 48;
export const PIANO_MIN_OCTAVE = -2; // base Dó1
export const PIANO_MAX_OCTAVE = 2; // base Dó5 (janela até Mi7)

export const PIANO: KeyInstrument = {
  id: 'piano',
  name: 'Piano',
  subtitle: 'Duas fileiras do teclado viram duas oitavas e meia de piano',
  kind: 'piano',
  minOctave: PIANO_MIN_OCTAVE,
  maxOctave: PIANO_MAX_OCTAVE,
};

export const SYNTH_KEYBOARD: KeyInstrument = {
  id: 'teclado',
  name: 'Teclado',
  subtitle: 'Teclado eletrônico de 61 teclas com quatro timbres',
  kind: 'teclado',
  minOctave: -1, // Dó2: tecla mais grave de um teclado de 61 teclas
  maxOctave: 1,
};

/** Notas disponíveis no editor de sequências (cabem bem na clave de sol). */
export const PIANO_SEQUENCE_RANGE: number[] = Array.from({ length: 25 }, (_, i) => 60 + i); // Dó4..Dó6

/** Dó Ré Mi Fá Sol Lá Si Dó */
export const PIANO_EXAMPLE = [60, 62, 64, 65, 67, 69, 71, 72];

export const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);
