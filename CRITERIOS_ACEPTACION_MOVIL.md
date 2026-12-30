# Criterios de Aceptación — Proyecto Móvil Vento Marketplace

**Asignatura:** Tecnologías Web y Móviles — Universidad de Los Lagos  
**Alcance:** Aplicación móvil Android con React Native + Expo, conectada a la API `Vento.Api` (ASP.NET Core / PostgreSQL / Raspberry Pi)  
**Versión:** 1.0 — 29 de diciembre de 2026  
**Fuentes revisadas:**
1. `React Native con Expo para Android-1.pdf` (26 páginas, clase base de implementación)
2. `Pasos creación apk con eas.pdf` (2 páginas, guía de compilación)
3. `Errores comunes de validación en React Native.pdf` (12 páginas, QA de validación y compra)
4. `MiPrimeraApp_Expo_Completo.zip` (proyecto base ULagos) y documentación existente del repositorio (`README.md`, `DESARROLLO_IMPLEMENTADO.md`, backend `Vento.Api`)

---

## 1. Propósito, alcance y convenciones

Este documento define los **criterios de aceptación verificables** para dar por aprobado el proyecto móvil. Un criterio se considera cumplido solo si puede demostrarse en el **APK instalado en un teléfono Android real** (o emulador cuando se indique) y, cuando corresponda, en la API.

### 1.1 Alcance mínimo obligatorio

- Proyecto Expo funcional para Android, con la lógica reutilizada del frontend web y las vistas reescritas con componentes de React Native + React Native Paper.
- Navegación por pantallas, manejo de sesión con almacenamiento seguro y conexión real con la API `Vento.Api` en la Raspberry Pi o entorno local.
- Componentes atómicos reutilizables (`AppButton`, `LoginForm` como mínimo) y al menos una pantalla con datos reales obtenidos desde la API.
- Validación de formularios y flujos críticos según el PDF de errores comunes.
- APK generado con EAS Build (perfil `preview`), instalado y probado en un teléfono Android, con evidencia de conexión a la API.

### 1.2 Alcance condicional

- Los criterios marcados **[Condicional]** aplican si el alcance funcional de la app incluye esa función (por ejemplo, carrito/checkout, tarjeta, permisos del dispositivo). Si la función no existe, el criterio se marca **No Aplica (N/A)** con justificación breve.

### 1.3 Fuera de alcance

- Publicación en Google Play o generación de `.aab` como entregable.
- Compilación iOS/App Store.
- Reescritura del backend o migración de la base de datos.
- HTTPS con certificado válido en la Raspberry Pi (se recomienda fuera del laboratorio, pero en laboratorio se permite HTTP con la configuración indicada).

### 1.4 Convenciones

| Símbolo | Significado |
| :--- | :--- |
| **Obligatorio** | Debe cumplirse sí o sí para aceptar el proyecto. |
| **Condicional** | Obligatorio si la funcionalidad existe en la app. |
| **Deseable** | Mejora recomendada; su ausencia no bloquea la aceptación. |
| **Verificación** | Acción concreta para comprobar el criterio (prueba manual, inspección de código, APK, API). |

**Criterio global de aceptación:** todos los criterios **Obligatorios** y los **Condicionales** aplicables deben estar cumplidos, no debe existir ninguna causal de rechazo automático (sección 14) y deben entregarse las evidencias de la sección 12.

> **Nota de navegación:** el PDF de la clase presenta **Expo Router** (páginas por archivos en `app/`) como reemplazo de `react-router`. El ZIP base ULagos usa **React Navigation** (`@react-navigation/native` + native stack). Se acepta cualquiera de los dos enfoques siempre que se cumplan los criterios de navegación; **Expo Router es el recomendado**.

---

## 2. Arquitectura y configuración del proyecto Expo

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-ARQ-01** | Obligatorio | El proyecto instala dependencias y levanta sin errores: `npm install` y `npx expo start` inician Metro y la app abre en Expo Go y/o emulador. | Ejecutar ambos comandos en una copia limpia; confirmar que no hay errores de bundle ni pantalla roja al abrir. |
| **CA-ARQ-02** | Obligatorio | Si el proyecto base viene con una versión anterior de Expo (el ZIP base trae SDK 54), se actualiza según la guía: `npm install expo@^58.0.0` y `npx expo install --fix` (o la versión vigente indicada por el docente). Las librerías se instalan con `npx expo install`, sin conflictos de dependencias que impidan ejecutar o compilar. | Revisar `package.json` y ejecutar `npx expo-doctor` / `npx expo install --fix`; confirmar que la app inicia tras la actualización. |
| **CA-ARQ-03** | Obligatorio | La app usa React Native + Expo + React Native Paper. **No** incluye `@mui/*`, `react-router-dom`, Tailwind, Vite ni APIs exclusivas de navegador (`document`, `window`, `localStorage`, `sessionStorage`, CSS/`className`/`sx`, `alert` web). | Revisar `package.json` y buscar en `src`/`app`/`screens` las dependencias y APIs prohibidas. |
| **CA-ARQ-04** | Obligatorio | La estructura del proyecto está organizada y es reconocible: pantallas (`app/` o `screens/`), componentes con Atomic Design (`components/atoms/`, `components/molecules/`), `assets/`, `app.json`, `.env.example`. | Inspeccionar árbol de carpetas y verificar que existan al menos un átomo y una molécula reutilizables. |
| **CA-ARQ-05** | Obligatorio | Se conserva la lógica del frontend web (componentes funcionales, JSX, hooks, `fetch`/`async-await`, validaciones y contexto) y se reescriben las vistas con `View`, `Text`, `Pressable`/`Button`, `TextInput`, `Image` y Paper. | Comparar funcionalidad equivalente con `frontend/`; revisar que no se copien etiquetas HTML ni estilos CSS. |
| **CA-ARQ-06** | Obligatorio | `app.json` define `"newArchEnabled": true` y la app compila y ejecuta con la nueva arquitectura sin errores. | Revisar `app.json`; verificar que el build de EAS y la app instalada funcionan. |
| **CA-ARQ-07** | Obligatorio | Todo módulo nativo (Paper, `safe-area-context`, `expo-secure-store`, `expo-status-bar`, `expo-build-properties`, etc.) está instalado con `npx expo install` en versión compatible con el SDK. | Revisar `package.json` y ejecutar `npx expo install --fix`; no debe haber incompatibilidades reportadas. |
| **CA-ARQ-08** | Obligatorio | El proyecto documenta en un README móvil los pasos de instalación, ejecución, variables de entorno y compilación del APK (incluyendo el orden de comandos de la guía EAS). | Leer el README del proyecto móvil y seguir sus pasos en una terminal limpia. |

---

## 3. Interfaz, componentes y estilos

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-UI-01** | Obligatorio | Todo texto visible está dentro de `<Text>` (o componente Paper que lo renderice). No existe texto suelto dentro de `View`, `Pressable` u otro contenedor. | Buscar texto directo en contenedores; usar la app con la consola abierta y confirmar que no aparece el error `Text strings must be rendered within a Text component`. |
| **CA-UI-02** | Obligatorio | Los estilos se definen con `StyleSheet.create` u objetos JS. No se usan archivos CSS, clases, `sx`, media queries ni herencia CSS. Los números representan dp, el layout usa Flexbox (columna por defecto) y `flex: 1`. | Inspeccionar componentes; no deben existir `className`, `sx` ni hojas de estilo web. |
| **CA-UI-03** | Obligatorio | La app está envuelta en `PaperProvider` y usa componentes de React Native Paper según la equivalencia: `Button` con `mode="contained"` (no `variant`), `TextInput` con `label` y `mode="outlined"`, `Appbar.Header`, `Text` con variantes (`titleLarge`, `bodyMedium`, etc.). | Revisar `App.jsx`/`_layout.jsx` y pantallas; comprobar visualmente los componentes Paper. |
| **CA-UI-04** | Obligatorio | Se aplica Atomic Design: existe un átomo `AppButton` reutilizable y una molécula `LoginForm` que lo importa y no duplica su código; las pantallas componen moléculas/átomos. | Revisar `components/atoms` y `components/molecules`; confirmar que `LoginForm` usa `AppButton`. |
| **CA-UI-05** | Obligatorio | Se usan los equivalentes correctos: `View`, `Text`, `Pressable`/`Button` con `onPress`, `TextInput` con `onChangeText`, `Image` con ancho y alto explícitos, `FlatList` para listas y navegación por pantallas en lugar de `<a>`/`<Link>` web. | Revisar código y ejecutar pantallas con listas e imágenes; no hay imágenes rotas ni listas con `map` dentro de `ScrollView` cuando corresponde `FlatList`. |
| **CA-UI-06** | Obligatorio | El diseño es adaptable: usa `flex: 1`, `useWindowDimensions` y áreas seguras. Con ancho mayor a 600 dp (tablet/horizontal) el layout se adapta (por ejemplo, 2 columnas si es grilla) sin desbordes ni contenido cortado. | Probar en teléfono vertical, horizontal y/o emulador tablet; verificar que no hay scroll horizontal ni botones fuera de pantalla. |
| **CA-UI-07** | Obligatorio | La interfaz respeta las áreas seguras (`SafeAreaProvider`/`SafeAreaView` o manejo de Paper) y la barra de estado (`expo-status-bar`). Ningún título, campo o botón queda tapado por notch, barra de estado o barra de navegación. | Revisar en teléfono real/emulador con distintos tamaños y orientaciones. |
| **CA-UI-08** | Obligatorio | Existen estados visibles de **carga**, **vacío** y **error** en las pantallas que consumen API o listados. Los botones muestran estado deshabilitado/cargando mientras hay una solicitud en curso. | Simular red lenta/desconectada y lista vacía; verificar indicadores y que no se pueda reenviar mientras carga. |
| **CA-UI-09** | Deseable | La identidad visual de Vento (logo, colores, tipografía) es consistente con el frontend web y los íconos/imágenes son locales o cargados correctamente sin parpadeos ni recursos faltantes. | Revisión visual comparativa con el frontend web. |

---

## 4. Navegación y flujos de pantalla

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-NAV-01** | Obligatorio | La navegación es por pantallas usando Expo Router (recomendado, archivos en `app/` con `_layout.jsx`) o React Navigation (stack del proyecto base). No se usa `react-router-dom` ni URLs del navegador. | Revisar dependencias y estructura de rutas; navegar por toda la app. |
| **CA-NAV-02** | Obligatorio | Existe al menos: pantalla de Login, pantalla principal con datos reales de la API y navegación de regreso. Las pantallas protegidas redirigen a Login si no hay sesión y no muestran información privada sin token. | Abrir la app sin sesión e intentar acceder a una pantalla protegida; debe redirigir o denegar acceso. |
| **CA-NAV-03** | Obligatorio | Al iniciar sesión se navega a la pantalla principal; al cerrar sesión se elimina la sesión y se vuelve a Login **limpiando el historial**, de modo que el botón atrás no reingresa a una pantalla privada. | Iniciar sesión, cerrar sesión y presionar atrás repetidamente; no debe volver a pantalla autenticada. |
| **CA-NAV-04** | Obligatorio | No existen pantallas "sin salida": toda pantalla tiene una acción de regreso/cierre visible o usa la navegación nativa correctamente. Los parámetros entre pantallas (por ejemplo, ID de producto) se pasan por parámetros de ruta, no por URLs web. | Recorrer todas las pantallas y usar el botón atrás del sistema en cada una; no debe haber bloqueos ni pantallas en blanco. |
| **CA-NAV-05** | Deseable | Un parámetro inválido o ausente en una ruta (por ejemplo, producto inexistente) muestra un mensaje amigable con opción de volver, sin cerrar la app. | Abrir una ruta con ID inválido desde el código o navegación de prueba y verificar el manejo. |

---

## 5. Sesión, almacenamiento y seguridad

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-SEG-01** | Obligatorio | El token de sesión se guarda **solo** con `expo-secure-store` (`SecureStore.setItemAsync` / `getItemAsync`). No se usa `AsyncStorage`, archivos planos ni almacenamiento web para el token. | Buscar `SecureStore` y `AsyncStorage` en el código; inspeccionar que el token no esté en `AsyncStorage`. |
| **CA-SEG-02** | Obligatorio | La contraseña **nunca** se almacena en el teléfono ni se registra en logs. "Recordar usuario" solo puede guardar el RUT u otro dato no sensible en `AsyncStorage`. | Revisar código y logs; confirmar que no se persiste ni imprime la contraseña. |
| **CA-SEG-03** | Obligatorio | Preferencias y datos simples no sensibles usan `AsyncStorage`; estado de sesión en memoria usa `useState`/Context. No se usa `localStorage`/`sessionStorage`. | Revisar código y dependencias. |
| **CA-SEG-04** | Obligatorio | Al cerrar sesión se eliminan token y datos de usuario del almacenamiento seguro y del estado en memoria. Al reiniciar la app sin token se muestra Login. | Cerrar sesión, matar y reabrir la app; debe solicitar autenticación nuevamente. |
| **CA-SEG-05** | Obligatorio | Ante una sesión expirada o inválida (HTTP 401), la app limpia la sesión, muestra un mensaje claro y redirige a Login sin crashear. El carrito/borrador se conserva si aplica (ver CA-COMP-05 y CA-COMP-07). | Forzar token expirado o inválido y ejecutar una petición protegida; verificar mensaje y redirección. |
| **CA-SEG-06** | Obligatorio | No hay secretos ni datos sensibles en `console.log`, pantallas de error ni capturas: token, contraseña, PAN completo y CVV nunca se imprimen. `EXPO_PUBLIC_API_URL` se reconoce como valor público, no como secreto. | Revisar código con búsqueda de `console.log` y credenciales; revisar logs de Metro/adb durante las pruebas. |

---

## 6. Conexión con la API .NET y Raspberry Pi

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-API-01** | Obligatorio | La URL base de la API se configura con `EXPO_PUBLIC_API_URL` en `.env` y se lee con `process.env.EXPO_PUBLIC_API_URL`. Se entrega `.env.example`; no se usa `VITE_API_URL` ni `import.meta.env`. | Revisar `.env.example` y el código de servicio HTTP; confirmar que el `.env` real no se sube al repositorio. |
| **CA-API-02** | Obligatorio | La URL se adapta al entorno y está documentada: PC/navegador `http://localhost:5000`; emulador Android `http://10.0.2.2:5000`; teléfono físico `http://<IP_DE_LA_RASPBERRY>:5000` en la misma red Wi-Fi. El APK para teléfono no usa `localhost`. La API escucha en `0.0.0.0:5000` (configuración ya presente en `Vento.Api`). | Verificar `.env` usado en el build y ejecutar `curl http://<IP_PI>:5000/api/health` desde otro equipo de la misma red. |
| **CA-API-03** | Obligatorio | Las solicitudes usan `fetch` con `async/await`, `try/catch` y validación de `response.ok`. Hay estados de carga y mensajes de error de red; ninguna solicitud rechazada genera una pantalla roja ni un `unhandled rejection`. | Revisar servicio API; probar con API apagada, modo avión y respuesta lenta. |
| **CA-API-04** | Obligatorio | Se consume el contrato unificado `{ success, message, data, errors }`: cuando `success` es `false` se muestra `message` y/o `errors`; no se asume éxito solo por recibir una respuesta. | Probar respuestas de éxito y error (400, 401, 403, 409) desde la app y comparar con Postman/Swagger. |
| **CA-API-05** | Obligatorio | El login consume `POST /api/auth/login` con `{ rut, password }`; en éxito guarda el token recibido en `data.token` con `SecureStore` y lo envía como `Authorization: Bearer <token>` en endpoints protegidos (por ejemplo `GET /api/auth/me`). Maneja 400 (datos inválidos), 401 (credenciales), 403 (cuenta suspendida) y 409 (conflicto) con mensajes claros; no existe "login fantasma" sin token. | Probar con cuentas demo del README, contraseña incorrecta, RUT inválido y usuario suspendido; revisar cabecera Authorization en la petición. |
| **CA-API-06** | Obligatorio | Al menos una pantalla de la app muestra **datos reales** obtenidos desde la API (por ejemplo, catálogo, perfil o salud del servicio). En el APK final no se usan datos mock como sustituto de la conexión real para el flujo demostrado. | Detener la API y verificar que la pantalla muestra error; levantar la API y ver los datos reales; tomar captura como evidencia. |
| **CA-API-07** | Obligatorio | Para el laboratorio con HTTP sin cifrar, `app.json` incluye `expo-build-properties` con `"usesCleartextTraffic": true` en Android, documentado como **solo laboratorio**. El APK compilado con esa configuración sí conecta por HTTP a la IP de la Pi; se entiende que requiere rebuild y no basta Expo Go. Fuera del laboratorio se recomienda HTTPS. | Revisar `app.json`; instalar el APK y verificar que conecta a `http://<IP_PI>:5000`; confirmar que la configuración está en el build (no solo en desarrollo). |
| **CA-API-08** | Obligatorio | Los valores `EXPO_PUBLIC_*` quedan embebidos en el build: si se cambia la URL hay que recompilar. El APK final fue compilado con la URL definitiva de la Pi y probado en un teléfono conectado a la misma red. | Revisar el `.env` al momento del build; probar el APK instalado con el teléfono en la red de la Pi y documentar la URL usada. |

---

## 7. Validación de datos y formularios

> **Principio rector (PDF de validación):** la app valida para **ayudar al usuario**; el servidor valida para **proteger**. Ambas validaciones deben existir y ser coherentes. Las pruebas de entradas inválidas deben ejecutarse también contra la API (Postman/Swagger) para confirmar que el servidor responde controladamente (400/409 con mensaje) y nunca 500.

### 7.1 Contraseñas

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-VAL-PWD-01** | Obligatorio | Las reglas de contraseña se muestran **antes** de que el usuario escriba (texto de ayuda/indicaciones en registro y cambio de contraseña), no solo después de un error. | Abrir registro/cambio de contraseña y verificar que las reglas son visibles antes de interactuar. |
| **CA-VAL-PWD-02** | Obligatorio | Las reglas son las mismas en registro, login y cambio de contraseña (mínimo 8 caracteres, máximo 64; sin reglas ocultas distintas). | Comparar validaciones de las tres pantallas y probar los mismos valores en cada una. |
| **CA-VAL-PWD-03** | Obligatorio | La contraseña no se modifica en silencio: no se recortan espacios al inicio/fin ni se alteran caracteres. Se aceptan espacios (inicio, medio y fin), símbolos, ñ, tildes y emoji; si algún carácter se rechaza, el mensaje indica exactamente cuál y por qué. | Probar contraseñas con espacio inicial, espacio intermedio, espacio final, ñ/tildes, emoji y 100 caracteres; comparar lo enviado con lo escrito. |
| **CA-VAL-PWD-04** | Obligatorio | Se permite pegar desde el gestor de contraseñas (no se bloquea pegar ni el menú contextual). Existe alternancia de visibilidad (ojo) y el campo usa `secureTextEntry` por defecto. Una contraseña de 100 caracteres se acepta o se rechaza con mensaje explícito, nunca se trunca en silencio. | Pegar una contraseña larga desde el portapapeles; activar/desactivar visibilidad; verificar longitud aceptada. |
| **CA-VAL-PWD-05** | Obligatorio | Los mensajes de contraseña dicen qué corregir (por ejemplo: "Usa al menos 8 caracteres. Puedes usar espacios y símbolos."), aparecen junto al campo y no se borra lo escrito al fallar. En cambio de contraseña, una clave actual incorrecta se informa sin limpiar los campos. | Enviar contraseñas inválidas en registro/login/cambio; verificar mensaje, ubicación y conservación del formulario. |

### 7.2 Nombre y correo

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-VAL-NOM-01** | Obligatorio | El registro separa **Nombre** y **Apellido** (2 a 30 caracteres cada uno; backend admite hasta 61 al concatenar). Aceptan **solo letras (incluidas tildes y ñ) y espacios**; no se aceptan números, símbolos ni emojis. | Probar cada valor en registro/perfil; nombres con tildes/`ñ` válidos deben aceptarse; números, símbolos o emojis deben rechazarse. |
| **CA-VAL-NOM-02** | Obligatorio | Se limpian espacios al inicio/fin y espacios dobles; un valor compuesto solo por espacios se trata como vacío y se rechaza con mensaje claro. | Ingresar `"  ana  "`, `"Ana  María"` y `"   "`; verificar normalización y rechazo del vacío. |
| **CA-VAL-NOM-03** | Obligatorio | Todo campo de texto tiene un límite claro y avisado; un texto de 500 caracteres no rompe el diseño ni produce error técnico (se acepta si está dentro del límite o se rechaza con mensaje explícito). | Pegar 500 caracteres en nombre/descripción; verificar mensaje y layout. |
| **CA-VAL-MAIL-01** | Obligatorio | El correo elimina espacios al inicio/fin (incluido el espacio final que agrega el autocorrector), se compara sin distinguir mayúsculas (`Ana@Gmail.com` = `ana@gmail.com`) y acepta subdireccionamiento con `+` (`ana+tienda@gmail.com`). | Probar correos con espacio final, mayúsculas y `+`; verificar normalización y login/registro. |
| **CA-VAL-MAIL-02** | Obligatorio | Un correo mal formado (por ejemplo `ana@gmail.con`, sin dominio o sin `@`) se rechaza con mensaje útil del tipo "Ingresa un correo como nombre@dominio.cl". Un correo duplicado se rechaza con 409 y mensaje claro, sin cerrar la app. | Probar formatos inválidos y registro duplicado; comparar con respuesta del backend. |
| **CA-VAL-MAIL-03** | Obligatorio | El campo de correo configura teclado de correo (`keyboardType="email-address"`), sin autocorrector ni capitalización automática (`autoCorrect={false}`, `autoCapitalize="none"`). | Revisar props del `TextInput` y escribir un correo en el teléfono; no debe cambiar palabras ni agregar mayúsculas. |

### 7.3 Teléfono, RUT y tarjeta

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-VAL-TEL-01** | Obligatorio | El teléfono móvil incluye el prefijo **`+56` fijo** en la interfaz, acepta **solo dígitos** (sin letras) y limita la entrada a **9 dígitos locales** (`9 1234 5678`). Al pegar un número con `+56`, extrae los 9 dígitos locales y lo normaliza como `569XXXXXXXX`. | Probar escritura de letras, más de 9 dígitos, pegado `+56 9 1234 5678` y `912345678`; verificar bloqueo de letras y límite. |
| **CA-VAL-RUT-01** | Obligatorio | El RUT acepta `12.345.678-5`, `12345678-5`, `123456785` y dígito verificador `k` minúscula o `K` mayúscula; normaliza puntos/guion y valida **Módulo 11** tanto en cliente como en servidor (la API ya usa `RutValidator`). Un DV incorrecto se rechaza con mensaje claro que incluye ejemplo. | Probar todas las formas válidas y un RUT con DV incorrecto; confirmar rechazo en app y en API. |
| **CA-VAL-RUT-02** | Obligatorio | El teclado del campo RUT permite ingresar dígitos y la letra K/k (no queda limitado a un teclado que haga imposible escribir un RUT válido). El error aparece junto al campo y no borra lo ingresado. | Revisar `keyboardType` y probar un RUT terminado en K en teléfono real. |
| **CA-VAL-CARD-01** | Condicional | Si la app usa tarjeta (ficticia): acepta pegado con espacios/puntos, usa teclado numérico, muestra solo los últimos 4 dígitos y **nunca** guarda, registra ni muestra el CVV ni el número completo. | Probar pegado `4111 1111 1111 1111`; revisar UI, logs y almacenamiento; verificar enmascarado. |
| **CA-VAL-CARD-02** | Condicional | Los errores de tarjeta son específicos (por ejemplo: "El vencimiento ya pasó. Revisa el mes y el año."), no genéricos como "Datos de tarjeta incorrectos"; los espacios del formato no provocan rechazo. | Probar tarjeta con espacios, vencimiento pasado y fecha válida; revisar mensajes. |

### 7.4 Espacios, codificación e inyección

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-VAL-TXT-01** | Obligatorio | En todos los campos de texto se limpian espacios al inicio/fin antes de validar/guardar (salvo contraseña, que no se altera). Una entrada de solo espacios se trata como vacía y muestra el mensaje de campo obligatorio. | Probar `" ana "`, `"   "` y texto con espacios al borde en nombre, correo, búsqueda y dirección. |
| **CA-VAL-TXT-02** | Obligatorio | El texto se muestra en UTF-8 correcto: "María Muñoz" se ve "María Muñoz" (nunca "MarÃ­a MuÃ±oz"). Un emoji se acepta y renderiza, o se rechaza con mensaje claro; nunca produce error 500, corte a mitad de carácter ni cierre de la app. | Probar tildes, ñ y emoji en formularios y listados; observar renderizado y respuesta. |
| **CA-VAL-TXT-03** | Obligatorio | Las entradas con HTML/scripts (`<b>hola</b>`, `<script>alert(1)</script>`) se muestran como texto literal, nunca se ejecutan ni se renderizan como HTML; la app no se cae ni muestra error técnico. | Ingresar los payloads y revisar la pantalla, la consola y la respuesta del backend. |
| **CA-VAL-TXT-04** | Obligatorio | Una entrada tipo SQL (`' OR 1=1 --`) se trata como texto literal o se rechaza por validación, sin alterar datos, sin filtrar información y sin provocar error 500. | Probar el payload en login, búsqueda y formularios; revisar respuesta y datos en PostgreSQL. |
| **CA-VAL-TXT-05** | Obligatorio | Ninguna entrada de la lista de pruebas (vacío, solo espacios, `a`, texto con tildes/ñ/apóstrofe/guion, HTML, SQL, números, 500 caracteres) cierra la app, muestra stack traces ni mensajes técnicos; siempre hay un mensaje que indica qué corregir y lo escrito se conserva como texto. | Ejecutar la matriz de la sección 11 en la app y en Postman; registrar resultados. |

### 7.5 Números, cantidades, stock y cupones

> **Aclaración de aplicabilidad:** estos criterios describen cantidades, stock, cupones y totales del flujo de compra. Ese flujo pertenece al alcance condicional de carrito/checkout (sección 8) y **no** forma parte del alcance mínimo de esta entrega móvil (login, registro, inicio/salud, tienda, servicios, perfil y cambio de contraseña). Por ello `CA-VAL-NUM-01..04` se registran como **No Aplica (N/A)** con esta justificación. Si el equipo incorpora carrito, selector de cantidades, cupones o checkout, estos criterios pasan a ser obligatorios y deben cumplirse junto con la sección 8.

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-VAL-NUM-01** | Obligatorio | Para una cantidad con rango 1..10 (o 1..stock): `0`, `-1`, `1.5`, `11` (fuera de rango), `abc`, vacío y un número enorme como `99999999999` se rechazan con mensaje claro; `1` y `10` se aceptan. Se usa teclado numérico, solo enteros y los botones +/- respetan los límites. | Probar cada valor en el selector/campo de cantidad; verificar mensajes y límites de botones. |
| **CA-VAL-NUM-02** | Obligatorio | No se permite cantidad mayor al stock disponible, ni en cliente ni en servidor. Si al confirmar la compra el producto se agotó, no se crea el pedido, se muestra un mensaje claro y el carrito se actualiza con el stock real. | Reducir stock en la API/BD mientras el producto está en el carrito y confirmar la compra; verificar que no se cree la orden. |
| **CA-VAL-NUM-03** | Obligatorio | Un cupón vencido, ya usado o inexistente se rechaza con mensaje claro. Un cupón válido aplica el descuento y se recalcula o invalida cuando cambia el carrito; nunca queda un descuento "colgado" sobre un carrito modificado. | Probar cupón inválido/vencido y luego cambiar cantidades con un cupón aplicado; comparar totales. |
| **CA-VAL-NUM-04** | Obligatorio | Los totales mostrados (subtotal, envío, descuento, total en CLP) coinciden con el cálculo del servidor. Si el precio cambió o hay discrepancia, la app no confirma el pedido con el total antiguo: informa el cambio y actualiza el total antes de confirmar. | Comparar total de la app con respuesta de la API; simular cambio de precio y confirmar que se avisa/actualiza. |

### 7.6 Mensajes de error y conservación del formulario

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-VAL-MSG-01** | Obligatorio | Los mensajes son específicos y accionables, en español y sin jerga técnica. No se aceptan mensajes como "Contraseña inválida", "Campo inválido", "Error 500" o "Datos de tarjeta incorrectos" sin detalle de cómo corregir. El mensaje aparece **junto al campo** y es visible con el teclado abierto (la pantalla se desplaza al error si es necesario). | Provocar errores en cada formulario con teclado abierto; revisar texto, ubicación y visibilidad. |
| **CA-VAL-MSG-02** | Obligatorio | Ante un error de validación, red o servidor, el formulario **conserva todo lo escrito** y solo marca el campo con error; no se limpia el formulario completo ni se pierden pasos previos. | Enviar datos con un campo inválido y luego con la API caída; verificar que los demás campos permanecen. |
| **CA-VAL-MSG-03** | Obligatorio | Mientras una solicitud está en curso, el botón de envío se deshabilita/muestra carga y no se pueden disparar envíos duplicados por toques repetidos. Un error de red permite reintentar de forma controlada. | Presionar el botón repetidas veces/rapidamente con red lenta; verificar una sola petición y un solo efecto. |
| **CA-VAL-MSG-04** | Obligatorio | La validación del servidor es equivalente a la del cliente: enviar datos inválidos directamente a la API (Postman/Swagger) devuelve 400/409 con `{ success: false, message, errors }` y mensaje claro; nunca 500. La app muestra los errores devueltos por el backend. | Enviar payloads inválidos a la API y comparar con lo que muestra la app. |
| **CA-VAL-MSG-05** | Obligatorio | Los mensajes de fallo de compra/red son tranquilizadores y útiles (por ejemplo: "No pudimos procesar tu pedido. Tu carrito sigue guardado, intenta de nuevo."); nunca se muestra "Error 500" ni un stack trace al usuario. | Simular API caída durante login/checkout y revisar el mensaje en pantalla. |

---

## 8. Compra, carrito y checkout (flujo crítico)

> Todos los criterios de esta sección son **[Condicionales]**: aplican si la app móvil incluye carrito y/o checkout. Si no los incluye, registrar N/A.

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-COMP-01** | Condicional | Doble toque rápido en "Pagar"/"Confirmar" genera **un solo pedido**. El botón se bloquea durante el envío y el servidor también evita duplicados (idempotencia o validación equivalente). | Tocar el botón 5 veces rápido con red lenta; revisar historial/BD: debe existir exactamente una orden. |
| **CA-COMP-02** | Condicional | Si se modifica el carrito después de aplicar un cupón (agregar/quitar producto o cambiar cantidad), el descuento se recalcula o se retira con aviso visible; nunca se mantiene un descuento que ya no corresponde. | Aplicar cupón válido, modificar el carrito y comparar descuento/total; verificar aviso si se retira. |
| **CA-COMP-03** | Condicional | Si un producto se agota antes de pagar, no se concreta la compra: mensaje claro, sin cobro/orden y carrito ajustado al stock disponible. | Agotar stock en la API entre el carrito y el pago; confirmar que no se crea pedido y se informa. |
| **CA-COMP-04** | Condicional | El total confirmado coincide con el carrito y con el cálculo del servidor. Si el precio cambió, se informa y actualiza antes de confirmar; nunca se paga silenciosamente un monto distinto. | Cambiar precio en la API entre carrito y pago; verificar aviso y total actualizado. |
| **CA-COMP-05** | Condicional | El carrito **no se pierde** al navegar hacia atrás/adelante entre pantallas, rotar, cambiar de app y volver, o al expirar la sesión. Tras reautenticarse, el carrito se conserva. | Navegar fuera y volver, minimizar/restaurar la app y forzar expiración de sesión; verificar ítems y cantidades. |
| **CA-COMP-06** | Condicional | Si se corta la red al confirmar el pago, la app no afirma falsamente éxito ni fracaso: indica que no pudo confirmar, conserva el carrito y permite reintentar/verificar. El reintento no duplica el pedido si este ya se había creado. | Activar modo avión justo al pulsar Pagar; revisar mensaje, carrito y pedidos tras reconectar y reintentar. |
| **CA-COMP-07** | Condicional | Si la sesión expira en medio del checkout, la app pide reautenticarse sin perder carrito ni pasos completados y retoma el flujo; no crashea ni muestra pantalla vacía. | Provocar 401 en el paso de pago, reautenticarse y verificar continuidad del checkout. |
| **CA-COMP-08** | Condicional | No se puede volver con el botón atrás a un paso ya pagado ni reenviar un pago completado; el retroceso pide confirmación o conserva el estado de forma segura. | Completar el pago y presionar atrás repetidamente; verificar que no se reabre el pago ni se duplica la orden. |

---

## 9. Comportamiento específico de Android

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-AND-01** | Obligatorio | Con el teclado abierto, todos los campos y el botón de envío son visibles y alcanzables: se usa `KeyboardAvoidingView` y `ScrollView` con `keyboardShouldPersistTaps="handled"`. El botón responde al primer toque aunque el teclado esté abierto. | Probar Login, registro y checkout en teléfono real con teclado abierto; recorrer todos los campos y enviar. |
| **CA-AND-02** | Obligatorio | Cada campo usa el teclado y configuración correctos: correo (`email-address`, sin autocorrector ni mayúsculas), teléfono/tarjeta/cantidad (numérico), contraseña (`secureTextEntry`), RUT que permita K. El autocorrector no altera nombres/correos ni agrega espacios al final del correo. | Revisar props en código y probar escritura real en Android con cada tipo de campo. |
| **CA-AND-03** | Obligatorio | El botón atrás de Android se comporta de forma predecible en toda la app: cierra el teclado, retrocede una pantalla, no pierde datos de un formulario sin aviso, no entra a pasos ya completados y desde la pantalla inicial sale de la app sin pantalla en blanco. | Recorrer todas las pantallas y formularios usando el botón atrás del sistema; verificar datos y destino. |
| **CA-AND-04** | Obligatorio | Al girar el teléfono (si se permite rotación) o al salir de la app y volver, el formulario conserva lo escrito y el layout se adapta con `useWindowDimensions`. Si la app fija orientación vertical en `app.json`, debe declararlo y aun así conservar datos al cambiar de app y volver. | Escribir en un formulario, rotar (si aplica), ir a otra app y volver; verificar que los datos siguen ahí. |
| **CA-AND-05** | Obligatorio | Los objetivos táctiles (botones, íconos, selectores) son cómodos para el pulgar: tamaño mínimo recomendado de 48×48 dp (nunca menos de 44×44 dp) y separación suficiente para evitar toques accidentales. El botón principal es fácil de alcanzar y distinguir. | Revisar visualmente y medir con inspección de layout; probar con una mano en teléfono real. |
| **CA-AND-06** | Obligatorio | La barra de estado y las áreas seguras están configuradas (`expo-status-bar` y safe areas): ningún contenido queda bajo la cámara, notch, barra de estado o barra de gestos, en vertical ni horizontal. | Revisar en teléfono real con notch/gestos y en emulador; hacer scroll al inicio y fin de cada pantalla. |
| **CA-AND-07** | Condicional | Si la app usa permisos (cámara, ubicación, notificaciones, etc.), el módulo se instala con `npx expo install`, se solicita el permiso **justo cuando se necesita** y, si el usuario lo rechaza, la app sigue funcionando sin crashear ni bloquearse en un bucle. | Rechazar el permiso y volver a intentar la función; verificar mensaje y funcionamiento del resto de la app. |
| **CA-AND-08** | Obligatorio | La app fue probada en al menos **un teléfono Android real** (no solo emulador/Expo Go), registrando modelo y versión de Android. Durante la matriz de pruebas no hay cierres inesperados, pantallas rojas ni errores de texto fuera de `<Text>`. | Ejecutar la matriz de la sección 11 en el teléfono y anotar dispositivo/versión/resultados. |

---

## 10. Compilación, APK y entrega

| ID | Prioridad | Criterio de aceptación | Verificación |
| :--- | :--- | :--- | :--- |
| **CA-APK-01** | Obligatorio | `app.json` está completo y correcto: `name` visible, `slug`, `version`, `android.package` único y estable definido por el equipo (por ejemplo `cl.ulagos.vento`, no dejar el `cl.ulagos.miprimeraapp` de ejemplo salvo indicación del docente), `android.versionCode` entero que se incrementa con cada entrega, `newArchEnabled: true`, `icon` y `adaptiveIcon` definidos. | Revisar `app.json`; verificar nombre e ícono en el teléfono tras instalar. |
| **CA-APK-02** | Obligatorio | `eas.json` contiene el perfil `preview` con `"android": { "buildType": "apk" }`. El proyecto está vinculado a la cuenta/organización de Expo (`owner`) y `eas-cli` está instalado y autenticado (`eas whoami`). | Revisar `eas.json` y ejecutar `eas whoami`; confirmar el perfil usado. |
| **CA-APK-03** | Obligatorio | `eas build -p android --profile preview` compila en la nube sin errores y genera un archivo **`.apk`** (no `.aab`). Se conserva el enlace/QR y el registro del build. | Ejecutar el comando o revisar el build en expo.dev; confirmar extensión del artefacto. |
| **CA-APK-04** | Obligatorio | El APK se instala correctamente en un teléfono Android real (autorizando la instalación de fuentes desconocidas) o en emulador (`eas build:run -p android --latest` o `adb install`). La app abre sin errores, muestra el nombre e ícono correctos y no depende de Metro/Expo Go. | Instalar el APK en un teléfono limpio, abrirlo y recorrer las pantallas principales. |
| **CA-APK-05** | Obligatorio | El APK instalado (no solo Expo Go) conecta con la API usando la URL final embebida, en la misma red Wi-Fi que la Raspberry Pi, y muestra datos reales. No aparece "Network request failed" en la prueba final. Si la API es HTTP de laboratorio, el build incluye `usesCleartextTraffic` y se verificó tras recompilar. | Abrir el APK en el teléfono, iniciar sesión y ver datos de la API; revisar que la URL del build sea la IP de la Pi. |
| **CA-APK-06** | Obligatorio | Los cambios de configuración nativa (cleartext HTTP, plugins, nueva arquitectura) están aplicados en el build instalado; el equipo entiende que no se reflejan en Expo Go sin recompilar. | Comparar comportamiento Expo Go vs APK; revisar `app.json` y el build de EAS. |
| **CA-APK-07** | Obligatorio | Se entregan las evidencias: APK instalable o enlace de descarga, captura de pantalla de la app mostrando datos reales de la API (entregable del PDF de la clase) y registro de pruebas con dispositivo/versión de Android. | Revisar carpeta/entrega final y enlace del APK; abrir la captura y el registro. |
| **CA-APK-08** | Obligatorio | El README del proyecto móvil documenta: `npm install`, `npx expo start`, configuración de `.env`, pasos EAS (`eas login`, `eas build:configure`, `eas build -p android --profile preview`) y limitaciones del laboratorio (HTTP sin cifrar solo para pruebas, IP de la Pi). | Seguir la documentación paso a paso en una copia limpia. |
| **CA-APK-09** | Obligatorio | El entregable es un APK generado con el perfil `preview`; no se entrega un AAB ni un proyecto sin compilar como sustituto del APK. | Verificar el archivo/entrega final. |

---

## 11. Matriz mínima de pruebas de validación y movilidad

Registrar cada prueba como **PASA / FALLA** con fecha, dispositivo y evidencia (captura o video breve). Las pruebas de servidor se hacen además con Postman/Swagger.

| # | Caso / entrada | Resultado esperado | Criterios |
| :--- | :--- | :--- | :--- |
| 1 | Login con cuenta demo válida (RUT + contraseña) | Ingresa, guarda token en SecureStore y muestra datos reales. | CA-API-05, CA-SEG-01 |
| 2 | Contraseña con espacio al inicio/medio/fin, ñ, tilde, emoji y 100 caracteres | No se recorta ni altera en silencio; se acepta o rechaza con mensaje explícito; misma regla en registro/login/cambio. | CA-VAL-PWD-02..05 |
| 3 | Nombre `"Ñandú Pérez-O'Higgins"`, `"De la Fuente"`, `"Li"`, `"   "` | Primeros tres aceptados; solo espacios rechazado como vacío; sin espacios sobrantes. | CA-VAL-NOM-01..02 |
| 4 | Correo `" Ana@Gmail.com "`, `"ana+tienda@gmail.com"`, `"ana@gmail.con"`, duplicado | Se normaliza y acepta el válido; formato inválido con mensaje útil; duplicado con 409 claro. | CA-VAL-MAIL-01..02 |
| 5 | Teléfonos `+56 9 1234 5678`, `912345678`, `9-1234-5678`, `"abc"` | Tres formatos aceptados/normalizados; letras rechazadas con mensaje. | CA-VAL-TEL-01 |
| 6 | RUT `12.345.678-5`, `12345678-5`, `123456785`, DV `k`/`K`, DV incorrecto | Formatos válidos aceptados y normalizados; DV inválido rechazado con ejemplo; K escribible. | CA-VAL-RUT-01..02 |
| 7 | Tarjeta con espacios y vencimiento pasado (si aplica) | Formato aceptado y enmascarado; CVV no se guarda ni aparece en logs; mensaje de vencimiento específico. | CA-VAL-CARD-01..02 |
| 8 | Texto `"María Muñoz"` y emoji en campos | Se muestra correctamente (sin mojibake); emoji aceptado o rechazado con mensaje, sin 500 ni corte. | CA-VAL-TXT-02 |
| 9 | `<b>hola</b>`, `<script>alert(1)</script>`, `' OR 1=1 --` | Se muestran como texto literal, no se ejecutan ni inyectan; sin error técnico; API responde controladamente. | CA-VAL-TXT-03..04 |
| 10 | 500 caracteres en un campo y texto `"a"` / vacío / solo espacios | Límite claro y avisado; sin romper layout; vacío rechazado; nunca error técnico. | CA-VAL-NOM-03, CA-VAL-TXT-01/05 |
| 11 | Cantidad `0`, `1`, `10`, `11`, `-1`, `1.5`, `abc`, vacío, `99999999999` | Acepta 1 y 10; rechaza el resto con mensaje; botones respetan límites. | CA-VAL-NUM-01 |
| 12 | Cantidad mayor al stock; stock agotado al confirmar | Rechazo en cliente y servidor; no se crea pedido; mensaje y carrito actualizado. | CA-VAL-NUM-02, CA-COMP-03 |
| 13 | Cupón vencido/usado y cambio de carrito con cupón aplicado | Cupón inválido rechazado; cupón se recalcula/retira con aviso al cambiar carrito. | CA-VAL-NUM-03, CA-COMP-02 |
| 14 | Precio modificado entre carrito y pago | Aviso y actualización antes de confirmar; nunca se paga un total distinto. | CA-VAL-NUM-04, CA-COMP-04 |
| 15 | Cinco toques rápidos en "Pagar" | Se crea exactamente una orden; botón bloqueado durante envío. | CA-COMP-01, CA-VAL-MSG-03 |
| 16 | Corte de red al confirmar pago, luego reintento | Mensaje de no confirmado, carrito conservado; reintento no duplica si la orden ya existía. | CA-COMP-06 |
| 17 | Navegación atrás, expiración de sesión y reautenticación en checkout | Carrito y formularios se conservan; no se pierde el flujo; sin pantalla vacía. | CA-COMP-05/07, CA-AND-03 |
| 18 | Error en un campo; luego API apagada | Mensaje junto al campo; solo se marca el campo; no se limpia el formulario; mensaje de red claro. | CA-VAL-MSG-01..02, CA-API-03 |
| 19 | Teclado abierto en Login/registro/checkout | Todos los campos y el botón son visibles y responden al primer toque. | CA-AND-01 |
| 20 | Botón atrás de Android en todas las pantallas; girar/cambiar de app con formulario escrito | Retroceso lógico, sin pérdida de datos ni pasos pagados; datos conservados al volver/rotar. | CA-AND-03..04, CA-NAV-03..04 |
| 21 | Android real con APK instalado (no Expo Go) conectado a la Pi | Login y pantalla con datos reales de la API; sin "Network request failed"; captura de evidencia. | CA-APK-05, CA-APK-07 |
| 22 | Payloads inválidos enviados directo a la API (Postman) | 400/409 con `success: false`, mensaje y errores; nunca 500; app muestra los errores. | CA-VAL-MSG-04, CA-API-04 |

---

## 12. Evidencias y Definición de "Terminado"

### 12.1 Evidencias obligatorias de entrega

- [ ] **APK instalable** (archivo `.apk` o enlace de descarga de EAS Build del perfil `preview`) y registro/URL del build.
- [ ] **Captura de pantalla** de la app instalada mostrando datos reales obtenidos desde la API (por ejemplo, catálogo/perfil tras login).
- [ ] **Registro de ejecución de la matriz** de la sección 11 con resultado PASA/FALLA, fecha, modelo de teléfono y versión de Android.
- [ ] **Código fuente del proyecto móvil** con `package.json`, `app.json`, `eas.json`, `.env.example` y README con instrucciones.
- [ ] **Evidencia de almacenamiento seguro**: token en `SecureStore` y ausencia de contraseña/CVV/token en `AsyncStorage` y logs.
- [ ] **Evidencia de conexión**: `GET /api/health` o pantalla con datos reales desde el APK, con la URL/IP documentada.
- [ ] **Declaración de pruebas N/A** para criterios condicionales no aplicables (por ejemplo, si no hay checkout o tarjeta).

### 12.2 Definición de Terminado (DoD)

El proyecto se considera terminado cuando:

1. Todos los criterios **Obligatorios** están marcados como cumplidos con evidencia verificable.
2. Los criterios **Condicionales** aplicables están cumplidos; los no aplicables están justificados como N/A.
3. No existe ninguna causal de rechazo automático de la sección 14.
4. El APK final fue instalado y probado en un teléfono Android real contra la API en la Raspberry Pi, y la matriz de pruebas está registrada.
5. La documentación permite que otra persona reproduzca la instalación, ejecución, compilación y prueba desde cero.

---

## 13. Trazabilidad con los PDF base

| Fuente / página | Contenido | Secciones / criterios |
| :--- | :--- | :--- |
| PDF *React Native con Expo para Android*, pp. 1–5 | De web a móvil, React Native, Expo, Hermes, EAS | 1, 2 (`CA-ARQ-*`) |
| pp. 6–10 | Equivalencias de componentes, `<Text>`, `StyleSheet`, React Native Paper, átomos/moléculas | 3 (`CA-UI-*`) |
| pp. 11–12 | Expo Router, navegación, `useWindowDimensions`, safe areas | 3–4 (`CA-UI-06..07`, `CA-NAV-*`) |
| p. 13 | `AsyncStorage`, `expo-secure-store`, no guardar contraseña | 5 (`CA-SEG-*`) |
| pp. 14–15 | `EXPO_PUBLIC_API_URL`, entornos localhost/10.0.2.2/IP Pi, HTTP sin cifrar y `expo-build-properties` | 6 (`CA-API-*`) |
| pp. 16–17 | Teclado, botón atrás, barra de estado, permisos | 9 (`CA-AND-*`) |
| pp. 18–25 | Expo Go/emulador/build, `create-expo-app`, `app.json`, APK vs AAB, EAS Build, instalación, compilación local, problemas frecuentes | 2, 9, 10, 14 (`CA-ARQ-*`, `CA-APK-*`) |
| p. 26 | Actividad práctica y entregable (AppButton, LoginForm, API Pi, `app.json`, APK, captura) | 1.1, 10, 12 |
| PDF *Pasos creación apk con eas*, pp. 1–2 | `npm install`, actualización SDK `expo@^58.0.0` + `expo install --fix`, `eas-cli`, login/whoami, `build:configure`, `eas.json` preview APK, `newArchEnabled`, package Android, `eas build -p android --profile preview`, descarga e instalación | 2, 6, 10 (`CA-ARQ-02`, `CA-APK-01..07`) |
| PDF *Errores comunes de validación en React Native*, pp. 1–2 | Importancia de validar (abandono, soporte, riesgo, datos sucios; app ayuda, servidor protege) | 7, 7.6, 12 |
| pp. 3–5 | Contraseñas, nombre, correo, teléfono, RUT, tarjeta | 7.1–7.3 (`CA-VAL-PWD`, `CA-VAL-NOM`, `CA-VAL-MAIL`, `CA-VAL-TEL`, `CA-VAL-RUT`, `CA-VAL-CARD`) |
| pp. 6–8 | Espacios, UTF-8, emoji, HTML, 500 caracteres, números/cantidades, lista de payloads | 7.4–7.5, 11 (`CA-VAL-TXT`, `CA-VAL-NUM`, matriz) |
| pp. 9–10 | Mensajes útiles vs confusos, conservar formulario, fallas de compra | 7.6, 8 (`CA-VAL-MSG`, `CA-COMP`) |
| p. 11 | Errores propios del celular (teclado, autocorrector, teclado equivocado, botón atrás, girar/cambiar app, toques pequeños) | 9 (`CA-AND-*`) |
| p. 12 | Checklist rápido y validación en servidor | 11, 12 (`CA-VAL-MSG-04`, matriz) |

---

## 14. Causales de rechazo automático

Cualquiera de estas situaciones implica **NO ACEPTADO**, aunque el resto de la app funcione:

1. Uso de `@mui/*`, `react-router-dom`, Tailwind/CSS web, `localStorage` o APIs de DOM en la app móvil.
2. Texto suelto fuera de `<Text>` o error `Text strings must be rendered within a Text component`.
3. La app crashea, muestra pantalla roja o error técnico con las entradas de la matriz (vacío, espacios, emoji, HTML, script, SQL, números extremos, 500 caracteres).
4. Token guardado en `AsyncStorage`/almacenamiento plano en lugar de `SecureStore`, o contraseña/CVV/PAN completo guardado o impreso en logs.
5. El APK no conecta a la API (`Network request failed`) por usar `localhost`, no tener la IP correcta o no incluir la configuración de HTTP en claro en el build.
6. Se entrega un `.aab` en lugar de `.apk`, o el APK no se instala/abre en un teléfono Android real.
7. El formulario se limpia al fallar una validación, o los mensajes de error son técnicos/genéricos ("Error 500", "Campo inválido") sin indicar cómo corregir.
8. La contraseña se recorta en silencio, se bloquea el pegado o se aplican reglas distintas entre registro, login y cambio.
9. Doble toque en "Pagar" o reintento tras corte de red crea pedidos duplicados.
10. El carrito se pierde al volver atrás, al cambiar de app o al expirar la sesión.
11. El checkout mantiene un cupón que ya no corresponde o confirma con un total distinto al mostrado/servido.
12. El teclado tapa campos/botón, o el botón atrás de Android lleva a pasos ya pagados o pierde datos sin aviso.
13. No se probó en un teléfono Android real (solo Expo Go/emulador), o no se entrega la captura con datos reales de la API.
14. La API devuelve 500 ante payloads inválidos o se evidencia inyección/ejecución de HTML/script.

---

## 15. Notas de alineación con el backend Vento actual

Estas observaciones ayudan a implementar y probar los criterios; no reemplazan los criterios anteriores.

- **Contrato de login:** `POST /api/auth/login` recibe `{ "rut": "...", "password": "..." }` y responde `{ success, message, data }` con `data.token` (además de datos del usuario). Errores esperados: `400` por RUT/contraseña inválidos (incluida contraseña fuera de 8–128), `401` por credenciales o cuenta inexistente, `403` por cuenta suspendida. El RUT se valida en servidor con `RutValidator` (Módulo 11).
- **Contrato de respuestas:** todas las respuestas usan `{ success, message, data, errors }`. La app debe leer `success` y mostrar `message`/`errors`; no debe asumir que un HTTP 200 implica `success: true`.
- **Regla de contraseña (alineada cliente/servidor):** `Vento.Api` y la app móvil exigen exactamente **8 a 128 caracteres** en login, registro y cambio de contraseña (`AuthAndUserService.PasswordMinLength` / `PasswordMaxLength` y `validatePassword`). Ninguna capa hace `trim()` ni trunca la contraseña; se aceptan espacios al inicio/medio/fin, símbolos, `ñ`, tildes, emoji y pegado; una contraseña de 100 caracteres se acepta y una de 129 se rechaza con mensaje explícito. Esto satisface `CA-VAL-PWD-02` (máximo amplio ≥64 y reglas idénticas en los tres flujos) y `CA-VAL-PWD-04`.
- **Almacenamiento de contraseña (sin truncado de 72 bytes):** los hashes nuevos usan el prefijo `$v2$` seguido de BCrypt sobre `Base64(SHA-256(UTF-8(password)))` (`AuthAndUserService.HashPassword`). El prehash produce 44 bytes ASCII, por debajo del límite de 72 bytes de BCrypt, de modo que contraseñas de hasta 128 unidades UTF-16 (incluidas tildes, `ñ` y emojis multibyte) no colisionan por truncado. `VerifyAndUpgradePasswordAsync` mantiene compatibilidad con hashes BCrypt existentes (`$2a$`, `$2b$`, `$2y$`) y migra cuentas legadas en texto plano a `$v2$` en el primer login exitoso.
- **Cambio de contraseña:** `POST /api/auth/cambiar-password` está protegido con `[Authorize]` (`Authorization: Bearer <token>`), recibe `{ currentPassword, newPassword, userId? }` y aplica la misma regla 8–128. Sin token o con token inválido responde `401`; contraseña actual incorrecta responde `401` con mensaje que incluye “actual” (la app lo muestra junto al campo sin cerrar la sesión); un usuario no administrador que intenta cambiar la contraseña de otro recibe `403`. Un administrador puede restablecer la contraseña de otro usuario sin `currentPassword`, pero al cambiar su **propia** contraseña (`callerRun == targetRun`) también debe enviar y superar `currentPassword`. El éxito responde `200` con `{ success: true, data: null }`.
- **Sesión ante fallos de red (móvil):** al verificar el token guardado con `GET /api/auth/me`, la app solo elimina el token de `SecureStore` ante `401` (sesión expirada/inválida) o `403` (cuenta suspendida/sin acceso). Ante corte de red, timeout o `5xx` conserva el token, expone `sessionError` y muestra una pantalla de reintento o salida explícita a Login en todas las rutas privadas.
- **Validaciones alineadas (registro):** nombre normalizado (espacios al inicio/fin y dobles colapsados) de 2–100 caracteres, solo letras Unicode/tildes/`ñ`, espacios, apóstrofes (`'`, `’`) y guiones; correo normalizado a minúsculas y sin espacios, con `+`, sin puntos dobles y rechazando TLD mal escritos frecuentes (`con`, `cm`, `comm`, `cmo`, `xom`, `lcl`, `vom`, `nett`, `orgg`); teléfono chileno con formatos `+56 9 1234 5678`, `912345678`, `9-1234-5678`, sin letras; RUT módulo 11 con 8–9 caracteres y `k`/`K`; duplicados de RUT o correo responden `409`. Los errores de validación responden `400` con `{ success: false, message, errors }` (nunca `500` en la matriz probada).
- **Registro:** `POST /api/auth/register` responde `201` con `data.token` y datos del usuario; rechaza `400` por validaciones, `403` si un no administrador intenta autoasignarse `Admin` y `409` por RUT/correo duplicado.
- **Red móvil:** las peticiones nativas (`fetch` en React Native) no están sujetas a CORS de navegador; aun así, el teléfono debe estar en la misma red Wi-Fi que la Raspberry Pi, la API debe escuchar en `0.0.0.0:5000` (ya configurado en `Vento.Api`) y el APK debe incluir la configuración de tráfico HTTP en claro para laboratorio (`CA-API-07`).
- **Datos reales vs. respaldo local:** el frontend web tiene un modo de respaldo local; para el entregable móvil, el flujo demostrado debe consumir la API real en la Raspberry Pi/entorno local, no mocks (`CA-API-06`).
- **Identificador de paquete:** se definió `android.package: "cl.vento.app"` en `mobile/app.json` (estable y distinto del ejemplo `cl.ulagos.miprimeraapp`). El proyecto aún no tiene `owner` de Expo ni credenciales EAS en el repositorio; vincularlos es requisito previo al build (`CA-APK-02`).
- **Aclaración sobre `newArchEnabled` en SDK 58:** `mobile/app.json` mantiene `"newArchEnabled": true` para cumplir literalmente `CA-ARQ-06`; el esquema actual de `expo-doctor` para SDK 58 marca ese campo como adicional no permitido porque la nueva arquitectura ya es obligatoria/por defecto en el SDK. `npx expo config` y `npx expo export --platform android` aceptan la configuración; la compilación nativa real queda pendiente de EAS (`CA-ARQ-06`).
- **Estado de verificación:** la matriz completa de los 91 criterios, con evidencia local, N/A justificados y bloqueos por falta de APK/teléfono/Pi/EAS, está en `AUDITORIA_ACEPTACION_MOVIL.md`.
