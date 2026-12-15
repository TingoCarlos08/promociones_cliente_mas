export interface PromoBannerSpec {
  badge: string;
  headline: string;
  discount: string;
  subtitle: string;
  accentColor: string;
  bgStart: string;
  bgEnd: string;
  code: string;
}

const BANNERS: Record<string, PromoBannerSpec> = {
  'promo-riesgo-desc-15-20': {
    badge: 'BENEFICIO EXCLUSIVO CLIENTE TIA',
    headline: 'CUPÓN PERSONALIZADO EN TIENDA',
    discount: '15% al 20% DSCTO.',
    subtitle: 'Aplica en compras seleccionadas de supermercado y hogar presentando tu cédula en caja.',
    accentColor: '#FACC15',
    bgStart: '#E30613',
    bgEnd: '#99030C',
    code: 'PROMO_RIESGO_DESC_15_20',
  },
  'promo-club-mas-puntos-x3': {
    badge: 'FIDELIZACIÓN CLUB MÁS',
    headline: 'MULTIPLICA TUS PUNTOS',
    discount: 'PUNTOS x3',
    subtitle: 'Acumula triple puntaje Club Más en toda la categoría despensa, lácteos y cuidado personal.',
    accentColor: '#34D399',
    bgStart: '#0F172A',
    bgEnd: '#1E293B',
    code: 'PROMO_CLUB_MAS_PUNTOS_X3',
  },
  'promo-canasta-familiar-12': {
    badge: 'AHORRO CANASTA BÁSICA',
    headline: 'DESCUENTO DIRECTO EN CAJA',
    discount: '12% DSCTO.',
    subtitle: 'Válido en arroz, aceites, granos, avena y abarrotes esenciales de marcas participantes.',
    accentColor: '#FDE047',
    bgStart: '#B8050F',
    bgEnd: '#7F1D1D',
    code: 'PROMO_CANASTA_FAMILIAR_12',
  },
  'promo-bienvenida-app-10': {
    badge: 'CANAL DIGITAL TIA ONLINE',
    headline: 'BONO PRIMERA COMPRA APP',
    discount: '$10 OFF',
    subtitle: 'En pedidos desde $45 realizados por Tía Online o App Móvil con entrega a domicilio o retiro.',
    accentColor: '#38BDF8',
    bgStart: '#1E3A8A',
    bgEnd: '#172554',
    code: 'PROMO_BIENVENIDA_APP_10',
  },
  'promo-hogar-electro-25': {
    badge: 'ESPECIAL HOGAR Y ELECTRO',
    headline: 'RENUEVA TU HOGAR EN TIA',
    discount: '25% DSCTO.',
    subtitle: 'Descuento exclusivo en pequeños electrodomésticos, menaje de cocina y textiles seleccionados.',
    accentColor: '#FBBF24',
    bgStart: '#C8102E',
    bgEnd: '#6B0F1A',
    code: 'PROMO_HOGAR_ELECTRO_25',
  },
  'promo-frescos-finde-18': {
    badge: 'FRESCOS DE TEMPORADA',
    headline: 'FRUTAS, VERDURAS Y CÁRNICOS',
    discount: '18% DSCTO.',
    subtitle: 'Beneficio personalizado de fin de semana presentando tu cédula registrada en cualquier local Tía.',
    accentColor: '#4ADE80',
    bgStart: '#065F46',
    bgEnd: '#064E3B',
    code: 'PROMO_FRESCOS_FINDE_18',
  },
};

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function renderPromoBannerSvg(slug: string): string | null {
  const cleanSlug = slug.replace(/\.svg$/i, '').toLowerCase();
  const spec = BANNERS[cleanSlug];
  if (!spec) {
    return null;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450" role="img" aria-label="${escapeXml(spec.headline)}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${spec.bgStart}" />
      <stop offset="100%" stop-color="${spec.bgEnd}" />
    </linearGradient>
    <linearGradient id="shine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.14" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="800" height="450" rx="20" fill="url(#bgGrad)" />
  <circle cx="710" cy="70" r="190" fill="#FFFFFF" fill-opacity="0.06" />
  <circle cx="670" cy="390" r="150" fill="#000000" fill-opacity="0.16" />
  <path d="M0 0 L420 0 L280 450 L0 450 Z" fill="url(#shine)" />

  <!-- Top Corporate Brand Pill -->
  <rect x="44" y="38" width="128" height="40" rx="8" fill="#FFFFFF" />
  <text x="108" y="65" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="900" fill="#E30613" text-anchor="middle" letter-spacing="1">TIA S.A.</text>

  <!-- Campaign Badge -->
  <rect x="188" y="42" width="330" height="32" rx="16" fill="#000000" fill-opacity="0.28" stroke="${spec.accentColor}" stroke-opacity="0.65" stroke-width="1.5" />
  <text x="353" y="63" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="${spec.accentColor}" text-anchor="middle" letter-spacing="1.2">${escapeXml(spec.badge)}</text>

  <!-- Headline -->
  <text x="44" y="138" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" fill="#FFFFFF" fill-opacity="0.92" letter-spacing="0.8">${escapeXml(spec.headline)}</text>

  <!-- Main Discount Callout -->
  <text x="44" y="232" font-family="Arial, Helvetica, sans-serif" font-size="74" font-weight="900" fill="${spec.accentColor}" letter-spacing="-1">${escapeXml(spec.discount)}</text>

  <!-- Divider -->
  <rect x="44" y="262" width="110" height="5" rx="2.5" fill="#FFFFFF" fill-opacity="0.6" />

  <!-- Subtitle (two lines safely wrapped) -->
  <text x="44" y="308" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="500" fill="#FFFFFF" fill-opacity="0.95">${escapeXml(spec.subtitle.slice(0, 62))}</text>
  <text x="44" y="336" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="500" fill="#FFFFFF" fill-opacity="0.95">${escapeXml(spec.subtitle.slice(62).trim())}</text>

  <!-- Footer Code Strip -->
  <rect x="44" y="376" width="712" height="44" rx="10" fill="#000000" fill-opacity="0.32" />
  <text x="64" y="403" font-family="Consolas, 'Courier New', monospace" font-size="15" font-weight="700" fill="#FFFFFF" letter-spacing="0.8">CÓDIGO: ${escapeXml(spec.code)}</text>
  <text x="736" y="403" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="600" fill="#FFFFFF" fill-opacity="0.8" text-anchor="end">ALMACENES TÍA · ECUADOR</text>
</svg>`;
}
