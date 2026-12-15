/**
 * Contrato TypeScript del Frontend alineado 1:1 a las columnas reales de Snowflake / CSV.
 */
export type EstadoVigencia = 'VIGENTE' | 'EXPIRADA';
export type FiltroEstadoVigencia = 'VIGENTE' | 'EXPIRADA' | 'TODAS';
export type DataSourceType = 'MOCK' | 'CSV' | 'SNOWFLAKE';

export interface PromocionCliente {
  IDENTIFICACION: string;
  NOMBRE_PROMOCION: string;
  URL_IMAGEN: string;
  DESCRIPCION: string;
  FECHA_ENVIO_MENSAJE: string;
  FECHA_INICIO: string;
  FECHA_FIN: string;
  ESTADO_VIGENCIA: EstadoVigencia;
  ESTADO_REDENCION: string;
  FECHA_REDENCION: string;
  FACTURA_REDENCION: string;
  FECHA_ACTUALIZACION: string;
}

export interface CedulaEjemplo {
  cedula: string;
  nombreReferencial: string;
  escenario: string;
  cantidadVigentes: number;
  cantidadExpiradas: number;
}

export interface ConsultaPromocionesResponse {
  cedula: string;
  estadoFiltrado: FiltroEstadoVigencia;
  totalVigentes: number;
  totalExpiradas: number;
  totalRegistros: number;
  fechaActualizacion: string | null;
  dataSource: DataSourceType;
  consultadoEn: string;
  items: PromocionCliente[];
}

export interface HealthInfoResponse {
  status: string;
  service: string;
  dataSource: DataSourceType;
  snowflakeReady: boolean;
}
