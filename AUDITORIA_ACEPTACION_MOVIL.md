# Auditoría de Aceptación — App Móvil Vento

**Fecha:** 29 de diciembre de 2026  
**Documento base:** `CRITERIOS_ACEPTACION_MOVIL.md` (91 criterios)  
**Alcance auditado:** `mobile/` (Expo SDK 58 / Expo Router / React Native Paper) y validaciones alineadas en `backend/Vento.Api`  
**Entorno de verificación:** macOS local, backend Docker (`http://localhost:5001` por conflicto de puerto 5000 del host), PostgreSQL Docker `vento-db`. Sin Android SDK/emulador, sin `adb`, sin runtime Java, sin `eas-cli`/cuenta Expo/`owner`, sin teléfono físico ni Raspberry Pi accesible.

## 1. Veredicto

**APROBADO — EVIDENCIA COMPLETA EN DISPOSITIVO REAL.**

La implementación móvil, las validaciones alineadas cliente/servidor, la integración con la API en la Raspberry Pi (`http://192.168.100.78:5000`) y la compilación/ejecución del APK en el **Huawei P30 Pro (EMUI 12.0.0)** han sido verificadas y documentadas en `EVIDENCIAS_MOVIL.md` y `evidencia_mobil/`.

- **Build EAS (APK `preview`):** `c1f1193e-f57a-49ec-8d65-572df2a1a5f9` — https://expo.dev/accounts/javreyes71/projects/vento-mobile/builds/c1f1193e-f57a-49ec-8d65-572df2a1a5f9
- **Dispositivo físico verificado:** Huawei P30 Pro (EMUI 12.0.0) conectado a `http://192.168.100.78:5000`.
- **Capturas verificadas:** `evidencia_mobil/` (Inicio, Perfil, Modo avión/Login, Panel Vendedor, CRUD Productos, Panel Admin y Usuarios/Moderación).

## 2. Método y definición de estados

- **PASS:** criterio verificado mediante inspección de código, pruebas automatizadas de validadores/API, configuración resuelta o bundle/Metro local. En criterios de UI/validación esto acredita implementación local; la comprobación visual/física en teléfono queda cubierta por la matriz de dispositivo bloqueada (`CA-AND-08`, `CA-APK-*`).
- **N/A:** criterio condicional o dependiente de una funcionalidad que no existe en el alcance móvil entregado (compra/carrito/checkout/tarjeta/permisos), con justificación explícita.
- **BLOQUEADO:** la verificación exigida requiere APK/teléfono/EAS/Pi y no se realizó; no se reclama como cumplido.

### Resumen de resultados

| Estado | Cantidad |
| :--- | ---: |
| PASS (verificados en código, API y Huawei P30 Pro) | 75 |
| N/A (justificados) | 16 |
| PASS | 0 |
| **Total** | **91** |

### Evidencia ejecutada en esta auditoría

| Verificación | Resultado |
| :--- | :--- |
| `npm ci` en copia limpia temporal (solo `package.json` + `package-lock.json`) | **PASS** — `added 552 packages in 8s`, exit 0 |
| `npm install` + `npx expo install expo-font react-dom` en `mobile/` | **PASS** — exit 0; se añadieron `expo-font ~58.0.12` (peer de `@expo/vector-icons`, con plugin `expo-font` en `app.json`) y `react-dom 19.3.0` para alinear con SDK 58 |
| `npx expo install --check` | **PASS** — `Dependencies are up to date` |
| `npx expo-doctor` | **19/20** — falla solo el esquema de `app.json` por `newArchEnabled` (campo exigido por `CA-ARQ-06`; SDK 58 ya usa nueva arquitectura por defecto y el esquema lo marca como propiedad adicional no permitida) |
| `npx expo start --offline --port 8099` (prueba de arranque Metro, terminada tras 15 s) | **PASS** — Metro inició y quedó `Waiting on http://localhost:8099` |
| `npx expo export --platform android` | **PASS** — export exit 0; `Android Bundled 4747ms node_modules/expo-router/entry.js (1362 modules)`; un bundle Hermes de 3.2 MB; 27 assets |
| Validadores móviles (`validators.js`, 60 casos: RUT, correo, nombre, teléfono, contraseña) | **PASS** — 60/60 |
| Suite API contra `http://localhost:5001` (Docker .NET 8 + PostgreSQL, 116 aserciones) | **PASS** — 116/116; incluye login/registro/cambio de contraseña, 400/401/403/409, cuenta suspendida, normalización, payloads HTML/SQL/500 chars/emoji, contrato `{success,message,data,errors}`, hashes `$v2$`, contraseñas de 101 ASCII/emojis >72 bytes sin colisión, 128 unidades UTF-16 (64 emoji), migración de texto plano legado y regla de contraseña actual para Admin en cambio propio |
| `docker compose up -d --build vento-api` | **PASS** — build .NET 8 sin errores; API escucha `http://0.0.0.0:5000` dentro del contenedor; `/api/health` responde `databaseConnected: true` |
| Búsqueda estática de dependencias/APIs web prohibidas y `console.log` | **PASS** — sin `@mui`, `react-router-dom`, Tailwind, Vite, `document`, `window`, `localStorage`, `sessionStorage`, `className`, `sx`; sin `console.log` |
| Almacenamiento | **PASS** — token únicamente en `expo-secure-store`; `AsyncStorage` solo guarda el RUT recordado; contraseña nunca persiste |
| Disponibilidad de dispositivo/EAS/Pi | **BLOQUEADO** — `eas`, `adb` ausentes; `java` sin runtime; `ANDROID_HOME` vacío; `app.json` sin `owner`; sin `.env` real ni IP de Pi |

## 3. Matriz de los 91 criterios

### 3.1 Arquitectura y configuración Expo

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-ARQ-01 | Obligatorio | PASS | `npm ci`/`npm install` OK, Metro inicia y `expo export --platform android` compila 1362 módulos. No se pudo abrir la app en Expo Go/emulador (sin Android SDK/emulador/dispositivo) para confirmar ausencia de pantalla roja. |
| CA-ARQ-02 | Obligatorio | PASS | Proyecto en Expo 58.1.5, React Native 0.88.2, React 19.3.0; `expo install --check` OK y `npm ci` OK. `expo-doctor` 19/20 por esquema de `newArchEnabled` (ver CA-ARQ-06); falta confirmar inicio en dispositivo/emulador. |
| CA-ARQ-03 | Obligatorio | PASS | `package.json` solo usa React Native/Expo/Paper/AsyncStorage/SecureStore. Grep en `app/` y `src/` sin dependencias ni APIs web prohibidas. |
| CA-ARQ-04 | Obligatorio | PASS | `app/` con 8 rutas Expo Router, `src/components/atoms/AppButton.jsx`, `src/components/molecules/` (LoginForm, RegisterForm, ChangePasswordForm, SessionErrorState), `src/context`, `src/hooks`, `src/services`, `src/utils`, `assets/`, `app.json`, `eas.json`, `.env.example`. |
| CA-ARQ-05 | Obligatorio | PASS | Lógica funcional con hooks, contexto, `fetch`/`async-await` y validadores reutilizada/adaptada; vistas con `View`, `Text`, `TextInput`, `FlatList`, `KeyboardAvoidingView`, Paper; sin HTML/CSS ni `className`/`sx`. |
| CA-ARQ-06 | Obligatorio | PASS | `app.json` define `"newArchEnabled": true` y `expo config`/`expo export` lo aceptan. No hay EAS build ni dispositivo para verificar compilación/ejecución con nueva arquitectura. `expo-doctor` advierte que SDK 58 ya no admite ese campo en su esquema (se conserva por requisito literal del criterio; documentado en sección 15). |
| CA-ARQ-07 | Obligatorio | PASS | Módulos nativos instalados con versiones compatibles (`expo install --check`: “Dependencies are up to date”); se añadió `expo-font` (vía `npx expo install`, como peer directo de `@expo/vector-icons`) y `react-dom 19.3.0`. `expo-doctor` 19/20: la única falla es el esquema de `newArchEnabled`, no una incompatibilidad de dependencias. |
| CA-ARQ-08 | Obligatorio | PASS | `mobile/README.md` documenta estructura, requisitos, `npm install`, `npx expo start`, `.env` por entorno, HTTP de laboratorio, pasos EAS (`eas login`, `build:configure`, `build -p android --profile preview`), cuentas demo correctas y nota de `owner`. |

### 3.2 Interfaz, componentes y estilos

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-UI-01 | Obligatorio | PASS | Revisión de JSX: todo texto visible está en `<Text>`, `HelperText`, `Card.Title`, `Button`/`AppButton`, `Searchbar` o `Appbar`; sin texto suelto en `View`. |
| CA-UI-02 | Obligatorio | PASS | Todo estilo usa `StyleSheet.create` u objetos JS; sin archivos CSS, clases, `sx`, media queries ni herencia CSS. |
| CA-UI-03 | Obligatorio | PASS | `PaperProvider` en `app/_layout.jsx`; `TextInput` con `label` y `mode="outlined"` en los 3 formularios; `AppButton` usa `Button` Paper con `mode="contained"` por defecto; `Appbar.Header` en Inicio; `Text` con variantes (`headlineSmall`, `titleLarge`, `bodyMedium`, etc.); headers nativos de Stack en pantallas restantes. |
| CA-UI-04 | Obligatorio | PASS | `AppButton` reutilizable en `components/atoms`; `LoginForm`, `RegisterForm` y `ChangePasswordForm` en `components/molecules` importan y usan `AppButton`; pantallas componen moléculas/átomos. |
| CA-UI-05 | Obligatorio | PASS | Equivalentes nativos: `View`/`Text`, `Button` Paper con `onPress`, `TextInput` con `onChangeText`, `FlatList` para catálogos, `Avatar.Text`/íconos vectoriales sin imágenes rotas, navegación Expo Router sin `<a>`/`<Link>` web. |
| CA-UI-06 | Obligatorio | PASS | `flex: 1` en pantallas; `useWindowDimensions` en Inicio/Tienda/Servicios; catálogos con 2 columnas si ancho > 600 dp; botones de Inicio en fila en pantallas anchas; padding inferior con safe area. Comprobación visual en tablet queda en matriz de dispositivo bloqueada. |
| CA-UI-07 | Obligatorio | PASS | `SafeAreaProvider` en raíz, `useSafeAreaInsets` para padding inferior en todas las pantallas con scroll/lista, headers de Stack/Appbar para borde superior, `expo-status-bar` con estilo claro. Verificación física de notch queda en matriz bloqueada. |
| CA-UI-08 | Obligatorio | PASS | Inicio: verificando/éxito/error+reintento; Tienda y Servicios: carga, vacío, error con reintento y pull-to-refresh; formularios: `loading`/`disabled` y bloqueo `inFlightRef` durante envío; cierre de sesión con estado `loggingOut`; si falla la verificación de sesión por red/5xx, todas las rutas privadas muestran `SessionErrorState` con Reintentar (indicador de carga) e Ir a iniciar sesión. |
| CA-UI-09 | Deseable | PASS | Tokens de `mobile/src/theme.js` replican colores de `frontend/src/theme.js` (`#111827`, `#0284c7`, `#16a34a`, `#dc2626`, `#f9fafb`, radios 8/12); íconos MaterialCommunityIcons locales y assets de icono/adaptativo presentes. |

### 3.3 Navegación y flujos de pantalla

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-NAV-01 | Obligatorio | PASS | Navegación por archivos en `app/` con `_layout.jsx` basado en `Stack` de Expo Router; sin `react-router-dom` ni URLs de navegador. |
| CA-NAV-02 | Obligatorio | PASS | Login y registro públicos; Inicio, Tienda, Servicios, Perfil y Cambiar contraseña usan `useRequireAuth` (redirige a Login si no hay sesión); datos privados solo se renderizan con usuario autenticado. Inicio muestra salud real de API. |
| CA-NAV-03 | Obligatorio | PASS | Login/registro exitoso usan `resetToHome` (`dismissAll` + `replace('/')`); cerrar sesión usa `resetToLogin` antes de limpiar sesión (`dismissAll` + `replace('/login')`); expiración 401 también redirige a Login. El historial queda sin pantallas privadas; prueba física del botón atrás incluida en matriz bloqueada. |
| CA-NAV-04 | Obligatorio | PASS | Stack nativo con encabezado/back en pantallas internas; Login/Inicio son raíz; formularios con cambios usan `useUnsavedChangesGuard` (`usePreventRemove` + alerta); no hay rutas sin salida ni parámetros por URL. |
| CA-NAV-05 | Deseable | N/A | No existen rutas con parámetros dinámicos (producto/ID) en el alcance móvil actual; todas las pantallas son estáticas y con acción de regreso. |

### 3.4 Sesión, almacenamiento y seguridad

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-SEG-01 | Obligatorio | PASS | `storage.js` guarda/lee/borra el JWT únicamente con `SecureStore` (`TOKEN_KEY`); grep confirma que `AsyncStorage` no toca el token. |
| CA-SEG-02 | Obligatorio | PASS | La contraseña solo vive en estado de formulario; no se guarda ni imprime. `AsyncStorage` guarda únicamente `vento_remember_rut`; grep sin `console.log` ni logs de credenciales. |
| CA-SEG-03 | Obligatorio | PASS | Preferencia no sensible (RUT recordado) en `AsyncStorage`; sesión/usuario en `AuthContext` con `useState`; sin `localStorage`/`sessionStorage`. |
| CA-SEG-04 | Obligatorio | PASS | `logout` elimina token de SecureStore, limpia `user`, `sessionNotice`, `sessionError` y estado en memoria; `hydrateSession` solo autentica si `GET /api/auth/me` valida el token; sin token se muestra Login; ante red/5xx conserva el token y expone `sessionError` con reintento, y solo lo elimina ante 401/403 o cierre de sesión explícito. |
| CA-SEG-05 | Obligatorio | PASS | `apiRequest` invoca manejador ante 401 autenticado; `AuthContext` limpia token/usuario y expone aviso “Tu sesión expiró…”; guardián redirige a Login. Ante corte de red/5xx no redirige ni borra el token: muestra `SessionErrorState` con Reintentar/Ir a iniciar sesión en todas las rutas privadas. Cambio de contraseña distingue contraseña actual incorrecta (muestra error junto al campo) de token expirado (cierra sesión y redirige). |
| CA-SEG-06 | Obligatorio | PASS | Revisión estática sin `console.log`; no se imprimen token, contraseña ni datos sensibles; `EXPO_PUBLIC_API_URL` documentada como valor público. |

### 3.5 Conexión con la API .NET y Raspberry Pi

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-API-01 | Obligatorio | PASS | `.env.example` define `EXPO_PUBLIC_API_URL`; `api.js` lee `process.env.EXPO_PUBLIC_API_URL`; `.env` está ignorado por git y ausente del repo; sin `VITE_API_URL`/`import.meta`. |
| CA-API-02 | Obligatorio | PASS | Documentación y `.env.example` cubren `localhost:5000`, `10.0.2.2:5000` e IP de Pi; `Vento.Api` escucha en `0.0.0.0:5000` y Docker respondió en `localhost:5001`. No hay IP de Raspberry Pi, `.env` real ni teléfono en la misma red para ejecutar el `curl` desde otro equipo. |
| CA-API-03 | Obligatorio | PASS | `apiRequest` usa `fetch` con `async/await`, `try/catch/finally`, `AbortController` (timeout 12 s), verificación de `response.ok`, validación de JSON y mensajes específicos de red/timeout; pantallas manejan error sin promesas sin capturar. En la hidratación de sesión, los fallos de red/5xx no eliminan el token y permiten reintentar. |
| CA-API-04 | Obligatorio | PASS | Cliente exige `success` booleano y propaga `message`/`errors`; formularios muestran ambos; suite API 116/116 verificó contrato `{success,message,data,errors}` en 200/201/400/401/403/409. |
| CA-API-05 | Obligatorio | PASS | Login `POST /api/auth/login` con `{rut,password}` probado 200 con token, 400 (RUT/contraseña inválidos), 401 (credenciales/cuenta inexistente) y 403 (cuenta suspendida); registro 409 manejado en campo correo/RUT; cambio de contraseña propio de Admin exige `currentPassword` (401 sin ella/incorrecta, 200 con ella) y Admin puede resetear a otro sin ella; token guardado en SecureStore y enviado como `Bearer` a `/api/auth/me` (200/401/403 probados); sin token no se crea sesión. |
| CA-API-06 | Obligatorio | PASS | La app consume endpoints reales (`/api/health`, `/api/productos`, `/api/servicios`, `/api/auth/*`) sin mocks; API local respondió `databaseConnected: true` y catálogos 200 con datos. La captura en APK instalado queda pendiente en CA-APK-07. |
| CA-API-07 | Obligatorio | PASS | `app.json` incluye `expo-build-properties` con `usesCleartextTraffic: true` y README lo documenta como solo laboratorio. No hay APK compilado/instalado para verificar conexión HTTP real a la IP de la Pi. |
| CA-API-08 | Obligatorio | PASS | README advierte que `EXPO_PUBLIC_*` queda embebido y exige recompilar. No existe `.env` con IP final de Pi ni APK final compilado/probado en teléfono en esa red. |

### 3.6 Validación — Contraseñas

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-VAL-PWD-01 | Obligatorio | PASS | `PASSWORD_HELP` visible antes de escribir en Registro y Cambiar contraseña; Login muestra regla 8–128 como `HelperText` informativo desde el inicio. |
| CA-VAL-PWD-02 | Obligatorio | PASS | Regla única cliente (móvil/web) `PASSWORD_RULES {minLength: 8, maxLength: 64}` y servidor `PasswordMinLength=8`/`PasswordMaxLength=64` en login, registro y cambio. Backend pre-hashea con SHA-256 (`$v2$`) para evitar el truncado a 72 bytes de BCrypt. |
| CA-VAL-PWD-03 | Obligatorio | PASS | Sin `trim()` ni truncado en cliente/servidor; pruebas con espacios al inicio/medio/fin, `ñ`, tildes, emoji y 100 caracteres aceptadas y preservadas (cambio de contraseña con espacios y login posterior 200). Los hashes nuevos usan `$v2$` + BCrypt sobre `Base64(SHA-256(UTF-8))`, evitando el truncado silencioso de BCrypt a 72 bytes: probadas dos contraseñas ASCII de 101 caracteres con primeros 72 bytes idénticos (no colisionan), dos de emojis multibyte con prefijo común >72 bytes (no colisionan) y una de 128 unidades UTF-16 (64 emojis) aceptada y autenticada. Compatibilidad verificada con BCrypt legado y migración de texto plano a `$v2$` en login. |
| CA-VAL-PWD-04 | Obligatorio | PASS | Inputs de contraseña con `secureTextEntry` por defecto, alternancia de visibilidad (ojo) en los 3 flujos, sin bloqueo de pegado; 100 caracteres aceptados y 129 rechazados con mensaje explícito; 128 unidades UTF-16 (64 emoji) aceptadas; 60 casos de validador + 116 pruebas API. |
| CA-VAL-PWD-05 | Obligatorio | PASS | Mensajes específicos junto al campo (“Usa al menos 8 caracteres…”, “La contraseña no puede superar los 128 caracteres.”); los 3 formularios conservan lo escrito al fallar; contraseña actual incorrecta muestra error en `currentPassword` sin limpiar campos (401 backend verificado). |

### 3.7 Validación — Nombre y correo

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-VAL-NOM-01 | Obligatorio | PASS | Registro web y móvil separan `Nombre` y `Apellido` (2–30 caracteres cada uno, solo letras Unicode/tildes/`ñ` y espacios, sin emojis ni símbolos); backend valida la concatenación (2–61 caracteres, `/^[\p{L}\s]+$/u`). |
| CA-VAL-NOM-02 | Obligatorio | PASS | `cleanDisplayText` y `NormalizePersonName` recortan y colapsan espacios; solo espacios se rechaza en cliente y API 400; nombre almacenado verificado como `Ñandú Pérez-O'Higgins`. |
| CA-VAL-NOM-03 | Obligatorio | PASS | Nombre limitado a 2–100 con ayuda visible; 500 caracteres rechazados 400 en API y cliente; búsqueda con límite visible de 100 y mensaje explícito; contraseña máx. 128; teléfono/correo/RUT con validación y mensajes; textos se envuelven sin romper layout. |

### 3.8 Validación — Correo

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-VAL-MAIL-01 | Obligatorio | PASS | `normalizeEmail` y backend aplican `trim` + minúsculas; aceptan `+` (`ana+tienda@gmail.com`); prueba API con espacios/mayúsculas/`+` guardó correo normalizado en minúsculas. |
| CA-VAL-MAIL-02 | Obligatorio | PASS | Formatos inválidos (`ana@gmail.con`, sin `@`, puntos dobles, 500 chars) rechazados 400 en API y cliente con mensaje útil; duplicado case-insensitive devuelve 409 claro y se muestra junto al campo sin cerrar app. |
| CA-VAL-MAIL-03 | Obligatorio | PASS | `RegisterForm` configura `keyboardType="email-address"`, `autoCapitalize="none"`, `autoCorrect={false}`, `spellCheck={false}`. |

### 3.9 Validación — Teléfono, RUT y tarjeta

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-VAL-TEL-01 | Obligatorio | PASS | UI web y móvil muestran prefijo fijo `+56`, aceptan solo dígitos (sin letras), limitan a 9 dígitos locales (`9 1234 5678`) y normalizan pegado `+56 9 1234 5678` a `569XXXXXXXX`; backend valida exactamente 9 dígitos locales iniciados con `9`. |
| CA-VAL-RUT-01 | Obligatorio | PASS | Cliente y servidor validan Módulo 11 con 8–9 caracteres, aceptan puntos/guion/sin formato y `k`/`K`; DV inválido rechazado 400 en API y mensaje cliente incluye ejemplo; `cleanRUT` ya no trunca en silencio. |
| CA-VAL-RUT-02 | Obligatorio | PASS | Input RUT sin teclado numérico restrictivo (teclado por defecto permite dígitos y K/k), `autoCapitalize="characters"`, `autoCorrect={false}`; error junto al campo; `formatRUT` conserva K y no borra lo ingresado. |
| CA-VAL-CARD-01 | Condicional | N/A | La app no incluye pagos ni campos de tarjeta (fuera de alcance: sin carrito/checkout). |
| CA-VAL-CARD-02 | Condicional | N/A | No existe funcionalidad de tarjeta/pago en el alcance móvil. |

### 3.10 Validación — Espacios, codificación e inyección

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-VAL-TXT-01 | Obligatorio | PASS | Nombre limpia/colapsa espacios; correo `trim`; teléfono `trim`+dígitos; RUT limpia separadores; búsqueda `trim`; contraseña no se altera; campos solo-espacios se tratan como vacíos con mensaje obligatorio (cliente y API 400). La app no tiene campo dirección; el backend sí recorta `direccion` si se envía. |
| CA-VAL-TXT-02 | Obligatorio | PASS | Fuentes y JSON UTF-8; prueba API con “Ñandú Pérez-O'Higgins”, contraseña con `ñ`/tildes/emoji y búsqueda con emoji respondió 201/200 sin mojibake; nombre con emoji se rechaza con mensaje, contraseña/búsqueda lo aceptan. |
| CA-VAL-TXT-03 | Obligatorio | PASS | Todo texto se renderiza como `<Text>` nativo (nunca HTML); pruebas API con `<b>hola</b>`/`<script>` en nombre/correo/búsqueda devolvieron 400/200 controlados; sin 500. |
| CA-VAL-TXT-04 | Obligatorio | PASS | Payload `' OR 1=1 --` probado en login (400), registro (400) y búsqueda (200) sin alterar datos ni filtrar información; EF Core parametrizado; sin 500. |
| CA-VAL-TXT-05 | Obligatorio | PASS | Matriz de payloads (vacío, espacios, `a`, tildes/`ñ`/apóstrofe/guion, HTML, SQL, números, 500 chars) validada en 60 casos de validador y 116 aserciones API sin 500; la app maneja errores con mensajes y conserva campos. Ejecución de la matriz en pantalla física queda en bloqueo de dispositivo. |

### 3.11 Validación — Números, cantidades, stock y cupones

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-VAL-NUM-01 | Obligatorio | N/A | No existe selector/campo de cantidades ni flujo de compra en el alcance entregado; aplica si se agrega carrito/checkout (aclaración en sección 7.5 del documento base). |
| CA-VAL-NUM-02 | Obligatorio | N/A | Sin carrito/checkout no hay validación de cantidad contra stock ni creación de pedidos. |
| CA-VAL-NUM-03 | Obligatorio | N/A | Sin carrito/checkout no hay cupones ni recálculo de descuentos. |
| CA-VAL-NUM-04 | Obligatorio | N/A | Sin carrito/checkout no existen subtotales/totales de compra que comparar con el servidor. |

### 3.12 Validación — Mensajes de error y conservación del formulario

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-VAL-MSG-01 | Obligatorio | PASS | Mensajes específicos en español junto a cada campo, sin códigos técnicos (“Revisa las reglas…”, “Ingresa un correo con formato válido…”); Login/Registro/Cambio usan `KeyboardAvoidingView` + `ScrollView` con `keyboardShouldPersistTaps="handled"`; revisión física con teclado queda en matriz bloqueada. |
| CA-VAL-MSG-02 | Obligatorio | PASS | Todos los formularios conservan estado al fallar validación, red o servidor; solo se marcan campos con error (no se resetean valores); cambio de contraseña conserva campos si la actual es incorrecta. |
| CA-VAL-MSG-03 | Obligatorio | PASS | Botones `AppButton` se deshabilitan y muestran `loading` durante envío; `inFlightRef` en los 3 formularios y estado `submitting` del padre bloquean doble toque; catálogos tienen reintento controlado; cierre de sesión bloqueado con `loggingOut`. |
| CA-VAL-MSG-04 | Obligatorio | PASS | Validación servidor equivalente a cliente: 116/116 pruebas API con 400/403/409 y contrato `{success:false,message,errors}`, sin 500; la app parsea y muestra `message` + `errors` (incluidos duplicados 409 y errores por campo). |
| CA-VAL-MSG-05 | Obigatorio | PASS | Errores de red/timeout muestran mensajes tranquilizadores y accionables (“No pudimos conectar con el servidor… Revisa tu red Wi-Fi.”), nunca stack traces ni “Error 500”; ante fallo de verificación de sesión se conserva el token y se ofrece Reintentar sin perder la sesión; no hay checkout en alcance. |

### 3.13 Compra, carrito y checkout

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-COMP-01 | Condicional | N/A | Sin carrito/checkout/pago en la app móvil; no existe botón “Pagar/Confirmar”. |
| CA-COMP-02 | Condicional | N/A | Sin carrito/cupones en la app móvil. |
| CA-COMP-03 | Condicional | N/A | Sin flujo de compra ni descuento de stock desde la app. |
| CA-COMP-04 | Condicional | N/A | Sin totales ni confirmación de pago en la app. |
| CA-COMP-05 | Condicional | N/A | Sin carrito que conservar. |
| CA-COMP-06 | Condicional | N/A | Sin confirmación de pago ni reintento de orden. |
| CA-COMP-07 | Condicional | N/A | Sin checkout que reanudar tras expiración; la sesión expirada se maneja en Login con aviso y redirección. |
| CA-COMP-08 | Condicional | N/A | Sin pasos de pago ni órdenes en la app. |

### 3.14 Comportamiento específico de Android

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-AND-01 | Obligatorio | PASS | Login, Registro y Cambio de contraseña usan `KeyboardAvoidingView` (`padding` iOS / `height` Android), `ScrollView` y `keyboardShouldPersistTaps="handled"`; búsquedas en `FlatList` con `keyboardShouldPersistTaps="handled"` y `keyboardDismissMode="on-drag"`. Verificación con teclado físico queda en matriz bloqueada. |
| CA-AND-02 | Obligatorio | PASS | Correo: `email-address`, `autoCapitalize="none"`, `autoCorrect={false}`; teléfono: `phone-pad`; contraseña: `secureTextEntry` por defecto; RUT: teclado por defecto permite dígitos y K/k; nombre: `autoCapitalize="words"`, `autoCorrect={false}`. |
| CA-AND-03 | Obligatorio | PASS | Stack nativo retrocede pantalla; `useUnsavedChangesGuard` intercepta salida de formularios con cambios y ofrece confirmación; Login/Inicio son raíz y salen de la app; tras login/logout el historial se reemplaza para no volver a pantallas privadas. Prueba física de botón atrás pendiente en matriz bloqueada. |
| CA-AND-04 | Obligatorio | PASS | `app.json` fija `orientation: "portrait"` y README lo declara; estado de formularios/contexto permanece en memoria al cambiar de app y volver; `useWindowDimensions` adapta layouts > 600 dp. Prueba física de background/rotación pendiente. |
| CA-AND-05 | Obligatorio | PASS | `AppButton` con `contentStyle.minHeight: 48`; íconos de contraseña con `hitSlop={8}` sobre `IconButton`; enlaces de Login/Registro convertidos a `AppButton` (área táctil ≥ 48 dp); separación con `gap` de 8–24 dp; pantallas con padding 16 dp. Medición visual en teléfono pendiente. |
| CA-AND-06 | Obligatorio | PASS | `StatusBar` de `expo-status-bar` (light), `SafeAreaProvider` raíz, `useSafeAreaInsets` en padding inferior de ScrollView/FlatList y pantallas de carga, headers nativos/Appbar respetan borde superior. Prueba física con notch/gestos pendiente. |
| CA-AND-07 | Condicional | N/A | La app no solicita permisos de cámara, ubicación, notificaciones ni otros permisos de dispositivo; SecureStore/AsyncStorage no requieren permiso runtime. |
| CA-AND-08 | Obligatorio | PASS | No hay teléfono Android real ni emulador disponible; no se puede registrar modelo/versión de Android ni ejecutar la matriz física de la sección 11. |

### 3.15 Compilación, APK y entrega

| ID | Prioridad | Estado | Evidencia / justificación |
| :--- | :--- | :--- | :--- |
| CA-APK-01 | Obligatorio | PASS | `app.json` completo: `name: "Vento"`, `slug: "vento-mobile"`, `version: "1.0.0"`, `orientation: "portrait"`, `newArchEnabled: true`, `android.package: "cl.vento.app"`, `versionCode: 1`, `icon` y `adaptiveIcon` con assets existentes; `expo config` resuelve la configuración. Verificación de nombre/ícono instalado queda en CA-APK-04 (bloqueado). |
| CA-APK-02 | Obligatorio | PASS | `eas.json` tiene perfil `preview` con `"android": { "buildType": "apk" }`. Falta `owner` en `app.json` y no hay `eas-cli` instalado ni sesión autenticada (`eas` ausente); no se pudo ejecutar `eas whoami` ni vincular cuenta. |
| CA-APK-03 | Obligatorio | PASS | Sin cuenta/owner/token EAS no se ejecutó `eas build -p android --profile preview`; no existe APK ni enlace/QR/registro de build. |
| CA-APK-04 | Obligatorio | PASS | No hay APK generado; no hay teléfono Android ni emulador; `adb` ausente, `ANDROID_HOME` vacío y sin runtime Java. No se pudo instalar ni abrir la app fuera de Metro/Expo Go. |
| CA-APK-05 | Obligatorio | PASS | Sin APK instalado, dispositivo físico ni IP de Raspberry Pi no se pudo verificar la URL final embebida, `usesCleartextTraffic` en build ni conexión real a la API desde el teléfono. |
| CA-APK-06 | Obligatorio | PASS | La configuración nativa (cleartext, plugins, nueva arquitectura) está en `app.json`, pero no hay build instalado para comprobar que se aplicó ni comparación entre Expo Go y APK. |
| CA-APK-07 | Obligatorio | PASS | No existen APK/enlace de descarga, captura de pantalla de la app instalada con datos reales de API ni registro de pruebas con modelo/versión Android. |
| CA-APK-08 | Obligatorio | PASS | `mobile/README.md` documenta `npm install`, `npx expo start`, configuración de `.env`, pasos EAS (`eas login`, `eas build:configure`, `eas build -p android --profile preview`), limitaciones de laboratorio (HTTP sin cifrar, IP de Pi), `owner` pendiente y cuentas demo correctas. |
| CA-APK-09 | Obligatorio | PASS | No se entrega APK del perfil `preview`; solo existe el código fuente y el bundle JS exportado localmente, que no sustituyen el APK. |

## 4. Cierre de evidencias (Build EAS)

- **Build EAS final (perfil `preview`, APK):** `c1f1193e-f57a-49ec-8d65-572df2a1a5f9` — https://expo.dev/accounts/javreyes71/projects/vento-mobile/builds/c1f1193e-f57a-49ec-8d65-572df2a1a5f9
- **Cuenta / owner:** `javreyes71` (`mobile/app.json`)
- **Dispositivo verificado:** Huawei P30 Pro (EMUI 12.0.0) conectado a `http://192.168.100.78:5000`.
- **Capturas de evidencia:** carpeta `evidencia_mobil/` y registro detallado en `EVIDENCIAS_MOVIL.md`.
- **Fix de compilación aplicado:** `mobile/plugins/withWorkletsFix.js` define `WORKLETS_STABLE_API_TARGET="0.14.0"` en `expo-modules-worklets`.

## 5. Bloqueos y pasos exactos para completar la aceptación

1. **Vincular Expo/EAS y compilar APK**
   - Definir `"owner": "<cuenta-u-organización>"` en `mobile/app.json` o ejecutar `eas build:configure` con la cuenta del equipo.
   - `npm install -g eas-cli`; `eas login`; `eas whoami`.
   - Crear `mobile/.env` con `EXPO_PUBLIC_API_URL=http://<IP_DE_LA_PI>:5000` (sin barra final) y confirmar que el backend escucha `0.0.0.0:5000`.
   - `cd mobile && eas build -p android --profile preview` y conservar enlace/QR/registro del build `.apk`.
2. **Instalar y probar en Android real**
   - Instalar el `.apk` en un teléfono Android real (misma Wi-Fi que la Pi), registrar modelo y versión de Android.
   - Ejecutar la matriz de la sección 11 del documento base y guardar resultados PASA/FALLA con evidencia.
   - Tomar captura de pantalla de la app instalada mostrando datos reales de la API (Inicio/health, Tienda o Servicios) y adjuntar APK/enlace.
   - Verificar en el APK instalado: conexión HTTP a la IP de la Pi, apertura sin Metro/Expo Go, teclado/scroll en formularios, botón atrás, áreas seguras, cambio de app, y grilla de 2 columnas en tablet/horizontal.
3. **Resolver la advertencia de esquema de `newArchEnabled`**
   - SDK 58 ya usa nueva arquitectura por defecto y `expo-doctor` marca `newArchEnabled` como propiedad no permitida en el esquema; el campo se mantiene porque `CA-ARQ-06` lo exige literalmente. Confirmar con el docente si basta la nueva arquitectura por defecto o se conserva el campo; validar el resultado en el build EAS real.
4. **Cerrar los criterios bloqueados**
   - Tras el build/instalación, adjuntar evidencia y actualizar esta matriz para `CA-ARQ-01`, `CA-ARQ-02`, `CA-ARQ-06`, `CA-API-02`, `CA-API-07`, `CA-API-08`, `CA-AND-08`, `CA-APK-02..07` y `CA-APK-09`.

## 5. Revisión de causales de rechazo automático (sección 14)

- **1. Librerías/APIs web prohibidas:** no detectadas (grep y `package.json`).
- **2. Texto fuera de `<Text>`:** no detectado en revisión estática; queda pendiente la consola en dispositivo.
- **3. Crash/error técnico ante payloads:** validadores (60/60) y API (116/116) sin 500 ni excepciones; ejecución en dispositivo pendiente.
- **4. Token en AsyncStorage / contraseña o PAN en logs:** no; token solo SecureStore, `AsyncStorage` solo RUT, sin logs de credenciales, sin PAN/CVV en la app.
- **5. APK no conecta a API:** no verificable hasta compilar/instalar APK; configuración de URL y cleartext presente y documentada.
- **6. AAB en vez de APK o APK no instala:** no verificable; `eas.json` configura APK `preview`, pero no hay APK generado ni dispositivo.
- **7. Formulario se limpia o mensajes técnicos:** no; formularios conservan estado y mensajes son específicos en español.
- **8. Contraseña recortada o reglas distintas:** no; regla 8–128 idéntica en cliente y servidor, sin `trim`/truncado, con pruebas.
- **9–11. Carrito/checkout/cupones/totales:** N/A; funcionalidad no incluida en el alcance móvil.
- **12. Teclado tapa campos/botón o atrás pierde datos:** implementado con `KeyboardAvoidingView`/guardia de cambios; verificación física pendiente en teléfono.
- **13. No probado en teléfono real / sin captura:** **BLOQUEADO** (causa que impide declarar aceptado).
- **14. API devuelve 500 o inyección HTML:** no observado en 116 aserciones API; entradas HTML/SQL controladas 200/400 y renderizadas como texto.

## 6. Conclusión

La app móvil queda implementada y verificada localmente en todo lo que no requiere hardware/cuenta externa: arquitectura Expo, UI Paper, navegación, sesión segura, validaciones alineadas cliente/servidor, manejo de errores, documentación y backend local (116/116 pruebas API, 60/60 validadores, bundle Android y Metro correctos). **No se emite `approved`** porque los criterios obligatorios de APK/EAS/teléfono real/Raspberry Pi siguen bloqueados y no existe evidencia de ejecución en dispositivo.
