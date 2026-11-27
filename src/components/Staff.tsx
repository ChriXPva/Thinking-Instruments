import { useState, type PointerEvent as ReactPointerEvent } from 'react';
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
  /**
   * Se definido, clicar na pauta (fora das notas) insere uma nota: a altura vem
   * da posição vertical do clique e o lugar na sequência, da posição horizontal
   * (as notas seguintes são empurradas para frente). Shift = sustenido.
   */
  onPick?: (midi: number, index: number) => void;
  /** A nota pode ser adicionada? (fora do alcance do instrumento → não) */
  canPick?: (midi: number) => boolean;
  emptyText?: string;
  /**
   * Semitons entre a nota escrita e a que soa. A flauta doce soprano soa uma
   * oitava acima do escrito (-12, com o "8" sobre a clave); a transversal, 0.
   */
  transpose?: number;
}

const PER_LINE = 14;
const LINE_GAP = 12; // distância entre linhas da pauta
const HALF = LINE_GAP / 2;
const BOTTOM_Y = 88; // linha de baixo (Mi4)
const BOTTOM_STEP = 4 * 7 + 2; // Mi4 em passos diatônicos
const FIRST_X = 80;
const NOTE_GAP = 44;
const WIDTH = FIRST_X + PER_LINE * NOTE_GAP;
/** Limites de altura aceitos no clique (em passos a partir da linha de baixo) */
const PICK_MIN_STEP = BOTTOM_STEP - 12; // ~Lá2 escrito
const PICK_MAX_STEP = BOTTOM_STEP + 18; // ~Dó6 escrito

/** Classe de altura → [índice da letra (Dó=0..Si=6), acidente] */
const SPELLING: [number, '' | '♯' | '♭'][] = [
  [0, ''], [0, '♯'], [1, ''], [1, '♯'], [2, ''], [3, ''],
  [3, '♯'], [4, ''], [4, '♯'], [5, ''], [6, '♭'], [6, ''],
];
/** Letra (Dó=0..Si=6) → classe de altura natural */
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

const stepY = (step: number) => BOTTOM_Y - (step - BOTTOM_STEP) * HALF;

function staffPosition(midi: number, transpose: number) {
  const written = midi + transpose;
  const [letter, accidental] = SPELLING[((written % 12) + 12) % 12];
  const octave = Math.floor(written / 12) - 1;
  const step = octave * 7 + letter;
  return { step, accidental, y: stepY(step) };
}

/** Passo diatônico escrito → nota que soa (MIDI). */
function stepToMidi(step: number, sharp: boolean, transpose: number) {
  const octave = Math.floor(step / 7);
  const letter = ((step % 7) + 7) % 7;
  const written = (octave + 1) * 12 + LETTER_PC[letter] + (sharp ? 1 : 0);
  return written - transpose;
}

function ledgerYs(step: number): number[] {
  const ys: number[] = [];
  for (let s = BOTTOM_STEP - 2; s >= step; s -= 2) ys.push(stepY(s));
  for (let s = BOTTOM_STEP + 10; s <= step; s += 2) ys.push(stepY(s));
  return ys;
}

/** Posição do ponteiro em coordenadas do desenho (viewBox). */
function svgPoint(e: ReactPointerEvent<SVGSVGElement>) {
  const svg = e.currentTarget;
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}

export function Staff({ notes, currentIndex, onNoteClick, onPick, canPick, emptyText, transpose = 0 }: Props) {
  const [hover, setHover] = useState<{ line: number; x: number; index: number; step: number; sharp: boolean } | null>(null);

  const lines: StaffNote[][] = [];
  for (let i = 0; i < Math.max(notes.length, 1); i += PER_LINE) lines.push(notes.slice(i, i + PER_LINE));
  // No modo de montar com o mouse, sempre há espaço na última pauta para a próxima nota
  if (onPick && notes.length > 0 && notes.length % PER_LINE === 0) lines.push([]);

  const hoverMidi = hover ? stepToMidi(hover.step, hover.sharp, transpose) : null;
  const hoverOk = hoverMidi !== null && (canPick ? canPick(hoverMidi) : true);

  return (
    <div className="staff">
      {lines.map((line, li) => {
        const picking = !!onPick;
        const ghost = picking && hover && hover.line === li ? { ...hover, y: stepY(hover.step) } : null;
        // Notas graves com linhas suplementares empurram os nomes para baixo
        // (na pauta de montar com o mouse, reserva espaço fixo para a prévia não fazer a pauta "pular")
        const ys = line.map((n) => staffPosition(n.midi, transpose).y);
        if (picking) ys.push(stepY(PICK_MIN_STEP));
        const lowestY = Math.max(BOTTOM_Y, ...ys);
        const nameY = Math.max(136, lowestY + 24);
        const height = nameY + 14;
        const ghostX = ghost?.x ?? 0;

        /** Altura (pelo y do mouse) e lugar de inserção (pelo x) na sequência. */
        const pick = (e: ReactPointerEvent<SVGSVGElement>) => {
          const p = svgPoint(e);
          if (!p) return null;
          const step = BOTTOM_STEP + Math.round((BOTTOM_Y - p.y) / HALF);
          const x = Math.min(WIDTH - 12, Math.max(FIRST_X - 22, p.x));
          const before = line.filter((_, j) => FIRST_X + j * NOTE_GAP < x).length;
          return {
            line: li,
            x,
            index: li * PER_LINE + before,
            step: Math.min(PICK_MAX_STEP, Math.max(PICK_MIN_STEP, step)),
            sharp: e.shiftKey,
          };
        };

        return (
          <svg
            key={li}
            viewBox={`0 0 ${WIDTH} ${height}`}
            className={`staff-svg ${picking ? 'staff-picking' : ''}`}
            role="img"
            aria-label="Partitura"
            onPointerMove={picking ? (e) => setHover(pick(e)) : undefined}
            onPointerLeave={picking ? () => setHover(null) : undefined}
            onPointerDown={
              picking
                ? (e) => {
                    const h = pick(e);
                    if (!h) return;
                    const midi = stepToMidi(h.step, h.sharp, transpose);
                    if (!canPick || canPick(midi)) onPick!(midi, h.index);
                  }
                : undefined
            }
          >
            {[0, 1, 2, 3, 4].map((k) => (
              <line key={k} x1={4} x2={WIDTH - 4} y1={BOTTOM_Y - k * LINE_GAP} y2={BOTTOM_Y - k * LINE_GAP} className="staff-line" />
            ))}
            <text x={10} y={BOTTOM_Y + 8} className="staff-clef">𝄞</text>
            {/* "8" em cima: soa uma oitava acima do escrito (flauta doce); embaixo: abaixo (guitarra/violão) */}
            {transpose === -12 && <text x={24} y={22} className="staff-8va">8</text>}
            {transpose === 12 && <text x={22} y={BOTTOM_Y + 30} className="staff-8va">8</text>}

            {notes.length === 0 && emptyText && !ghost && (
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
                  onPointerDown={
                    onNoteClick
                      ? (e) => {
                          e.stopPropagation(); // não adiciona nota ao clicar numa existente
                          onNoteClick(index);
                        }
                      : undefined
                  }
                >
                  {onNoteClick && <title>Clique para remover</title>}
                  {isCurrent && <rect x={x - 24} y={8} width={48} height={nameY - 16} rx={8} className="staff-cursor" />}
                  {/* área de clique: só em volta da cabeça da nota, para o resto da pauta poder receber notas novas */}
                  <rect x={x - 12} y={y - 12} width={24} height={24} fill="transparent" />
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

            {/* Prévia da nota que será adicionada pelo clique */}
            {ghost && hoverMidi !== null && (
              <g className={`staff-ghost ${hoverOk ? '' : 'staff-ghost-bad'}`} pointerEvents="none">
                {ledgerYs(ghost.step).map((ly) => (
                  <line key={ly} x1={ghostX - 13} x2={ghostX + 13} y1={ly} y2={ly} className="staff-ledger" />
                ))}
                {ghost.sharp && (
                  <text x={ghostX - 20} y={ghost.y + 5} className="staff-accidental">♯</text>
                )}
                {/* marca onde a nota vai entrar */}
                <line x1={ghostX} x2={ghostX} y1={BOTTOM_Y - 4 * LINE_GAP - 10} y2={BOTTOM_Y + 10} className="staff-caret" />
                <ellipse
                  cx={ghostX}
                  cy={ghost.y}
                  rx={8}
                  ry={5.8}
                  transform={`rotate(-20 ${ghostX} ${ghost.y})`}
                  className="staff-head"
                />
                {/* rótulo ao lado da prévia, para não cobrir os nomes das notas já colocadas */}
                <text
                  x={ghostX > WIDTH - 120 ? ghostX - 14 : ghostX + 14}
                  y={Math.max(14, ghost.y - 9)}
                  className="staff-name staff-ghost-label"
                  style={{ textAnchor: ghostX > WIDTH - 120 ? 'end' : 'start' }}
                >
                  {hoverOk ? `+ ${noteNamePt(hoverMidi)}` : 'fora do alcance'}
                </text>
              </g>
            )}
          </svg>
        );
      })}
    </div>
  );
}
