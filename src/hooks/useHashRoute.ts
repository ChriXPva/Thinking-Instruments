import { useEffect, useState } from 'react';

/** Rota atual a partir do endereço: "#/flauta-doce" → "flauta-doce", vazio → "". */
function readRoute(): string {
  return window.location.hash.replace(/^#\/?/, '');
}

/**
 * Roteamento simples pelo "#" do endereço: o botão voltar do navegador funciona
 * e dá para salvar o link de um instrumento, sem precisar de biblioteca.
 */
export function useHashRoute(): string {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
