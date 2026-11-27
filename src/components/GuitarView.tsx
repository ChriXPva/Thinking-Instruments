import type { PointerEvent as ReactPointerEvent } from 'react';
import { FRET_ROWS, GUITAR_TUNING, STRING_COUNT, gridId, pluckId, stringNumber } from '../instruments/guitar';
import type { Hole } from '../instruments/types';
import { noteNamePt } from '../music/notes';

export type GuitarVariant = 'eletrica' | 'violao';

interface Props {
  /** Guitarra elétrica ou violão (muda só o desenho do corpo e da cabeça) */
  variant?: GuitarVariant;
  /** Primeira casa da janela visível (1 = perto da cabeça) */
  position: number;
  slots: Hole[];
  /** ids das posições apertadas (teclado ou mouse) */
  down: Set<number>;
  /** Casa efetiva de cada corda (0 = solta) */
  frets: number[];
  /** Cordas vibrando agora */
  ringing: boolean[];
  /** Sugestão do modo sequência */
  hint?: { string: number; fret: number };
  onSlotDown: (id: number) => void;
  onSlotUp: () => void;
  onPluck: (string: number) => void;
}

const stringX = (s: number) => 112 + s * 40;
const NUT_Y = 92;
const ROW_H = 76;
const rowCenter = (r: number) => NUT_Y + ROW_H * r + ROW_H / 2;
const PLUCK_Y = 515;
const BRIDGE_Y = 604;
const STRING_WIDTH = [2.6, 2.2, 1.8, 1.4, 1.1, 0.9];
const INLAYS = [3, 5, 7, 9, 15, 17];

/** Guitarra / violão em pé: braço com 4 casas visíveis por vez e o corpo embaixo. */
export function GuitarView({
  variant = 'eletrica',
  position,
  slots,
  down,
  frets,
  ringing,
  hint,
  onSlotDown,
  onSlotUp,
  onPluck,
}: Props) {
  const acoustic = variant === 'violao';
  const label = (id: number) => slots[id].keyLabel;
  const press = (id: number) => (e: ReactPointerEvent) => {
    e.preventDefault();
    onSlotDown(id);
  };

  return (
    <svg
      className={`guitar-svg ${acoustic ? 'acoustic' : ''}`}
      viewBox="0 0 420 640"
      role="img"
      aria-label={`${acoustic ? 'Violão' : 'Guitarra'} com as casas, as cordas e as teclas correspondentes`}
      onPointerUp={onSlotUp}
      onPointerLeave={onSlotUp}
    >
      {acoustic ? (
        <>
          {/* Cabeça de violão clássico, com as duas fendas das tarraxas */}
          <path d="M 124 64 L 118 6 Q 210 -4 302 6 L 296 64 Z" className="a-head" />
          <rect x={146} y={14} width={44} height={40} rx={8} className="a-slot" />
          <rect x={230} y={14} width={44} height={40} rx={8} className="a-slot" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={98} y={18 + i * 14} width={20} height={7} rx={3} className="g-peg" />
              <rect x={302} y={18 + i * 14} width={20} height={7} rx={3} className="g-peg" />
            </g>
          ))}

          {/* Caixa de madeira com boca e roseta */}
          <path
            d="M 210 392 C 130 392 64 404 62 450 C 60 490 92 500 92 520 C 92 540 22 548 22 590 C 22 632 120 640 210 640 C 300 640 398 632 398 590 C 398 548 328 540 328 520 C 328 500 360 490 358 450 C 356 404 290 392 210 392 Z"
            className="a-body"
          />
          <circle cx={212} cy={500} r={62} className="a-rosette" />
          <circle cx={212} cy={500} r={50} className="a-hole" />
          <rect x={120} y={BRIDGE_Y - 12} width={184} height={24} rx={6} className="a-bridge" />
          <rect x={104} y={BRIDGE_Y - 3} width={216} height={5} rx={2} className="g-nut" />
        </>
      ) : (
        <>
          {/* Cabeça e tarraxas */}
          <path d="M 128 64 L 118 10 Q 210 -6 302 10 L 292 64 Z" className="g-head" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <circle cx={104} cy={18 + i * 18} r={7} className="g-peg" />
              <circle cx={316} cy={18 + i * 18} r={7} className="g-peg" />
            </g>
          ))}

          {/* Corpo (dois recortes, estilo elétrica) */}
          <path
            d="M 120 420 C 60 400 20 440 30 500 C 36 540 14 560 20 590 C 30 640 120 640 210 636 C 300 640 390 640 400 590 C 406 560 384 540 390 500 C 400 440 360 400 300 420 C 280 428 260 432 210 432 C 160 432 140 428 120 420 Z"
            className="g-body"
          />
          <path d="M 70 600 Q 210 626 350 600" className="g-pickguard-line" />
          {/* Captadores */}
          {[470, 560].map((y) => (
            <g key={y}>
              <rect x={92} y={y - 13} width={240} height={26} rx={6} className="g-pickup" />
              {GUITAR_TUNING.map((_, s) => (
                <circle key={s} cx={stringX(s)} cy={y} r={3} className="g-pole" />
              ))}
            </g>
          ))}
          <rect x={96} y={BRIDGE_Y - 8} width={232} height={16} rx={4} className="g-bridge" />
          <circle cx={360} cy={560} r={11} className="g-knob" />
          <circle cx={372} cy={594} r={11} className="g-knob" />
        </>
      )}

      {/* Braço */}
      <rect x={88} y={64} width={248} height={370} className="g-neck" />
      {position === 1 ? (
        <rect x={88} y={NUT_Y - 5} width={248} height={8} className="g-nut" />
      ) : (
        <line x1={88} x2={336} y1={NUT_Y} y2={NUT_Y} className="g-fret" />
      )}
      {Array.from({ length: FRET_ROWS }, (_, r) => {
        const fret = position + r;
        const y = rowCenter(r);
        return (
          <g key={r}>
            <line x1={88} x2={336} y1={NUT_Y + ROW_H * (r + 1)} y2={NUT_Y + ROW_H * (r + 1)} className="g-fret" />
            {INLAYS.includes(fret) && <circle cx={212} cy={y + 24} r={6} className="g-inlay" />}
            {fret === 12 && (
              <>
                <circle cx={172} cy={y + 24} r={6} className="g-inlay" />
                <circle cx={252} cy={y + 24} r={6} className="g-inlay" />
              </>
            )}
            <text x={76} y={y + 5} className="g-fret-num">
              {fret}
            </text>
          </g>
        );
      })}
      <text x={76} y={NUT_Y - 8} className="g-fret-caption">casa</text>

      {/* Cordas */}
      {GUITAR_TUNING.map((_, s) => (
        <line
          key={s}
          x1={stringX(s)}
          x2={stringX(s)}
          y1={56}
          y2={BRIDGE_Y}
          strokeWidth={STRING_WIDTH[s]}
          className={`g-string ${ringing[s] ? 'g-string-ring' : ''}`}
        />
      ))}

      {/* Nome das cordas soltas */}
      {GUITAR_TUNING.map((open, s) => (
        <text key={s} x={stringX(s)} y={80} className={`g-open ${frets[s] === 0 ? 'g-open-on' : ''}`}>
          {noteNamePt(open)}
        </text>
      ))}

      {/* Casas: uma tecla por corda × fileira */}
      {Array.from({ length: STRING_COUNT }, (_, s) =>
        Array.from({ length: FRET_ROWS }, (_, r) => {
          const id = gridId(s, r);
          const x = stringX(s);
          const y = rowCenter(r);
          const pressed = down.has(id);
          const effective = pressed && frets[s] === position + r;
          const hinted = hint && hint.string === s && hint.fret === position + r;
          return (
            <g key={id} className="g-cell" onPointerDown={press(id)}>
              <title>{`Corda ${stringNumber(s)}, casa ${position + r} — tecla ${label(id)}`}</title>
              <rect x={x - 19} y={y - 36} width={38} height={72} fill="transparent" />
              {hinted && <circle cx={x} cy={y} r={20} className={`hint ${pressed ? 'hint-done' : ''}`} />}
              {pressed && <circle cx={x} cy={y} r={15} className={effective ? 'g-finger' : 'g-finger g-finger-idle'} />}
              <rect x={x - 13} y={y - 11} width={26} height={22} rx={5} className={`g-keycap ${pressed ? 'g-keycap-on' : ''}`} />
              <text x={x} y={y + 5} className={`g-keytext ${pressed ? 'g-keytext-on' : ''}`}>
                {label(id)}
              </text>
            </g>
          );
        }),
      )}

      {/* Teclas de tocar cada corda */}
      {GUITAR_TUNING.map((open, s) => {
        const id = pluckId(s);
        const hinted = hint && hint.string === s;
        const note = open + frets[s];
        return (
          <g
            key={id}
            className="g-cell"
            onPointerDown={(e) => {
              e.preventDefault();
              onPluck(s);
            }}
          >
            <title>{`Tocar corda ${stringNumber(s)} — tecla ${label(id)}`}</title>
            {hinted && <rect x={stringX(s) - 18} y={PLUCK_Y - 17} width={36} height={34} rx={8} className="hint" />}
            <rect
              x={stringX(s) - 14}
              y={PLUCK_Y - 13}
              width={28}
              height={26}
              rx={6}
              className={`g-pluck ${ringing[s] ? 'g-pluck-on' : ''}`}
            />
            <text x={stringX(s)} y={PLUCK_Y + 5} className="g-pluck-text">
              {label(id)}
            </text>
            <text x={stringX(s)} y={628} className="g-note">
              {noteNamePt(note)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
