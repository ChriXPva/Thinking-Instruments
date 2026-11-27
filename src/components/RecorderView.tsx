import type { InstrumentViewProps } from '../instruments/types';

type Props = InstrumentViewProps;

const BODY_Y = 70;
const BODY_H = 60;
const CY = BODY_Y + BODY_H / 2;

/** Desenho SVG da flauta doce, com o bocal à direita. */
export function RecorderView({ holes, states, blowing, hint, onHoleDown, onHoleUp }: Props) {
  return (
    <svg
      className="instrument-svg"
      viewBox="0 0 1000 230"
      role="img"
      aria-label="Flauta doce com os orifícios e as teclas correspondentes"
      onPointerUp={onHoleUp}
      onPointerLeave={onHoleUp}
    >
      <defs>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--wood-light)" />
          <stop offset="0.45" stopColor="var(--wood-mid)" />
          <stop offset="1" stopColor="var(--wood-dark)" />
        </linearGradient>
        <radialGradient id="holeShadow" cx="0.45" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#1b0f05" />
          <stop offset="1" stopColor="#4a2c12" />
        </radialGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {holes.map((h) => (
          <clipPath id={`half-${h.id}`} key={h.id}>
            <rect x={h.x - h.r - 4} y={CY - h.r - 4} width={(h.r + 4) * 2} height={h.r + 4} />
          </clipPath>
        ))}
      </defs>

      {/* Ar saindo do bocal */}
      <g className={`air ${blowing ? 'air-on' : ''}`}>
        <path d="M 1000 92 q -10 6 0 12" />
        <path d="M 1000 100 q -14 8 0 16" />
      </g>

      {/* Pé (campana) */}
      <path
        d={`M 150 ${BODY_Y + 4} L 120 ${BODY_Y - 4} Q 100 ${CY} 120 ${BODY_Y + BODY_H + 4} L 150 ${BODY_Y + BODY_H - 4} Z`}
        fill="url(#wood)"
        stroke="var(--wood-line)"
        strokeWidth="2"
      />
      {/* Corpo */}
      <rect x="148" y={BODY_Y} width="600" height={BODY_H} fill="url(#wood)" stroke="var(--wood-line)" strokeWidth="2" />
      {/* Anéis de junção */}
      <rect x="146" y={BODY_Y - 3} width="14" height={BODY_H + 6} rx="3" fill="var(--wood-dark)" />
      <rect x="738" y={BODY_Y - 5} width="18" height={BODY_H + 10} rx="4" fill="var(--wood-dark)" />
      {/* Cabeça */}
      <path
        d={`M 754 ${BODY_Y - 4} L 930 ${BODY_Y - 4} Q 975 ${BODY_Y + 2} 992 ${CY - 8} L 992 ${CY + 8} Q 975 ${BODY_Y + BODY_H - 2} 930 ${BODY_Y + BODY_H + 4} L 754 ${BODY_Y + BODY_H + 4} Z`}
        fill="url(#wood)"
        stroke="var(--wood-line)"
        strokeWidth="2"
      />
      {/* Janela (lábio) */}
      <path d={`M 790 ${BODY_Y + 8} L 822 ${BODY_Y + 8} L 830 ${BODY_Y + 26} L 790 ${BODY_Y + 26} Z`} fill="#2a1708" />

      {/* Separação mão esquerda / direita */}
      <text x="560" y="28" className="hand-label">mão esquerda</text>
      <text x="304" y="28" className="hand-label">mão direita</text>
      <line x1="460" y1="18" x2="460" y2="34" className="hand-sep" />

      {holes.map((h) => {
        const state = states[h.id];
        const active = state !== 'open';
        return (
          <g
            key={h.id}
            className={`hole ${active ? 'hole-active' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              onHoleDown(h.id);
            }}
          >
            <title>{`Orifício ${h.name} — tecla ${h.keyLabel}`}</title>
            {/* área de clique maior */}
            <circle cx={h.x} cy={CY} r={h.r + 10} fill="transparent" />
            {h.back ? (
              <circle cx={h.x} cy={CY} r={h.r} fill="none" stroke="var(--back-hole)" strokeWidth="2.5" strokeDasharray="5 4" />
            ) : (
              <circle cx={h.x} cy={CY} r={h.r} fill="url(#holeShadow)" stroke="var(--wood-line)" strokeWidth="1.5" />
            )}
            {hint && (hint[h.id] === '1' || hint[h.id] === 'h') && (
              <circle cx={h.x} cy={CY} r={h.r + 7} className={`hint ${active ? 'hint-done' : ''}`} />
            )}
            {active && (
              <circle
                cx={h.x}
                cy={CY}
                r={h.r + 3}
                className="finger"
                filter="url(#glow)"
                clipPath={state === 'half' ? `url(#half-${h.id})` : undefined}
              />
            )}
            <text x={h.x} y={BODY_Y - 14} className="hole-num">
              {h.back ? 'polegar' : h.name}
            </text>
            {/* Tecla correspondente */}
            <rect x={h.x - 18} y={170} width={36} height={36} rx={7} className="keycap" />
            <text
              x={h.x}
              y={194}
              className="keycap-text"
              style={h.keyLabel.length > 2 ? { fontSize: Math.max(8, 40 / h.keyLabel.length) } : undefined}
            >
              {h.keyLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
