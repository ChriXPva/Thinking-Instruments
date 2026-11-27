import { fingeringKeys, type Hole, type WindInstrument } from '../instruments/types';
import { noteNamePt, noteNameScientific } from '../music/notes';

interface Props {
  instrument: WindInstrument;
  holes: Hole[];
  currentMidi: number | null;
}

const HOLE_CLASS: Record<string, string> = { '1': 'mini-closed', h: 'mini-half', x: 'mini-optional', '0': '' };

/** Tabela com todas as notas tocáveis, mini-diagramas e as teclas a apertar. */
export function FingeringChart({ instrument, holes, currentMidi }: Props) {
  const hasOptional = instrument.playable.some((f) => f.pattern.includes('x'));
  return (
    <>
      {hasOptional && (
        <p className="muted small chart-legend">
          Teclas entre parênteses (contorno tracejado) são opcionais: os flautistas costumam apertá-las, mas a nota sai
          igual sem elas.
        </p>
      )}
      <div className="chart">
        {instrument.playable.map((f) => (
          <div key={f.midi} className={`chart-card ${currentMidi === f.midi ? 'chart-card-active' : ''}`}>
            <div className="chart-note">
              {noteNamePt(f.midi)} <span>{noteNameScientific(f.midi)}</span>
            </div>
            <div className="mini">
              {/* mesma ordem do desenho */}
              {instrument.drawingOrder.map((id) => (
                <span
                  key={id}
                  className={`mini-hole ${HOLE_CLASS[f.pattern[id]]} ${holes[id].back ? 'mini-back' : ''}`}
                />
              ))}
            </div>
            <div className="chart-keys">{fingeringKeys(f, holes).join(' ') || 'nenhuma + Espaço'}</div>
          </div>
        ))}
      </div>
    </>
  );
}
