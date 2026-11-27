import { noteNamePt } from '../music/notes';

export type StepStatus = 'pending' | 'correct' | 'wrong';

export interface StaffNote {
  midi: number;
  status: StepStatus;
  /** Texto pequeno mostrado embaixo da nota (ex.: "tocou Mi") */
  caption?: string;
}

interface Props {
  notes: StaffNote[];
  /** Índice da nota que o usuário deve tocar agora */
  currentIndex?: number;
  /** Se definido, clicar numa nota chama esta função (usado para remover no editor) */
  onNoteClick?: (index: number) => void;
  emptyText?: string;
  /**
   * Semitons entre a nota escrita e a que soa. A flauta doce soprano soa uma
   * oitava acima do escrito (-12, com o "8" sobre a clave); a transversal, 0.
   */
  transpose?: number;
}

const PER_LINE = 10;
const LINE_GAP = 12; // distância entre linhas da pauta
const HALF = LINE_GAP / 2;
const BOTTOM_Y = 88; // linha de baixo (Mi4)
const BOTTOM_STEP = 4 * 7 + 2; // Mi4 em passos diatônicos
const FIRST_X = 80;
const NOTE_GAP = 60;
const WIDTH = FIRST_X + PER_LINE * NOTE_GAP;

/** Classe de altura → [índice da letra (Dó=0..Si=6), acidente] */
const SPELLING: [number, '' | '♯' | '♭'][] = [
  [0, ''], [0, '♯'], [1, ''], [1, '♯'], [2, ''], [3, ''],
  [3, '♯'], [4, ''], [4, '♯'], [5, ''], [6, '♭'], [6, ''],
];

function staffPosition(midi: number, transpose: number) {
  const written = midi + transpose;
  const [letter, accidental] = SPELLING[((written % 12) + 12) % 12];
  const octave = Math.floor(written / 12) - 1;
  const step = octave * 7 + letter;
  return { step, accidental, y: BOTTOM_Y - (step - BOTTOM_STEP) * HALF };
}

function ledgerYs(step: number): number[] {
  const ys: number[] = [];
  for (let s = BOTTOM_STEP - 2; s >= step; s -= 2) ys.push(BOTTOM_Y - (s - BOTTOM_STEP) * HALF);
  for (let s = BOTTOM_STEP + 10; s <= step; s += 2) ys.push(BOTTOM_Y - (s - BOTTOM_STEP) * HALF);
  return ys;
}

export function Staff({ notes, currentIndex, onNoteClick, emptyText, transpose = 0 }: Props) {
  const lines: StaffNote[][] = [];
  for (let i = 0; i < Math.max(notes.length, 1); i += PER_LINE) lines.push(notes.slice(i, i + PER_LINE));

  return (
    <div className="staff">
      {lines.map((line, li) => {
        // Notas graves com linhas suplementares empurram os nomes para baixo
        const lowestY = Math.max(BOTTOM_Y, ...line.map((n) => staffPosition(n.midi, transpose).y));
        const nameY = Math.max(136, lowestY + 24);
        const height = nameY + 14;
        return (
        <svg key={li} viewBox={`0 0 ${WIDTH} ${height}`} className="staff-svg" role="img" aria-label="Partitura">
          {[0, 1, 2, 3, 4].map((k) => (
            <line key={k} x1={4} x2={WIDTH - 4} y1={BOTTOM_Y - k * LINE_GAP} y2={BOTTOM_Y - k * LINE_GAP} className="staff-line" />
          ))}
          <text x={10} y={BOTTOM_Y + 8} className="staff-clef">𝄞</text>
          {/* "8" em cima: soa uma oitava acima do escrito (flauta doce); embaixo: abaixo (guitarra/violão) */}
          {transpose === -12 && <text x={24} y={22} className="staff-8va">8</text>}
          {transpose === 12 && <text x={22} y={BOTTOM_Y + 30} className="staff-8va">8</text>}

          {line.length === 0 && emptyText && (
            <text x={WIDTH / 2} y={BOTTOM_Y - 2 * LINE_GAP + 5} className="staff-empty">{emptyText}</text>
          )}

          {line.map((n, j) => {
            const index = li * PER_LINE + j;
            const x = FIRST_X + j * NOTE_GAP;
            const { step, accidental, y } = staffPosition(n.midi, transpose);
            const stemUp = step < BOTTOM_STEP + 4; // abaixo da 3ª linha (Si4) → haste para cima
            const isCurrent = index === currentIndex;
            return (
              <g
                key={index}
                className={`staff-note staff-${n.status} ${isCurrent ? 'staff-current' : ''} ${onNoteClick ? 'staff-clickable' : ''}`}
                onClick={onNoteClick ? () => onNoteClick(index) : undefined}
              >
                {onNoteClick && <title>Clique para remover</title>}
                {isCurrent && <rect x={x - 24} y={8} width={48} height={nameY - 16} rx={8} className="staff-cursor" />}
                <rect x={x - 26} y={0} width={52} height={height} fill="transparent" />
                {ledgerYs(step).map((ly) => (
                  <line key={ly} x1={x - 13} x2={x + 13} y1={ly} y2={ly} className="staff-ledger" />
                ))}
                {accidental && (
                  <text x={x - 20} y={y + 5} className="staff-accidental">{accidental}</text>
                )}
                <ellipse cx={x} cy={y} rx={8} ry={5.8} transform={`rotate(-20 ${x} ${y})`} className="staff-head" />
                <line
                  x1={stemUp ? x + 7.2 : x - 7.2}
                  x2={stemUp ? x + 7.2 : x - 7.2}
                  y1={y}
                  y2={stemUp ? y - 34 : y + 34}
                  className="staff-stem"
                />
                <text x={x} y={nameY} className="staff-name">{noteNamePt(n.midi)}</text>
                {n.caption && <text x={x} y={nameY + 13} className="staff-caption">{n.caption}</text>}
              </g>
            );
          })}
        </svg>
        );
      })}
    </div>
  );
}
