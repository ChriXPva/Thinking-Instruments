import { useEffect, useState } from 'react';
import { RESERVED_CODES, keyLabelFromEvent } from '../hooks/useKeyMapping';
import type { Hole } from '../instruments/types';

interface Props {
  holes: Hole[];
  /** Ordem em que os itens aparecem (a mesma do desenho) */
  order: number[];
  /** Teclas padrão, mostradas no botão de restaurar */
  defaultLabels?: string;
  onSetKey: (holeId: number, code: string, label: string) => void;
  onReset: () => void;
  isDefault: boolean;
  /** Como chamar cada item no texto (ex.: "o orifício", "a nota") */
  itemWord?: string;
  /** Explica quais teclas são fixas */
  fixedKeysText?: string;
  /** Teclas proibidas além das reservadas por padrão */
  extraReserved?: string[];
}

/** Painel para escolher qual tecla do teclado aciona cada orifício / nota. */
export function KeyMappingPanel({
  holes,
  order,
  defaultLabels,
  onSetKey,
  onReset,
  isDefault,
  itemWord = 'o orifício',
  fixedKeysText = 'Espaço (soprar) e Shift são fixos.',
  extraReserved = [],
}: Props) {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  // Enquanto espera uma tecla, captura o próximo keydown antes do instrumento
  useEffect(() => {
    if (listening === null) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') {
        setListening(null);
        setMessage('');
        return;
      }
      if (RESERVED_CODES.has(e.code) || extraReserved.includes(e.code) || !e.code) {
        setMessage(`A tecla "${keyLabelFromEvent(e)}" é reservada. Escolha outra (Esc cancela).`);
        return;
      }
      const other = holes.find((h) => h.code === e.code && h.id !== listening);
      const hole = holes.find((h) => h.id === listening)!;
      onSetKey(listening, e.code, keyLabelFromEvent(e));
      setMessage(
        other
          ? `"${keyLabelFromEvent(e)}" já era usada por ${holeName(other)}, que ficou com "${hole.keyLabel}".`
          : '',
      );
      setListening(null);
    };
    // capture: true → roda antes do listener do instrumento e o impede de tocar
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [listening, holes, onSetKey, extraReserved]);

  const ordered = order.map((id) => holes.find((h) => h.id === id)!).filter(Boolean);

  return (
    <section className="keymap">
      <div className="sequence-head">
        <h2>Teclas</h2>
        <button
          className="btn"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            setListening(null);
            setMessage('');
          }}
        >
          {open ? 'Fechar' : 'Configurar teclas'}
        </button>
      </div>

      {open && (
        <>
          <p className="muted">
            Clique em {itemWord} e depois aperte a tecla que você quer usar. Se a tecla já estiver em uso, as duas
            trocam. {fixedKeysText}
          </p>
          <div className="keymap-grid">
            {ordered.map((h) => (
              <button
                key={h.id}
                className={`keymap-item ${listening === h.id ? 'keymap-listening' : ''}`}
                onClick={() => {
                  setListening(listening === h.id ? null : h.id);
                  setMessage('');
                }}
              >
                <span className="keymap-hole">{holeName(h)}</span>
                <span className="keymap-key">{listening === h.id ? '…' : h.keyLabel}</span>
              </button>
            ))}
          </div>
          <p className="keymap-msg" aria-live="polite">
            {listening !== null
              ? message ||
                `Aperte a nova tecla para ${itemWord} ${holeName(holes.find((h) => h.id === listening)!)} (Esc cancela)`
              : message}
          </p>
          <div className="btn-row">
            <button className="btn" onClick={onReset} disabled={isDefault}>
              {defaultLabels ? `Restaurar padrão (${defaultLabels})` : 'Restaurar padrão'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function holeName(h: Hole) {
  return h.back ? 'polegar' : h.name;
}
