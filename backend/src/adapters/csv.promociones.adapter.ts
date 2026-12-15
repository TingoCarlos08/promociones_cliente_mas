import fs from 'fs';
import { resolvePromoImageUrl } from '../assets/promoImageResolver';
import {
  CedulaEjemplo,
  EstadoVigencia,
  PromocionCliente,
} from '../types/promocion.types';
import { IPromocionesAdapter } from './promociones.adapter';

const CEDULA_10_DIGITS = /^\d{10}$/;

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function stripBom(value: string): string {
  return value.charCodeAt(0) === 0xfeff ? value.slice(1) : value;
}

function normalizeEstadoVigencia(raw: string): EstadoVigencia {
  const upper = raw.trim().toUpperCase();
  if (upper === 'VIGENTE' || upper === 'ACTIVA') {
    return 'VIGENTE';
  }
  return 'EXPIRADA';
}

function sortPromociones(items: PromocionCliente[]): PromocionCliente[] {
  return items.sort((a, b) => {
    if (a.ESTADO_VIGENCIA !== b.ESTADO_VIGENCIA) {
      return a.ESTADO_VIGENCIA === 'VIGENTE' ? -1 : 1;
    }
    const endDiff = (b.FECHA_FIN || '').localeCompare(a.FECHA_FIN || '');
    if (endDiff !== 0) return endDiff;
    return (b.FECHA_INICIO || '').localeCompare(a.FECHA_INICIO || '');
  });
}

/**
 * Adaptador local de alto rendimiento para exports CSV de Snowflake.
 * Construye un índice de byte-offsets por IDENTIFICACION al arrancar (1 sola pasada),
 * manteniendo bajo consumo de RAM incluso con archivos de cientos de MB y millones de filas.
 */
export class CsvPromocionesAdapter implements IPromocionesAdapter {
  public readonly sourceName = 'CSV' as const;

  private readonly filePath: string;
  private readonly index = new Map<string, number | number[]>();
  private headerMap = new Map<string, number>();
  private ejemplosCache: CedulaEjemplo[] = [];
  private initPromise: Promise<void>;

  constructor(filePath: string) {
    this.filePath = filePath;
    if (!fs.existsSync(this.filePath)) {
      throw new Error(
        `No se encontró el archivo CSV configurado en CSV_FILE_PATH: ${this.filePath}`
      );
    }
    this.initPromise = this.buildIndex();
  }

  private async buildIndex(): Promise<void> {
    const startMs = Date.now();
    let fileByteOffset = 0;
    let isFirstLine = true;
    let totalRows = 0;
    let carry: Buffer = Buffer.alloc(0);

    const stream = fs.createReadStream(this.filePath, {
      highWaterMark: 1024 * 1024, // 1 MB chunks para lectura secuencial rápida
    });

    const processLineBuffer = (lineBuf: Buffer, lineStartOffset: number) => {
      // Quitar CR final si es CRLF
      const cleanEnd =
        lineBuf.length > 0 && lineBuf[lineBuf.length - 1] === 0x0d
          ? lineBuf.length - 1
          : lineBuf.length;

      if (cleanEnd === 0) return;

      if (isFirstLine) {
        isFirstLine = false;
        const headerLine = stripBom(lineBuf.subarray(0, cleanEnd).toString('utf8'));
        const headers = parseCsvLine(headerLine).map((h) => h.trim().toUpperCase());
        headers.forEach((name, idx) => this.headerMap.set(name, idx));
        return;
      }

      // Extraer únicamente la primera columna (IDENTIFICACION) sin parsear toda la línea
      let commaIdx = lineBuf.indexOf(0x2c); // ','
      if (commaIdx === -1 || commaIdx > cleanEnd) {
        commaIdx = cleanEnd;
      }

      let rawId = lineBuf.subarray(0, commaIdx).toString('utf8').trim();
      if (rawId.startsWith('"') && rawId.endsWith('"')) {
        rawId = rawId.slice(1, -1).trim();
      }
      if (!rawId) return;

      totalRows++;
      const existing = this.index.get(rawId);
      if (existing === undefined) {
        this.index.set(rawId, lineStartOffset);
      } else if (typeof existing === 'number') {
        this.index.set(rawId, [existing, lineStartOffset]);
      } else {
        existing.push(lineStartOffset);
      }
    };

    await new Promise<void>((resolve, reject) => {
      stream.on('data', (chunk: string | Buffer) => {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        const combined = carry.length > 0 ? Buffer.concat([carry, buf]) : buf;
        const baseOffset = fileByteOffset - carry.length;

        let lineStart = 0;
        let nlIdx = combined.indexOf(0x0a, lineStart);
        while (nlIdx !== -1) {
          processLineBuffer(combined.subarray(lineStart, nlIdx), baseOffset + lineStart);
          lineStart = nlIdx + 1;
          nlIdx = combined.indexOf(0x0a, lineStart);
        }

        carry = lineStart < combined.length ? Buffer.from(combined.subarray(lineStart)) : Buffer.alloc(0);
        fileByteOffset += buf.length;
      });

      stream.on('end', () => {
        if (carry.length > 0) {
          processLineBuffer(carry, fileByteOffset - carry.length);
          carry = Buffer.alloc(0);
        }
        resolve();
      });

      stream.on('error', reject);
    });

    await this.buildEjemplosCache();

    const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(2);
    console.log(
      `[CSV Adapter] Índice listo en ${elapsedSec}s — ${totalRows.toLocaleString('es-EC')} filas | ${this.index.size.toLocaleString('es-EC')} clientes únicos`
    );
  }

  private async readLineAtOffset(fh: fs.promises.FileHandle, offset: number): Promise<string> {
    const chunkSize = 4096;
    const chunks: Buffer[] = [];
    let currentOffset = offset;

    while (true) {
      const buf = Buffer.allocUnsafe(chunkSize);
      const { bytesRead } = await fh.read(buf, 0, chunkSize, currentOffset);
      if (bytesRead === 0) break;

      const slice = buf.subarray(0, bytesRead);
      const nlIdx = slice.indexOf(0x0a);
      if (nlIdx !== -1) {
        const endIdx = nlIdx > 0 && slice[nlIdx - 1] === 0x0d ? nlIdx - 1 : nlIdx;
        chunks.push(slice.subarray(0, endIdx));
        break;
      }

      chunks.push(slice);
      currentOffset += bytesRead;
    }

    const full = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
    return full.toString('utf8');
  }

  private getCol(cols: string[], name: string, fallbackIndex: number): string {
    const idx = this.headerMap.get(name) ?? fallbackIndex;
    return (cols[idx] ?? '').trim();
  }

  private mapColsToPromocion(cols: string[], fallbackCedula: string): PromocionCliente {
    const nombrePromocion = this.getCol(cols, 'NOMBRE_PROMOCION', 1);
    const rawUrlImagen = this.getCol(cols, 'URL_IMAGEN', 2);
    const estadoRedencion = this.getCol(cols, 'ESTADO_REDENCION', 8);

    return {
      IDENTIFICACION: this.getCol(cols, 'IDENTIFICACION', 0) || fallbackCedula,
      NOMBRE_PROMOCION: nombrePromocion,
      URL_IMAGEN: resolvePromoImageUrl(rawUrlImagen, nombrePromocion, estadoRedencion),
      DESCRIPCION: this.getCol(cols, 'DESCRIPCION', 3),
      FECHA_ENVIO_MENSAJE: this.getCol(cols, 'FECHA_ENVIO_MENSAJE', 4),
      FECHA_INICIO: this.getCol(cols, 'FECHA_INICIO', 5),
      FECHA_FIN: this.getCol(cols, 'FECHA_FIN', 6),
      ESTADO_VIGENCIA: normalizeEstadoVigencia(this.getCol(cols, 'ESTADO_VIGENCIA', 7)),
      ESTADO_REDENCION: estadoRedencion,
      FECHA_REDENCION: this.getCol(cols, 'FECHA_REDENCION', 9),
      FACTURA_REDENCION: this.getCol(cols, 'FACTURA_REDENCION', 10),
      FECHA_ACTUALIZACION: this.getCol(cols, 'FECHA_ACTUALIZACION', 11),
    };
  }

  private async readPromocionesForId(cedula: string): Promise<PromocionCliente[]> {
    const entry = this.index.get(cedula);
    if (entry === undefined) {
      return [];
    }

    const offsets = typeof entry === 'number' ? [entry] : entry;
    const fh = await fs.promises.open(this.filePath, 'r');
    try {
      const items: PromocionCliente[] = [];
      for (const offset of offsets) {
        const line = await this.readLineAtOffset(fh, offset);
        if (!line) continue;
        const cols = parseCsvLine(line);
        items.push(this.mapColsToPromocion(cols, cedula));
      }
      return sortPromociones(items);
    } finally {
      await fh.close();
    }
  }

  /**
   * Selecciona automáticamente hasta 6 cédulas reales diversas del CSV para facilitar pruebas rápidas en el combobox.
   */
  private async buildEjemplosCache(): Promise<void> {
    const candidates: string[] = [];
    for (const [id, entry] of this.index.entries()) {
      if (!CEDULA_10_DIGITS.test(id)) continue;
      const provincia = Number(id.slice(0, 2));
      const provinciaValida = (provincia >= 1 && provincia <= 24) || provincia === 30;
      if (!provinciaValida) continue;

      if (Array.isArray(entry) && entry.length >= 2) {
        candidates.push(id);
        if (candidates.length >= 250) break;
      }
    }

    let conVigentesYExpiradas: CedulaEjemplo[] = [];
    let conRedencion: CedulaEjemplo[] = [];
    let soloVigentes: CedulaEjemplo[] = [];
    let soloExpiradas: CedulaEjemplo[] = [];

    for (const cedula of candidates) {
      if (
        conVigentesYExpiradas.length >= 2 &&
        conRedencion.length >= 2 &&
        soloVigentes.length >= 1 &&
        soloExpiradas.length >= 1
      ) {
        break;
      }

      const items = await this.readPromocionesForId(cedula);
      const vigentes = items.filter((p) => p.ESTADO_VIGENCIA === 'VIGENTE');
      const expiradas = items.filter((p) => p.ESTADO_VIGENCIA === 'EXPIRADA');
      const tieneFactura = items.some((p) => Boolean(p.FACTURA_REDENCION));

      if (tieneFactura && vigentes.length > 0 && conRedencion.length < 2) {
        conRedencion.push({
          cedula,
          nombreReferencial: `Cliente CSV · Con redención registrada`,
          escenario: `${vigentes.length} vigentes · ${expiradas.length} expiradas · Incluye factura de redención`,
          cantidadVigentes: vigentes.length,
          cantidadExpiradas: expiradas.length,
        });
      } else if (vigentes.length >= 2 && expiradas.length >= 1 && conVigentesYExpiradas.length < 2) {
        conVigentesYExpiradas.push({
          cedula,
          nombreReferencial: `Cliente CSV · Vigentes e historial`,
          escenario: `${vigentes.length} vigentes · ${expiradas.length} expiradas`,
          cantidadVigentes: vigentes.length,
          cantidadExpiradas: expiradas.length,
        });
      } else if (vigentes.length >= 1 && expiradas.length === 0 && soloVigentes.length < 1) {
        soloVigentes.push({
          cedula,
          nombreReferencial: `Cliente CSV · Solo vigentes`,
          escenario: `${vigentes.length} vigentes · 0 expiradas`,
          cantidadVigentes: vigentes.length,
          cantidadExpiradas: 0,
        });
      } else if (vigentes.length === 0 && expiradas.length >= 1 && soloExpiradas.length < 1) {
        soloExpiradas.push({
          cedula,
          nombreReferencial: `Cliente CSV · Solo historial expirado`,
          escenario: `0 vigentes · ${expiradas.length} expiradas`,
          cantidadVigentes: 0,
          cantidadExpiradas: expiradas.length,
        });
      }
    }

    this.ejemplosCache = [
      ...conRedencion,
      ...conVigentesYExpiradas,
      ...soloVigentes,
      ...soloExpiradas,
    ];
  }

  public async getPromocionesByCedula(cedula: string): Promise<PromocionCliente[]> {
    await this.initPromise;
    return this.readPromocionesForId(cedula.trim());
  }

  public async getCedulasEjemplo(): Promise<CedulaEjemplo[]> {
    await this.initPromise;
    return this.ejemplosCache;
  }
}
