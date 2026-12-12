import { useHashRoute } from './hooks/useHashRoute';
import { INSTRUMENTS, type InstrumentId } from './instruments/catalog';
import { ACOUSTIC_GUITAR, ELECTRIC_GUITAR } from './instruments/guitar';
import { PIANO, SYNTH_KEYBOARD } from './instruments/piano';
import { RECORDER } from './instruments/recorder';
import { TRANSVERSE_FLUTE } from './instruments/transverseFlute';
import type { KeyInstrument, StringInstrument, WindInstrument } from './instruments/types';
import GuitarPage from './pages/GuitarPage';
import HomePage from './pages/HomePage';
import PianoPage from './pages/PianoPage';
import WindInstrumentPage from './pages/WindInstrumentPage';

/** Instrumentos de sopro já implementados, por rota. */
const WIND_INSTRUMENTS: Partial<Record<InstrumentId, WindInstrument>> = {
  'flauta-doce': RECORDER,
  'flauta-transversal': TRANSVERSE_FLUTE,
};

/** Instrumentos de corda já implementados, por rota. */
const STRING_INSTRUMENTS: Partial<Record<InstrumentId, StringInstrument>> = {
  'guitarra': ELECTRIC_GUITAR,
  'violao': ACOUSTIC_GUITAR,
};

/** Instrumentos de teclas já implementados, por rota. */
const KEY_INSTRUMENTS: Partial<Record<InstrumentId, KeyInstrument>> = {
  'piano': PIANO,
  'teclado': SYNTH_KEYBOARD,
};

export default function App() {
  const route = useHashRoute();
  const info = INSTRUMENTS.find((i) => i.id === route && i.available);
  const wind = info && WIND_INSTRUMENTS[info.id];
  const strings = info && STRING_INSTRUMENTS[info.id];
  const keys = info && KEY_INSTRUMENTS[info.id];

  // key: ao trocar de instrumento, a página começa do zero (sequência, teclas, som)
  if (wind) return <WindInstrumentPage key={wind.id} instrument={wind} />;
  if (strings) return <GuitarPage key={strings.id} instrument={strings} />;
  if (keys) return <PianoPage key={keys.id} instrument={keys} />;

  // Rota vazia, desconhecida ou instrumento ainda não disponível → menu
  return <HomePage />;
}
