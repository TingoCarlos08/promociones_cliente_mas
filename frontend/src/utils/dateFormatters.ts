export interface ExpirationAlertInfo {
  isExpiringSoon: boolean;
  daysRemaining: number | null;
  label: string | null;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Parsea de forma segura cadenas YYYY-MM-DD en hora local (evitando desfases UTC-5 en Ecuador).
 */
function parseLocalDateOnly(raw: string): Date | null {
  if (!raw) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const dt = new Date(year, month, day);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  const fallback = new Date(raw);
  if (Number.isNaN(fallback.getTime())) return null;
  return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
}

/**
 * Formatea una fecha a `DD/MM/YYYY`.
 */
export function formatDateDDMMYYYY(raw: string): string {
  const dt = parseLocalDateOnly(raw);
  if (!dt) return raw || '—';
  return `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()}`;
}

/**
 * Formatea un timestamp ISO a `DD/MM/YYYY HH:mm`.
 */
export function formatDateTimeDDMMYYYYHHmm(raw: string): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) {
    return formatDateDDMMYYYY(raw);
  }
  const day = pad2(dt.getDate());
  const month = pad2(dt.getMonth() + 1);
  const year = dt.getFullYear();
  const hours = pad2(dt.getHours());
  const minutes = pad2(dt.getMinutes());
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Evalúa si la fecha de fin vence en menos de 3 días (0, 1 o 2 días restantes).
 */
export function evaluateExpirationAlert(fechaFin: string): ExpirationAlertInfo {
  const endDate = parseLocalDateOnly(fechaFin);
  if (!endDate) {
    return { isExpiringSoon: false, daysRemaining: null, label: null };
  }

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = endDate.getTime() - todayMidnight.getTime();
  const daysRemaining = Math.round(diffMs / 86_400_000);

  if (daysRemaining >= 0 && daysRemaining < 3) {
    let label = `Vence en ${daysRemaining} días`;
    if (daysRemaining === 0) label = 'Vence hoy';
    if (daysRemaining === 1) label = 'Vence mañana';

    return {
      isExpiringSoon: true,
      daysRemaining,
      label,
    };
  }

  return {
    isExpiringSoon: false,
    daysRemaining,
    label: null,
  };
}
