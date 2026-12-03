import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { preloadRoute, type RoutePath } from './routes';

/**
 * Navigate after the target route's chunk is loaded; `pending` is the path being
 * loaded, so the button can show a spinner instead of looking frozen.
 */
export function useGo() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<RoutePath | null>(null);
  const go = useCallback(
    async (path: RoutePath, search = '') => {
      setPending(path);
      try {
        await preloadRoute(path);
      } finally {
        setPending(null);
      }
      navigate(path + search);
    },
    [navigate],
  );
  return { go, pending };
}
