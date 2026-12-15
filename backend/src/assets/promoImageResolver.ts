import fs from 'fs';
import path from 'path';
import { env } from '../config/env';

const backendRoot = path.resolve(__dirname, '../..');
export const LOCAL_PROMOS_DIR = path.resolve(backendRoot, 'assets/promos');

/**
 * Normaliza texto para comparación insensible a mayúsculas, tildes y espacios extra.
 */
function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Mapa explícito de nombres de promoción (normalizados) a archivos locales en backend/assets/promos/.
 * Se usa ÚNICAMENTE como respaldo cuando URL_IMAGEN (S3 / Snowflake) viene vacía.
 */
const EXACT_PROMO_IMAGE_MAP: Record<string, string> = {
  'navidad · fundas navidenas': 'funda_golosina.jpeg',
  'navidad · juguetes': 'descuento_juguete.jpeg',
  'navidad · pavos': 'desc_pav.jpeg',
  'navidad · pan de pascua': 'desc_pan_pascua.jpeg',
  'navidad · canastas': 'ahorro_seg_canasta.jpeg',
  'navidad · cerveza': 'bierdof_promo.jpeg',
  'incremento de frecuencia': 'acum_gana_25_desc.jpeg',
  'puntos club mas x3': 'acum_gana_25_desc.jpeg',
  'descuento del 10%': 'prox_compra_25_desc.jpeg',
  'descuento del 15%': 'prox_compra_25_desc.jpeg',
  'descuento del 20%': 'lim_cupon_25_desc.jpeg',
};

let availableFilesCache: Set<string> | null = null;

function getAvailableLocalFiles(): Set<string> {
  if (availableFilesCache) return availableFilesCache;
  try {
    const entries = fs.readdirSync(LOCAL_PROMOS_DIR);
    availableFilesCache = new Set(entries);
  } catch {
    availableFilesCache = new Set();
  }
  return availableFilesCache;
}

function selectLocalFilename(nombrePromocion: string, estadoRedencion?: string): string | null {
  const normalizedName = normalizeText(nombrePromocion);
  if (!normalizedName) return null;

  // 1. Coincidencia exacta
  const exact = EXACT_PROMO_IMAGE_MAP[normalizedName];
  if (exact) return exact;

  // 2. Objetivo de compra (diferencia si ya cumplió meta o está cerca)
  if (normalizedName === 'objetivo de compra') {
    const red = normalizeText(estadoRedencion || '');
    if (red.includes('cumple minimo') || red.includes('con redencion')) {
      return 'meta_cumplida.jpeg';
    }
    return 'Cerca_meta_25_desc.jpeg';
  }

  // 3. Cupones por categoría (Cupón · LECHE, Cupón · ACEITE, etc.)
  if (normalizedName.startsWith('cupon')) {
    return 'cupon_uso.jpeg';
  }

  // 4. Reglas por palabras clave como respaldo adicional
  if (normalizedName.includes('funda')) return 'funda_golosina.jpeg';
  if (normalizedName.includes('juguete')) return 'descuento_juguete.jpeg';
  if (normalizedName.includes('pavo')) return 'desc_pav.jpeg';
  if (normalizedName.includes('pan de pascua')) return 'desc_pan_pascua.jpeg';
  if (normalizedName.includes('canasta')) return 'ahorro_seg_canasta.jpeg';
  if (normalizedName.includes('cerveza')) return 'bierdof_promo.jpeg';
  if (normalizedName.includes('descuento')) return 'prox_compra_25_desc.jpeg';

  return null;
}

/**
 * Resuelve la URL de imagen para una promoción:
 * 1) Si Snowflake/CSV ya trae URL_IMAGEN (ej. URL de S3 en producción), se respeta tal cual.
 * 2) Si viene vacía, busca el arte local en backend/assets/promos/ acorde a NOMBRE_PROMOCION.
 * 3) Si no existe archivo local, devuelve '' para que la UI muestre el respaldo genérico TIA S.A.
 */
export function resolvePromoImageUrl(
  rawUrlImagen: string,
  nombrePromocion: string,
  estadoRedencion?: string
): string {
  const trimmed = (rawUrlImagen || '').trim();
  if (trimmed) {
    return trimmed;
  }

  const filename = selectLocalFilename(nombrePromocion, estadoRedencion);
  if (!filename) {
    return '';
  }

  const availableFiles = getAvailableLocalFiles();
  if (!availableFiles.has(filename)) {
    return '';
  }

  return `${env.publicBaseUrl}/api/assets/promos/${encodeURIComponent(filename)}`;
}
