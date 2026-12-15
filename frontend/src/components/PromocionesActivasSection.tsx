import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  IdCard,
  Receipt,
  Send,
  Tag,
} from 'lucide-react';
import {
  ConsultaPromocionesResponse,
  FiltroEstadoVigencia,
  PromocionCliente,
} from '../types/promocion';
import {
  evaluateExpirationAlert,
  formatDateDDMMYYYY,
  formatDateTimeDDMMYYYYHHmm,
} from '../utils/dateFormatters';
import { ImagePreviewModal } from './ImagePreviewModal';
import { PromoThumbnail } from './PromoThumbnail';
import { NoActivePromosState } from './States/ModuleStates';

interface PromocionesActivasSectionProps {
  data: ConsultaPromocionesResponse;
}

function getRedencionBadgeStyle(estadoRedencion: string): {
  classes: string;
  tone: 'positive' | 'warning' | 'neutral';
  hasRedemptionOrUsage: boolean;
} {
  const upper = (estadoRedencion || '').toUpperCase();
  if (upper.includes('DEVOLUCI') || upper.includes('VERIFICAR')) {
    return {
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      tone: 'warning',
      hasRedemptionOrUsage: true,
    };
  }
  if (upper.includes('CON REDENCI') || upper.includes('CUMPLE MÍNIMO')) {
    return {
      classes: 'bg-mis-activeBg text-emerald-800 border-emerald-200',
      tone: 'positive',
      hasRedemptionOrUsage: true,
    };
  }
  return {
    classes: 'bg-mis-headerBg text-mis-muted border-mis-border',
    tone: 'neutral',
    hasRedemptionOrUsage: false,
  };
}

interface MisInputGroupProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  valueClassName?: string;
}

/**
 * Campo estilo input-group de MIS ("Mi Cliente Más"):
 * Etiqueta en gris #E9ECEF | Valor en blanco | Ícono discreto a la derecha
 */
const MisInputGroup: React.FC<MisInputGroupProps> = ({
  label,
  value,
  icon,
  valueClassName = 'text-mis-text',
}) => (
  <div className="flex items-stretch rounded border border-mis-inputBorder overflow-hidden text-xs bg-white">
    <span className="px-2.5 py-1.5 bg-mis-addonBg text-mis-text font-semibold uppercase tracking-wide border-r border-mis-inputBorder flex items-center shrink-0 min-w-[104px]">
      {label}
    </span>
    <span
      className={`flex-1 px-2.5 py-1.5 font-mono font-semibold flex items-center truncate ${valueClassName}`}
    >
      {value}
    </span>
    <span className="px-2.5 py-1.5 bg-mis-addonBg border-l border-mis-inputBorder flex items-center justify-center text-mis-muted shrink-0">
      {icon}
    </span>
  </div>
);

export const PromocionesActivasSection: React.FC<
  PromocionesActivasSectionProps
> = ({ data }) => {
  const [previewPromo, setPreviewPromo] = useState<PromocionCliente | null>(
    null
  );
  // Lo principal es mostrar siempre lo VIGENTE al consultar un cliente
  const [filtroEstado, setFiltroEstado] =
    useState<FiltroEstadoVigencia>('VIGENTE');

  // Al cambiar de cliente consultado, volver al filtro principal (VIGENTE)
  useEffect(() => {
    setFiltroEstado('VIGENTE');
  }, [data.cedula, data.consultadoEn]);

  const {
    cedula,
    totalVigentes,
    totalExpiradas,
    totalRegistros,
    items,
  } = data;

  const totalConRedencion = useMemo(
    () =>
      items.filter(
        (item) => getRedencionBadgeStyle(item.ESTADO_REDENCION).hasRedemptionOrUsage
      ).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    if (filtroEstado === 'TODAS') return items;
    return items.filter((item) => item.ESTADO_VIGENCIA === filtroEstado);
  }, [items, filtroEstado]);

  const sectionTitle =
    filtroEstado === 'VIGENTE'
      ? 'PROMOCIONES VIGENTES'
      : filtroEstado === 'EXPIRADA'
      ? 'HISTORIAL DE PROMOCIONES EXPIRADAS'
      : 'TODAS LAS PROMOCIONES DEL CLIENTE';

  return (
    <div className="space-y-4">
      {/* Tarjeta 1: Resumen estilo MIS con input-groups */}
      <section
        aria-label="Resumen de promociones del cliente"
        className="bg-white rounded-md border border-mis-border overflow-hidden"
      >
        <div className="px-4 py-2 bg-mis-headerBg border-b border-mis-border text-center">
          <h2 className="text-xs font-bold text-mis-text uppercase tracking-wider">
            INFORMACIÓN DE PROMOCIONES DEL CLIENTE
          </h2>
        </div>

        <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <MisInputGroup
            label="CÉDULA"
            value={cedula}
            icon={<IdCard className="w-3.5 h-3.5" />}
          />
          <MisInputGroup
            label="VIGENTES"
            value={`${totalVigentes}`}
            valueClassName={
              totalVigentes > 0 ? 'text-emerald-700' : 'text-mis-muted'
            }
            icon={<CheckCircle2 className="w-3.5 h-3.5 text-mis-active" />}
          />
          <MisInputGroup
            label="EXPIRADAS"
            value={`${totalExpiradas}`}
            valueClassName="text-mis-text"
            icon={<History className="w-3.5 h-3.5" />}
          />
          <MisInputGroup
            label="CON REDENCIÓN"
            value={`${totalConRedencion}`}
            valueClassName={
              totalConRedencion > 0 ? 'text-emerald-700' : 'text-mis-muted'
            }
            icon={<Receipt className="w-3.5 h-3.5 text-mis-active" />}
          />
        </div>
      </section>

      {/* Tarjeta 2: Tabla / Listado de Promociones con filtro Vigentes | Expiradas | Todas */}
      <section
        aria-labelledby="subtitulo-promociones-activas"
        className="bg-white rounded-md border border-mis-border overflow-hidden"
      >
        {/* Cabecera de tarjeta MIS + Pestañas de filtro */}
        <div className="px-4 py-2.5 border-b border-mis-border bg-mis-headerBg flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2
              id="subtitulo-promociones-activas"
              className="text-xs font-bold text-mis-text uppercase tracking-wider"
            >
              {sectionTitle}
            </h2>
            <span className="text-xs text-mis-muted">
              ({filteredItems.length})
            </span>
          </div>

          {/* Filtro por estado de vigencia */}
          <div
            role="tablist"
            aria-label="Filtrar promociones por vigencia"
            className="inline-flex items-center rounded border border-mis-inputBorder bg-white overflow-hidden divide-x divide-mis-inputBorder"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filtroEstado === 'VIGENTE'}
              onClick={() => setFiltroEstado('VIGENTE')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                filtroEstado === 'VIGENTE'
                  ? 'bg-mis-blue text-white'
                  : 'bg-white text-mis-text hover:bg-mis-headerBg'
              }`}
            >
              <span>Vigentes</span>
              <span className="font-mono text-[11px] opacity-90">
                ({totalVigentes})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filtroEstado === 'EXPIRADA'}
              onClick={() => setFiltroEstado('EXPIRADA')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                filtroEstado === 'EXPIRADA'
                  ? 'bg-mis-blue text-white'
                  : 'bg-white text-mis-text hover:bg-mis-headerBg'
              }`}
            >
              <span>Expiradas</span>
              <span className="font-mono text-[11px] opacity-90">
                ({totalExpiradas})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filtroEstado === 'TODAS'}
              onClick={() => setFiltroEstado('TODAS')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                filtroEstado === 'TODAS'
                  ? 'bg-mis-blue text-white'
                  : 'bg-white text-mis-text hover:bg-mis-headerBg'
              }`}
            >
              <span>Todas</span>
              <span className="font-mono text-[11px] opacity-90">
                ({totalRegistros})
              </span>
            </button>
          </div>
        </div>

        {/* Estado sin resultados para el filtro seleccionado */}
        {filteredItems.length === 0 ? (
          <NoActivePromosState
            cedula={cedula}
            filtroActual={filtroEstado}
            totalExpiradas={totalExpiradas}
            onVerExpiradas={() => setFiltroEstado('EXPIRADA')}
          />
        ) : (
          <>
            {/* Vista Escritorio: Tabla corporativa MIS */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-mis-border bg-mis-headerBg/60 text-[11px] font-bold text-mis-text uppercase tracking-wider">
                    <th scope="col" className="py-2.5 pl-4 pr-3 w-[220px]">
                      Promoción
                    </th>
                    <th scope="col" className="py-2.5 px-3 w-[108px]">
                      Imagen
                    </th>
                    <th scope="col" className="py-2.5 px-3">
                      Descripción
                    </th>
                    <th scope="col" className="py-2.5 px-3 w-[175px]">
                      Vigencia
                    </th>
                    <th scope="col" className="py-2.5 pl-3 pr-4 w-[250px]">
                      Redención
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mis-border text-sm">
                  {filteredItems.map((promo, index) => {
                    const isVigente = promo.ESTADO_VIGENCIA === 'VIGENTE';
                    const expiration = isVigente
                      ? evaluateExpirationAlert(promo.FECHA_FIN)
                      : {
                          isExpiringSoon: false,
                          daysRemaining: null,
                          label: null,
                        };
                    const redencionStyle = getRedencionBadgeStyle(
                      promo.ESTADO_REDENCION
                    );

                    return (
                      <tr
                        key={`${promo.NOMBRE_PROMOCION}-${promo.FECHA_INICIO}-${index}`}
                        className={`hover:bg-mis-headerBg/70 transition-colors align-top ${
                          !isVigente ? 'bg-mis-headerBg/30' : ''
                        }`}
                      >
                        {/* 1. Promoción + Estado */}
                        <td className="py-3 pl-4 pr-3">
                          <div className="flex flex-col items-start gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-semibold text-xs border ${
                                isVigente
                                  ? 'bg-tia-soft text-tia-red border-tia-border'
                                  : 'bg-mis-headerBg text-mis-text border-mis-border'
                              }`}
                            >
                              <Tag className="w-3 h-3 shrink-0" />
                              <span>
                                {promo.NOMBRE_PROMOCION || 'Sin nombre'}
                              </span>
                            </span>
                            {filtroEstado === 'TODAS' && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${
                                  isVigente
                                    ? 'bg-mis-activeBg text-emerald-800 border-emerald-200'
                                    : 'bg-mis-addonBg text-mis-muted border-mis-border'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isVigente ? 'bg-mis-active' : 'bg-mis-muted'
                                  }`}
                                />
                                {promo.ESTADO_VIGENCIA}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 2. Imagen 1:1 (1080x1080) */}
                        <td className="py-3 px-3">
                          <PromoThumbnail
                            imageUrl={promo.URL_IMAGEN}
                            codigoPromo={promo.NOMBRE_PROMOCION}
                            onOpenPreview={() => setPreviewPromo(promo)}
                          />
                        </td>

                        {/* 3. Descripción + Fecha envío mensaje (si existe) */}
                        <td className="py-3 px-3">
                          <p className="text-xs sm:text-sm text-mis-text leading-relaxed">
                            {promo.DESCRIPCION || '—'}
                          </p>
                          {promo.FECHA_ENVIO_MENSAJE && (
                            <div className="mt-1.5 inline-flex items-center gap-1 text-xs text-mis-muted">
                              <Send className="w-3 h-3 shrink-0" />
                              <span>Envío:</span>
                              <span className="font-mono text-mis-text">
                                {formatDateTimeDDMMYYYYHHmm(
                                  promo.FECHA_ENVIO_MENSAJE
                                )}
                              </span>
                            </div>
                          )}
                        </td>

                        {/* 4. Vigencia */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1 text-xs">
                            <div className="text-mis-muted">
                              Inicio:{' '}
                              <span className="font-mono text-mis-text font-medium">
                                {formatDateDDMMYYYY(promo.FECHA_INICIO)}
                              </span>
                            </div>
                            <div className="text-mis-muted">
                              Fin:{' '}
                              <span className="font-mono text-mis-text font-semibold">
                                {formatDateDDMMYYYY(promo.FECHA_FIN)}
                              </span>
                            </div>
                            {promo.FECHA_ACTUALIZACION && (
                              <div className="text-[11px] text-mis-muted">
                                Corte:{' '}
                                <span className="font-mono">
                                  {formatDateDDMMYYYY(promo.FECHA_ACTUALIZACION)}
                                </span>
                              </div>
                            )}
                            {expiration.isExpiringSoon && expiration.label && (
                              <span
                                className="mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200"
                                title="Esta promoción vence en menos de 3 días"
                              >
                                <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                                <span>{expiration.label}</span>
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 5. Redención */}
                        <td className="py-3 pl-3 pr-4">
                          <div className="flex flex-col items-start gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border leading-snug ${redencionStyle.classes}`}
                            >
                              {redencionStyle.tone === 'positive' && (
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                              )}
                              {redencionStyle.tone === 'warning' && (
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                              )}
                              <span>{promo.ESTADO_REDENCION || '—'}</span>
                            </span>

                            {(promo.FECHA_REDENCION ||
                              promo.FACTURA_REDENCION ||
                              redencionStyle.hasRedemptionOrUsage) && (
                              <div className="text-xs text-mis-muted space-y-0.5">
                                {promo.FECHA_REDENCION && (
                                  <div className="inline-flex items-center gap-1">
                                    <CalendarClock className="w-3 h-3 shrink-0" />
                                    <span>Fecha:</span>
                                    <span className="font-mono text-mis-text font-medium">
                                      {formatDateDDMMYYYY(
                                        promo.FECHA_REDENCION
                                      )}
                                    </span>
                                  </div>
                                )}
                                {promo.FACTURA_REDENCION ? (
                                  <div className="flex items-center gap-1">
                                    <Receipt className="w-3 h-3 shrink-0" />
                                    <span>Factura:</span>
                                    <span className="font-mono text-mis-text font-medium">
                                      {promo.FACTURA_REDENCION}
                                    </span>
                                  </div>
                                ) : (
                                  redencionStyle.hasRedemptionOrUsage && (
                                    <div
                                      className="flex items-center gap-1 text-[11px] text-mis-muted italic"
                                      title="La redención está registrada aunque el código de promoción no figure en el detalle de la factura"
                                    >
                                      <Receipt className="w-3 h-3 shrink-0 opacity-70" />
                                      <span>Factura: No asociada en detalle</span>
                                    </div>
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Vista Tablet y Móvil */}
            <div className="lg:hidden divide-y divide-mis-border">
              {filteredItems.map((promo, index) => {
                const isVigente = promo.ESTADO_VIGENCIA === 'VIGENTE';
                const expiration = isVigente
                  ? evaluateExpirationAlert(promo.FECHA_FIN)
                  : { isExpiringSoon: false, daysRemaining: null, label: null };
                const redencionStyle = getRedencionBadgeStyle(
                  promo.ESTADO_REDENCION
                );

                return (
                  <article
                    key={`${promo.NOMBRE_PROMOCION}-card-${index}`}
                    className={`p-4 space-y-3 ${
                      !isVigente ? 'bg-mis-headerBg/30' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-semibold text-xs border ${
                              isVigente
                                ? 'bg-tia-soft text-tia-red border-tia-border'
                                : 'bg-mis-headerBg text-mis-text border-mis-border'
                            }`}
                          >
                            <Tag className="w-3 h-3 shrink-0" />
                            <span>{promo.NOMBRE_PROMOCION || 'Sin nombre'}</span>
                          </span>
                          {filtroEstado === 'TODAS' && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                                isVigente
                                  ? 'bg-mis-activeBg text-emerald-800 border-emerald-200'
                                  : 'bg-mis-addonBg text-mis-muted border-mis-border'
                              }`}
                            >
                              {promo.ESTADO_VIGENCIA}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-mis-text leading-relaxed">
                          {promo.DESCRIPCION || '—'}
                        </p>
                      </div>

                      <div className="shrink-0">
                        <PromoThumbnail
                          imageUrl={promo.URL_IMAGEN}
                          codigoPromo={promo.NOMBRE_PROMOCION}
                          onOpenPreview={() => setPreviewPromo(promo)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-mis-border/70 text-xs">
                      <div className="bg-mis-headerBg rounded px-2.5 py-1.5 border border-mis-border/60">
                        <span className="block text-[10px] text-mis-muted uppercase font-semibold">
                          Fecha inicio
                        </span>
                        <span className="font-mono font-semibold text-mis-text">
                          {formatDateDDMMYYYY(promo.FECHA_INICIO)}
                        </span>
                      </div>

                      <div className="bg-mis-headerBg rounded px-2.5 py-1.5 border border-mis-border/60">
                        <span className="block text-[10px] text-mis-muted uppercase font-semibold">
                          Fecha fin
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-semibold text-mis-text">
                            {formatDateDDMMYYYY(promo.FECHA_FIN)}
                          </span>
                          {expiration.isExpiringSoon && expiration.label && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                              <Clock className="w-2.5 h-2.5 text-amber-600" />
                              <span>{expiration.label}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {promo.FECHA_ACTUALIZACION && (
                        <div className="col-span-2 text-[11px] text-mis-muted px-0.5">
                          Corte:{' '}
                          <span className="font-mono">
                            {formatDateDDMMYYYY(promo.FECHA_ACTUALIZACION)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="bg-mis-headerBg rounded px-2.5 py-2 text-xs space-y-1 border border-mis-border/60">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-mis-muted uppercase">
                          Redención
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${redencionStyle.classes}`}
                        >
                          {redencionStyle.tone === 'positive' && (
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                          )}
                          {redencionStyle.tone === 'warning' && (
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                          )}
                          <span>{promo.ESTADO_REDENCION || '—'}</span>
                        </span>
                      </div>
                      {(promo.FECHA_REDENCION ||
                        promo.FACTURA_REDENCION ||
                        redencionStyle.hasRedemptionOrUsage) && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-mis-muted pt-1 border-t border-mis-border/60">
                          {promo.FECHA_REDENCION && (
                            <span>
                              Fecha:{' '}
                              <strong className="font-mono text-mis-text">
                                {formatDateDDMMYYYY(promo.FECHA_REDENCION)}
                              </strong>
                            </span>
                          )}
                          {promo.FACTURA_REDENCION ? (
                            <span>
                              Factura:{' '}
                              <strong className="font-mono text-mis-text">
                                {promo.FACTURA_REDENCION}
                              </strong>
                            </span>
                          ) : (
                            redencionStyle.hasRedemptionOrUsage && (
                              <span
                                className="italic"
                                title="La redención está registrada aunque el código de promoción no figure en el detalle de la factura"
                              >
                                Factura: No asociada en detalle
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Modal de vista previa ampliada */}
      <ImagePreviewModal
        promocion={previewPromo}
        onClose={() => setPreviewPromo(null)}
      />
    </div>
  );
};
