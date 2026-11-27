import { noteNamePt } from './notes';

/** Tipos de acorde reconhecidos (intervalos em semitons a partir da fundamental). */
const QUALITIES: { name: string; intervals: number[] }[] = [
  { name: 'maior', intervals: [0, 4, 7] },
  { name: 'menor', intervals: [0, 3, 7] },
  { name: 'diminuto', intervals: [0, 3, 6] },
  { name: 'aumentado', intervals: [0, 4, 8] },
  { name: 'sus4', intervals: [0, 5, 7] },
  { name: 'sus2', intervals: [0, 2, 7] },
  { name: 'com sétima', intervals: [0, 4, 7, 10] },
  { name: 'com sétima maior', intervals: [0, 4, 7, 11] },
  { name: 'menor com sétima', intervals: [0, 3, 7, 10] },
  { name: 'meio-diminuto', intervals: [0, 3, 6, 10] },
  { name: 'diminuto com sétima', intervals: [0, 3, 6, 9] },
];

/**
 * Tenta dar nome ao acorde formado pelas notas (ex.: "Dó maior", "Lá menor").
 * Retorna null se houver menos de 3 notas diferentes ou se não reconhecer.
 */
export function detectChord(midis: number[]): string | null {
  const pcs = [...new Set(midis.map((m) => ((m % 12) + 12) % 12))];
  if (pcs.length < 3) return null;
  const bass = Math.min(...midis) % 12;

  for (const q of QUALITIES) {
    if (q.intervals.length !== pcs.length) continue;
    for (const root of pcs) {
      const intervals = pcs.map((pc) => (pc - root + 12) % 12).sort((a, b) => a - b);
      if (intervals.every((iv, i) => iv === q.intervals[i])) {
        const name = `${noteNamePt(root)} ${q.name}`;
        return bass === root ? name : `${name} / baixo em ${noteNamePt(bass)}`;
      }
    }
  }
  return null;
}
