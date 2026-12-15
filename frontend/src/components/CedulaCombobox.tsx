import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { CedulaEjemplo } from '../types/promocion';
import { sanitizeNumericInput, validateCedulaInput } from '../utils/validators';

interface CedulaComboboxProps {
  ejemplos: CedulaEjemplo[];
  isLoading: boolean;
  activeCedula: string | null;
  onSearch: (cedula: string) => void;
  onClear: () => void;
}

export const CedulaCombobox: React.FC<CedulaComboboxProps> = ({
  ejemplos,
  isLoading,
  activeCedula,
  onSearch,
  onClear,
}) => {
  const [inputValue, setInputValue] = useState<string>(activeCedula || '');
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [validationError, setValidationError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sincroniza cuando se consulta por parámetro URL (?cedula=...) o se limpia externamente
  useEffect(() => {
    if (activeCedula !== null) {
      setInputValue(activeCedula);
      setValidationError(null);
    } else if (inputValue === '') {
      setValidationError(null);
    }
  }, [activeCedula]);

  // Cierra el dropdown al hacer clic fuera
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filteredEjemplos = useMemo(() => {
    const query = inputValue.trim().toLowerCase();
    if (!query) return ejemplos;
    return ejemplos.filter(
      (item) =>
        item.cedula.includes(query) ||
        item.nombreReferencial.toLowerCase().includes(query) ||
        item.escenario.toLowerCase().includes(query)
    );
  }, [ejemplos, inputValue]);

  const triggerSubmit = (candidateCedula: string) => {
    const validation = validateCedulaInput(candidateCedula);
    if (!validation.isValid) {
      setValidationError(validation.errorMessage);
      return;
    }

    setValidationError(null);
    setIsOpen(false);
    setHighlightedIndex(-1);
    onSearch(candidateCedula.trim());
  };

  const handleSelectEjemplo = (ejemplo: CedulaEjemplo) => {
    setInputValue(ejemplo.cedula);
    setValidationError(null);
    setIsOpen(false);
    setHighlightedIndex(-1);
    onSearch(ejemplo.cedula);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = sanitizeNumericInput(e.target.value);
    setInputValue(sanitized);
    if (validationError) {
      setValidationError(null);
    }
    if (ejemplos.length > 0) {
      setIsOpen(true);
      setHighlightedIndex(-1);
    }
  };

  const handleClear = () => {
    setInputValue('');
    setValidationError(null);
    setIsOpen(false);
    setHighlightedIndex(-1);
    onClear();
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      if (ejemplos.length === 0) return;
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(0);
        return;
      }
      setHighlightedIndex((prev) =>
        filteredEjemplos.length > 0 ? (prev + 1) % filteredEjemplos.length : -1
      );
    } else if (e.key === 'ArrowUp') {
      if (!isOpen || filteredEjemplos.length === 0) return;
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev <= 0 ? filteredEjemplos.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (
        isOpen &&
        highlightedIndex >= 0 &&
        highlightedIndex < filteredEjemplos.length
      ) {
        handleSelectEjemplo(filteredEjemplos[highlightedIndex]);
      } else {
        triggerSubmit(inputValue);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const hasContentOrResult = inputValue.length > 0 || activeCedula !== null;

  return (
    <section
      aria-label="Buscador de promociones por cédula"
      className="bg-white rounded-md border border-mis-border p-4 sm:p-5"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          triggerSubmit(inputValue);
        }}
        noValidate
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="cedula-combobox-input"
            className="block text-xs font-bold text-mis-text uppercase tracking-wide"
          >
            CÉDULA:
          </label>
          <span className="text-[11px] text-mis-muted">
            10 dígitos numéricos (Ecuador)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          {/* Input estilo MIS */}
          <div ref={containerRef} className="relative flex-1 max-w-md">
            <div className="relative flex items-center">
              <input
                ref={inputRef}
                id="cedula-combobox-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                role="combobox"
                aria-expanded={isOpen && ejemplos.length > 0}
                aria-controls="cedula-listbox"
                aria-autocomplete="list"
                aria-invalid={Boolean(validationError)}
                placeholder="Ingrese cédula o seleccione un cliente..."
                value={inputValue}
                maxLength={10}
                onFocus={() => {
                  if (ejemplos.length > 0) setIsOpen(true);
                }}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                className={`w-full pl-3 pr-16 py-2 text-sm bg-white rounded border transition-colors outline-none ${
                  validationError
                    ? 'border-red-500 ring-2 ring-red-100 text-mis-text'
                    : 'border-mis-inputBorder focus:border-mis-blue focus:ring-2 focus:ring-mis-blue/15 text-mis-text'
                } placeholder:text-mis-muted/70`}
              />

              <div className="absolute right-1.5 flex items-center gap-0.5">
                {inputValue.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Limpiar cédula"
                    aria-label="Limpiar campo de cédula"
                    className="p-1 rounded text-mis-muted hover:text-mis-text hover:bg-mis-headerBg transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {ejemplos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsOpen((prev) => !prev)}
                    title="Mostrar cédulas de ejemplo"
                    aria-label="Desplegar lista de cédulas de ejemplo"
                    className="p-1 rounded text-mis-muted hover:text-mis-text hover:bg-mis-headerBg transition-colors"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-mis-blue' : ''
                      }`}
                    />
                  </button>
                )}
              </div>
            </div>

            {/* Desplegable de ejemplos */}
            {isOpen && ejemplos.length > 0 && (
              <div
                id="cedula-listbox"
                role="listbox"
                className="absolute left-0 right-0 mt-1 bg-white rounded-md border border-mis-border shadow-mis-lg z-40 overflow-hidden"
              >
                <div className="px-3 py-1.5 bg-mis-headerBg border-b border-mis-border flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-mis-muted uppercase tracking-wide">
                    <Sparkles className="w-3 h-3 text-mis-blue" />
                    Clientes de prueba (1 clic)
                  </span>
                  <span className="text-[11px] text-mis-muted">
                    {filteredEjemplos.length}
                  </span>
                </div>

                {filteredEjemplos.length === 0 ? (
                  <div className="px-3 py-2.5 text-xs text-mis-muted">
                    Complete los <strong>10 dígitos</strong> y presione{' '}
                    <strong>Consultar</strong>.
                  </div>
                ) : (
                  <ul className="max-h-64 overflow-y-auto divide-y divide-mis-border/60">
                    {filteredEjemplos.map((item, idx) => {
                      const isSelected = activeCedula === item.cedula;
                      const isHighlighted = idx === highlightedIndex;

                      return (
                        <li
                          key={item.cedula}
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectEjemplo(item);
                          }}
                          className={`px-3 py-2 cursor-pointer transition-colors flex items-center justify-between gap-2.5 ${
                            isHighlighted
                              ? 'bg-blue-50/70'
                              : isSelected
                              ? 'bg-mis-headerBg'
                              : 'hover:bg-mis-headerBg'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-xs text-mis-text">
                                {item.cedula}
                              </span>
                              <span className="text-xs text-mis-muted truncate">
                                — {item.nombreReferencial}
                              </span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-mis-blue shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-mis-muted mt-0.5 truncate">
                              {item.escenario}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              item.cantidadVigentes > 0
                                ? 'bg-mis-activeBg text-emerald-800 border-emerald-200'
                                : 'bg-mis-headerBg text-mis-muted border-mis-border'
                            }`}
                          >
                            {item.cantidadVigentes}{' '}
                            {item.cantidadVigentes === 1
                              ? 'vigente'
                              : 'vigentes'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Botón Consultar (Azul corporativo MIS) + Limpiar */}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-mis-blue hover:bg-mis-blueHover text-white font-medium text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Search className="w-4 h-4" />
              <span>{isLoading ? 'Consultando...' : 'Consultar'}</span>
            </button>

            {hasContentOrResult && (
              <button
                type="button"
                onClick={handleClear}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-mis-inputBorder bg-white hover:bg-mis-headerBg text-mis-muted hover:text-mis-text text-sm font-medium transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </div>

        {/* Error de validación */}
        {validationError && (
          <div
            role="alert"
            className="mt-2 inline-flex items-center gap-1.5 text-xs text-red-600 font-medium"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Accesos rápidos discretos para pruebas */}
        {ejemplos.length > 0 && !activeCedula && !validationError && (
          <div className="mt-3 pt-2.5 border-t border-mis-border/70 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-mis-muted mr-1">
              <UserCheck className="w-3.5 h-3.5 text-mis-blue" />
              Prueba rápida:
            </span>
            {ejemplos.slice(0, 4).map((ej) => (
              <button
                key={ej.cedula}
                type="button"
                onClick={() => handleSelectEjemplo(ej)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-mis-headerBg hover:bg-blue-50 text-mis-text hover:text-mis-blue border border-mis-border hover:border-blue-200 transition-colors"
                title={ej.escenario}
              >
                <span>{ej.cedula}</span>
                <span className="font-sans text-[10px] text-mis-muted">
                  ({ej.cantidadVigentes} vig.)
                </span>
              </button>
            ))}
          </div>
        )}
      </form>
    </section>
  );
};
