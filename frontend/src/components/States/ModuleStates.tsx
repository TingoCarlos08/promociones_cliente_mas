import React from 'react';
import { AlertTriangle, Inbox, RefreshCw, SearchCheck } from 'lucide-react';

export const InitialEmptyState: React.FC = () => {
  return (
    <div className="bg-white rounded-md border border-mis-border px-6 py-10 text-center">
      <div className="mx-auto w-11 h-11 rounded-md bg-blue-50 text-mis-blue flex items-center justify-center mb-3 border border-blue-100">
        <SearchCheck className="w-5 h-5" />
      </div>
      <h2 className="text-sm sm:text-base font-bold text-mis-text uppercase tracking-wide">
        Consulta de Promociones — Mi Cliente Más
      </h2>
      <p className="mt-1.5 text-xs sm:text-sm text-mis-muted max-w-md mx-auto leading-relaxed">
        Ingrese los 10 dígitos de la cédula del cliente o seleccione un cliente
        de prueba y presione <strong>Consultar</strong> para visualizar sus
        promociones vigentes e historial.
      </p>
    </div>
  );
};

export const PromocionesSkeleton: React.FC = () => {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando promociones del cliente"
      className="space-y-4 animate-pulse"
    >
      <div className="bg-white rounded-md border border-mis-border overflow-hidden">
        <div className="h-8 bg-mis-headerBg border-b border-mis-border" />
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 bg-slate-200 rounded" />
          ))}
        </div>
      </div>

      <div className="bg-white rounded-md border border-mis-border overflow-hidden">
        <div className="px-4 py-3 bg-mis-headerBg border-b border-mis-border flex items-center justify-between">
          <div className="h-4 w-44 bg-slate-200 rounded" />
          <div className="h-7 w-56 bg-slate-200 rounded" />
        </div>

        <div className="divide-y divide-mis-border">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="p-4 flex flex-col lg:flex-row lg:items-center gap-4"
            >
              <div className="h-6 w-44 bg-slate-200 rounded" />
              <div className="w-20 h-20 bg-slate-200 rounded shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-full bg-slate-200 rounded" />
                <div className="h-3.5 w-3/4 bg-slate-200 rounded" />
              </div>
              <div className="flex gap-4">
                <div className="h-4 w-24 bg-slate-200 rounded" />
                <div className="h-4 w-36 bg-slate-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface NoActivePromosStateProps {
  cedula: string;
  filtroActual?: 'VIGENTE' | 'EXPIRADA' | 'TODAS';
  totalExpiradas?: number;
  onVerExpiradas?: () => void;
}

export const NoActivePromosState: React.FC<NoActivePromosStateProps> = ({
  cedula,
  filtroActual = 'VIGENTE',
  totalExpiradas = 0,
  onVerExpiradas,
}) => {
  const title =
    filtroActual === 'EXPIRADA'
      ? 'El cliente no tiene promociones expiradas'
      : filtroActual === 'TODAS'
      ? 'El cliente no registra promociones'
      : 'El cliente no tiene promociones vigentes';

  const subtitle =
    filtroActual === 'EXPIRADA'
      ? 'No se encontró historial de campañas expiradas para la cédula'
      : filtroActual === 'TODAS'
      ? 'No se registran campañas personalizadas (vigentes ni expiradas) para la cédula'
      : 'No se registran campañas personalizadas vigentes para la cédula';

  return (
    <div className="px-6 py-10 text-center">
      <div className="mx-auto w-11 h-11 rounded-md bg-mis-headerBg text-mis-muted flex items-center justify-center mb-3 border border-mis-border">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-mis-text">
        {title}
      </h3>
      <p className="mt-1 text-xs sm:text-sm text-mis-muted max-w-md mx-auto">
        {subtitle}{' '}
        <span className="font-mono font-semibold text-mis-text">{cedula}</span>.
      </p>
      {filtroActual === 'VIGENTE' && totalExpiradas > 0 && onVerExpiradas && (
        <button
          type="button"
          onClick={onVerExpiradas}
          className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded bg-mis-blue hover:bg-mis-blueHover text-white text-xs font-semibold transition-colors"
        >
          <span>Ver historial de expiradas ({totalExpiradas})</span>
        </button>
      )}
    </div>
  );
};

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry }) => {
  return (
    <div
      role="alert"
      className="bg-white rounded-md border border-red-300 px-6 py-8 text-center"
    >
      <div className="mx-auto w-10 h-10 rounded-md bg-tia-soft text-tia-red flex items-center justify-center mb-3 border border-tia-border">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-mis-text">
        No se pudo completar la consulta
      </h3>
      <p className="mt-1 text-xs sm:text-sm text-mis-muted max-w-md mx-auto">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded bg-mis-blue hover:bg-mis-blueHover text-white text-xs sm:text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reintentar consulta</span>
        </button>
      )}
    </div>
  );
};
