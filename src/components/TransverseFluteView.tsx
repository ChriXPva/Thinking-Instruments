import type { Hole, InstrumentViewProps } from '../instruments/types';

const CY = 95; // centro do tubo
const TUBE_H = 26;
const TOP = CY - TUBE_H / 2;

type KeyKind = 'key' | 'thumb' | 'lever' | 'roller';

/** Tipo de cada chave, pelo id (ver FLUTE_KEYS). */
const KIND: Record<number, KeyKind> = { 0: 'thumb', 4: 'lever', 8: 'lever', 9: 'roller', 10: 'roller' };

/** Centro vertical de cada tipo de chave no desenho */
const KIND_Y: Record<KeyKind, number> = { key: CY, thumb: CY + 32, lever: CY + 30, roller: CY + 26 };

function KeyShape({ hole, kind, className }: { hole: Hole; kind: KeyKind; className: string }) {
  const y = KIND_Y[kind];
  switch (kind) {
    case 'key':
      return <circle cx={hole.x} cy={y} r={hole.r} className={className} />;
    case 'thumb':
      return <ellipse cx={hole.x} cy={y} rx={14} ry={10} className={className} />;
    case 'lever':
      return <rect x={hole.x - 15} y={y - 8} width={30} height={16} rx={8} className={className} />;
    case 'roller':
      return <rect x={hole.x - 16} y={y - 7} width={32} height={14} rx={7} className={className} />;
  }
}

/** Desenho SVG da flauta transversal, com o bocal à esquerda. */
export function TransverseFluteView({ holes, states, blowing, hint, onHoleDown, onHoleUp }: InstrumentViewProps) {
  return (
    <svg
      className="instrument-svg"
      viewBox="0 0 1000 230"
      role="img"
      aria-label="Flauta transversal com as chaves e as teclas correspondentes"
      onPointerUp={onHoleUp}
      onPointerLeave={onHoleUp}
    >
      <defs>
        <linearGradient id="silver" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--metal-light)" />
          <stop offset="0.45" stopColor="var(--metal-mid)" />
          <stop offset="1" stopColor="var(--metal-dark)" />
        </linearGradient>
        <filter id="glow-flute" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ar entrando na embocadura */}
      <g className={`air ${blowing ? 'air-on' : ''}`}>
        <path d="M 104 46 q 6 8 0 16" />
        <path d="M 116 42 q 6 10 0 20" />
        <path d="M 128 46 q 6 8 0 16" />
      </g>

      {/* Cabeça */}
      <rect x="26" y={TOP} width="232" height={TUBE_H} fill="url(#silver)" className="metal-line" />
      <rect x="16" y={TOP - 3} width="14" height={TUBE_H + 6} rx="4" fill="url(#silver)" className="metal-line" />
      {/* Placa do lábio e orifício da embocadura */}
      <ellipse cx="116" cy={CY} rx="30" ry="17" fill="url(#silver)" className="metal-line" />
      <ellipse cx="116" cy={CY} rx="10" ry="6" fill="#1d2228" />
      <rect x="252" y={TOP - 4} width="14" height={TUBE_H + 8} rx="3" fill="url(#silver)" className="metal-line" />

      {/* Corpo */}
      <rect x="264" y={TOP} width="582" height={TUBE_H} fill="url(#silver)" className="metal-line" />
      {/* Eixo do mecanismo */}
      <line x1="300" y1={TOP - 2} x2="800" y2={TOP - 2} className="metal-rod" />
      <rect x="840" y={TOP - 4} width="14" height={TUBE_H + 8} rx="3" fill="url(#silver)" className="metal-line" />

      {/* Pé */}
      <rect x="852" y={TOP} width="122" height={TUBE_H} fill="url(#silver)" className="metal-line" />
      <rect x="970" y={TOP - 3} width="14" height={TUBE_H + 6} rx="3" fill="url(#silver)" className="metal-line" />

      {/* Mãos */}
      <text x="422" y="28" className="hand-label">mão esquerda</text>
      <text x="720" y="28" className="hand-label">mão direita</text>
      <line x1="572" y1="18" x2="572" y2="34" className="hand-sep" />

      {holes.map((h) => {
        const kind = KIND[h.id] ?? 'key';
        const active = states[h.id] !== 'open';
        const y = KIND_Y[kind];
        const hinted = hint && (hint[h.id] === '1' || hint[h.id] === 'h');
        const optional = hint && hint[h.id] === 'x';
        return (
          <g
            key={h.id}
            className={`hole ${active ? 'hole-active' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              onHoleDown(h.id);
            }}
          >
            <title>{`${h.back ? 'Polegar' : h.name} — tecla ${h.keyLabel}`}</title>
            <circle cx={h.x} cy={y} r={24} fill="transparent" />
            {/* haste ligando alavancas/rolos/polegar ao tubo */}
            {kind !== 'key' && <line x1={h.x} y1={CY + TUBE_H / 2} x2={h.x} y2={y - 6} className="metal-rod" />}
            <KeyShape hole={h} kind={kind} className={kind === 'thumb' ? 'flute-key flute-thumb' : 'flute-key'} />
            {kind === 'key' && <circle cx={h.x} cy={y} r={4} fill="#1d2228" />}
            {(hinted || optional) && (
              <circle cx={h.x} cy={y} r={21} className={`hint ${active ? 'hint-done' : ''} ${optional ? 'hint-optional' : ''}`} />
            )}
            {active && (
              <g filter="url(#glow-flute)" className="finger">
                <KeyShape hole={h} kind={kind} className="" />
              </g>
            )}
            <text x={h.x} y={TOP - 16} className="hole-num">
              {h.name}
            </text>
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
