const PT_NAMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Si♭', 'Si'];
const LETTER_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Nome em português, ex.: "Sol" */
export function noteNamePt(midi: number): string {
  return PT_NAMES[((midi % 12) + 12) % 12];
}

/** Nome científico, ex.: "G5" */
export function noteNameScientific(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${LETTER_NAMES[((midi % 12) + 12) % 12]}${octave}`;
}
