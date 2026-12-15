import { env } from '../config/env';
import { CedulaEjemplo, PromocionCliente } from '../types/promocion.types';
import { IPromocionesAdapter } from './promociones.adapter';

function addDaysToDateOnly(base: Date, offsetDays: number): string {
  const copy = new Date(base.getTime());
  copy.setDate(copy.getDate() + offsetDays);
  const yyyy = copy.getFullYear();
  const mm = String(copy.getMonth() + 1).padStart(2, '0');
  const dd = String(copy.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildSentTimestamp(base: Date, offsetDays: number, hours: number, minutes: number): string {
  const copy = new Date(base.getTime());
  copy.setDate(copy.getDate() + offsetDays);
  copy.setHours(hours, minutes, 0, 0);
  return copy.toISOString();
}

function bannerUrl(slug: string): string {
  return `${env.publicBaseUrl}/api/assets/promos/${slug}.svg`;
}

function buildMockDataset(): PromocionCliente[] {
  const now = new Date();
  const corte = `${addDaysToDateOnly(now, 0)} 00:00:00.000`;

  return [
    {
      IDENTIFICACION: '0912345678',
      NOMBRE_PROMOCION: 'Descuento del 15% - Retención',
      URL_IMAGEN: bannerUrl('promo-riesgo-desc-15-20'),
      DESCRIPCION:
        'Beneficio de retención personalizada: 15% de descuento en compras desde $25 y 20% de descuento en compras superiores a $45 presentando su cédula en caja.',
      FECHA_ENVIO_MENSAJE: buildSentTimestamp(now, -2, 9, 35),
      FECHA_INICIO: addDaysToDateOnly(now, -3),
      FECHA_FIN: addDaysToDateOnly(now, 2),
      ESTADO_VIGENCIA: 'VIGENTE',
      ESTADO_REDENCION: 'SIN REDENCIÓN REGISTRADA',
      FECHA_REDENCION: '',
      FACTURA_REDENCION: '',
      FECHA_ACTUALIZACION: corte,
    },
    {
      IDENTIFICACION: '0912345678',
      NOMBRE_PROMOCION: 'Puntos Club Más x3',
      URL_IMAGEN: bannerUrl('promo-club-mas-puntos-x3'),
      DESCRIPCION:
        'Acumula triple puntaje Club Más en toda la sección de despensa, lácteos, panadería y cuidado personal en locales Almacenes Tía a nivel nacional.',
      FECHA_ENVIO_MENSAJE: buildSentTimestamp(now, -4, 14, 15),
      FECHA_INICIO: addDaysToDateOnly(now, -5),
      FECHA_FIN: addDaysToDateOnly(now, 12),
      ESTADO_VIGENCIA: 'VIGENTE',
      ESTADO_REDENCION: 'CON REDENCIÓN EN FACTURA',
      FECHA_REDENCION: addDaysToDateOnly(now, -1),
      FACTURA_REDENCION: '001-012-004892145',
      FECHA_ACTUALIZACION: corte,
    },
    {
      IDENTIFICACION: '0912345678',
      NOMBRE_PROMOCION: 'Incremento de frecuencia',
      URL_IMAGEN: '',
      DESCRIPCION:
        'Resumen mensual de descuentos sucesivos. Verificar la fase otorgada.',
      FECHA_ENVIO_MENSAJE: '',
      FECHA_INICIO: addDaysToDateOnly(now, -45),
      FECHA_FIN: addDaysToDateOnly(now, -15),
      ESTADO_VIGENCIA: 'EXPIRADA',
      ESTADO_REDENCION: 'CON REDENCIÓN EN EL GRUPO',
      FECHA_REDENCION: addDaysToDateOnly(now, -20),
      FACTURA_REDENCION: '001-012-004710023',
      FECHA_ACTUALIZACION: corte,
    },
    {
      IDENTIFICACION: '1723456789',
      NOMBRE_PROMOCION: 'Navidad · FUNDAS NAVIDENAS',
      URL_IMAGEN: '',
      DESCRIPCION:
        'Lleva 6 fundas navideñas iguales de las participantes y paga 5.',
      FECHA_ENVIO_MENSAJE: '',
      FECHA_INICIO: addDaysToDateOnly(now, -2),
      FECHA_FIN: addDaysToDateOnly(now, 10),
      ESTADO_VIGENCIA: 'VIGENTE',
      ESTADO_REDENCION: 'SIN REDENCIÓN REGISTRADA',
      FECHA_REDENCION: '',
      FACTURA_REDENCION: '',
      FECHA_ACTUALIZACION: corte,
    },
    {
      IDENTIFICACION: '0998765432',
      NOMBRE_PROMOCION: 'Objetivo de compra',
      URL_IMAGEN: '',
      DESCRIPCION:
        'Campaña anterior finalizada para validar historial de promociones expiradas.',
      FECHA_ENVIO_MENSAJE: '',
      FECHA_INICIO: addDaysToDateOnly(now, -45),
      FECHA_FIN: addDaysToDateOnly(now, -15),
      ESTADO_VIGENCIA: 'EXPIRADA',
      ESTADO_REDENCION: 'SIN COMPRA REGISTRADA QUE CUMPLA EL MÍNIMO',
      FECHA_REDENCION: '',
      FACTURA_REDENCION: '',
      FECHA_ACTUALIZACION: corte,
    },
  ];
}

const CEDULAS_EJEMPLO: CedulaEjemplo[] = [
  {
    cedula: '0912345678',
    nombreReferencial: 'María Fernanda Vera (Guayaquil)',
    escenario: '2 vigentes · 1 expirada · Incluye redención con factura',
    cantidadVigentes: 2,
    cantidadExpiradas: 1,
  },
  {
    cedula: '1723456789',
    nombreReferencial: 'Carlos Andrés Cevallos (Quito)',
    escenario: '1 vigente · Campaña navideña sin imagen',
    cantidadVigentes: 1,
    cantidadExpiradas: 0,
  },
  {
    cedula: '0998765432',
    nombreReferencial: 'Lucía Gabriela Castro (Guayaquil)',
    escenario: '0 vigentes · 1 expirada (historial)',
    cantidadVigentes: 0,
    cantidadExpiradas: 1,
  },
];

export class MockPromocionesAdapter implements IPromocionesAdapter {
  public readonly sourceName = 'MOCK' as const;

  private async simulateNetworkLatency(): Promise<void> {
    const ms = Math.max(0, env.mockLatencyMs);
    if (ms > 0) {
      await new Promise((resolve) => setTimeout(resolve, ms));
    }
  }

  public async getPromocionesByCedula(cedula: string): Promise<PromocionCliente[]> {
    await this.simulateNetworkLatency();
    const dataset = buildMockDataset();

    return dataset
      .filter((item) => item.IDENTIFICACION === cedula)
      .sort((a, b) => {
        if (a.ESTADO_VIGENCIA !== b.ESTADO_VIGENCIA) {
          return a.ESTADO_VIGENCIA === 'VIGENTE' ? -1 : 1;
        }
        return (b.FECHA_FIN || '').localeCompare(a.FECHA_FIN || '');
      });
  }

  public async getCedulasEjemplo(): Promise<CedulaEjemplo[]> {
    return CEDULAS_EJEMPLO;
  }
}
