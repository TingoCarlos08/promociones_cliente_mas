import {
  CedulaEjemplo,
  ConsultaPromocionesResponse,
  DataSourceType,
  FiltroEstadoVigencia,
  HealthInfoResponse,
} from '../types/promocion';

function resolveApiBaseUrl(): string {
  const apiBase = import.meta.env.VITE_API_BASE_URL?.trim();
  if (apiBase) {
    return apiBase.replace(/\/+$/, '');
  }

  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  if (apiUrl) {
    const normalized = apiUrl.replace(/\/+$/, '');
    return normalized.endsWith('/api') ? normalized : `${normalized}/api`;
  }

  if (import.meta.env.DEV) {
    const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
    return `${baseUrl}/api`;
  }

  return 'http://localhost:3001/api';
}

const API_BASE = resolveApiBaseUrl();

export async function fetchPromocionesByCedula(
  cedula: string,
  estado: FiltroEstadoVigencia = 'TODAS'
): Promise<ConsultaPromocionesResponse> {
  const params = new URLSearchParams({
    cedula: cedula.trim(),
    estado,
  });
  const url = `${API_BASE}/promociones?${params.toString()}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      body?.error || `Error al consultar promociones (HTTP ${response.status}).`
    );
  }

  return body as ConsultaPromocionesResponse;
}

export async function fetchCedulasEjemplo(): Promise<{
  dataSource: DataSourceType;
  ejemplos: CedulaEjemplo[];
}> {
  const response = await fetch(`${API_BASE}/promociones/ejemplos`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    return { dataSource: 'MOCK', ejemplos: [] };
  }

  return response.json();
}

export async function fetchBffHealth(): Promise<HealthInfoResponse | null> {
  try {
    const response = await fetch(`${API_BASE}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;
    return (await response.json()) as HealthInfoResponse;
  } catch {
    return null;
  }
}
