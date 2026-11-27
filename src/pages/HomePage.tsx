import { InstrumentIcon } from '../components/InstrumentIcon';
import { INSTRUMENTS } from '../instruments/catalog';

/** Menu inicial: escolha do instrumento a simular. */
export default function HomePage() {
  return (
    <main className="app home">
      <header className="home-header">
        <h1>Instrumentos no Teclado</h1>
        <p className="subtitle">Escolha um instrumento e toque usando o teclado do computador.</p>
      </header>

      <div className="home-grid">
        {INSTRUMENTS.map((inst) =>
          inst.available ? (
            <a key={inst.id} href={`#/${inst.id}`} className="home-card">
              <InstrumentIcon id={inst.id} />
              <div className="home-card-body">
                <h2>{inst.name}</h2>
                <p>{inst.description}</p>
              </div>
              <span className="home-cta">Tocar →</span>
            </a>
          ) : (
            <div key={inst.id} className="home-card home-card-soon" aria-disabled="true">
              <InstrumentIcon id={inst.id} />
              <div className="home-card-body">
                <h2>{inst.name}</h2>
                <p>{inst.description}</p>
              </div>
              <span className="home-soon">Em breve</span>
            </div>
          ),
        )}
      </div>
    </main>
  );
}
