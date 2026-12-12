import { useEffect, useMemo, useRef, useState } from 'react';
import { FluteSynth } from '../audio/FluteSynth';
import { FingeringChart } from '../components/FingeringChart';
import { KeyMappingPanel } from '../components/KeyMappingPanel';
import { SequencePanel } from '../components/SequencePanel';
import { useKeyMapping } from '../hooks/useKeyMapping';
import { usePressedKeys } from '../hooks/usePressedKeys';
import {
  SECOND_HOLE_ID,
  fingeringKeys,
  isDoubleHole,
  slotOrder,
  type HoleState,
  type WindInstrument,
} from '../instruments/types';
import { midiToFrequency, noteNamePt, noteNameScientific } from '../music/notes';
import { useNoteOnsets } from '../practice/useNoteOnsets';
import { useSequencePractice } from '../practice/useSequencePractice';

/**
 * restrito: dedilhado inexistente não produz som.
 * irrestrito: dedilhado inexistente toca a nota mais parecida.
 */
type PlayMode = 'restrito' | 'irrestrito';

/** Botões de oitava da tabela de dedilhados */
const OCTAVE_TABS = ['1ª oitava', '2ª oitava', '3ª oitava'];

const BLOW_KEY = 'Space';
const SHIFT_KEYS = ['ShiftLeft', 'ShiftRight'];

/** Página de um instrumento de sopro (flauta doce, flauta transversal...). */
export default function WindInstrumentPage({ instrument }: { instrument: WindInstrument }) {
  const keyMapping = useKeyMapping(instrument.holes, `${instrument.id}:teclas`);
  // holes: orifícios com as teclas escolhidas · slots: uma entrada por tecla
  // (orifício duplo = duas teclas, ver keySlots)
  const { holes, slots } = keyMapping;
  const pressed = usePressedKeys([...slots.map((s) => s.code), BLOW_KEY, ...SHIFT_KEYS]);
  const [pointerSlot, setPointerSlot] = useState<number | null>(null);
  const [autoBlow, setAutoBlow] = useState(true);
  const [mode, setMode] = useState<PlayMode>('irrestrito');
  const [volume, setVolume] = useState(0.25);
  const synth = useRef<FluteSynth | null>(null);
  if (!synth.current) synth.current = new FluteSynth(instrument.synth);

  // Sistema de dedilhado escolhido (barroco/germânico na flauta doce), guardado no navegador
  const systems = instrument.systems;
  const systemKey = `${instrument.id}:dedilhado`;
  const [systemId, setSystemId] = useState<string | undefined>(() => {
    try {
      const saved = localStorage.getItem(systemKey);
      if (saved && systems?.some((s) => s.id === saved)) return saved;
    } catch {
      // sem armazenamento: usa o padrão
    }
    return systems?.[0].id;
  });
  const system = systems?.find((s) => s.id === systemId);
  const playable = system?.playable ?? instrument.playable;
  const resolve = system?.resolve ?? instrument.resolve;
  const chooseSystem = (id: string) => {
    setSystemId(id);
    try {
      localStorage.setItem(systemKey, id);
    } catch {
      // sem armazenamento: vale só até fechar a página
    }
  };

  const shift = SHIFT_KEYS.some((k) => pressed.has(k));

  // Tabela de dedilhados: mostra uma oitava por vez. A 1ª oitava começa na nota
  // mais grave do instrumento (flauta doce: Dó5; transversal: Dó4).
  const [chartOctave, setChartOctave] = useState(0);
  const lowestMidi = Math.min(...playable.map((f) => f.midi));
  const octaveOf = (midi: number) => Math.floor((midi - lowestMidi) / 12);

  // Teclas apertadas (teclado ou mouse), pelo id da lista de teclas
  const down = new Set<number>();
  for (const s of slots) if (pressed.has(s.code)) down.add(s.id);
  if (pointerSlot !== null) down.add(pointerSlot);

  const states: HoleState[] = holes.map((h) => {
    if (isDoubleHole(h)) {
      // Orifício duplo: os dois furos = fechado; só o maior = meio furo;
      // só o menor = estado à parte (não é dedilhado padrão)
      const big = down.has(h.id);
      const small = down.has(SECOND_HOLE_ID(h.id));
      return big && small ? 'closed' : big ? 'half' : small ? 'small' : 'open';
    }
    if (!down.has(h.id)) return 'open';
    return h.id === instrument.shiftHalfHole && shift ? 'half' : 'closed';
  });
  const statesKey = states.join(',');

  const anyHole = states.some((s) => s !== 'open');
  const blowing = pressed.has(BLOW_KEY) || (autoBlow && anyHole);

  const note = useMemo(() => resolve(states, shift), [statesKey, shift, resolve]);
  const frequency = midiToFrequency(note.midi);
  const silenced = mode === 'restrito' && note.approximate;
  const sounding = blowing && !silenced;

  const { state: practice, dispatch: practiceDispatch } = useSequencePractice();
  useNoteOnsets(sounding, note, (played) => practiceDispatch({ type: 'note', note: played }));
  const expected = practice.phase === 'playing' ? practice.steps[practice.index] : undefined;
  const hint = expected ? playable.find((f) => f.midi === expected.midi)?.pattern : undefined;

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
  const doubleHoles = holes.filter(isDoubleHole);
  const order = slotOrder(holes, instrument.drawingOrder);
  const slotById = (id: number) => slots.find((s) => s.id === id)!;
  const View = instrument.View;

  return (
    <main className="app">
      <header>
        <a href="#/" className="back-link">← Instrumentos</a>
        <h1>{instrument.name}</h1>
        <p className="subtitle">
          {instrument.subtitle}
          {system && ` · dedilhado ${system.name.toLowerCase()}`}
        </p>
      </header>

      <section className="stage">
        <View
          holes={holes}
          states={states}
          blowing={sounding}
          hint={hint}
          down={down}
          onHoleDown={setPointerSlot}
          onHoleUp={() => setPointerSlot(null)}
        />

        {!anyHole && !blowing ? (
          <div className="note-display">
            <div className="note-name">—</div>
            <div className="note-status">
              Aperte {order.map((id) => slotById(id).keyLabel).join(' ')} para tocar
            </div>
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
        palette={playable.map((f) => ({
          midi: f.midi,
          keys: fingeringKeys(f, holes, instrument.drawingOrder).join(' ') || 'nenhuma (só Espaço)',
        }))}
        example={instrument.example}
        transpose={instrument.staffTranspose}
      />

      <section className="controls">
        <div className="keyboard">
          <div className="kb-row">
            {/* mesma ordem do desenho (orifício duplo = duas teclas) */}
            {order.map((id) => {
              const s = slotById(id);
              return (
                <span
                  key={s.id}
                  className={`kb-key kb-mapped ${down.has(s.id) ? 'kb-down' : ''}`}
                  title={s.back ? 'polegar' : s.name}
                >
                  {s.keyLabel}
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
          {doubleHoles.length > 0 && (
            <li>
              <b>{doubleHoles.map((h) => h.keyLabel2).join(' ')}</b> — furos menores dos orifícios{' '}
              {doubleHoles.map((h) => h.name).join(' e ')} (são duplos: tapar só o furo maior —{' '}
              {doubleHoles.map((h) => h.keyLabel).join(' ou ')} sem {doubleHoles.map((h) => h.keyLabel2).join('/')} — é
              o meio furo)
            </li>
          )}
          <li>
            <b>{shiftKeys}</b> — {shiftText}
          </li>
          <li>
            <b>Espaço</b> — soprar (necessário quando nenhuma tecla está apertada)
          </li>
          <li>Você também pode clicar no desenho com o mouse.</li>
        </ul>

        <div className="options">
          {systems && system && (
            <div className="mode-switch" role="radiogroup" aria-label="Sistema de dedilhado">
              <span>Dedilhado</span>
              {systems.map((s) => (
                <label key={s.id} className={`mode-option ${system.id === s.id ? 'mode-selected' : ''}`}>
                  <input
                    type="radio"
                    name="fingering-system"
                    value={s.id}
                    checked={system.id === s.id}
                    onChange={() => chooseSystem(s.id)}
                  />
                  {s.name}
                </label>
              ))}
              <small>{system.description}</small>
            </div>
          )}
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
        holes={slots}
        order={order}
        defaultLabels={order.map((id) => keyMapping.defaultSlots.find((s) => s.id === id)!.keyLabel).join(' ')}
        onSetKey={keyMapping.setKey}
        onReset={keyMapping.reset}
        isDefault={keyMapping.isDefault}
      />

      <section>
        {/* Título à esquerda, botões de oitava à direita */}
        <div className="chart-header">
          <h2>Tabela de dedilhados</h2>
          <div className="octave-tabs" role="group" aria-label="Oitava da tabela de dedilhados">
            {OCTAVE_TABS.map((label, i) => {
              const count = playable.filter((f) => octaveOf(f.midi) === i).length;
              return (
                <button
                  key={label}
                  className={`btn ${chartOctave === i ? 'btn-primary' : ''}`}
                  aria-pressed={chartOctave === i}
                  disabled={count === 0}
                  title={count === 0 ? 'Este instrumento não tem dedilhados nesta oitava' : undefined}
                  onClick={() => setChartOctave(i)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <FingeringChart
          instrument={instrument}
          playable={playable.filter((f) => octaveOf(f.midi) === chartOctave)}
          holes={holes}
          currentMidi={note.approximate ? null : note.midi}
        />
      </section>
    </main>
  );
}
