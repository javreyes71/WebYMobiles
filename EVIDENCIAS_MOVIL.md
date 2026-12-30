# Evidencias Móviles — Vento Marketplace

**Fecha:** 30 de diciembre de 2026  
**Dispositivo de prueba:** Huawei P30 Pro  
**Versión de sistema:** EMUI 12.0.0  
**URL de la API en la Raspberry Pi:** `http://192.168.100.78:5000` (Docker Compose `wym-vento-api` + PostgreSQL 17 `vento-db`)

## Build EAS (Android APK — perfil `preview`)

- **Proyecto Expo:** `@javreyes71/vento-mobile`
- **ID del build final:** `c1f1193e-f57a-49ec-8d65-572df2a1a5f9`
- **Enlace de build / descarga APK:** https://expo.dev/accounts/javreyes71/projects/vento-mobile/builds/c1f1193e-f57a-49ec-8d65-572df2a1a5f9
- **Package Android:** `cl.vento.app` (`versionCode: 1`)
- **Perfil:** `preview` (`"buildType": "apk"`, `EXPO_PUBLIC_API_URL=http://192.168.100.78:5000`)
- **Configuración nativa aplicada:** `newArchEnabled: true`, `usesCleartextTraffic: true` (solo laboratorio HTTP), plugin `plugins/withWorkletsFix.js` (`WORKLETS_STABLE_API_TARGET="0.14.0"`).

## Resumen de implementación verificada

- **Catálogo completo:** 200 productos (20 por cada una de las 10 categorías) y 140 servicios (20 por cada una de las 7 categorías), 0 imágenes faltantes.
- **Flujo comprador:** Navegación pública (`Inicio`, `Tienda`, `Servicios`), `Carrito` con badge y cupones conectados a `/api/cupones/validar`, `Lista de deseos`, `Checkout` con sesión requerida y sincronización `/api/ordenes`, `Mis pedidos` con stepper, `Cotizaciones` (`/api/cotizaciones`), `Libreta de direcciones`, `Reseñas` (`/api/resenas`) y `Contacto/Soporte` (`/api/contacto`).
- **Paneles Admin y CRUDs reales:** `Gestionar productos (CRUD)` con `−1/+1 Stock`, `Pausar`, `Editar`, `Eliminar` y `+ Nuevo`; `Gestionar servicios (CRUD)`; `Usuarios y moderación`; `Gestionar cupones (CRUD)`; `Tickets de soporte`.
- **Seguridad y validaciones:** Token JWT en `expo-secure-store`, datos de `CartContext` aislados por usuario, RUT máx. 9 dígitos/K con formateo `onBlur` (fix EMUI), teléfono `+56` fijo con 9 dígitos, nombre y apellido solo letras (2–30), contraseña 8–64 con pre-hash `$v2$` en backend.

## Capturas de pantalla verificadas (`evidencia_mobil/`)

| Archivo | Pantalla / Flujo demostrado |
| :--- | :--- |
| [WhatsApp Image 2026-12-30 at 02.24.40 (1).jpeg](file:///Users/ress/Documents/wym/evidencia_mobil/WhatsApp%20Image%202026-12-30%20at%2002.24.40%20(1).jpeg) | **Inicio** autenticado (`Hola, Javier`), logo Vento, hero banner, 10 categorías de productos en matriz 2×5 y barra de 5 pestañas. |
| [WhatsApp Image 2026-12-30 at 02.24.40.jpeg](file:///Users/ress/Documents/wym/evidencia_mobil/WhatsApp%20Image%202026-12-30%20at%2002.24.40.jpeg) | **Perfil** de Vendedor (`Javier Reyes`, `16.234.567-2`, `javier@vento.cl`, `Activo`) con accesos a deseos, pedidos, cotizaciones, direcciones y Panel de gestión. |
| [WhatsApp Image 2026-12-30 at 02.24.40 (3).jpeg](file:///Users/ress/Documents/wym/evidencia_mobil/WhatsApp%20Image%202026-12-30%20at%2002.24.40%20(3).jpeg) | **Modo avión** en Login: mensaje claro de red (`http://192.168.100.78:5000`), RUT formateado (`18.345.678-4`), reglas de contraseña visibles y perfiles rápidos de prueba. |
| [WhatsApp Image 2026-12-30 at 02.24.39 (3).jpeg](file:///Users/ress/Documents/wym/evidencia_mobil/WhatsApp%20Image%202026-12-30%20at%2002.24.39%20(3).jpeg) | **Panel de gestión (Vendedor)** `SneakerDrop CL` (`Aprobado`, `Mis productos: 3`, `Stock crítico: 0`) conectado a la API real. |
| [WhatsApp Image 2026-12-30 at 02.24.39 (2).jpeg](file:///Users/ress/Documents/wym/evidencia_mobil/WhatsApp%20Image%202026-12-30%20at%2002.24.39%20(2).jpeg) | **Gestionar productos (CRUD)** con filtros, `−1 / +1 Stock`, `Pausar`, `Editar`, `Eliminar` y `+ Nuevo`. |
| [WhatsApp Image 2026-12-30 at 02.24.39 (1).jpeg](file:///Users/ress/Documents/wym/evidencia_mobil/WhatsApp%20Image%202026-12-30%20at%2002.24.39%20(1).jpeg) | **Panel de gestión (Admin)** con KPIs reales (`7` productos, `7` servicios, `2` pendientes, `6` usuarios, `3` cupones / `1` ticket). |
| [WhatsApp Image 2026-12-30 at 02.24.39.jpeg](file:///Users/ress/Documents/wym/evidencia_mobil/WhatsApp%20Image%202026-12-30%20at%2002.24.39.jpeg) | **Usuarios y moderación (Admin)** mostrando usuarios reales de PostgreSQL, `Cola (2)`, `Catálogo`, `Cambiar rol`, `Suspender` y `Eliminar usuario`. |

## Matriz de pruebas en dispositivo real (Huawei P30 Pro — EMUI 12.0.0)

| # | Prueba | Estado | Evidencia |
| :--- | :--- | :--- | :--- |
| 1 | Instalación del `.apk` (`c1f1193e-...`) y apertura sin Metro/Expo Go | **PASS** | Capturas en `evidencia_mobil/` |
| 2 | Inicio conectado a API `http://192.168.100.78:5000` y categorías completas | **PASS** | Captura `02.24.40 (1)` |
| 3 | Login con RUT + perfiles rápidos y manejo de modo avión | **PASS** | Captura `02.24.40 (3)` |
| 4 | Perfil Vendedor y Panel de gestión RBAC | **PASS** | Capturas `02.24.40`, `02.24.39 (3)` |
| 5 | CRUD Productos (`−1 / +1 Stock`, filtros, pausa, edición) | **PASS** | Captura `02.24.39 (2)` |
| 6 | Panel Admin (KPIs, Usuarios, Cola de moderación, Cupones, Tickets) | **PASS** | Capturas `02.24.39 (1)`, `02.24.39` |
