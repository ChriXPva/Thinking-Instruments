import { useEffect, useState } from 'react';

/** Rota atual a partir do endereço: "#/flauta-doce" → "flauta-doce", vazio → "". */
function cleanRoute(): string {
  return window.location.hash.replace(/^#\/?/, '');
}

export function useHashRoute(): string {
  const [route, setRoute] = useState(cleanRoute);

  useEffect(() => {
    const onChange = () => {
      setRoute(cleanRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
