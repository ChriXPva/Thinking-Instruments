import { RecorderView } from '../components/RecorderView';
import type { DoubleHole, Fingering, FingeringSystem, Hole, HoleState, NoteResult, WindInstrument } from './types';

/**
 * Flauta doce soprano (dedilhado barroco ou germânico).
 *
 * O bocal fica à DIREITA no desenho, então o 1º orifício é o mais à direita
 * e os seguintes vão para a esquerda — igual às teclas L, K, J, H, G, F, D.
 * O polegar (atrás da flauta) fica antes do 1º orifício, na tecla Ç
 * (que é a tecla à direita do L no teclado ABNT2; no teclado US é o ";").
 *
 * Os orifícios 6 e 7 são DUPLOS (um furo maior e um menor), como na flauta de
 * verdade: o furo menor usa a tecla logo abaixo no teclado (V e C). Tapar só
 * o furo MAIOR é o "meio furo", que sobe a nota um semitom (Dó♯, Ré♯, Sol♯).
 * Tapar só o menor não é dedilhado padrão.
 */
const HOLE_6: DoubleHole = {
  id: 6, name: '6', code: 'KeyF', keyLabel: 'F', x: 258, r: 12, x2: 281, r2: 8, code2: 'KeyV', keyLabel2: 'V',
};
const HOLE_7: DoubleHole = {
  id: 7, name: '7', code: 'KeyD', keyLabel: 'D', x: 194, r: 11, x2: 215, r2: 7, code2: 'KeyC', keyLabel2: 'C',
};

export const RECORDER_HOLES: Hole[] = [
  { id: 0, name: 'Polegar', code: 'Semicolon', keyLabel: 'Ç', x: 700, r: 17, back: true },
  { id: 1, name: '1', code: 'KeyL', keyLabel: 'L', x: 630, r: 17 },
  { id: 2, name: '2', code: 'KeyK', keyLabel: 'K', x: 562, r: 17 },
  { id: 3, name: '3', code: 'KeyJ', keyLabel: 'J', x: 494, r: 17 },
  { id: 4, name: '4', code: 'KeyH', keyLabel: 'H', x: 404, r: 17 },
  { id: 5, name: '5', code: 'KeyG', keyLabel: 'G', x: 336, r: 17 },
  HOLE_6,
  HOLE_7,
];

/**
 * Dedilhado BARROCO: polegar + orifícios 1..7.
 * '1' = fechado · '0' = aberto · 'h' = meio furo: no polegar, polegar "beliscado"
 * (Shift); nos orifícios duplos 6 e 7, só o furo MAIOR tapado.
 *
 * Fonte: tabela de dedilhados barrocos da Dolmetsch
 * (https://www.dolmetsch.com/textfingeringchart.htm), flauta em Dó.
 */
export const BAROQUE_FINGERINGS: Fingering[] = [
  // Primeira oitava
  { midi: 72, pattern: '11111111' }, // Dó5   Ø1234567
  { midi: 73, pattern: '1111111h' }, // Dó♯5  Ø123456 + meio 7
  { midi: 74, pattern: '11111110' }, // Ré5   Ø123456
  { midi: 75, pattern: '111111h0' }, // Ré♯5  Ø12345 + meio 6
  { midi: 76, pattern: '11111100' }, // Mi5   Ø12345
  { midi: 77, pattern: '11111011' }, // Fá5   Ø1234 _67 (cruzado)
  { midi: 78, pattern: '11110110' }, // Fá♯5  Ø123 _56
  { midi: 79, pattern: '11110000' }, // Sol5  Ø123
  { midi: 80, pattern: '11101100' }, // Sol♯5 Ø12 _45 + meio 6
  { midi: 81, pattern: '11100000' }, // Lá5   Ø12
  { midi: 82, pattern: '11011000' }, // Lá♯5  Ø1 _34
  { midi: 83, pattern: '11000000' }, // Si5   Ø1
  { midi: 83, pattern: '10110000'},  // Si_2          
  { midi: 84, pattern: '10100000' }, // Dó6   Ø _2  
  // Segunda oitava ("Dó 2", "Ré 2"...): ◐ = polegar beliscado (Shift + polegar)
  { midi: 85, pattern: '01100000' }, // Dó♯6  ○ 12
  { midi: 86, pattern: '00100000' }, // Ré6   ○ _2
  { midi: 87, pattern: '00111110' }, // Ré♯6  ○ _23456
  { midi: 88, pattern: 'h1111100' }, // Mi6   ◐12345
  { midi: 89, pattern: 'h1111010' }, // Fá6   ◐1234 _6
  { midi: 90, pattern: 'h1110100' }, // Fá♯6  ◐123 _5
  { midi: 91, pattern: 'h1110000' }, // Sol6  ◐123
  { midi: 92, pattern: 'h1101000' }, // Sol♯6 ◐12 _4
  { midi: 93, pattern: 'h1100000' }, // Lá6   ◐12
  { midi: 94, pattern: 'h1100110' }, // Lá♯6  ◐12 _ _56
  { midi: 95, pattern: 'h1101100' }, // Si6   ◐12 _45
];

/**
 * Dedilhado GERMÂNICO: o 5º orifício é menor, então o Fá fica simples
 * (Ø1234) e o Fá♯ passa a precisar de um dedilhado cruzado (Ø123 _567).
 * O mesmo vale para o Fá da segunda oitava. O resto é igual ao barroco.
 */
export const GERMAN_FINGERINGS: Fingering[] = BAROQUE_FINGERINGS.map((f) => {
  if (f.midi === 77) return { midi: 77, pattern: '11111000' }; // Fá5  Ø1234
  if (f.midi === 78) return { midi: 78, pattern: '11110111' }; // Fá♯5 Ø123 _567
  if (f.midi === 80) return { midi: 80, pattern: '111011h0' }; // Sol♯5 Ø12 _45 + meio 6
  if (f.midi === 89) return { midi: 89, pattern: 'h1111000' }; // Fá6  ◐1234
  return f;
});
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
  return s === 'closed' ? '1' : s === 'half' ? 'h' : s === 'small' ? 's' : '0';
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

/** Descobre a nota de um estado dos orifícios usando a tabela do sistema escolhido. */
function resolveWith(table: Fingering[], states: HoleState[]): NoteResult {
  const pattern = states.map(stateChar).join('');

  const exact = table.find((f) => f.pattern === pattern);
  if (exact) return { midi: exact.midi, approximate: false };

  // Dedilhado que não existe: estima pela posição do primeiro orifício aberto
  // (com o polegar beliscado, uma oitava acima)
  if (states[0] === 'half') return { midi: approximate(states) + 12, approximate: true };

  return { midi: approximate(states), approximate: true };
}

export const RECORDER_SYSTEMS: FingeringSystem[] = [
  {
    id: 'barroco',
    name: 'Barroco',
    description: 'O mais usado: Fá com dedilhado cruzado (Ø1234 _67), Fá♯ simples.',
    playable: BAROQUE_FINGERINGS,
    resolve: (states) => resolveWith(BAROQUE_FINGERINGS, states),
  },
  {
    id: 'germanico',
    name: 'Germânico',
    description: 'Comum em flautas escolares: Fá simples (Ø1234), Fá♯ com dedilhado cruzado (Ø123 _567).',
    playable: GERMAN_FINGERINGS,
    resolve: (states) => resolveWith(GERMAN_FINGERINGS, states),
  },
];

export const RECORDER: WindInstrument = {
  id: 'flauta-doce',
  name: 'Flauta doce',
  subtitle: 'Soprano',
  holes: RECORDER_HOLES,
  drawingOrder: [7, 6, 5, 4, 3, 2, 1, 0],
  shiftHalfHole: 0,
  shiftHelp: (holes) => [`Shift + ${holes[0].keyLabel}`, 'polegar meio aberto (oitava de cima)'],
  helpGroups: [
    { ids: [0, 1, 2, 3], text: 'polegar e orifícios 1–3 (mão esquerda)' },
    { ids: [4, 5, 6, 7], text: 'orifícios 4–7 (mão direita)' },
  ],
  // Padrão: barroco (o usuário pode trocar pelo germânico na página)
  playable: RECORDER_SYSTEMS[0].playable,
  resolve: RECORDER_SYSTEMS[0].resolve,
  systems: RECORDER_SYSTEMS,
  staffTranspose: -12,
  example: [74, 76, 77, 79, 81, 83], // Ré Mi Fá Sol Lá Si
  View: RecorderView,
};
