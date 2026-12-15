import snowflake from 'snowflake-sdk';
import { resolvePromoImageUrl } from '../assets/promoImageResolver';
import { env, SnowflakeConfig } from '../config/env';
import { CedulaEjemplo, PromocionCliente } from '../types/promocion.types';
import { IPromocionesAdapter } from './promociones.adapter';

const SAFE_IDENTIFIER_REGEX = /^[A-Za-z0-9_]+$/;

function assertSafeIdentifier(value: string, fieldName: string): string {
  if (!value || !SAFE_IDENTIFIER_REGEX.test(value)) {
    throw new Error(
      `Configuración Snowflake inválida o faltante para ${fieldName}. Verifique el archivo .env.`
    );
  }
  return value;
}

function normalizeDateString(raw: unknown): string {
  if (!raw) return '';
  if (raw instanceof Date) {
    return raw.toISOString();
  }
  return String(raw);
}

/**
 * Adaptador productivo para Snowflake Data Cloud (TIA S.A.).
 * Mantiene las credenciales aisladas en el servidor BFF y usa consultas SQL parametrizadas (binds).
 */
export class SnowflakePromocionesAdapter implements IPromocionesAdapter {
  public readonly sourceName = 'SNOWFLAKE' as const;
  private readonly config: SnowflakeConfig;

  constructor(config: SnowflakeConfig = env.snowflake) {
    this.config = config;
    this.validateConfig();
  }

  private validateConfig(): void {
    const required: Array<[keyof SnowflakeConfig, string]> = [
      ['account', 'SNOWFLAKE_ACCOUNT'],
      ['username', 'SNOWFLAKE_USER'],
      ['password', 'SNOWFLAKE_PASSWORD'],
      ['warehouse', 'SNOWFLAKE_WAREHOUSE'],
      ['database', 'SNOWFLAKE_DATABASE'],
      ['schema', 'SNOWFLAKE_SCHEMA'],
      ['table', 'SNOWFLAKE_TABLE'],
    ];

    const missing = required
      .filter(([key]) => !this.config[key] || this.config[key].trim() === '')
      .map(([, envName]) => envName);

    if (missing.length > 0) {
      throw new Error(
        `DATA_SOURCE=SNOWFLAKE requiere configurar las siguientes variables en .env: ${missing.join(', ')}`
      );
    }

    assertSafeIdentifier(this.config.database, 'SNOWFLAKE_DATABASE');
    assertSafeIdentifier(this.config.schema, 'SNOWFLAKE_SCHEMA');
    assertSafeIdentifier(this.config.table, 'SNOWFLAKE_TABLE');
  }

  private createConnection(): snowflake.Connection {
    return snowflake.createConnection({
      account: this.config.account,
      username: this.config.username,
      password: this.config.password,
      warehouse: this.config.warehouse,
      database: this.config.database,
      schema: this.config.schema,
      role: this.config.role || undefined,
      application: 'TIA_MIS_Promociones_BFF',
    });
  }

  private connectAsync(connection: snowflake.Connection): Promise<snowflake.Connection> {
    return new Promise((resolve, reject) => {
      connection.connect((err, conn) => {
        if (err) {
          reject(new Error(`Error al conectar con Snowflake: ${err.message}`));
          return;
        }
        resolve(conn);
      });
    });
  }

  private executeQueryAsync<T>(
    connection: snowflake.Connection,
    sqlText: string,
    binds: snowflake.Binds
  ): Promise<T[]> {
    return new Promise((resolve, reject) => {
      connection.execute({
        sqlText,
        binds,
        complete: (err, _stmt, rows) => {
          if (err) {
            reject(new Error(`Error ejecutando consulta en Snowflake: ${err.message}`));
            return;
          }
          resolve((rows || []) as T[]);
        },
      });
    });
  }

  private destroyConnectionSafe(connection: snowflake.Connection): void {
    connection.destroy(() => {
      // Cierre silencioso de sesión Snowflake
    });
  }

  public async getPromocionesByCedula(cedula: string): Promise<PromocionCliente[]> {
    const fullyQualifiedTable = `${this.config.database}.${this.config.schema}.${this.config.table}`;

    const sqlText = `
      SELECT
        IDENTIFICACION,
        NOMBRE_PROMOCION,
        COALESCE(URL_IMAGEN, '') AS URL_IMAGEN,
        DESCRIPCION,
        FECHA_ENVIO_MENSAJE,
        FECHA_INICIO,
        FECHA_FIN,
        ESTADO_VIGENCIA,
        ESTADO_REDENCION,
        FECHA_REDENCION,
        FACTURA_REDENCION,
        FECHA_ACTUALIZACION
      FROM ${fullyQualifiedTable}
      WHERE IDENTIFICACION = :1
      ORDER BY
        CASE WHEN UPPER(ESTADO_VIGENCIA) = 'VIGENTE' THEN 0 ELSE 1 END ASC,
        FECHA_FIN DESC,
        FECHA_INICIO DESC
    `;

    const connection = this.createConnection();
    try {
      await this.connectAsync(connection);
      const rows = await this.executeQueryAsync<Record<string, unknown>>(connection, sqlText, [
        cedula,
      ]);

      return rows.map((row) => {
        const rawEstado = String(row.ESTADO_VIGENCIA ?? 'EXPIRADA').trim().toUpperCase();
        const nombrePromocion = String(row.NOMBRE_PROMOCION ?? '').trim();
        const rawUrlImagen = String(row.URL_IMAGEN ?? '').trim();
        const estadoRedencion = String(row.ESTADO_REDENCION ?? '').trim();
        return {
          IDENTIFICACION: String(row.IDENTIFICACION ?? cedula).trim(),
          NOMBRE_PROMOCION: nombrePromocion,
          URL_IMAGEN: resolvePromoImageUrl(rawUrlImagen, nombrePromocion, estadoRedencion),
          DESCRIPCION: String(row.DESCRIPCION ?? '').trim(),
          FECHA_ENVIO_MENSAJE: normalizeDateString(row.FECHA_ENVIO_MENSAJE),
          FECHA_INICIO: normalizeDateString(row.FECHA_INICIO),
          FECHA_FIN: normalizeDateString(row.FECHA_FIN),
          ESTADO_VIGENCIA: rawEstado === 'VIGENTE' || rawEstado === 'ACTIVA' ? 'VIGENTE' : 'EXPIRADA',
          ESTADO_REDENCION: estadoRedencion,
          FECHA_REDENCION: normalizeDateString(row.FECHA_REDENCION),
          FACTURA_REDENCION: String(row.FACTURA_REDENCION ?? '').trim(),
          FECHA_ACTUALIZACION: normalizeDateString(row.FECHA_ACTUALIZACION),
        };
      });
    } finally {
      this.destroyConnectionSafe(connection);
    }
  }

  public async getCedulasEjemplo(): Promise<CedulaEjemplo[]> {
    // En producción conectada a Snowflake no se exponen cédulas sugeridas de demostración
    return [];
  }
}
