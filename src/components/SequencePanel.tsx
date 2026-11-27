import { useEffect, useState, type ReactNode } from 'react';
import type { NoteResult } from '../instruments/types';
import { noteNamePt, noteNameScientific } from '../music/notes';
import type { PracticeDispatch, PracticeState } from '../practice/useSequencePractice';
import { Staff, type StaffNote } from './Staff';

/** Nota que pode entrar na sequência, com as teclas que a tocam. */
export interface PaletteNote {
  midi: number;
  keys: string;
}

interface Props {
  state: PracticeState;
  dispatch: PracticeDispatch;
  /** Notas disponíveis no editor */
  palette: PaletteNote[];
  /** Sequência pronta do botão "Exemplo" */
  example: number[];
  /** Semitons entre escrita e som (ver Staff) */
  transpose: number;
}

const COUNTDOWN_SECONDS = 3;

function describePlayed(n: NoteResult): string {
  return n.approximate
    ? `um dedilhado que não existe (soou parecido com ${noteNamePt(n.midi)})`
    : `${noteNamePt(n.midi)} (${noteNameScientific(n.midi)})`;
}

export function SequencePanel({ state, dispatch, palette, example, transpose }: Props) {
  const keysFor = (midi: number): string => palette.find((p) => p.midi === midi)?.keys ?? '?';
  const { phase, sequence, steps, index, errors, feedback } = state;
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);

  // Contagem regressiva de 3 segundos antes de começar a gravar
  useEffect(() => {
    if (phase !== 'countdown') return;
    setCountdown(COUNTDOWN_SECONDS);
    let left = COUNTDOWN_SECONDS;
    const timer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(timer);
        dispatch({ type: 'startRecording' });
      } else setCountdown(left);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, dispatch]);

  // Esc para a gravação, cancela a contagem ou fecha o aviso de apagar a partitura
  useEffect(() => {
    if (phase !== 'countdown' && phase !== 'recording' && phase !== 'confirmRecord') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      dispatch({ type: phase === 'confirmRecord' ? 'cancelRecord' : 'stopRecording' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, dispatch]);

  const practiceNotes: StaffNote[] = steps.map((s) => ({
    midi: s.midi,
    status: s.status,
    caption:
      s.status === 'wrong' && s.played
        ? s.played.approximate
          ? 'dedilhado ✕'
          : `tocou ${noteNamePt(s.played.midi)}`
        : undefined,
  }));

  return (
    <section className="sequence">
      <div className="sequence-head">
        <h2>Sequência</h2>
        {phase === 'idle' && (
          <div className="btn-row">
            <button className="btn btn-primary" onClick={() => dispatch({ type: 'openEditor' })}>
              {sequence.length ? 'Editar sequência' : 'Criar sequência'}
            </button>
            <button className="btn btn-record" onClick={() => dispatch({ type: 'requestRecord' })}>
              ● Gravar
            </button>
            {sequence.length > 0 && (
              <button className="btn" onClick={() => dispatch({ type: 'requestStart' })}>
                Praticar
              </button>
            )}
          </div>
        )}
        {(phase === 'playing' || phase === 'interrupted') && (
          <button className="btn" onClick={() => dispatch({ type: 'close' })}>
            Parar
          </button>
        )}
      </div>

      {phase === 'idle' && sequence.length === 0 && (
        <p className="muted">
          Monte uma partitura com as notas que você quer tocar, na ordem, e o programa acompanha se você está seguindo.
        </p>
      )}

      {phase === 'editing' && (
        <div className="editor">
          <p className="muted">
            Três jeitos de montar: clique nos botões de nota abaixo, clique direto na pauta (a altura do clique define a
            nota e a posição define onde ela entra — antes, entre ou depois das outras; segure <b>Shift</b> para
            sustenido) ou use <b>● Gravar</b> e toque o instrumento (a gravação substitui a partitura atual). Clique
            numa nota da
            partitura para removê-la.
          </p>
          <div className="palette">
            {palette.map((f) => (
              <button
                key={f.midi}
                className="palette-note"
                title={`Teclas: ${keysFor(f.midi)}`}
                onClick={() => dispatch({ type: 'add', midi: f.midi })}
              >
                {noteNamePt(f.midi)}
                <small>{noteNameScientific(f.midi)}</small>
              </button>
            ))}
          </div>
          <Staff
            transpose={transpose}
            notes={sequence.map((midi) => ({ midi, status: 'pending' }))}
            onNoteClick={(i) => dispatch({ type: 'removeAt', index: i })}
            onPick={(midi, index) => dispatch({ type: 'insert', midi, index })}
            canPick={(midi) => palette.some((p) => p.midi === midi)}
            emptyText="Clique na pauta ou nos botões acima para adicionar notas"
          />
          <div className="btn-row">
            <button className="btn" onClick={() => dispatch({ type: 'undo' })} disabled={!sequence.length}>
              Desfazer última
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'clear' })} disabled={!sequence.length}>
              Limpar
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'setSequence', midis: example })}>
              Exemplo: {example.map(noteNamePt).join(' ')}
            </button>
            <button className="btn btn-record" onClick={() => dispatch({ type: 'requestRecord' })}>
              ● Gravar
            </button>
            <span className="spacer" />
            <button className="btn" onClick={() => dispatch({ type: 'close' })}>
              Fechar
            </button>
            <button
              className="btn btn-primary"
              onClick={() => dispatch({ type: 'requestStart' })}
              disabled={!sequence.length}
            >
              Começar
            </button>
          </div>
        </div>
      )}

      {(phase === 'countdown' || phase === 'recording') && (
        <div className="practice">
          <div className={`rec-bar ${phase === 'recording' ? 'rec-on' : ''}`}>
            <span className="rec-dot" />
            {phase === 'recording' ? (
              <span>
                <b>Gravando</b> — toque o instrumento. {sequence.length} nota{sequence.length === 1 ? '' : 's'} na
                sequência. Aperte <b>Esc</b> para parar.
              </span>
            ) : (
              <span>A gravação começa em {countdown}…</span>
            )}
            <span className="spacer" />
            <button className="btn" onClick={() => dispatch({ type: 'stopRecording' })}>
              Parar (Esc)
            </button>
          </div>
          <Staff
            transpose={transpose}
            notes={sequence.map((midi) => ({ midi, status: 'pending' }))}
            emptyText="As notas aparecem aqui conforme você toca"
          />
        </div>
      )}

      {phase === 'confirmRecord' && (
        <Modal title="Apagar a partitura atual?">
          <p>
            A partitura tem <b>{sequence.length}</b> nota{sequence.length === 1 ? '' : 's'}. Ao gravar, ela será{' '}
            <b>apagada</b> e substituída pelo que você tocar.
          </p>
          <Staff transpose={transpose} notes={sequence.map((midi) => ({ midi, status: 'pending' }))} />
          <div className="btn-row">
            <button className="btn btn-danger" onClick={() => dispatch({ type: 'confirmRecord' })}>
              Apagar e gravar
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'cancelRecord' })}>
              Cancelar (Esc)
            </button>
          </div>
        </Modal>
      )}

      {phase === 'countdown' && (
        <div className="countdown-backdrop" aria-live="assertive">
          <div className="countdown-box">
            <div className="countdown-label">Prepare-se para tocar</div>
            <div key={countdown} className="countdown-number">
              {countdown}
            </div>
            <div className="countdown-label">Esc cancela</div>
          </div>
        </div>
      )}

      {(phase === 'playing' || phase === 'interrupted') && (
        <div className="practice">
          <Staff transpose={transpose} notes={practiceNotes} currentIndex={index} />
          <div className="practice-info">
            <span>
              Nota {Math.min(index + 1, steps.length)} de {steps.length}
            </span>
            {steps[index] && (
              <span>
                Agora: <b>{noteNamePt(steps[index].midi)}</b> — teclas <code>{keysFor(steps[index].midi)}</code>
              </span>
            )}
            <span>
              {feedback === 'anotar' ? 'Modo: anotar erros' : 'Modo: interromper'} · erros: {errors.length}
            </span>
          </div>
          <p className="muted small">Para repetir a mesma nota, solte as teclas e toque de novo.</p>
        </div>
      )}

      {phase === 'finished' && (
        <div className="practice">
          <Staff transpose={transpose} notes={practiceNotes} />
          <div className={`result ${errors.length ? 'result-bad' : 'result-ok'}`}>
            {errors.length === 0 ? (
              <b>Perfeito! Você tocou as {steps.length} notas sem errar.</b>
            ) : (
              <>
                <b>
                  Sequência concluída: {steps.length - new Set(errors.map((e) => e.index)).size} de {steps.length} notas
                  certas de primeira.
                </b>
                <ul>
                  {errors.map((e, i) => (
                    <li key={i}>
                      {e.index + 1}ª nota: era <b>{noteNamePt(e.expected)}</b>, você tocou {describePlayed(e.played)}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className="btn-row">
            <button className="btn btn-primary" onClick={() => dispatch({ type: 'restart' })}>
              Tocar de novo
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'openEditor' })}>
              Editar sequência
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'close' })}>
              Fechar
            </button>
          </div>
        </div>
      )}

      {phase === 'choosing' && (
        <Modal title="Como você quer praticar?">
          <p>Quando você tocar uma nota fora da sequência, o que o programa deve fazer?</p>
          <div className="choice-list">
            <button className="choice" autoFocus onClick={() => dispatch({ type: 'start', feedback: 'anotar' })}>
              <b>Só anotar meus erros</b>
              <span>A nota errada fica vermelha, você segue tocando e no final vê a lista de erros.</span>
            </button>
            <button className="choice" onClick={() => dispatch({ type: 'start', feedback: 'interromper' })}>
              <b>Me interromper</b>
              <span>Ao errar, o programa para e pergunta se você quer recomeçar.</span>
            </button>
          </div>
          <div className="btn-row">
            <button className="btn" onClick={() => dispatch({ type: 'openEditor' })}>
              Voltar
            </button>
          </div>
        </Modal>
      )}

      {phase === 'interrupted' && steps[index]?.played && (
        <Modal title="Você saiu da sequência">
          <p>
            A {index + 1}ª nota era <b>{noteNamePt(steps[index].midi)}</b>, mas você tocou{' '}
            {describePlayed(steps[index].played!)}.
          </p>
          <p>Quer parar e recomeçar?</p>
          <div className="btn-row">
            <button className="btn btn-primary" onClick={() => dispatch({ type: 'restart' })}>
              Recomeçar do início
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'continue' })}>
              Não, tentar esta nota de novo
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'close' })}>
              Parar
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}

function Modal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}
