# PWA: Gestor de Vehículo Personal

## Descripción General
Construye una Progressive Web App (PWA) completa para el seguimiento y gestión de un vehículo personal (coche). La app es para uso exclusivo de un único usuario y un único vehículo. Debe funcionar completamente offline una vez instalada.

---

## Stack Tecnológico

- **Framework**: Vite + React 18 + TypeScript
- **Estilos**: Tailwind CSS v3
- **Componentes UI**: shadcn/ui (donde aplique)
- **Estado global**: Zustand
- **Routing**: React Router v6
- **Base de datos local**: IndexedDB con Dexie.js (NO localStorage — necesario para soportar archivos binarios como fotos y PDFs)
- **OCR**: Tesseract.js (reconocimiento de texto en imágenes, ejecutado íntegramente en el navegador, sin servidor)
- **Gráficas**: Recharts
- **PWA**: vite-plugin-pwa con Workbox
- **Idioma de la interfaz**: Español (España)
- **Iconos**: Lucide React

---

## Despliegue
- Hosting compartido con cPanel, sin acceso a terminal ni SSH
- El output del build (`dist/`) se subirá manualmente vía FTP o gestor de archivos de cPanel
- Subdominio: `coche.rleague.es` (HTTPS disponible vía Let's Encrypt en cPanel)
- Configurar correctamente el `.htaccess` para SPA (redirigir todo a `index.html`) y para los headers de caché del service worker
- El service worker debe registrarse correctamente bajo HTTPS

---

## Diseño y UX

### Tema Visual
Usa las skills `/frontend-design` y `/theme-factory` para diseñar la identidad visual:
- **Modo oscuro por defecto** con opción de modo claro (toggle persistente en preferencias)
- Estética moderna, limpia, con personalidad propia — evita el look genérico de "app de gestión"
- Paleta con un acento marcado (sugerencia: azul eléctrico o naranja ámbar sobre fondos neutros oscuros)
- Tipografía distintiva (evitar Inter, Roboto, Arial) — algo como Geist, Space Grotesk, DM Sans o similar
- Mobile-first: la UI principal está diseñada para uso en móvil (375px base), pero es completamente usable en escritorio

### Navegación
- Bottom navigation bar fija en móvil (4-5 secciones principales)
- Sidebar colapsable en escritorio
- Animaciones suaves y transiciones entre vistas (Framer Motion o CSS transitions)

### Principios UX
- Acciones frecuentes accesibles en máximo 2 taps
- Feedback inmediato en todas las acciones (toasts, estados de carga)
- Formularios con validación en tiempo real
- Confirmación antes de eliminar cualquier registro
- Empty states con ilustraciones simples y CTA claro

---

## Estructura de Datos (Dexie.js / IndexedDB)

### `vehicle`
```ts
{
  id: number
  make: string             // Marca
  model: string            // Modelo
  year: number             // Año
  licensePlate: string     // Matrícula
  vin?: string             // Número de bastidor
  fuelType: 'gasolina' | 'diesel' | 'eléctrico' | 'híbrido'
  currentOdometer: number  // Km actuales del cuentakilómetros
  color?: string
  photo?: Blob             // Foto del vehículo
  createdAt: Date
  updatedAt: Date
}
```

### `maintenanceRecords`
```ts
{
  id: number
  type: MaintenanceType    // ver enum abajo
  date: Date
  odometer: number         // Km en el momento del registro
  cost?: number            // Coste en euros
  provider?: string        // Taller / proveedor
  notes?: string
  nextDueDate?: Date       // Próxima fecha prevista
  nextDueOdometer?: number // Próximos km previstos
  attachments: Attachment[] // Fotos y PDFs
  createdAt: Date
  updatedAt: Date
}

type MaintenanceType =
  | 'cambio_aceite'
  | 'revision_general'
  | 'filtro_aire'
  | 'filtro_combustible'
  | 'pastillas_freno'
  | 'neumaticos'
  | 'bateria'
  | 'distribucion'
  | 'itv'
  | 'seguro'
  | 'averia'
  | 'otro'
```

### `odometer_readings`
```ts
{
  id: number
  value: number  // Km registrados
  date: Date
  notes?: string
  photo?: Blob   // Foto del cuentakilómetros (captura OCR)
}
```

### `fuel_records`
```ts
{
  id: number
  date: Date
  odometer: number
  liters: number
  pricePerLiter: number
  totalCost: number
  fuelStation?: string
  fullTank: boolean
  receipt?: Blob
}
```

### `Attachment`
```ts
{
  id: string     // UUID
  name: string
  type: 'image' | 'pdf'
  data: Blob
  size: number
  createdAt: Date
}
```

---

## Vistas y Funcionalidades

### 1. Dashboard (Inicio)
- Tarjeta resumen del vehículo (foto, nombre, matrícula, km actuales)
- Alertas activas: revisiones próximas por fecha o km (dentro de los próximos 30 días o 500 km)
- Último cambio de aceite: fecha y km restantes estimados para el próximo
- Próxima ITV
- Últimos 3 registros de cualquier tipo (actividad reciente)
- Botón flotante (+) para acción rápida: añadir registro
- Estadística rápida: gasto total este mes / este año

### 2. Mantenimiento
- Listado cronológico de todos los registros de mantenimiento
- Filtros por tipo (categorías con pills/chips)
- Buscador por texto
- Cada tarjeta muestra: tipo, fecha, km, coste, proveedor, estado de próxima revisión
- Al pulsar → detalle completo con adjuntos visualizables
- FAB para añadir nuevo registro

#### Formulario de Registro de Mantenimiento
- Tipo (selector con iconos por categoría)
- Fecha (datepicker nativo)
- Km actuales en el momento
- Coste (euros)
- Taller / proveedor
- Notas libres
- Próxima revisión: fecha Y/O km (ambos opcionales)
- Adjuntar archivos:
  - Botón "Hacer foto" → abre cámara del dispositivo
  - Botón "Subir archivo" → selector de archivos (jpg, png, pdf)
  - **OCR automático**: si se adjunta una foto, ofrecer botón "Reconocer texto con IA" que ejecute Tesseract.js y extraiga texto relevante (número de factura, fecha, importe) y permita al usuario confirmar/editar antes de rellenar los campos

### 3. Kilometraje
- Historial de lecturas del odómetro en línea de tiempo
- Gráfica de evolución de km por mes (Recharts, área)
- Estimación de km/mes y km/año basada en histórico
- FAB para añadir lectura

#### Formulario de Lectura de Odómetro
- Valor en km (input numérico)
- Fecha (por defecto hoy)
- Notas opcionales
- **Opción OCR**: botón "Fotografiar cuentakilómetros":
  1. Abre cámara del dispositivo
  2. Captura la foto
  3. Tesseract.js procesa la imagen y detecta el número del cuentakilómetros
  4. Muestra el número detectado con la imagen en miniatura para que el usuario confirme o corrija
  5. Al confirmar, rellena el campo automáticamente y guarda la foto como adjunto

### 4. Combustible
- Historial de repostajes con fecha, litros, precio/L, coste total
- Gráfica de evolución del precio por litro
- Cálculo automático de consumo medio (L/100km) entre repostajes completos
- FAB para añadir repostaje

### 5. Estadísticas / Análisis
- Gasto total por categoría de mantenimiento (gráfica de barras o donut)
- Gasto mensual acumulado (gráfica de línea o barras)
- Consumo de combustible a lo largo del tiempo
- Km recorridos por mes
- Coste total del vehículo (mantenimiento + combustible)
- Selector de periodo: este mes / este año / todo el historial

### 6. Mi Vehículo
- Foto del coche (editable, con opción de cámara)
- Datos del vehículo (todos editables)
- Actualización manual de km actuales
- Toggle modo oscuro / claro

### 7. Ajustes / Exportar
- **Exportar datos**:
  - JSON completo (todos los registros + metadatos, sin adjuntos binarios)
  - CSV de mantenimiento
  - CSV de combustible
- **Importar datos**: importar JSON previamente exportado (con aviso de que sobreescribe)
- **Notificaciones locales**: configurar recordatorios. Al abrir la app, comprobar si hay revisiones próximas (por fecha o km) y mostrar notificación del sistema mediante la Web Notifications API (el usuario debe conceder permiso). No requiere servidor.
- Sobre la app (versión, información)

---

## PWA Requirements

- `manifest.json` completo:
  - `name`: "Car"
  - `short_name`: "Car"
  - `start_url`: "/"
  - `display`: "standalone"
  - `theme_color` y `background_color` acordes al tema oscuro
  - Iconos en todos los tamaños necesarios (192, 512, maskable)
- Service Worker con Workbox (vite-plugin-pwa):
  - Cache-first para assets estáticos
  - Network-first para navegación
  - Funcionamiento completo offline tras primera carga
- Splash screen en iOS y Android

---

## Archivos de Configuración

### `.htaccess` (para hosting compartido Apache)
```apache
Options -MultiViews
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^ index.html [QSA,L]

# Headers para service worker
<FilesMatch "sw\.js$">
  Header set Cache-Control "no-cache"
  Header set Service-Worker-Allowed "/"
</FilesMatch>

# Cache para assets
<FilesMatch "\.(js|css|png|jpg|svg|woff2)$">
  Header set Cache-Control "max-age=31536000, immutable"
</FilesMatch>
```

### `vite.config.ts`
Configurar `base: '/'`, output a `dist/`, y vite-plugin-pwa con Workbox.

---

## Estructura de Carpetas Sugerida

```
src/
├── components/
│   ├── ui/              # shadcn/ui base components
│   ├── forms/           # Formularios específicos
│   ├── charts/          # Wrappers de Recharts
│   └── shared/          # Layout, Navigation, etc.
├── pages/               # Vistas principales (router)
├── store/               # Zustand stores
├── db/                  # Dexie.js schema y helpers
├── lib/
│   ├── ocr.ts           # Wrapper de Tesseract.js
│   ├── export.ts        # Lógica de exportación
│   └── notifications.ts # Web Notifications API
├── types/               # TypeScript types/interfaces
└── hooks/               # Custom React hooks
```

---

## Notas de Implementación

1. **OCR con Tesseract.js**: cargar el worker de Tesseract de forma lazy (solo cuando el usuario active la función) para no penalizar el tiempo de carga inicial. Usar idioma `spa` (español) como principal y `eng` como fallback. Para el cuentakilómetros, aplicar un filtro previo que limite el reconocimiento a dígitos (`tessedit_char_whitelist: '0123456789'`).

2. **Adjuntos**: almacenar los Blobs directamente en IndexedDB (Dexie). Generar URLs temporales con `URL.createObjectURL()` para previsualización y liberarlas con `URL.revokeObjectURL()` al desmontar.

3. **Notificaciones**: solicitar permiso al usuario en los Ajustes, no al arrancar la app. La comprobación de alertas se ejecuta en el hook inicial de la app (`useEffect` al montar). Si hay revisiones dentro de los próximos 30 días o a menos de 500 km, disparar una notificación via `new Notification()`.

4. **Modo oscuro**: implementar con la clase `dark` en el `<html>` y la variante `dark:` de Tailwind. Persistir preferencia en localStorage.

5. **Diseño**: aplicar `/frontend-design` y `/theme-factory` para generar la paleta y tipografía antes de implementar componentes.
