import { TransverseFluteView } from '../components/TransverseFluteView';
import {
  patternDistance,
  patternMatches,
  type Fingering,
  type Hole,
  type HoleState,
  type NoteResult,
  type WindInstrument,
} from './types';

/**
 * Flauta transversal (sistema Boehm, pé de Dó).
 *
 * O bocal fica à ESQUERDA no desenho, como o flautista vê o instrumento,
 * e as chaves seguem para a direita: mão esquerda na metade esquerda do
 * teclado (Z A S D F) e mão direita na metade direita (J K L Ç), com os
 * rolos do pé nas teclas seguintes (~ e ] no ABNT2).
 *
 * Ordem dos caracteres nos padrões de dedilhado (ids):
 *  0 polegar (chave de Si) · 1-3 dedos da mão esquerda · 4 alavanca de Sol♯
 *  5-7 dedos da mão direita · 8 alavanca de Mi♭ · 9 rolo de Dó♯ · 10 rolo de Dó
 */
export const FLUTE_KEYS: Hole[] = [
  { id: 0, name: 'polegar', code: 'KeyZ', keyLabel: 'Z', x: 318, r: 14, back: true },
  { id: 1, name: 'E1', code: 'KeyA', keyLabel: 'A', x: 370, r: 14 },
  { id: 2, name: 'E2', code: 'KeyS', keyLabel: 'S', x: 422, r: 14 },
  { id: 3, name: 'E3', code: 'KeyD', keyLabel: 'D', x: 474, r: 14 },
  { id: 4, name: 'Sol♯', code: 'KeyF', keyLabel: 'F', x: 526, r: 12 },
  { id: 5, name: 'D1', code: 'KeyJ', keyLabel: 'J', x: 618, r: 14 },
  { id: 6, name: 'D2', code: 'KeyK', keyLabel: 'K', x: 670, r: 14 },
  { id: 7, name: 'D3', code: 'KeyL', keyLabel: 'L', x: 722, r: 14 },
  { id: 8, name: 'Mi♭', code: 'Semicolon', keyLabel: 'Ç', x: 774, r: 12 },
  { id: 9, name: 'Dó♯', code: 'Quote', keyLabel: '~', x: 872, r: 11 },
  { id: 10, name: 'Dó', code: 'Backslash', keyLabel: ']', x: 924, r: 11 },
];

/**
 * Primeira oitava (sopro normal). 'x' = tanto faz: a alavanca de Mi♭ fica
 * apertada na maioria das notas, mas não muda a altura do som.
 */
const FIRST_OCTAVE: Fingering[] = [
  { midi: 60, pattern: '11110111xx1' }, // Dó4
  { midi: 61, pattern: '11110111x10' }, // Dó♯4
  { midi: 62, pattern: '11110111000' }, // Ré4
  { midi: 63, pattern: '11110111100' }, // Ré♯4
  { midi: 64, pattern: '11110110x00' }, // Mi4
  { midi: 65, pattern: '11110100x00' }, // Fá4
  { midi: 66, pattern: '11110001x00' }, // Fá♯4
  { midi: 67, pattern: '11110000x00' }, // Sol4
  { midi: 68, pattern: '11111000x00' }, // Sol♯4
  { midi: 69, pattern: '11100000x00' }, // Lá4
  { midi: 70, pattern: '11000100x00' }, // Si♭4
  { midi: 71, pattern: '11000000x00' }, // Si4
  { midi: 72, pattern: '01000000x00' }, // Dó5
  { midi: 73, pattern: '00000000x00' }, // Dó♯5
];

/**
 * Segunda oitava (Shift = sopro mais forte): Ré e Ré♯ levantam o 1º dedo
 * da mão esquerda; de Mi até Dó♯ o dedilhado é igual ao da primeira oitava.
 */
const SECOND_OCTAVE: Fingering[] = [
  { midi: 74, pattern: '10110111000', overblow: true }, // Ré5
  { midi: 75, pattern: '10110111100', overblow: true }, // Ré♯5
  ...FIRST_OCTAVE.filter((f) => f.midi >= 64).map((f) => ({ ...f, midi: f.midi + 12, overblow: true })),
];

export const FLUTE_PLAYABLE: Fingering[] = [...FIRST_OCTAVE, ...SECOND_OCTAVE];

export function resolveFluteNote(states: HoleState[], shift: boolean): NoteResult {
  const candidates = FLUTE_PLAYABLE.filter((f) => !!f.overblow === shift);
  const exact = candidates.find((f) => patternMatches(f.pattern, states));
  if (exact) return { midi: exact.midi, approximate: false };

  // Dedilhado inexistente: usa o dedilhado da tabela com menos chaves diferentes
  let best = candidates[0];
  let bestDistance = Infinity;
  for (const f of candidates) {
    const d = patternDistance(f.pattern, states);
    if (d < bestDistance) {
      best = f;
      bestDistance = d;
    }
  }
  return { midi: best.midi, approximate: true };
}

export const TRANSVERSE_FLUTE: WindInstrument = {
  id: 'flauta-transversal',
  name: 'Flauta transversal',
  subtitle: 'Sistema Boehm · pé de Dó',
  holes: FLUTE_KEYS,
  drawingOrder: FLUTE_KEYS.map((k) => k.id),
  shiftHelp: () => ['Shift', 'soprar mais forte (segunda oitava)'],
  helpGroups: [
    { ids: [0, 1, 2, 3, 4], text: 'polegar, dedos e alavanca de Sol♯ (mão esquerda)' },
    { ids: [5, 6, 7, 8], text: 'dedos e alavanca de Mi♭ (mão direita)' },
    { ids: [9, 10], text: 'rolos do pé: Dó♯ e Dó graves (mínimo da mão direita)' },
  ],
  playable: FLUTE_PLAYABLE,
  resolve: resolveFluteNote,
  staffTranspose: 0,
  example: [62, 64, 66, 67, 69, 71, 73, 74], // escala de Ré maior
  View: TransverseFluteView,
  synth: { breath: 0.1, vibratoCents: 14, harmonics: [0.3, 0.08, 0.03] },
};
