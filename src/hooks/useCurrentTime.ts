import { useState, useEffect } from 'react';

/**
 * Hook que retorna a hora atual, atualizada a cada segundo.
 */
export function useCurrentTime() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return now;
}
