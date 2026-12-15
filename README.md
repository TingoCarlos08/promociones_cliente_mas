# TIA S.A. | MIS — Promociones Personalizadas por Cliente

Módulo empresarial portable y embebible para la consulta operativa de **Promociones personalizadas por cliente** dentro del ecosistema **MIS** de **Almacenes Tía (TIA S.A. - Ecuador)**.

---

## 1. Arquitectura y Decisiones Técnicas

El proyecto está diseñado bajo un enfoque **agnóstico al stack del portal contenedor (MIS)**, separando responsabilidades en dos capas:

- **`frontend/` (SPA Portable y Embebible):** React 18 + Vite 6 + TypeScript + Tailwind CSS con la paleta corporativa oficial de **TIA S.A.** (`#E30613`, `#B8050F`, `#F4F6F9`, `#1E293B`, `#64748B`, `#E2E8F0`, `#10B981`).
  - Soporta montaje en raíz (`/`) o bajo cualquier subruta de MIS mediante `VITE_BASE_PATH` en `vite.config.ts`.
  - Soporta **modo embebido** mediante `?embed=true` para ocultar la cabecera institucional de MIS cuando se incrusta en un `<iframe>` o contenedor host.
- **`backend/` (BFF / Capa de Datos):** Node.js + Express + TypeScript que expone `GET /api/promociones?cedula={cedula}` y protege credenciales usando el **Patrón Adaptador** controlado por `DATA_SOURCE=MOCK | SNOWFLAKE`:
  - `MockPromocionesAdapter` (activo por defecto, latencia simulada ~300ms, artes promocionales SVG corporativos integrados).
  - `SnowflakePromocionesAdapter` (implementado con `snowflake-sdk` y consulta SQL parametrizada `WHERE CEDULA = :1 AND ESTADO = 'ACTIVA'`).

```text
modulo_mis_consulta/
├── package.json              # Orquestador raíz (concurrently: BFF + Frontend)
├── backend/                  # Node.js + Express + TypeScript + Adaptadores Mock/Snowflake
│   ├── .env                  # Configuración activa (DATA_SOURCE=MOCK por defecto)
│   ├── .env.example          # Plantilla con credenciales Snowflake
│   └── src/
│       ├── adapters/         # Interfaz, Factory, MockPromocionesAdapter y SnowflakePromocionesAdapter
│       ├── assets/           # Generador de banners promocionales SVG corporativos TIA S.A.
│       ├── config/           # Configuración tipada de variables de entorno
│       ├── routes/           # Endpoints REST (/api/promociones, /api/promociones/ejemplos)
│       └── types/            # Contrato estricto alineado a columnas de Snowflake
└── frontend/                 # React + Vite + TypeScript + Tailwind CSS
    ├── vite.config.ts        # base: process.env.VITE_BASE_PATH || '/'
    └── src/
        ├── components/       # MisHeader, CedulaCombobox, PromocionesActivasSection, Modal, States
        ├── hooks/            # useEmbedMode (?embed=true)
        ├── services/         # Cliente REST desacoplado hacia el BFF
        ├── types/            # Contratos TypeScript espejo de Snowflake
        └── utils/            # Validadores (10 dígitos Ecuador) y formateadores de fecha/alertas
```

---

## 2. Requisitos e Inicio Rápido (Un Solo Comando)

### Requisitos previos
- **Node.js** `>= 18.x` y **npm** `>= 9.x`.

### Instalación y ejecución
Desde la carpeta raíz del proyecto:

```bash
# 1. Instalar dependencias de raíz, backend y frontend
npm run install:all

# 2. Levantar Backend BFF (puerto 3001) y Frontend (puerto 5173) simultáneamente
npm run dev
```

> **Nota para Windows PowerShell:** Si la política de ejecución de scripts de Windows bloquea `npm.ps1` (`PSSecurityException`), ejecuta los comandos usando `npm.cmd` (ej. `npm.cmd run install:all` y `npm.cmd run dev`) o usa `CMD` / Git Bash.

Una vez iniciado, abre en el navegador:
- **Vista completa MIS:** `http://localhost:5173/`
- **Vista modo embebido (sin barra superior MIS):** `http://localhost:5173/?embed=true`
- **Healthcheck del BFF:** `http://localhost:3001/api/health`

---

## 3. Guía de Cédulas de Ejemplo para Demostración (`DATA_SOURCE=MOCK`)

En el campo **"Cédula"** puedes **escribir manualmente** cualquier cédula ecuatoriana válida de 10 dígitos o **desplegar el combobox interactivo** para probar con un clic cualquiera de estos escenarios preconfigurados:

| Cédula | Cliente Referencial | Activas | Escenario que demuestra |
| :--- | :--- | :-: | :--- |
| **`0912345678`** | María Fernanda Vera (Guayaquil) | **3** | Incluye **`PROMO_RIESGO_DESC_15_20`** con imagen funcional ampliable y alerta sutil de vencimiento próximo (`< 3 días`). |
| **`1723456789`** | Carlos Andrés Cevallos (Quito) | **2** | Múltiples campañas vigentes (`PROMO_HOGAR_ELECTRO_25` y `PROMO_FRESCOS_FINDE_18`). |
| **`0923456780`** | Diana Carolina Mendoza (Durán) | **1** | Cliente con campaña única activa (`PROMO_BIENVENIDA_APP_10`). |
| **`1801234567`** | Jorge Luis Paredes (Ambato) | **1** | Caso individual exclusivo con **`PROMO_RIESGO_DESC_15_20`**. |
| **`1304567892`** | Rosa Elena Zambrano (Manta) | **3** | Cliente frecuente Club Más con 3 promociones y alerta por vencer. |
| **`0102345675`** | Esteban Patricio Mora (Cuenca) | **2** | **Prueba de resiliencia visual:** 1 promoción con `URL_IMAGEN` vacía y 1 con URL no disponible (`404`) mostrando respaldo corporativo TIA S.A. sin romper la tabla, más vencimiento mañana. |
| **`0998765432`** | Lucía Gabriela Castro (Guayaquil) | **0** | Cliente sin campañas vigentes (solo históricas `INACTIVA`) → muestra el estado `"El cliente no tiene promociones activas"`. |

---

## 4. Integración y Portabilidad dentro de MIS

### A. Modo Embebido (`?embed=true`)
Para incrustar el módulo dentro del marco principal del sistema MIS (por ejemplo mediante un `<iframe>`), añade el parámetro `?embed=true`:

```html
<iframe
  src="https://mis.tia.com.ec/promociones/?embed=true"
  title="Promociones Personalizadas por Cliente"
  style="width: 100%; min-height: 720px; border: 0;"
></iframe>
```
Esto oculta automáticamente la cabecera superior **TIA S.A. | MIS** y compacta los márgenes contenedores.

### B. Despliegue bajo Subruta (`VITE_BASE_PATH`)
Si el módulo se sirve bajo una subruta como `/mis/promociones/`, compila el frontend definiendo `VITE_BASE_PATH`:

```bash
# PowerShell (Windows)
$env:VITE_BASE_PATH="/mis/promociones/"; npm --prefix frontend run build

# Bash (Linux / CI)
VITE_BASE_PATH=/mis/promociones/ npm --prefix frontend run build
```

---

## 5. Activación de Conexión a Snowflake

El frontend **no requiere ningún cambio** para pasar de Mock a Snowflake. Toda la conmutación ocurre en `backend/.env`:

1. Abre `backend/.env` (puedes guiarte con `backend/.env.example`).
2. Cambia `DATA_SOURCE=SNOWFLAKE` y completa las credenciales de servicio:

```env
PORT=3001
DATA_SOURCE=SNOWFLAKE

SNOWFLAKE_ACCOUNT=tia_ecuador.us-east-1
SNOWFLAKE_USER=SVC_MIS_PROMOCIONES
SNOWFLAKE_PASSWORD=tu_secreto_seguro
SNOWFLAKE_WAREHOUSE=WH_MIS_OPERACIONES
SNOWFLAKE_DATABASE=DB_COMERCIAL_TIA
SNOWFLAKE_SCHEMA=CRM_PROMOCIONES
SNOWFLAKE_ROLE=ROLE_MIS_READONLY
SNOWFLAKE_TABLE=VW_PROMOCIONES_PERSONALIZADAS_CLIENTE
```

3. Reinicia el servidor BFF (`npm run dev` o `npm start`). La cabecera MIS actualizará automáticamente el indicador a **`Fuente: SNOWFLAKE`**.

### Contrato de Columnas Esperado en Snowflake
La tabla o vista configurada en `SNOWFLAKE_TABLE` debe exponer las siguientes columnas:

| Columna Snowflake | Tipo Esperado | Uso en el Módulo |
| :--- | :--- | :--- |
| `CEDULA` | `VARCHAR(10)` | Filtro parametrizado (`WHERE CEDULA = :1`) |
| `CODIGO_PROMO` | `VARCHAR` | Código destacado de campaña (ej. `PROMO_RIESGO_DESC_15_20`) |
| `URL_IMAGEN` | `VARCHAR` | URL de miniatura y vista previa en modal |
| `DESCRIPCION` | `VARCHAR` | Texto completo del beneficio o mecánica |
| `FECHA_ENVIO_MENSAJE` | `TIMESTAMP_NTZ` / `TIMESTAMP_TZ` | Formateado en UI como `DD/MM/YYYY HH:mm` |
| `FECHA_INICIO` | `DATE` | Formateado en UI como `DD/MM/YYYY` |
| `FECHA_FIN` | `DATE` | Formateado en UI como `DD/MM/YYYY` + alerta si vence en `< 3 días` |
| `ESTADO` | `VARCHAR` | Filtrado estricto `AND ESTADO = 'ACTIVA'` |
