import {
  CedulaEjemplo,
  DataSourceType,
  PromocionCliente,
} from '../types/promocion.types';

export interface IPromocionesAdapter {
  readonly sourceName: DataSourceType;

  /**
   * Obtiene todas las promociones (VIGENTE y EXPIRADA) para la identificación indicada.
   */
  getPromocionesByCedula(cedula: string): Promise<PromocionCliente[]>;

  /**
   * Devuelve listado de cédulas de ejemplo para demostraciones interactivas (en modo MOCK o CSV).
   */
  getCedulasEjemplo(): Promise<CedulaEjemplo[]>;
}
