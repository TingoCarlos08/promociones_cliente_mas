import fs from 'fs';
import http from 'http';
import https from 'https';
import path from 'path';
import { env } from '../config/env';

const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 10;

function downloadToFile(
  urlStr: string,
  destPath: string,
  redirectsLeft: number = MAX_REDIRECTS
): Promise<void> {
  return new Promise((resolve, reject) => {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(urlStr);
    } catch {
      reject(new Error(`CSV_DOWNLOAD_URL inválida: "${urlStr}"`));
      return;
    }

    const client = parsedUrl.protocol === 'https:' ? https : http;
    const req = client.get(parsedUrl, (res) => {
      const status = res.statusCode ?? 0;

      if (REDIRECT_STATUS_CODES.has(status) && res.headers.location) {
        res.resume();
        if (redirectsLeft <= 0) {
          reject(new Error('Demasiadas redirecciones al descargar el archivo CSV.'));
          return;
        }
        const nextUrl = new URL(res.headers.location, parsedUrl).toString();
        downloadToFile(nextUrl, destPath, redirectsLeft - 1).then(resolve, reject);
        return;
      }

      if (status < 200 || status >= 300) {
        res.resume();
        reject(new Error(`Error HTTP ${status} al descargar el CSV desde ${parsedUrl.origin}.`));
        return;
      }

      const contentType = String(res.headers['content-type'] || '').toLowerCase();
      if (contentType.includes('text/html')) {
        res.resume();
        reject(
          new Error(
            `La URL de descarga devolvió "${contentType}" en lugar de un CSV. Verifique que el enlace sea de descarga directa y pública.`
          )
        );
        return;
      }

      const tmpPath = `${destPath}.tmp`;
      const fileStream = fs.createWriteStream(tmpPath);

      res.pipe(fileStream);

      fileStream.on('finish', () => {
        fileStream.close((closeErr) => {
          if (closeErr) {
            fs.rmSync(tmpPath, { force: true });
            reject(closeErr);
            return;
          }
          try {
            fs.renameSync(tmpPath, destPath);
            resolve();
          } catch (renameErr) {
            fs.rmSync(tmpPath, { force: true });
            reject(renameErr);
          }
        });
      });

      const handleStreamError = (err: Error) => {
        fileStream.destroy();
        fs.rmSync(tmpPath, { force: true });
        reject(err);
      };

      res.on('error', handleStreamError);
      fileStream.on('error', handleStreamError);
    });

    req.on('error', (err) => {
      reject(new Error(`Error de red al descargar el CSV: ${err.message}`));
    });
  });
}

/**
 * Garantiza que el archivo CSV configurado en CSV_FILE_PATH exista en disco antes de iniciar el servidor.
 * Si no existe, lo descarga desde CSV_DOWNLOAD_URL creando los directorios necesarios.
 */
export async function ensureCsvFile(): Promise<void> {
  const targetPath = env.csvFilePath;

  if (fs.existsSync(targetPath)) {
    const stats = fs.statSync(targetPath);
    if (stats.isFile() && stats.size > 0) {
      console.log(`[CSV Init] Archivo local encontrado (${(stats.size / (1024 * 1024)).toFixed(2)} MB): ${targetPath}`);
      return;
    }
  }

  const downloadUrl = env.csvDownloadUrl;
  if (!downloadUrl) {
    throw new Error(
      `El archivo CSV no existe en "${targetPath}" y la variable de entorno CSV_DOWNLOAD_URL no está configurada.`
    );
  }

  const targetDir = path.dirname(targetPath);
  fs.mkdirSync(targetDir, { recursive: true });

  console.log(`[CSV Init] Archivo no encontrado en disco. Descargando hacia ${targetPath}...`);
  await downloadToFile(downloadUrl, targetPath);

  const downloadedStats = fs.statSync(targetPath);
  console.log(
    `[CSV Init] Descarga completada (${(downloadedStats.size / (1024 * 1024)).toFixed(2)} MB).`
  );
}
