import dotenv from 'dotenv';
import path from 'path';
import { DataSourceType } from '../types/promocion.types';

const backendRoot = path.resolve(__dirname, '../..');
dotenv.config({ path: path.resolve(backendRoot, '.env') });

export type { DataSourceType };

export interface SnowflakeConfig {
  account: string;
  username: string;
  password: string;
  warehouse: string;
  database: string;
  schema: string;
  role: string;
  table: string;
}

export interface AppEnv {
  port: number;
  corsOrigin: string;
  dataSource: DataSourceType;
  mockLatencyMs: number;
  publicBaseUrl: string;
  csvFilePath: string;
  csvDownloadUrl: string;
  snowflake: SnowflakeConfig;
}

function parseDataSource(raw: string | undefined): DataSourceType {
  const normalized = (raw || 'MOCK').trim().toUpperCase();
  if (normalized === 'SNOWFLAKE') return 'SNOWFLAKE';
  if (normalized === 'CSV') return 'CSV';
  return 'MOCK';
}

function resolveCsvPath(rawPath: string | undefined): string {
  const target = (rawPath || './data/club_mas_customer_benefits_points_2026-12-14-1259.csv').trim();
  return path.isAbsolute(target) ? target : path.resolve(backendRoot, target);
}

const dataSource = parseDataSource(process.env.DATA_SOURCE);
const port = Number(process.env.PORT) || 3001;
const defaultPublicUrl = process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`;

export const env: AppEnv = {
  port,
  corsOrigin: process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '*',
  dataSource,
  mockLatencyMs: Number(process.env.MOCK_LATENCY_MS ?? 300),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || defaultPublicUrl).replace(/\/+$/, ''),
  csvFilePath: resolveCsvPath(process.env.CSV_FILE_PATH),
  csvDownloadUrl: (process.env.CSV_DOWNLOAD_URL || '').trim(),
  snowflake: {
    account: process.env.SNOWFLAKE_ACCOUNT || '',
    username: process.env.SNOWFLAKE_USER || '',
    password: process.env.SNOWFLAKE_PASSWORD || '',
    warehouse: process.env.SNOWFLAKE_WAREHOUSE || '',
    database: process.env.SNOWFLAKE_DATABASE || '',
    schema: process.env.SNOWFLAKE_SCHEMA || '',
    role: process.env.SNOWFLAKE_ROLE || '',
    table: process.env.SNOWFLAKE_TABLE || 'VW_PROMOCIONES_PERSONALIZADAS_CLIENTE',
  },
};
