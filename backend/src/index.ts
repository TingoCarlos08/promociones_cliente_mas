import cors from 'cors';
import express, { Request, Response } from 'express';
import { getPromocionesAdapter } from './adapters/adapter.factory';
import { env } from './config/env';
import { promocionesRouter } from './routes/promociones.routes';
import { ensureCsvFile } from './utils/ensureCsvFile';

const app = express();

app.use(
  cors({
    origin: env.corsOrigin === '*' ? '*' : env.corsOrigin.split(',').map((o) => o.trim()),
    methods: ['GET', 'OPTIONS'],
  })
);
app.use(express.json());

/**
 * Healthcheck básico para plataformas PaaS (Render)
 */
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

/**
 * Healthcheck e información de origen de datos activo (sin exponer credenciales)
 */
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'TIA S.A. - MIS Promociones Personalizadas BFF',
    dataSource: env.dataSource,
    snowflakeReady: true,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', promocionesRouter);

async function bootstrap(): Promise<void> {
  try {
    if (env.dataSource === 'CSV') {
      await ensureCsvFile();
    }

    const adapter = getPromocionesAdapter();

    app.listen(env.port, '0.0.0.0', () => {
      console.log('==============================================================');
      console.log(' TIA S.A. | MIS - BFF Promociones Personalizadas por Cliente');
      console.log(` Puerto activo : http://0.0.0.0:${env.port}`);
      console.log(` Fuente datos  : ${adapter.sourceName} (Snowflake Pattern Ready)`);
      console.log('==============================================================');
    });
  } catch (err) {
    console.error(
      '[Error Fatal Arranque]:',
      err instanceof Error ? err.message : String(err)
    );
    process.exit(1);
  }
}

void bootstrap();
