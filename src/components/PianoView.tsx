import type { PointerEvent as ReactPointerEvent } from 'react';
import { PIANO_OFFSETS, PIANO_SPAN, isBlack } from '../instruments/piano';
import type { Hole } from '../instruments/types';
import { noteNamePt, noteNameScientific } from '../music/notes';

interface Props {
  /** Nota mais grave da janela atual (Dó) */
  base: number;
  slots: Hole[];
  active: Set<number>;
  /** Nota sugerida pelo modo sequência */
  hintMidi?: number;
  onKeyDown: (midi: number) => void;
  onKeyUp: () => void;
}

const WIDTH = 900;
const MARGIN = 25;
const WHITE_W = 50;
const WHITE_H = 196;
const BLACK_W = 30;
const BLACK_H = 120;
const TOP = 52;

// Mapa completo de 88 teclas (Lá0 a Dó8), desenhado em miniatura no topo
const FULL_LOW = 21;
const FULL_HIGH = 108;
const FULL_WHITES = Array.from({ length: FULL_HIGH - FULL_LOW + 1 }, (_, i) => FULL_LOW + i).filter((m) => !isBlack(m));
const MINI_W = (WIDTH - 2 * MARGIN) / FULL_WHITES.length;

function miniX(midi: number) {
  const whiteIndex = FULL_WHITES.findIndex((m) => m >= midi);
  return MARGIN + whiteIndex * MINI_W - (isBlack(midi) ? MINI_W / 2 : 0);
}

/** Desenho do piano: a janela de teclas tocáveis + miniatura das 88 teclas. */
export function PianoView({ base, slots, active, hintMidi, onKeyDown, onKeyUp }: Props) {
  const midis = Array.from({ length: PIANO_SPAN + 1 }, (_, i) => base + i);
  const whites = midis.filter((m) => !isBlack(m));
  const whiteX = (midi: number) => MARGIN + whites.indexOf(midi) * WHITE_W;

  const labelsFor = (midi: number) =>
    slots.filter((s) => base + PIANO_OFFSETS[s.id] === midi).map((s) => s.keyLabel);

  const top = base + PIANO_SPAN;
  const hintOutside = hintMidi !== undefined && (hintMidi < base || hintMidi > top);

  const keyProps = (midi: number) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      e.preventDefault();
      onKeyDown(midi);
    },
    className: `piano-key ${isBlack(midi) ? 'piano-black' : 'piano-white'} ${active.has(midi) ? 'piano-down' : ''} ${
      hintMidi === midi ? 'piano-hint' : ''
    }`,
  });

  return (
    <svg
      className="instrument-svg"
      viewBox={`0 0 ${WIDTH} 262`}
      role="img"
      aria-label="Piano com as teclas do computador correspondentes"
      onPointerUp={onKeyUp}
      onPointerLeave={onKeyUp}
    >
      {/* Miniatura das 88 teclas com a janela atual destacada */}
      <g className="piano-mini">
        {FULL_WHITES.map((m, i) => (
          <rect key={m} x={MARGIN + i * MINI_W} y={8} width={MINI_W} height={26} className="mini-white" />
        ))}
        {Array.from({ length: FULL_HIGH - FULL_LOW + 1 }, (_, i) => FULL_LOW + i)
          .filter(isBlack)
          .map((m) => (
            <rect key={m} x={miniX(m) + MINI_W * 0.2} y={8} width={MINI_W * 0.6} height={16} className="mini-black" />
          ))}
        <rect
          x={miniX(base)}
          y={5}
          width={miniX(top) + MINI_W - miniX(base)}
          height={32}
          rx={3}
          className="mini-window"
        />
        {[...active].map((m) => (
          <circle key={m} cx={miniX(m) + MINI_W / 2} cy={30} r={2.5} className="mini-dot" />
        ))}
        {hintMidi !== undefined && <circle cx={miniX(hintMidi) + MINI_W / 2} cy={30} r={3.5} className="mini-hint" />}
      </g>

      {/* Teclas brancas */}
      {whites.map((m) => {
        const x = whiteX(m);
        const labels = labelsFor(m);
        return (
          <g key={m} {...keyProps(m)}>
            <title>{`${noteNamePt(m)} (${noteNameScientific(m)}) — tecla ${labels.join(' ou ') || 'nenhuma'}`}</title>
            <rect x={x} y={TOP} width={WHITE_W} height={WHITE_H} rx={5} className="piano-key-shape" />
            <text x={x + WHITE_W / 2} y={TOP + WHITE_H - 46} className="piano-note">
              {m % 12 === 0 ? noteNameScientific(m) : noteNamePt(m)}
            </text>
            {labels.length > 0 && (
              <text x={x + WHITE_W / 2} y={TOP + WHITE_H - 18} className="piano-label">
                {labels.join(' ')}
              </text>
            )}
          </g>
        );
      })}

      {/* Teclas pretas por cima */}
      {midis.filter(isBlack).map((m) => {
        const x = whiteX(m - 1) + WHITE_W - BLACK_W / 2;
        const labels = labelsFor(m);
        return (
          <g key={m} {...keyProps(m)}>
            <title>{`${noteNamePt(m)} (${noteNameScientific(m)}) — tecla ${labels.join(' ou ') || 'nenhuma'}`}</title>
            <rect x={x} y={TOP} width={BLACK_W} height={BLACK_H} rx={4} className="piano-key-shape" />
            {labels.length > 0 && (
              <text x={x + BLACK_W / 2} y={TOP + BLACK_H - 12} className="piano-label piano-label-black">
                {labels.join(' ')}
              </text>
            )}
          </g>
        );
      })}

      {hintOutside && (
        <text
          x={hintMidi! < base ? 12 : WIDTH - 12}
          y={TOP + 100}
          className="piano-arrow"
          textAnchor={hintMidi! < base ? 'start' : 'end'}
        >
          {hintMidi! < base ? '◀' : '▶'}
        </text>
      )}
    </svg>
  );
}
