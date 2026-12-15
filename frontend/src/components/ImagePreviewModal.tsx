import React, { useEffect, useState } from 'react';
import { Calendar, ExternalLink, ImageOff, Tag, X } from 'lucide-react';
import { PromocionCliente } from '../types/promocion';
import {
  formatDateDDMMYYYY,
  formatDateTimeDDMMYYYYHHmm,
} from '../utils/dateFormatters';

interface ImagePreviewModalProps {
  promocion: PromocionCliente | null;
  onClose: () => void;
}

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  promocion,
  onClose,
}) => {
  const [imgError, setImgError] = useState<boolean>(false);

  useEffect(() => {
    setImgError(false);
  }, [promocion]);

  useEffect(() => {
    if (!promocion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [promocion, onClose]);

  if (!promocion) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-promo-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-mis-border overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="px-5 py-3.5 border-b border-mis-border flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-tia-soft text-tia-red shrink-0">
              <Tag className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3
                id="modal-promo-title"
                className="font-bold text-sm sm:text-base text-mis-text truncate"
              >
                {promocion.NOMBRE_PROMOCION}
              </h3>
              <p className="text-xs text-mis-muted">
                Cliente C.I. {promocion.IDENTIFICACION} · {promocion.ESTADO_VIGENCIA}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="p-1.5 rounded-lg text-mis-muted hover:text-mis-text hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenedor de Imagen Ampliada (optimizado para 1080x1080 1:1 y cualquier relación) */}
        <div className="bg-slate-900/95 flex items-center justify-center p-4 sm:p-6 min-h-[260px] max-h-[68vh]">
          {!promocion.URL_IMAGEN || imgError ? (
            <div className="flex flex-col items-center justify-center text-slate-300 py-12 text-center">
              <ImageOff className="w-10 h-10 text-tia-red mb-2" />
              <p className="font-semibold text-sm">
                Arte promocional no disponible
              </p>
              <p className="text-xs text-slate-400 mt-1">
                No fue posible cargar el recurso gráfico desde la URL registrada.
              </p>
            </div>
          ) : (
            <img
              src={promocion.URL_IMAGEN}
              alt={`Vista ampliada ${promocion.NOMBRE_PROMOCION}`}
              onError={() => setImgError(true)}
              className="max-h-[60vh] max-w-full w-auto object-contain rounded-lg shadow-lg"
            />
          )}
        </div>

        {/* Pie informativo con descripción y vigencia */}
        <div className="p-5 bg-white space-y-3">
          <p className="text-sm text-mis-text leading-relaxed">
            {promocion.DESCRIPCION}
          </p>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-mis-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Vigencia:{' '}
                <strong className="text-mis-text">
                  {formatDateDDMMYYYY(promocion.FECHA_INICIO)}
                </strong>{' '}
                al{' '}
                <strong className="text-mis-text">
                  {formatDateDDMMYYYY(promocion.FECHA_FIN)}
                </strong>
              </span>
              <span>
                Enviado:{' '}
                <strong className="text-mis-text">
                  {formatDateTimeDDMMYYYYHHmm(promocion.FECHA_ENVIO_MENSAJE)}
                </strong>
              </span>
            </div>

            {promocion.URL_IMAGEN && !imgError && (
              <a
                href={promocion.URL_IMAGEN}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-tia-red hover:text-tia-hover font-medium"
              >
                <span>Abrir URL original</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
