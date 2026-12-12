import type { ReactElement } from 'react';
import type { InstrumentId } from '../instruments/catalog';

/** Ilustrações simples de cada instrumento para os cartões do menu. */
export function InstrumentIcon({ id }: { id: InstrumentId }) {
  return (
    <svg viewBox="0 0 200 110" className="instrument-icon" aria-hidden="true">
      {ICONS[id]}
    </svg>
  );
}

const holes = (xs: number[], y: number, r: number) =>
  xs.map((x) => <circle key={x} cx={x} cy={y} r={r} className="ic-hole" />);

const ICONS: Record<InstrumentId, ReactElement> = {
  'flauta-doce': (
    <g>
      <path d="M22 47 L14 43 Q8 55 14 67 L22 63 Z" className="ic-wood" />
      <rect x="20" y="45" width="120" height="20" className="ic-wood" />
      <path d="M140 43 L176 43 Q190 46 194 53 L194 57 Q190 64 176 67 L140 67 Z" className="ic-wood" />
      <rect x="148" y="47" width="10" height="6" className="ic-dark" />
      {holes([66, 84, 98, 112, 126], 55, 3.6)}
      {/* orifícios 7 e 6 são duplos: furo maior + furo menor */}
      <circle cx={35} cy={55} r={3} className="ic-hole" />
      <circle cx={41.5} cy={55} r={2} className="ic-hole" />
      <circle cx={49} cy={55} r={3.3} className="ic-hole" />
      <circle cx={56} cy={55} r={2.2} className="ic-hole" />
    </g>
  ),
  'flauta-transversal': (
    <g>
      <rect x="8" y="50" width="186" height="10" rx="2" className="ic-metal" />
      <rect x="28" y="47" width="3" height="16" className="ic-metal-dark" />
      <rect x="150" y="47" width="3" height="16" className="ic-metal-dark" />
      <ellipse cx="170" cy="50" rx="9" ry="4" className="ic-metal-dark" />
      <ellipse cx="170" cy="50" rx="3" ry="1.6" className="ic-dark" />
      {[42, 54, 66, 82, 94, 106, 122, 134].map((x) => (
        <g key={x}>
          <circle cx={x} cy={55} r={5} className="ic-metal-key" />
          <circle cx={x} cy={55} r={1.8} className="ic-metal-dark" />
        </g>
      ))}
    </g>
  ),
  violao: (
    <g>
      <rect x="100" y="50" width="78" height="10" className="ic-dark-wood" />
      <path d="M176 46 L194 44 L194 66 L176 64 Z" className="ic-dark-wood" />
      {[107, 117, 127, 137, 147, 157, 167].map((x) => (
        <line key={x} x1={x} x2={x} y1={50} y2={60} className="ic-fret" />
      ))}
      <path
        d="M14 55 C14 26 46 24 56 36 C64 44 72 42 80 34 C92 22 112 30 112 55 C112 80 92 88 80 76 C72 68 64 66 56 74 C46 86 14 84 14 55 Z"
        className="ic-wood"
      />
      <circle cx="78" cy="55" r="10" className="ic-dark" />
      <rect x="30" y="49" width="6" height="12" className="ic-dark-wood" />
      {[51, 53, 55, 57, 59].map((y) => (
        <line key={y} x1={33} x2={194} y1={y} y2={y} className="ic-string" />
      ))}
    </g>
  ),
  guitarra: (
    <g>
      <rect x="96" y="50" width="82" height="10" className="ic-dark-wood" />
      <path d="M176 44 L196 40 L196 50 L178 52 Z" className="ic-dark-wood" />
      {[104, 114, 124, 134, 144, 154, 164].map((x) => (
        <line key={x} x1={x} x2={x} y1={50} y2={60} className="ic-fret" />
      ))}
      <path
        d="M18 55 C14 30 34 22 48 34 C56 40 64 38 74 30 C84 22 98 28 92 40 C88 48 104 48 104 55 C104 62 88 62 92 70 C98 84 80 88 70 80 C62 74 54 74 46 80 C32 90 14 80 18 55 Z"
        className="ic-red"
      />
      <rect x="64" y="47" width="8" height="16" rx="2" className="ic-dark" />
      <rect x="44" y="47" width="8" height="16" rx="2" className="ic-dark" />
      <circle cx="34" cy="72" r="3.5" className="ic-metal" />
      <circle cx="44" cy="76" r="3.5" className="ic-metal" />
      {[51, 53, 55, 57, 59].map((y) => (
        <line key={y} x1={30} x2={194} y1={y} y2={y} className="ic-string" />
      ))}
    </g>
  ),
  teclado: (
    <g>
      <rect x="6" y="28" width="188" height="58" rx="6" className="ic-synth" />
      <rect x="16" y="34" width="34" height="12" rx="2" className="ic-screen" />
      {[64, 78, 92].map((x) => (
        <circle key={x} cx={x} cy={40} r={4.5} className="ic-knob" />
      ))}
      {[112, 124, 136, 148, 160, 172].map((x) => (
        <rect key={x} x={x} y={36} width={8} height={8} rx={1.5} className="ic-button" />
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={12 + i * 12.6} y={52} width={11.6} height={28} className="ic-white-key" />
      ))}
      {[0, 1, 3, 4, 5, 7, 8, 10, 11, 12].map((i) => (
        <rect key={i} x={20 + i * 12.6} y={52} width={7.5} height={17} className="ic-black-key" />
      ))}
    </g>
  ),
  piano: (
    <g>
      <path d="M8 60 L8 30 Q8 14 40 14 L120 14 Q190 14 192 40 L192 60 Z" className="ic-piano" />
      <rect x="8" y="58" width="184" height="10" className="ic-piano" />
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={12 + i * 11.8} y={68} width={10.8} height={30} className="ic-white-key" />
      ))}
      {[0, 1, 3, 4, 5, 7, 8, 10, 11, 12, 14].filter((i) => i < 14).map((i) => (
        <rect key={i} x={19 + i * 11.8} y={68} width={7} height={18} className="ic-black-key" />
      ))}
    </g>
  ),
  baixo: (
    <g>
      {/* braço longo e corpo de baixo elétrico, 4 cordas */}
      <rect x="92" y="50" width="88" height="10" className="ic-dark-wood" />
      <path d="M178 44 L196 40 L196 66 L178 62 Z" className="ic-dark-wood" />
      {[100, 112, 124, 136, 148, 160, 172].map((x) => (
        <line key={x} x1={x} x2={x} y1={50} y2={60} className="ic-fret" />
      ))}
      <path
        d="M16 55 C12 28 32 22 46 34 C54 40 62 40 72 32 C82 24 96 30 90 42 C86 50 98 50 98 55 C98 60 86 60 90 68 C96 80 82 86 72 78 C62 70 54 70 46 76 C32 88 12 82 16 55 Z"
        className="ic-synth"
      />
      <rect x="56" y="46" width="8" height="18" rx="2" className="ic-metal" />
      {[52, 54, 56, 58].map((y) => (
        <line key={y} x1={28} x2={194} y1={y} y2={y} className="ic-string" />
      ))}
    </g>
  ),
  clarinete: (
    <g>
      {/* tubo preto com chaves prateadas e campana */}
      <path d="M8 52 L22 50 L22 60 L8 58 Z" className="ic-dark" />
      <rect x="22" y="48" width="140" height="14" rx="2" className="ic-dark" />
      <path d="M162 48 L184 40 Q192 55 184 70 L162 62 Z" className="ic-dark" />
      {[40, 54, 68, 92, 106, 120, 136].map((x) => (
        <circle key={x} cx={x} cy={55} r={3.4} className="ic-metal-key" />
      ))}
      {[30, 80, 150].map((x) => (
        <rect key={x} x={x} y={46} width="3" height="18" className="ic-metal" />
      ))}
    </g>
  ),
};
