import { RecorderView } from '../components/RecorderView';
import type { Fingering, Hole, HoleState, NoteResult, WindInstrument } from './types';

/**
 * Flauta doce soprano (dedilhado barroco).
 *
 * O bocal fica à DIREITA no desenho, então o 1º orifício é o mais à direita
 * e os seguintes vão para a esquerda — igual às teclas L, K, J, H, G, F, D.
 * O polegar (atrás da flauta) fica antes do 1º orifício, na tecla Ç
 * (que é a tecla à direita do L no teclado ABNT2; no teclado US é o ";").
 */
export const RECORDER_HOLES: Hole[] = [
  { id: 0, name: 'Polegar', code: 'Semicolon', keyLabel: 'Ç', x: 700, r: 17, back: true },
  { id: 1, name: '1', code: 'KeyL', keyLabel: 'L', x: 630, r: 17 },
  { id: 2, name: '2', code: 'KeyK', keyLabel: 'K', x: 562, r: 17 },
  { id: 3, name: '3', code: 'KeyJ', keyLabel: 'J', x: 494, r: 17 },
  { id: 4, name: '4', code: 'KeyH', keyLabel: 'H', x: 404, r: 17 },
  { id: 5, name: '5', code: 'KeyG', keyLabel: 'G', x: 336, r: 17 },
  { id: 6, name: '6', code: 'KeyF', keyLabel: 'F', x: 268, r: 15 },
  { id: 7, name: '7', code: 'KeyD', keyLabel: 'D', x: 204, r: 14 },
];

/** Dedilhados padrão: polegar + orifícios 1..7 ('1' = fechado). */
export const RECORDER_FINGERINGS: Fingering[] = [
  { midi: 72, pattern: '11111111' }, // Dó5
  { midi: 74, pattern: '11111110' }, // Ré5
  { midi: 76, pattern: '11111100' }, // Mi5
  { midi: 77, pattern: '11110110' }, // Fá5
  { midi: 78, pattern: '11101100' }, // Fá♯5
  { midi: 79, pattern: '11110000' }, // Sol5
  { midi: 80, pattern: '11101110' }, // Sol♯5
  { midi: 81, pattern: '11100000' }, // Lá5
  { midi: 82, pattern: '11011000' }, // Si♭5
  { midi: 83, pattern: '11000000' }, // Si5
  { midi: 84, pattern: '10100000' }, // Dó6
  { midi: 85, pattern: '01100000' }, // Dó♯6
  { midi: 86, pattern: '00100000' }, // Ré6
];

/**
 * Todas as notas que a flauta consegue tocar sem aproximação, com o dedilhado
 * usado: a tabela padrão + a oitava de cima (polegar meio aberto).
 */
export const RECORDER_PLAYABLE: Fingering[] = (() => {
  const byMidi = new Map<number, Fingering>();
  for (const f of RECORDER_FINGERINGS) byMidi.set(f.midi, f);
  for (const f of RECORDER_FINGERINGS) {
    const up = f.midi + 12;
    if (f.midi <= 83 && !byMidi.has(up)) {
      byMidi.set(up, { midi: up, pattern: 'h' + f.pattern.slice(1) });
    }
  }
  return [...byMidi.values()].sort((a, b) => a.midi - b.midi);
})();

/** Nota soada pelo "primeiro orifício aberto" — usada quando o dedilhado não é padrão. */
const FIRST_OPEN_HOLE_MIDI: Record<number, number> = {
  1: 84, // tudo aberto a partir do 1 → Dó6
  2: 83,
  3: 81,
  4: 79,
  5: 77,
  6: 76,
  7: 74,
  8: 72, // nenhum aberto → Dó5
};

function stateChar(s: HoleState): string {
  return s === 'closed' ? '1' : s === 'half' ? 'h' : '0';
}

function approximate(states: HoleState[]): number {
  let firstOpen = 8;
  for (let i = 1; i <= 7; i++) {
    if (states[i] === 'open') {
      firstOpen = i;
      break;
    }
  }
  return FIRST_OPEN_HOLE_MIDI[firstOpen];
}

export function resolveRecorderNote(states: HoleState[]): NoteResult {
  const pattern = states.map(stateChar).join('');

  const exact = RECORDER_FINGERINGS.find((f) => f.pattern === pattern);
  if (exact) return { midi: exact.midi, approximate: false };

  // Polegar meio aberto → oitava de cima (modelo simplificado)
  if (states[0] === 'half') {
    const lowPattern = '1' + pattern.slice(1);
    const low = RECORDER_FINGERINGS.find((f) => f.pattern === lowPattern && f.midi <= 83);
    if (low) return { midi: low.midi + 12, approximate: false };
    return { midi: approximate(states) + 12, approximate: true };
  }

  return { midi: approximate(states), approximate: true };
}

export const RECORDER: WindInstrument = {
  id: 'flauta-doce',
  name: 'Flauta doce',
  subtitle: 'Soprano · dedilhado barroco',
  holes: RECORDER_HOLES,
  drawingOrder: [7, 6, 5, 4, 3, 2, 1, 0],
  shiftHalfHole: 0,
  shiftHelp: (holes) => [`Shift + ${holes[0].keyLabel}`, 'polegar meio aberto (oitava de cima)'],
  helpGroups: [
    { ids: [0, 1, 2, 3], text: 'polegar e orifícios 1–3 (mão esquerda)' },
    { ids: [4, 5, 6, 7], text: 'orifícios 4–7 (mão direita)' },
  ],
  playable: RECORDER_PLAYABLE,
  resolve: (states) => resolveRecorderNote(states),
  staffTranspose: -12,
  example: [74, 76, 77, 79, 81, 83], // Ré Mi Fá Sol Lá Si
  View: RecorderView,
};
