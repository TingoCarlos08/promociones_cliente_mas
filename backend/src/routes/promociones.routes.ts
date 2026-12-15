import express, { Request, Response, Router } from 'express';
import { getPromocionesAdapter } from '../adapters/adapter.factory';
import { renderPromoBannerSvg } from '../assets/promoBanners';
import { LOCAL_PROMOS_DIR } from '../assets/promoImageResolver';
import {
  ConsultaPromocionesResponse,
  FiltroEstadoVigencia,
} from '../types/promocion.types';

export const promocionesRouter = Router();

const CEDULA_ECUADOR_REGEX = /^\d{10}$/;

function parseEstadoFiltro(raw: unknown): FiltroEstadoVigencia {
  if (typeof raw !== 'string') return 'TODAS';
  const upper = raw.trim().toUpperCase();
  if (upper === 'VIGENTE' || upper === 'VIGENTES') return 'VIGENTE';
  if (upper === 'EXPIRADA' || upper === 'EXPIRADAS') return 'EXPIRADA';
  return 'TODAS';
}

/**
 * GET /api/promociones?cedula={cedula}&estado={VIGENTE|EXPIRADA|TODAS}
 * Endpoint principal consumido por el frontend de MIS.
 */
promocionesRouter.get('/promociones', async (req: Request, res: Response) => {
  try {
    const rawCedula = typeof req.query.cedula === 'string' ? req.query.cedula.trim() : '';

    if (!rawCedula) {
      res.status(400).json({
        error: 'El parámetro "cedula" es obligatorio.',
        code: 'MISSING_CEDULA',
      });
      return;
    }

    if (!CEDULA_ECUADOR_REGEX.test(rawCedula)) {
      res.status(400).json({
        error: 'Formato inválido. La cédula debe contener exactamente 10 dígitos numéricos.',
        code: 'INVALID_CEDULA_FORMAT',
      });
      return;
    }

    const estadoFiltrado = parseEstadoFiltro(req.query.estado);
    const adapter = getPromocionesAdapter();
    const allItems = await adapter.getPromocionesByCedula(rawCedula);

    const totalVigentes = allItems.filter((item) => item.ESTADO_VIGENCIA === 'VIGENTE').length;
    const totalExpiradas = allItems.filter((item) => item.ESTADO_VIGENCIA === 'EXPIRADA').length;

    const items =
      estadoFiltrado === 'TODAS'
        ? allItems
        : allItems.filter((item) => item.ESTADO_VIGENCIA === estadoFiltrado);

    const fechaActualizacion =
      allItems
        .map((item) => item.FECHA_ACTUALIZACION)
        .filter(Boolean)
        .sort()
        .pop() || null;

    const payload: ConsultaPromocionesResponse = {
      cedula: rawCedula,
      estadoFiltrado,
      totalVigentes,
      totalExpiradas,
      totalRegistros: allItems.length,
      fechaActualizacion,
      dataSource: adapter.sourceName,
      consultadoEn: new Date().toISOString(),
      items,
    };

    res.status(200).json(payload);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Error interno al consultar promociones del cliente.';
    console.error('[BFF Error] GET /api/promociones:', message);

    res.status(500).json({
      error: 'No fue posible consultar las promociones en este momento.',
      details: message,
      code: 'DATA_SOURCE_ERROR',
    });
  }
});

/**
 * GET /api/promociones/ejemplos
 * Devuelve cédulas de prueba para demostraciones a un clic cuando DATA_SOURCE=MOCK.
 */
promocionesRouter.get('/promociones/ejemplos', async (_req: Request, res: Response) => {
  try {
    const adapter = getPromocionesAdapter();
    const ejemplos = await adapter.getCedulasEjemplo();

    res.status(200).json({
      dataSource: adapter.sourceName,
      ejemplos,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error al obtener cédulas de ejemplo.';
    res.status(500).json({ error: message });
  }
});

/**
 * Sirve imágenes locales reales (1080x1080 JPEG/PNG/WebP) desde backend/assets/promos/
 * por streaming directo desde disco con caché HTTP.
 */
promocionesRouter.use(
  '/assets/promos',
  express.static(LOCAL_PROMOS_DIR, {
    maxAge: '1h',
    etag: true,
    index: false,
  })
);

/**
 * GET /api/assets/promos/:filename
 * Respaldo para artes promocionales SVG corporativos del modo MOCK.
 */
promocionesRouter.get('/assets/promos/:filename', (req: Request, res: Response) => {
  const svg = renderPromoBannerSvg(req.params.filename || '');
  if (!svg) {
    res.status(404).json({ error: 'Arte promocional no encontrado.' });
    return;
  }

  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(svg);
});
