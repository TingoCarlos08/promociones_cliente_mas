import { useMemo } from 'react';

/**
 * Detecta si el módulo se está ejecutando incrustado dentro de otro portal host (ej. MIS)
 * mediante el query param `?embed=true` (también soporta `?embed=1`).
 */
export function useEmbedMode(): boolean {
  return useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('embed') || '').trim().toLowerCase();
    return raw === 'true' || raw === '1';
  }, []);
}
