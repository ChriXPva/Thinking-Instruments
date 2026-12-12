// Uma entrada por nota dentro da oitava (12): o nome se repete em todas as
// oitavas — a oitava aparece no nome científico (ex.: Si5, Si6).
const PT_NAMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
const LETTER_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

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
