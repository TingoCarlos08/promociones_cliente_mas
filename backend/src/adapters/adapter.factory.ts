import { env } from '../config/env';
import { CsvPromocionesAdapter } from './csv.promociones.adapter';
import { MockPromocionesAdapter } from './mock.promociones.adapter';
import { IPromocionesAdapter } from './promociones.adapter';
import { SnowflakePromocionesAdapter } from './snowflake.promociones.adapter';

let adapterInstance: IPromocionesAdapter | null = null;

export function getPromocionesAdapter(): IPromocionesAdapter {
  if (adapterInstance) {
    return adapterInstance;
  }

  if (env.dataSource === 'SNOWFLAKE') {
    adapterInstance = new SnowflakePromocionesAdapter(env.snowflake);
  } else if (env.dataSource === 'CSV') {
    adapterInstance = new CsvPromocionesAdapter(env.csvFilePath);
  } else {
    adapterInstance = new MockPromocionesAdapter();
  }

  return adapterInstance;
}
