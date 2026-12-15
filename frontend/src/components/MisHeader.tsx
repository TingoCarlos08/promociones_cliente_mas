import React from 'react';
import { DataSourceType } from '../types/promocion';

interface MisHeaderProps {
  dataSource?: DataSourceType;
  snowflakeReady?: boolean;
}

/**
 * Barra superior blanca minimalista alineada al diseño de TIA Business Intelligence (MIS).
 * Se oculta automáticamente en modo embebido (?embed=true) cuando se incrusta dentro del portal MIS.
 */
export const MisHeader: React.FC<MisHeaderProps> = () => {
  return (
    <header className="bg-white border-b border-mis-border sticky top-0 z-30">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <div className="h-14 flex items-center justify-between gap-3">
          {/* Marca institucional Tía | MIS */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 select-none">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-tia-red text-white font-extrabold text-xs tracking-tight shadow-sm">
                Tía
              </span>
              <span className="font-bold text-mis-text text-base tracking-tight">
                MIS
              </span>
            </div>
            <div className="hidden sm:block h-4 w-px bg-mis-border" />
            <span className="hidden sm:inline text-xs text-mis-muted font-medium">
              TIA Business Intelligence
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
