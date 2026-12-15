import React, { useEffect, useState } from 'react';
import { ImageOff, ZoomIn } from 'lucide-react';

interface PromoThumbnailProps {
  imageUrl: string;
  codigoPromo: string;
  onOpenPreview: () => void;
}

/**
 * Miniatura limpia de la promoción con respaldo visual corporativo TIA S.A.
 * si la URL viene vacía o falla al cargar, evitando romper la tabla o tarjeta.
 */
export const PromoThumbnail: React.FC<PromoThumbnailProps> = ({
  imageUrl,
  codigoPromo,
  onOpenPreview,
}) => {
  const [hasFailed, setHasFailed] = useState<boolean>(false);
  const trimmedUrl = (imageUrl || '').trim();

  useEffect(() => {
    setHasFailed(false);
  }, [trimmedUrl]);

  const showFallback = !trimmedUrl || hasFailed;

  if (showFallback) {
    return (
      <div
        className="w-20 h-20 aspect-square rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center px-1.5 text-center select-none"
        title="Promoción sin arte gráfico disponible — Respaldo visual corporativo"
      >
        <div className="flex items-center gap-1 text-tia-red/80">
          <ImageOff className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[10px] font-bold tracking-wider uppercase">
            TIA S.A.
          </span>
        </div>
        <span className="text-[10px] text-mis-muted leading-tight mt-0.5">
          Sin imagen
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenPreview}
      title={`Ampliar imagen de ${codigoPromo}`}
      aria-label={`Abrir vista previa ampliada de la promoción ${codigoPromo}`}
      className="group relative w-20 h-20 aspect-square rounded-lg overflow-hidden border border-mis-border bg-white shadow-sm hover:border-tia-red focus:outline-none focus:ring-2 focus:ring-tia-red/40 transition-all"
    >
      <img
        src={trimmedUrl}
        alt={`Arte promocional ${codigoPromo}`}
        loading="lazy"
        onError={() => setHasFailed(true)}
        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
      />
      <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/35 transition-colors flex items-center justify-center">
        <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 text-mis-text rounded-full p-1.5 shadow">
          <ZoomIn className="w-3.5 h-3.5 text-tia-red" />
        </span>
      </div>
    </button>
  );
};
