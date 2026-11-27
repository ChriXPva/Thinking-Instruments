import { useEffect, useRef, useState } from 'react';
import { GuitarSynth, type AmpMode } from '../audio/GuitarSynth';
import { GuitarView, type GuitarVariant } from '../components/GuitarView';
import { KeyMappingPanel } from '../components/KeyMappingPanel';
import { SequencePanel } from '../components/SequencePanel';
import { useKeyMapping } from '../hooks/useKeyMapping';
import { usePressedKeys } from '../hooks/usePressedKeys';
import {
  FRET_ROWS,
  GUITAR_EXAMPLE,
  GUITAR_SEQUENCE_RANGE,
  GUITAR_SLOTS,
  GUITAR_SLOT_ORDER,
  GUITAR_TUNING,
  MAX_POSITION,
  STRING_COUNT,
  findPosition,
  frettedPositions,
  gridId,
  pluckId,
  stringNumber,
} from '../instruments/guitar';
import { detectChord } from '../music/chords';
import { noteNamePt, noteNameScientific } from '../music/notes';
import { useSequencePractice } from '../practice/useSequencePractice';

const STRUM_KEY = 'Space';
const MUTE_KEY = 'Enter';
const POSITION_KEYS = ['ArrowLeft', 'ArrowRight'];
/** Intervalo entre uma corda e a próxima numa palhetada */
const STRUM_GAP_MS = 14;

/** O que muda entre a guitarra elétrica e o violão; o resto é igual. */
const VARIANTS: Record<GuitarVariant, { name: string; subtitle: string; storageKey: string }> = {
  eletrica: {
    name: 'Guitarra',
    subtitle: 'Elétrica · afinação padrão (Mi Lá Ré Sol Si Mi)',
    storageKey: 'guitarra:teclas',
  },
  violao: {
    name: 'Violão',
    subtitle: 'Cordas de nylon · afinação padrão (Mi Lá Ré Sol Si Mi)',
    storageKey: 'violao:teclas',
  },
};

/** Página da guitarra elétrica e do violão (mesmo braço e mesmas teclas). */
export default function GuitarPage({ variant = 'eletrica' }: { variant?: GuitarVariant }) {
  const config = VARIANTS[variant];
  const acoustic = variant === 'violao';
  const keyMapping = useKeyMapping(GUITAR_SLOTS, config.storageKey);
  const slots = keyMapping.holes;
  const pressed = usePressedKeys([...slots.map((s) => s.code), STRUM_KEY, MUTE_KEY]);
  const [position, setPosition] = useState(1);
  const [pointerSlot, setPointerSlot] = useState<number | null>(null);
  const [amp, setAmp] = useState<AmpMode>('limpo');
  const [volume, setVolume] = useState(0.6);
  const [ringing, setRinging] = useState<boolean[]>(Array(STRING_COUNT).fill(false));
  const [lastPlayed, setLastPlayed] = useState<number[]>([]);
  const synth = useRef<GuitarSynth | null>(null);
  if (!synth.current) synth.current = new GuitarSynth(acoustic ? 'nylon' : 'eletrica');
  const ringTimers = useRef<number[]>([]);

  const down = new Set<number>();
  for (const s of slots) if (pressed.has(s.code)) down.add(s.id);
  if (pointerSlot !== null) down.add(pointerSlot);

  const frets = frettedPositions((id) => down.has(id), position);
  const notes = frets.map((f, s) => GUITAR_TUNING[s] + f);

  const { state: practice, dispatch: practiceDispatch } = useSequencePractice();

  // Valores sempre atuais para os callbacks de teclado
  const latest = useRef({ notes, practiceDispatch });
  latest.current = { notes, practiceDispatch };

  const setRing = (s: number, on: boolean) =>
    setRinging((prev) => (prev[s] === on ? prev : prev.map((v, i) => (i === s ? on : v))));

  const pluck = (s: number, register: boolean, velocity = 0.9) => {
    const midi = latest.current.notes[s];
    synth.current!.pluck(s, midi, velocity);
    setRing(s, true);
    window.clearTimeout(ringTimers.current[s]);
    ringTimers.current[s] = window.setTimeout(() => setRing(s, false), 1400);
    if (register) {
      latest.current.practiceDispatch({ type: 'note', note: { midi, approximate: false } });
      setLastPlayed([midi]);
    }
  };

  const strum = () => {
    // Palhetada para baixo: da corda 6 à corda 1, uma depois da outra
    setLastPlayed([...latest.current.notes]);
    for (let s = 0; s < STRING_COUNT; s++) {
      window.setTimeout(() => pluck(s, false, 0.75), s * STRUM_GAP_MS);
    }
  };

  const muteAll = () => {
    synth.current!.dampAll();
    setRinging(Array(STRING_COUNT).fill(false));
  };

  // Novas teclas apertadas → tocar corda / palhetada / abafar
  const previous = useRef(new Set<string>());
  useEffect(() => {
    const prev = previous.current;
    for (const code of pressed) {
      if (prev.has(code)) continue;
      if (code === STRUM_KEY) strum();
      else if (code === MUTE_KEY) muteAll();
      else {
        const slot = slots.find((x) => x.code === code);
        if (slot && slot.id >= pluckId(0)) pluck(slot.id - pluckId(0), true);
      }
    }
    previous.current = new Set(pressed);
  }, [pressed]);

  // Mudou a casa de uma corda que está vibrando → o dedo abafa a corda
  const prevNotes = useRef(notes);
  useEffect(() => {
    notes.forEach((n, s) => {
      if (n !== prevNotes.current[s] && synth.current!.isRinging(s)) {
        synth.current!.damp(s, 0.05);
        setRing(s, false);
      }
    });
    prevNotes.current = notes;
  }, [notes.join(',')]);

  useEffect(() => {
    synth.current!.amp = amp;
  }, [amp]);
  useEffect(() => {
    synth.current!.volume = volume;
  }, [volume]);
  useEffect(
    () => () => {
      synth.current!.dampAll();
      ringTimers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  // Setas ← → mudam a posição da mão no braço
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!POSITION_KEYS.includes(e.code) || e.ctrlKey || e.altKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      e.preventDefault();
      setPosition((p) => Math.min(MAX_POSITION, Math.max(1, p + (e.code === 'ArrowRight' ? 1 : -1))));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const expected = practice.phase === 'playing' ? practice.steps[practice.index] : undefined;
  const hint = expected ? findPosition(expected.midi, position)[0] : undefined;

  const keysFor = (midi: number) => {
    const spot = findPosition(midi, position)[0];
    if (!spot) return 'fora desta posição (use ← →)';
    const pluckKey = slots[pluckId(spot.string)].keyLabel;
    if (spot.fret === 0) return `corda ${stringNumber(spot.string)} solta: ${pluckKey}`;
    const fretKey = slots[gridId(spot.string, spot.fret - position)].keyLabel;
    return `corda ${stringNumber(spot.string)}, casa ${spot.fret}: ${fretKey} + ${pluckKey}`;
  };

  const rowKeys = (r: number) =>
    [...Array(STRING_COUNT).keys()].map((s) => slots[gridId(s, r)].keyLabel).join(' ');

  const chord = detectChord(notes);
  const anyFret = frets.some((f) => f > 0);
  const lastPosition = position + FRET_ROWS - 1;

  return (
    <main className="app">
      <header>
        <a href="#/" className="back-link">← Instrumentos</a>
        <h1>{config.name}</h1>
        <p className="subtitle">{config.subtitle}</p>
      </header>

      <section className="stage guitar-stage">
        <GuitarView
          variant={variant}
          position={position}
          slots={slots}
          down={down}
          frets={frets}
          ringing={ringing}
          hint={hint}
          onSlotDown={setPointerSlot}
          onSlotUp={() => setPointerSlot(null)}
          onPluck={(s) => pluck(s, true)}
        />

        <div className="guitar-side">
          <div className="note-display note-on guitar-now">
            <div className="muted small">Formato da mão esquerda</div>
            <div className="note-name note-chord">{chord ?? (anyFret ? 'sem nome de acorde' : 'cordas soltas')}</div>
            <div className="muted small">
              {lastPlayed.length > 0 && `Última: ${lastPlayed.map(noteNamePt).join(' ')}`}
            </div>
          </div>

          <table className="tab-table">
            <thead>
              <tr>
                <th>Corda</th>
                <th>Casa</th>
                <th>Nota</th>
              </tr>
            </thead>
            <tbody>
              {[...GUITAR_TUNING.keys()].reverse().map((s) => (
                <tr key={s} className={ringing[s] ? 'tab-ring' : ''}>
                  <td>{stringNumber(s)}</td>
                  <td>{frets[s] === 0 ? 'solta' : frets[s]}</td>
                  <td>
                    {noteNamePt(notes[s])} <span className="muted">{noteNameScientific(notes[s])}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="octave-bar guitar-position">
            <button className="btn" onClick={() => setPosition((p) => Math.max(1, p - 1))} disabled={position <= 1}>
              ←
            </button>
            <span>
              Casas {position}–{lastPosition}
            </span>
            <button
              className="btn"
              onClick={() => setPosition((p) => Math.min(MAX_POSITION, p + 1))}
              disabled={position >= MAX_POSITION}
            >
              →
            </button>
          </div>

          <div className="btn-row guitar-actions">
            <button className="btn btn-primary" onClick={strum}>
              Palhetada (Espaço)
            </button>
            <button className="btn" onClick={muteAll}>
              Abafar (Enter)
            </button>
          </div>

          {!acoustic && (
            <div className="mode-switch" role="radiogroup" aria-label="Som do amplificador">
              <span>Amplificador</span>
              {(['limpo', 'distorcido'] as const).map((m) => (
                <label key={m} className={`mode-option ${amp === m ? 'mode-selected' : ''}`}>
                  <input type="radio" name="amp" value={m} checked={amp === m} onChange={() => setAmp(m)} />
                  {m === 'limpo' ? 'Limpo' : 'Distorcido'}
                </label>
              ))}
            </div>
          )}
          <label className="muted">
            Volume{' '}
            <input type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
          </label>
        </div>
      </section>

      <SequencePanel
        state={practice}
        dispatch={practiceDispatch}
        palette={GUITAR_SEQUENCE_RANGE.map((midi) => ({ midi, keys: keysFor(midi) }))}
        example={GUITAR_EXAMPLE}
        transpose={12}
      />

      <section className="controls">
        <ul className="help">
          <li>
            <b>Mão esquerda:</b> cada coluna do teclado é uma corda (da 6ª, mais grave, à 1ª) e cada fileira é uma
            casa — <b>{rowKeys(0)}</b> é a casa mais perto da cabeça, depois <b>{rowKeys(1)}</b>,{' '}
            <b>{rowKeys(2)}</b> e <b>{rowKeys(3)}</b>.
          </li>
          <li>
            <b>Mão direita:</b> <b>{[...Array(STRING_COUNT).keys()].map((s) => slots[pluckId(s)].keyLabel).join(' ')}</b>{' '}
            tocam as cordas 6 a 1; <b>Espaço</b> faz uma palhetada em todas; <b>Enter</b> abafa.
          </li>
          <li>
            <b>← →</b> — mover a mão pelo braço (casas 1 a {MAX_POSITION + FRET_ROWS - 1}).
          </li>
          <li>
            Trocar a casa de uma corda que está soando abafa essa corda, como {acoustic ? 'no violão' : 'na guitarra'}{' '}
            de verdade.
          </li>
          <li>Na sequência contam as cordas tocadas uma a uma; a palhetada não conta.</li>
        </ul>
      </section>

      <KeyMappingPanel
        holes={slots}
        order={GUITAR_SLOT_ORDER}
        onSetKey={keyMapping.setKey}
        onReset={keyMapping.reset}
        isDefault={keyMapping.isDefault}
        itemWord="a posição"
        fixedKeysText="Espaço (palhetada), Enter (abafar) e as setas ← → (posição) são fixos."
        extraReserved={[...POSITION_KEYS, MUTE_KEY]}
      />
    </main>
  );
}
