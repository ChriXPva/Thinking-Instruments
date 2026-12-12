import { fingeringKeys, isDoubleHole, type Fingering, type Hole, type WindInstrument } from '../instruments/types';
import { noteNamePt, noteNameScientific } from '../music/notes';

interface Props {
  instrument: WindInstrument;
  /** Notas do sistema de dedilhado escolhido (padrão: instrument.playable) */
  playable?: Fingering[];
  holes: Hole[];
  currentMidi: number | null;
}

const HOLE_CLASS: Record<string, string> = { '1': 'mini-closed', h: 'mini-half', x: 'mini-optional', '0': '' };

/** Tabela com todas as notas tocáveis, mini-diagramas e as teclas a apertar. */
export function FingeringChart({ instrument, playable = instrument.playable, holes, currentMidi }: Props) {
  const hasOptional = playable.some((f) => f.pattern.includes('x'));
  return (
    <>
      {hasOptional && (
        <p className="muted small chart-legend">
          Teclas entre parênteses (contorno tracejado) são opcionais: os flautistas costumam apertá-las, mas a nota sai
          igual sem elas.
        </p>
      )}
      <div className="chart">
        {playable.map((f) => (
          // midi + padrão: uma nota pode ter mais de um dedilhado (ex.: Si alternativo)
          <div key={`${f.midi}-${f.pattern}`} className={`chart-card ${currentMidi === f.midi ? 'chart-card-active' : ''}`}>
            <div className="chart-note">
              {noteNamePt(f.midi)} <span>{noteNameScientific(f.midi)}</span>
            </div>
            <div className="mini">
              {/* mesma ordem do desenho */}
              {instrument.drawingOrder.map((id) => {
                const c = f.pattern[id];
                const h = holes[id];
                if (isDoubleHole(h)) {
                  // Orifício duplo: furo maior + furo menor; meio furo = só o maior tapado
                  return (
                    <span key={id} className="mini-double">
                      <span className={`mini-hole ${c === '1' || c === 'h' ? 'mini-closed' : ''}`} />
                      <span className={`mini-hole mini-small ${c === '1' ? 'mini-closed' : ''}`} />
                    </span>
                  );
                }
                return <span key={id} className={`mini-hole ${HOLE_CLASS[c]} ${h.back ? 'mini-back' : ''}`} />;
              })}
            </div>
            <div className="chart-keys">{fingeringKeys(f, holes, instrument.drawingOrder).join(' ') || 'nenhuma + Espaço'}</div>
          </div>
        ))}
      </div>
    </>
  );
}
