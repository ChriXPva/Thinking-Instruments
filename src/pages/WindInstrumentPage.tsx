import { useEffect, useMemo, useRef, useState } from 'react';
import { FluteSynth } from '../audio/FluteSynth';
import { FingeringChart } from '../components/FingeringChart';
import { KeyMappingPanel } from '../components/KeyMappingPanel';
import { SequencePanel } from '../components/SequencePanel';
import { useKeyMapping } from '../hooks/useKeyMapping';
import { usePressedKeys } from '../hooks/usePressedKeys';
import { fingeringKeys, type HoleState, type WindInstrument } from '../instruments/types';
import { midiToFrequency, noteNamePt, noteNameScientific } from '../music/notes';
import { useNoteOnsets } from '../practice/useNoteOnsets';
import { useSequencePractice } from '../practice/useSequencePractice';

/**
 * restrito: dedilhado inexistente não produz som.
 * irrestrito: dedilhado inexistente toca a nota mais parecida.
 */
type PlayMode = 'restrito' | 'irrestrito';

const BLOW_KEY = 'Space';
const SHIFT_KEYS = ['ShiftLeft', 'ShiftRight'];

/** Página de um instrumento de sopro (flauta doce, flauta transversal...). */
export default function WindInstrumentPage({ instrument }: { instrument: WindInstrument }) {
  const keyMapping = useKeyMapping(instrument.holes, `${instrument.id}:teclas`);
  const { holes } = keyMapping;
  const pressed = usePressedKeys([...holes.map((h) => h.code), BLOW_KEY, ...SHIFT_KEYS]);
  const [pointerHole, setPointerHole] = useState<number | null>(null);
  const [autoBlow, setAutoBlow] = useState(true);
  const [mode, setMode] = useState<PlayMode>('irrestrito');
  const [volume, setVolume] = useState(0.25);
  const synth = useRef<FluteSynth | null>(null);
  if (!synth.current) synth.current = new FluteSynth(instrument.synth);

  const shift = SHIFT_KEYS.some((k) => pressed.has(k));

  const states: HoleState[] = holes.map((h) => {
    const down = pressed.has(h.code) || pointerHole === h.id;
    if (!down) return 'open';
    return h.id === instrument.shiftHalfHole && shift ? 'half' : 'closed';
  });
  const statesKey = states.join(',');

  const anyHole = states.some((s) => s !== 'open');
  const blowing = pressed.has(BLOW_KEY) || (autoBlow && anyHole);

  const note = useMemo(() => instrument.resolve(states, shift), [statesKey, shift, instrument]);
  const frequency = midiToFrequency(note.midi);
  const silenced = mode === 'restrito' && note.approximate;
  const sounding = blowing && !silenced;

  const { state: practice, dispatch: practiceDispatch } = useSequencePractice();
  useNoteOnsets(sounding, note, (played) => practiceDispatch({ type: 'note', note: played }));
  const expected = practice.phase === 'playing' ? practice.steps[practice.index] : undefined;
  const hint = expected ? instrument.playable.find((f) => f.midi === expected.midi)?.pattern : undefined;

  // Ao sair da página (voltar para o menu), silencia o instrumento
  useEffect(() => () => synth.current!.stop(), []);

  useEffect(() => {
    synth.current!.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (sounding) synth.current!.play(frequency);
    else synth.current!.stop();
  }, [sounding, frequency]);

  const labels = (ids: number[]) => ids.map((i) => holes[i].keyLabel).join(' ');
  const [shiftKeys, shiftText] = instrument.shiftHelp(holes);
  const View = instrument.View;

  return (
    <main className="app">
      <header>
        <a href="#/" className="back-link">← Instrumentos</a>
        <h1>{instrument.name}</h1>
        <p className="subtitle">{instrument.subtitle}</p>
      </header>

      <section className="stage">
        <View
          holes={holes}
          states={states}
          blowing={sounding}
          hint={hint}
          onHoleDown={setPointerHole}
          onHoleUp={() => setPointerHole(null)}
        />

        {!anyHole && !blowing ? (
          <div className="note-display">
            <div className="note-name">—</div>
            <div className="note-status">Aperte {labels(instrument.drawingOrder)} para tocar</div>
          </div>
        ) : silenced ? (
          <div className="note-display note-invalid">
            <div className="note-name">✕</div>
            <div className="note-status">
              Dedilhado inexistente: no modo restrito o instrumento não faz som
            </div>
          </div>
        ) : (
          <div className={`note-display ${blowing ? 'note-on' : ''}`}>
            <div className="note-name">{noteNamePt(note.midi)}</div>
            <div className="note-meta">
              <span>{noteNameScientific(note.midi)}</span>
              <span>{frequency.toFixed(1)} Hz</span>
              {note.approximate && <span className="badge">dedilhado não padrão · aproximado</span>}
            </div>
            <div className="note-status">{blowing ? '♪ soprando' : 'em silêncio'}</div>
          </div>
        )}
      </section>

      <SequencePanel
        state={practice}
        dispatch={practiceDispatch}
        palette={instrument.playable.map((f) => ({
          midi: f.midi,
          keys: fingeringKeys(f, holes).join(' ') || 'nenhuma (só Espaço)',
        }))}
        example={instrument.example}
        transpose={instrument.staffTranspose}
      />

      <section className="controls">
        <div className="keyboard">
          <div className="kb-row">
            {/* mesma ordem do desenho */}
            {instrument.drawingOrder.map((id) => {
              const h = holes[id];
              return (
                <span
                  key={h.id}
                  className={`kb-key kb-mapped ${pressed.has(h.code) ? 'kb-down' : ''}`}
                  title={h.back ? 'polegar' : h.name}
                >
                  {h.keyLabel}
                </span>
              );
            })}
          </div>
          <div className="kb-row">
            <span className={`kb-key kb-wide kb-mapped ${shift ? 'kb-down' : ''}`}>Shift</span>
            <span className={`kb-key kb-space kb-mapped ${pressed.has(BLOW_KEY) ? 'kb-down' : ''}`}>Espaço</span>
          </div>
        </div>

        <ul className="help">
          {instrument.helpGroups.map((g) => (
            <li key={g.text}>
              <b>{labels(g.ids)}</b> — {g.text}
            </li>
          ))}
          <li>
            <b>{shiftKeys}</b> — {shiftText}
          </li>
          <li>
            <b>Espaço</b> — soprar (necessário quando nenhuma tecla está apertada)
          </li>
          <li>Você também pode clicar no desenho com o mouse.</li>
        </ul>

        <div className="options">
          <div className="mode-switch" role="radiogroup" aria-label="Modo de jogo">
            <span>Modo</span>
            {(['restrito', 'irrestrito'] as const).map((m) => (
              <label key={m} className={`mode-option ${mode === m ? 'mode-selected' : ''}`}>
                <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />
                {m === 'restrito' ? 'Restrito' : 'Irrestrito'}
              </label>
            ))}
            <small>
              {mode === 'restrito'
                ? 'Só toca dedilhados que existem no instrumento.'
                : 'Dedilhados inexistentes tocam a nota mais parecida.'}
            </small>
          </div>
          <label>
            <input type="checkbox" checked={autoBlow} onChange={(e) => setAutoBlow(e.target.checked)} />
            Soprar automaticamente ao apertar uma tecla
          </label>
          <label>
            Volume
            <input
              type="range"
              min={0}
              max={0.5}
              step={0.01}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
            />
          </label>
        </div>
      </section>

      <KeyMappingPanel
        holes={holes}
        order={instrument.drawingOrder}
        defaultLabels={instrument.drawingOrder.map((id) => instrument.holes[id].keyLabel).join(' ')}
        onSetKey={keyMapping.setKey}
        onReset={keyMapping.reset}
        isDefault={keyMapping.isDefault}
      />

      <section>
        <h2>Tabela de dedilhados</h2>
        <FingeringChart instrument={instrument} holes={holes} currentMidi={note.approximate ? null : note.midi} />
      </section>
    </main>
  );
}
