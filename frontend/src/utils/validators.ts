const SOLO_DIGITOS_REGEX = /^\d{10}$/;

export interface CedulaValidationResult {
  isValid: boolean;
  errorMessage: string | null;
}

/**
 * Valida formato numérico de 10 dígitos de cédula ecuatoriana (incluyendo código de provincia válido 01-24 o 30).
 */
export function validateCedulaInput(value: string): CedulaValidationResult {
  const trimmed = value.trim();

  if (!trimmed) {
    return {
      isValid: false,
      errorMessage: 'Ingrese un número de cédula para realizar la consulta.',
    };
  }

  if (!/^\d+$/.test(trimmed)) {
    return {
      isValid: false,
      errorMessage: 'La cédula solo debe contener dígitos numéricos.',
    };
  }

  if (!SOLO_DIGITOS_REGEX.test(trimmed)) {
    return {
      isValid: false,
      errorMessage: `La cédula ecuatoriana debe tener exactamente 10 dígitos (actual: ${trimmed.length}).`,
    };
  }

  const provincia = Number(trimmed.slice(0, 2));
  const provinciaValida = (provincia >= 1 && provincia <= 24) || provincia === 30;
  if (!provinciaValida) {
    return {
      isValid: false,
      errorMessage: 'Los dos primeros dígitos no corresponden a un código de provincia válido en Ecuador (01–24 o 30).',
    };
  }

  return {
    isValid: true,
    errorMessage: null,
  };
}

export function sanitizeNumericInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 10);
}
