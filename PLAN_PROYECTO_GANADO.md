# 🐄 Sistema de Control de Ganado — Plan de Proyecto

## Contexto
Sistema web (PWA) para el control de ganado de una finca familiar en Guatemala.
Mi papá lleva todo en libreta y quiero digitalizarle el proceso.
El sistema debe funcionar desde el teléfono como una app instalable.

---

## Stack Tecnológico
- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS
- **Backend/DB:** Supabase (PostgreSQL + Auth + Storage)
- **PWA:** vite-plugin-pwa (service worker, manifest, instalable)
- **Routing:** React Router v6
- **Estado:** Zustand o React Context (ligero, sin Redux)
- **Fotos:** Supabase Storage (bucket "fotos-ganado")
- **Deploy:** Vercel o Netlify (gratis)

---

## Modelo de Base de Datos (Supabase/PostgreSQL)

### Tabla: vacas
```sql
CREATE TABLE vacas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre VARCHAR(100),
  numero_arete VARCHAR(50) UNIQUE NOT NULL,
  raza VARCHAR(100),
  fecha_nacimiento DATE,
  fecha_ingreso DATE DEFAULT CURRENT_DATE,
  sexo VARCHAR(10) CHECK (sexo IN ('hembra', 'macho')),
  estado VARCHAR(20) DEFAULT 'activa' CHECK (estado IN ('activa', 'vendida', 'muerta', 'descartada')),
  madre_id UUID REFERENCES vacas(id),
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Tabla: partos
```sql
CREATE TABLE partos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vaca_id UUID REFERENCES vacas(id) ON DELETE CASCADE NOT NULL,
  fecha_parto DATE NOT NULL,
  resultado VARCHAR(20) CHECK (resultado IN ('exitoso', 'aborto', 'muerta_cria', 'complicaciones')),
  cria_id UUID REFERENCES vacas(id),
  observaciones TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Tabla: fotos
```sql
CREATE TABLE fotos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vaca_id UUID REFERENCES vacas(id) ON DELETE CASCADE NOT NULL,
  url_foto TEXT NOT NULL,
  fecha_captura DATE DEFAULT CURRENT_DATE,
  descripcion VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Tabla: eventos_salud
```sql
CREATE TABLE eventos_salud (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vaca_id UUID REFERENCES vacas(id) ON DELETE CASCADE NOT NULL,
  tipo VARCHAR(30) CHECK (tipo IN ('vacunacion', 'desparasitacion', 'tratamiento', 'revision', 'otro')),
  fecha DATE NOT NULL,
  producto VARCHAR(200),
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Pantallas principales (Mobile-First)

### 1. Login simple
- Auth con email/password via Supabase Auth
- Solo 1 usuario (mi papá), pero dejarlo preparado por si se agregan más

### 2. Dashboard / Inicio
- Total de vacas activas
- Partos recientes (últimos 30 días)
- Próximos partos estimados (gestación = ~283 días desde último servicio)
- Acceso rápido a "Agregar vaca" y "Registrar parto"

### 3. Lista de vacas
- Cards con foto thumbnail, nombre, número de arete, estado
- Búsqueda por nombre o número de arete
- Filtros: estado (activa/vendida/muerta), sexo
- Botón flotante (+) para agregar nueva vaca

### 4. Detalle de vaca
- Foto principal grande (con opción de ver todas las fotos)
- Datos generales (nombre, arete, raza, edad, estado)
- Tabs o secciones:
  - **Partos:** historial de partos con fecha y resultado
  - **Salud:** vacunas, desparasitaciones, tratamientos
  - **Fotos:** galería de fotos
  - **Genealogía:** madre y crías
- Botones de acción: editar, agregar parto, agregar evento salud, tomar foto

### 5. Formulario: Agregar/Editar vaca
- Campos del modelo de datos
- Captura de foto directa desde cámara del teléfono (input type="file" accept="image/*" capture="environment")
- Selector de madre (dropdown buscable con vacas existentes)

### 6. Formulario: Registrar parto
- Seleccionar vaca madre
- Fecha del parto
- Resultado
- Opción de registrar la cría como nueva vaca automáticamente
- Observaciones

### 7. Formulario: Evento de salud
- Seleccionar vaca
- Tipo de evento
- Fecha, producto usado, notas

---

## Diseño UI/UX

### Principios
- **Mobile-first** — el usuario principal usa teléfono en el campo
- **Botones grandes** — dedos gruesos, a veces con guantes
- **Tipografía clara** — mínimo 16px para texto, buena legibilidad al sol
- **Colores:** tonos verdes y tierra (contexto rural/ganadero)
- **Navegación inferior** tipo tab bar: Inicio | Ganado | Agregar | Salud

### Paleta sugerida
- Primary: verde oscuro (#2D5016)
- Secondary: marrón tierra (#8B6914)
- Background: crema suave (#F5F0E8)
- Cards: blanco
- Accent: naranja para alertas/CTAs (#E8713A)

---

## Funcionalidad de fotos
- Usar `<input type="file" accept="image/*" capture="environment">` para acceso directo a cámara
- Comprimir imagen en el frontend antes de subir (usar browser-image-compression)
- Subir a Supabase Storage bucket "fotos-ganado"
- Guardar URL pública en tabla `fotos`
- Mostrar como galería en el detalle de cada vaca

---

## Configuración PWA (vite-plugin-pwa)
- Nombre: "Control Ganado"
- Short name: "Ganado"
- Theme color: #2D5016
- Iconos: ícono de vaca simple
- Manifest para instalación en Android
- Service worker para cache de assets

---

## Estructura de carpetas sugerida
```
src/
├── components/
│   ├── ui/           # Botones, inputs, cards reutilizables
│   ├── layout/       # Navbar, BottomNav, PageWrapper
│   ├── vacas/        # VacaCard, VacaForm, VacaDetail
│   ├── partos/       # PartoForm, PartoList
│   ├── salud/        # EventoSaludForm, EventoSaludList
│   └── fotos/        # FotoGallery, FotoCapture
├── pages/
│   ├── DashboardPage.tsx
│   ├── VacasListPage.tsx
│   ├── VacaDetailPage.tsx
│   ├── AddVacaPage.tsx
│   ├── AddPartoPage.tsx
│   ├── AddEventoSaludPage.tsx
│   └── LoginPage.tsx
├── lib/
│   ├── supabase.ts       # Cliente Supabase
│   ├── types.ts          # Tipos TypeScript
│   └── utils.ts          # Helpers (formateo fechas, etc.)
├── hooks/
│   ├── useVacas.ts
│   ├── usePartos.ts
│   └── useFotos.ts
├── App.tsx
└── main.tsx
```

---

## Orden de implementación sugerido

### Fase 1 — Base (Día 1-2)
1. Crear proyecto con Vite + React + TypeScript
2. Instalar Tailwind CSS
3. Configurar Supabase (proyecto, tablas, storage bucket)
4. Crear cliente Supabase en `lib/supabase.ts`
5. Implementar autenticación básica (login/logout)
6. Layout base con navegación inferior

### Fase 2 — CRUD de Vacas (Día 3-4)
7. Formulario agregar vaca con captura de foto
8. Lista de vacas con búsqueda y filtros
9. Detalle de vaca con toda su info
10. Editar vaca

### Fase 3 — Partos y Salud (Día 5-6)
11. Formulario registrar parto
12. Historial de partos por vaca
13. Formulario evento de salud
14. Historial de salud por vaca

### Fase 4 — PWA y Polish (Día 7)
15. Configurar PWA (manifest, service worker, iconos)
16. Dashboard con estadísticas
17. Pulir UI, responsive, loading states
18. Testing en teléfono real

---

## Notas para Claude Code
- Priorizar mobile-first en todos los componentes
- Usar Tailwind para todo el styling, no CSS modules
- Tipografía mínima de 16px en mobile
- Botones con min-height de 48px (touch targets)
- Todas las consultas a Supabase con manejo de errores
- Comprimir fotos antes de subir (max 800px de ancho, 80% quality)
- Usar TypeScript estricto, definir todos los tipos
