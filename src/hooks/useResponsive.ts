import { useState, useEffect } from 'react';

/**
 * Hook para detectar se estamos em mobile (< 768px) ou desktop.
 */
export function useResponsive() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return { isMobile, isDesktop: !isMobile };
}
