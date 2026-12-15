import React, { useCallback, useEffect, useState } from 'react';
import { ChevronRight, Home, Info } from 'lucide-react';
import { CedulaCombobox } from './components/CedulaCombobox';
import { MisHeader } from './components/MisHeader';
import { PromocionesActivasSection } from './components/PromocionesActivasSection';
import {
  ErrorState,
  InitialEmptyState,
  PromocionesSkeleton,
} from './components/States/ModuleStates';
import { useEmbedMode } from './hooks/useEmbedMode';
import {
  fetchBffHealth,
  fetchCedulasEjemplo,
  fetchPromocionesByCedula,
} from './services/promocionesApi';
import {
  CedulaEjemplo,
  ConsultaPromocionesResponse,
  DataSourceType,
} from './types/promocion';
import { validateCedulaInput } from './utils/validators';

function formatGeneradoEl(isoString: string): string {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '';
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');
  return `${dd}-${mm}-${yyyy} (${hh}:${min})`;
}

export const App: React.FC = () => {
  const isEmbedMode = useEmbedMode();

  const [dataSource, setDataSource] = useState<DataSourceType>('MOCK');
  const [snowflakeReady, setSnowflakeReady] = useState<boolean>(true);
  const [ejemplos, setEjemplos] = useState<CedulaEjemplo[]>([]);

  const [activeCedula, setActiveCedula] = useState<string | null>(null);
  const [result, setResult] = useState<ConsultaPromocionesResponse | null>(
    null
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSearch = useCallback(async (cedula: string) => {
    setActiveCedula(cedula);
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetchPromocionesByCedula(cedula);
      setResult(response);
      setDataSource(response.dataSource);
    } catch (err) {
      setResult(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error inesperado al conectar con el servidor BFF.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Carga inicial de metadatos del BFF, cédulas de ejemplo y soporte ?cedula=... desde Mi Cliente Más
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      const [health, ejemplosResp] = await Promise.all([
        fetchBffHealth(),
        fetchCedulasEjemplo().catch(() => ({
          dataSource: 'MOCK' as const,
          ejemplos: [],
        })),
      ]);

      if (!mounted) return;

      if (health) {
        setDataSource(health.dataSource);
        setSnowflakeReady(health.snowflakeReady);
      } else {
        setDataSource(ejemplosResp.dataSource);
      }
      setEjemplos(ejemplosResp.ejemplos || []);

      // Si llega ?cedula=XXXXXXXXXX desde el botón en "Mi Cliente Más", consultar automáticamente
      const params = new URLSearchParams(window.location.search);
      const urlCedula = (params.get('cedula') || '').trim();
      if (urlCedula && validateCedulaInput(urlCedula).isValid) {
        handleSearch(urlCedula);
      }
    }

    bootstrap();

    return () => {
      mounted = false;
    };
  }, [handleSearch]);

  const handleClear = useCallback(() => {
    setActiveCedula(null);
    setResult(null);
    setErrorMsg(null);
    setIsLoading(false);
  }, []);

  return (
    <div className="min-h-screen bg-mis-bg flex flex-col">
      {/* Cabecera blanca minimalista MIS (se oculta automáticamente con ?embed=true) */}
      {!isEmbedMode && (
        <MisHeader dataSource={dataSource} snowflakeReady={snowflakeReady} />
      )}

      {/* Contenedor Principal alineado a TIA Business Intelligence */}
      <main
        className={`flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 ${
          isEmbedMode ? 'py-3' : 'py-5'
        }`}
      >
        {/* Encabezado de página estilo MIS: Título izquierda + Breadcrumb derecha */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-mis-text uppercase tracking-tight">
              MI CLIENTE MÁS
            </h1>
          </div>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center text-xs text-mis-muted"
          >
            <ol className="flex items-center flex-wrap gap-1">
              <li className="inline-flex items-center gap-1 font-medium text-mis-text">
                <Home className="w-3.5 h-3.5 text-mis-text" />
                <span>Inicio</span>
              </li>
              <li>
                <ChevronRight className="w-3.5 h-3.5 text-mis-muted" />
              </li>
              <li className="font-medium text-mis-text">Marketing</li>
              <li>
                <ChevronRight className="w-3.5 h-3.5 text-mis-muted" />
              </li>
              <li className="text-mis-muted">Mi Cliente Más</li>
              <li>
                <ChevronRight className="w-3.5 h-3.5 text-mis-muted" />
              </li>
              <li className="text-mis-muted">Promociones</li>
            </ol>
          </nav>
        </div>

        {/* Subtítulo y marca de tiempo estilo MIS al mostrar resultados */}
        {result && !isLoading && !errorMsg && (
          <div className="mb-4 space-y-0.5">
            <p className="text-sm font-semibold text-mis-text">
              Información acerca de la consulta
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs text-mis-muted">
              <Info className="w-3.5 h-3.5 text-mis-text shrink-0" />
              <span>Generado el: {formatGeneradoEl(result.consultadoEn)}</span>
            </p>
          </div>
        )}

        {/* Contenido principal */}
        <div className="space-y-4">
          <CedulaCombobox
            ejemplos={ejemplos}
            isLoading={isLoading}
            activeCedula={activeCedula}
            onSearch={handleSearch}
            onClear={handleClear}
          />

          {isLoading ? (
            <PromocionesSkeleton />
          ) : errorMsg ? (
            <ErrorState
              message={errorMsg}
              onRetry={
                activeCedula ? () => handleSearch(activeCedula) : undefined
              }
            />
          ) : result ? (
            <PromocionesActivasSection data={result} />
          ) : (
            <InitialEmptyState />
          )}
        </div>
      </main>

      {/* Pie discreto corporativo (solo en modo standalone) */}
      {!isEmbedMode && (
        <footer className="border-t border-mis-border bg-mis-headerBg py-2.5 px-4 text-center text-[11px] text-mis-muted">
          TIA S.A. — TIA Business Intelligence (MIS) · Mi Cliente Más · Promociones Personalizadas
        </footer>
      )}
    </div>
  );
};

export default App;
