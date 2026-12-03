## PROYECTO: Novalux / Jard Complications
Sistema de gestión (Next.js 16 + App Router + Supabase + Tailwind + Framer Motion + lucide-react).

### STACK
- Next.js 16 (Turbopack)
- Supabase (Postgres + Auth + RPC)
- Tailwind CSS
- Framer Motion
- react-hot-toast
- lucide-react / heroicons
- Contexts: AuthContext, PermisosContext, SucursalContext

### ARQUITECTURA DE CONTEXTS (layout raíz)
AuthProvider → PermisosProvider → SucursalProvider
- `useCurrentUser()` → user de AuthContext
- `usePermisos()` → { puede(codigo), permisos[], loading }
- `useSucursal()` → { sucursalSeleccionada, sucursales, selectSucursal, loading }

### MODELO DE PERMISOS (2 capas)
- `rol_permisos`: permisos base del rol
- `usuario_permisos`: overrides por usuario (permitido true/false)
- `lib/permisos.js` → `obtenerPermisosEfectivos(usuarioId)` combina ambas
- `/api/auth/me` devuelve permisos efectivos
- Panel de roles: `/dashboard/roles` (solo admin, en sidebar)
- Panel de usuarios: `/dashboard/gestion-usuarios/[id]/permisos`

### STOCK (por sucursal)
- Tabla `productos_stock` (producto_id, sucursal_id, stock_actual, stock_inicial, stock_minimo)
- Funciones RPC en Supabase: `descontar_stock(producto_id, sucursal_id, cantidad)` y `devolver_stock(...)`
- Módulo traspasos: `/dashboard/traspasos-aumentos` (aumentar, traspasar, anular)
- Al vender: `useVentaCreate` valida stock y descuenta con RPC
- Al anular: `useVentaAnular` devuelve stock con RPC

### SUCURSAL
- Admin elige sucursal en sidebar (`SidebarHeader`), se guarda en SucursalContext + localStorage
- Promotor usa su `user.sucursal_id` automáticamente
- `ventas/page.jsx` y `traspasos-aumentos/page.jsx` usan `sucursalSeleccionada` con fallback a `user.sucursal_id`

### MÓDULOS COMPLETADOS
- ✅ Ventas (crear, anular, voucher con rotación auto-guardada, comprobante opcional + subir después)
- ✅ Traspasos y aumentos de stock
- ✅ Permisos por rol (sidebar + panel)
- ✅ Permisos por usuario (overrides)
- ✅ Selector de sucursal para admin

### PENDIENTE / PRÓXIMO
- 🎨 Potenciar vistas: rendimiento (carga lenta) y estilos
- 🧹 Limpiar console.log de debug (TablaVentas, ModalNuevaVenta)
- 🔐 (Opcional) Permisos de traspasos en DB (`traspasos.leer/crear/anular`)
- 🔐 (Opcional) Trigger DB para validación de stock server-side (hoy es front + hook con RPC)
- 🎨 Mejora sidebar: filtrar por permisos en vez de nombres de rol hardcodeados

### REGLAS DEL PROYECTO
- No usar `title` en botones (al usuario no le gustan)
- Usar archivos completos cuando se pida reemplazo
- Responder en español
- Mantener consistencia con el sistema de permisos existente
- No romper la arquitectura de contexts

### PREGUNTAS FRECUENTES PARA RETOMAR
- "¿Dónde está X?" → grep en src
- "¿Qué permisos tiene el rol Y?" → SQL a `rol_permisos` + `permisos`
- "¿Por qué no veo stock?" → verificar `sucursalSeleccionada` y `productos_stock` de esa sucursal
- "¿Cómo sé si es admin?" → `user.roles.nombre.toLowerCase() === 'admin'`