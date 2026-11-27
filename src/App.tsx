import { useHashRoute } from './hooks/useHashRoute';
import { INSTRUMENTS, type InstrumentId } from './instruments/catalog';
import { RECORDER } from './instruments/recorder';
import { TRANSVERSE_FLUTE } from './instruments/transverseFlute';
import type { WindInstrument } from './instruments/types';
import GuitarPage from './pages/GuitarPage';
import HomePage from './pages/HomePage';
import PianoPage from './pages/PianoPage';
import WindInstrumentPage from './pages/WindInstrumentPage';

/** Instrumentos já implementados, por rota. */
const WIND_INSTRUMENTS: Partial<Record<InstrumentId, WindInstrument>> = {
  'flauta-doce': RECORDER,
  'flauta-transversal': TRANSVERSE_FLUTE,
};

export default function App() {
  const route = useHashRoute();
  const info = INSTRUMENTS.find((i) => i.id === route && i.available);
  const wind = info && WIND_INSTRUMENTS[info.id];

  // key: ao trocar de instrumento, a página começa do zero (sequência, teclas, som)
  if (wind) return <WindInstrumentPage key={wind.id} instrument={wind} />;
  if (info?.id === 'piano') return <PianoPage key="piano" variant="piano" />;
  if (info?.id === 'teclado') return <PianoPage key="teclado" variant="teclado" />;
  if (info?.id === 'guitarra') return <GuitarPage key="guitarra" variant="eletrica" />;
  if (info?.id === 'violao') return <GuitarPage key="violao" variant="violao" />;

  // Rota vazia, desconhecida ou instrumento ainda não disponível → menu
  return <HomePage />;
}
