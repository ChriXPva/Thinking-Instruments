import { useEffect, useRef, useState } from 'react';
import { KEYBOARD_PRESETS, KeyboardSynth, type KeyboardPreset } from '../audio/KeyboardSynth';
import { PianoSynth } from '../audio/PianoSynth';
import { KeyMappingPanel } from '../components/KeyMappingPanel';
import { PianoView } from '../components/PianoView';
import { SequencePanel } from '../components/SequencePanel';
import { useKeyMapping } from '../hooks/useKeyMapping';
import { usePressedKeys } from '../hooks/usePressedKeys';
import {
  PIANO_BASE_MIDI,
  PIANO_EXAMPLE,
  PIANO_MAX_OCTAVE,
  PIANO_MIN_OCTAVE,
  PIANO_OFFSETS,
  PIANO_SEQUENCE_RANGE,
  PIANO_SLOTS,
  PIANO_SPAN,
  isBlack,
} from '../instruments/piano';
import { detectChord } from '../music/chords';
import { midiToFrequency, noteNamePt, noteNameScientific } from '../music/notes';
import { useSequencePractice } from '../practice/useSequencePractice';

const PEDAL_KEY = 'Space';
const OCTAVE_KEYS = ['ArrowLeft', 'ArrowRight'];
const PRESET_KEYS = ['ArrowUp', 'ArrowDown'];

type KeysVariant = 'piano' | 'teclado';

/** O que muda entre o piano e o teclado eletrônico; o resto é igual. */
const VARIANTS: Record<
  KeysVariant,
  { name: string; subtitle: string; storageKey: string; minOctave: number; maxOctave: number }
> = {
  piano: {
    name: 'Piano',
    subtitle: 'Duas fileiras do teclado viram duas oitavas e meia de piano',
    storageKey: 'piano:teclas',
    minOctave: PIANO_MIN_OCTAVE,
    maxOctave: PIANO_MAX_OCTAVE,
  },
  teclado: {
    name: 'Teclado',
    subtitle: 'Teclado eletrônico de 61 teclas com quatro timbres',
    storageKey: 'teclado:teclas',
    minOctave: -1, // Dó2: tecla mais grave de um teclado de 61 teclas
    maxOctave: 1,
  },
};

/** Página do piano e do teclado eletrônico (mesmas teclas, timbres diferentes). */
export default function PianoPage({ variant = 'piano' }: { variant?: KeysVariant }) {
  const config = VARIANTS[variant];
  const isSynth = variant === 'teclado';
  const keyMapping = useKeyMapping(PIANO_SLOTS, config.storageKey);
  const slots = keyMapping.holes;
  const pressed = usePressedKeys([...slots.map((s) => s.code), PEDAL_KEY]);
  const [octave, setOctave] = useState(0);
  const [volume, setVolume] = useState(0.5);
  const [preset, setPreset] = useState<KeyboardPreset>('piano-eletrico');
  const [mouseMidi, setMouseMidi] = useState<number | null>(null);
  const synth = useRef<PianoSynth | KeyboardSynth | null>(null);
  if (!synth.current) synth.current = isSynth ? new KeyboardSynth() : new PianoSynth();
  const presetIndex = KEYBOARD_PRESETS.findIndex((p) => p.id === preset);

  useEffect(() => {
    const s = synth.current;
    if (s instanceof KeyboardSynth) {
      s.allNotesOff();
      s.preset = preset;
    }
  }, [preset]);

  const base = PIANO_BASE_MIDI + 12 * octave;
  const pedal = pressed.has(PEDAL_KEY);

  const { state: practice, dispatch: practiceDispatch } = useSequencePractice();
  const registerNote = (midi: number) => practiceDispatch({ type: 'note', note: { midi, approximate: false } });

  // Nota que cada tecla do computador ligou — para desligar a mesma nota
  // mesmo que a oitava mude enquanto a tecla está apertada.
  const codeToMidi = useRef(new Map<string, number>());
  const previous = useRef(new Set<string>());

  useEffect(() => {
    const prev = previous.current;
    for (const code of pressed) {
      if (prev.has(code)) continue;
      const slot = slots.find((s) => s.code === code);
      if (!slot) continue;
      const midi = base + PIANO_OFFSETS[slot.id];
      codeToMidi.current.set(code, midi);
      synth.current!.noteOn(midi);
      registerNote(midi);
    }
    for (const code of prev) {
      if (pressed.has(code)) continue;
      const midi = codeToMidi.current.get(code);
      if (midi === undefined) continue;
      codeToMidi.current.delete(code);
      // Outra tecla pode estar segurando a mesma nota (as fileiras se sobrepõem)
      if (![...codeToMidi.current.values()].includes(midi) && midi !== mouseMidi) synth.current!.noteOff(midi);
    }
    previous.current = new Set(pressed);
  }, [pressed]);

  useEffect(() => synth.current!.setSustain(pedal), [pedal]);
  useEffect(() => {
    synth.current!.volume = volume;
  }, [volume]);
  useEffect(() => () => synth.current!.allNotesOff(), []);

  // Setas ← → mudam a oitava; no teclado, ↑ ↓ trocam o timbre
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      if (OCTAVE_KEYS.includes(e.code)) {
        e.preventDefault();
        setOctave((o) =>
          Math.min(config.maxOctave, Math.max(config.minOctave, o + (e.code === 'ArrowRight' ? 1 : -1))),
        );
      } else if (isSynth && PRESET_KEYS.includes(e.code)) {
        e.preventDefault();
        const n = KEYBOARD_PRESETS.length;
        setPreset((p) => {
          const i = KEYBOARD_PRESETS.findIndex((x) => x.id === p);
          return KEYBOARD_PRESETS[(i + (e.code === 'ArrowDown' ? 1 : n - 1)) % n].id;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [config, isSynth]);

  const onMouseDown = (midi: number) => {
    setMouseMidi(midi);
    synth.current!.noteOn(midi);
    registerNote(midi);
  };
  const onMouseUp = () => {
    if (mouseMidi === null) return;
    if (![...codeToMidi.current.values()].includes(mouseMidi)) synth.current!.noteOff(mouseMidi);
    setMouseMidi(null);
  };

  const active = new Set<number>();
  for (const code of pressed) {
    const slot = slots.find((s) => s.code === code);
    if (slot) active.add(codeToMidi.current.get(code) ?? base + PIANO_OFFSETS[slot.id]);
  }
  if (mouseMidi !== null) active.add(mouseMidi);
  const sorted = [...active].sort((a, b) => a - b);
  const chord = detectChord(sorted);

  const expected = practice.phase === 'playing' ? practice.steps[practice.index] : undefined;

  const keysFor = (midi: number) => {
    const labels = slots.filter((s) => base + PIANO_OFFSETS[s.id] === midi).map((s) => s.keyLabel);
    if (labels.length) return labels.join(' ou ');
    return midi < base ? 'fora da oitava atual (use ←)' : 'fora da oitava atual (use →)';
  };

  const top = base + PIANO_SPAN;

  /** Teclas de uma fileira (↓ ou ↑), só brancas ou só pretas, para a ajuda. */
  const rowLabels = (row: '↓' | '↑', black: boolean) =>
    slots
      .filter((s) => s.name.startsWith(row) && isBlack(PIANO_OFFSETS[s.id]) === black)
      .map((s) => s.keyLabel)
      .join(' ');

  return (
    <main className="app">
      <header>
        <a href="#/" className="back-link">← Instrumentos</a>
        <h1>{config.name}</h1>
        <p className="subtitle">{config.subtitle}</p>
      </header>

      <section className="stage">
        <PianoView
          base={base}
          slots={slots}
          active={active}
          hintMidi={expected?.midi}
          onKeyDown={onMouseDown}
          onKeyUp={onMouseUp}
          variant={variant}
          presetName={KEYBOARD_PRESETS[presetIndex].name}
        />

        {isSynth && (
          <div className="mode-switch preset-bar" role="radiogroup" aria-label="Timbre">
            <span>Timbre (↑ ↓)</span>
            {KEYBOARD_PRESETS.map((p) => (
              <label key={p.id} className={`mode-option ${preset === p.id ? 'mode-selected' : ''}`}>
                <input
                  type="radio"
                  name="preset"
                  value={p.id}
                  checked={preset === p.id}
                  onChange={() => setPreset(p.id)}
                />
                {p.name}
              </label>
            ))}
          </div>
        )}

        <div className="octave-bar">
          <button
            className="btn"
            onClick={() => setOctave((o) => Math.max(config.minOctave, o - 1))}
            disabled={octave <= config.minOctave}
          >
            ← Oitava abaixo
          </button>
          <span>
            {noteNameScientific(base)} até {noteNameScientific(top)}
          </span>
          <button
            className="btn"
            onClick={() => setOctave((o) => Math.min(config.maxOctave, o + 1))}
            disabled={octave >= config.maxOctave}
          >
            Oitava acima →
          </button>
          <span className={`pedal ${pedal ? 'pedal-on' : ''}`}>Pedal {pedal ? 'ligado' : 'solto'}</span>
        </div>

        {sorted.length === 0 ? (
          <div className="note-display">
            <div className="note-name">—</div>
            <div className="note-status">Toque as teclas do computador ou clique {isSynth ? 'no teclado' : 'no piano'}</div>
          </div>
        ) : sorted.length === 1 ? (
          <div className="note-display note-on">
            <div className="note-name">{noteNamePt(sorted[0])}</div>
            <div className="note-meta">
              <span>{noteNameScientific(sorted[0])}</span>
              <span>{midiToFrequency(sorted[0]).toFixed(1)} Hz</span>
            </div>
          </div>
        ) : (
          <div className="note-display note-on">
            <div className="note-name note-chord">{chord ?? sorted.map(noteNamePt).join(' + ')}</div>
            <div className="note-meta">
              {sorted.map((m) => (
                <span key={m}>{noteNameScientific(m)}</span>
              ))}
            </div>
          </div>
        )}
      </section>

      <SequencePanel
        state={practice}
        dispatch={practiceDispatch}
        palette={PIANO_SEQUENCE_RANGE.map((midi) => ({ midi, keys: keysFor(midi) }))}
        example={PIANO_EXAMPLE}
        transpose={0}
      />

      <section className="controls">
        <ul className="help">
          <li>
            <b>{rowLabels('↓', false)}</b> — teclas brancas; <b>{rowLabels('↓', true)}</b> — pretas
          </li>
          <li>
            <b>{rowLabels('↑', false)}</b> — brancas uma oitava acima; <b>{rowLabels('↑', true)}</b> — pretas
          </li>
          <li>
            <b>← →</b> — mudar de oitava · <b>Espaço</b> — pedal de sustentação
            {isSynth && (
              <>
                {' '}
                · <b>↑ ↓</b> — trocar o timbre
              </>
            )}
          </li>
          <li>Dá para apertar várias teclas ao mesmo tempo: o nome do acorde aparece na tela.</li>
        </ul>
        <div className="options">
          <label>
            Volume
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
            />
          </label>
        </div>
      </section>

      <KeyMappingPanel
        holes={slots}
        order={PIANO_SLOTS.map((s) => s.id)}
        onSetKey={keyMapping.setKey}
        onReset={keyMapping.reset}
        isDefault={keyMapping.isDefault}
        itemWord="a nota"
        fixedKeysText="Espaço (pedal) e as setas são fixos. ↓ = fileira de baixo, ↑ = de cima; ' = uma oitava acima."
        extraReserved={[...OCTAVE_KEYS, ...PRESET_KEYS]}
      />
    </main>
  );
}
