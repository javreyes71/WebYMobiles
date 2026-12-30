# Vento Mobile — Aplicación Android (React Native + Expo)

Aplicación móvil de **Vento Marketplace** para Android, construida con **Expo SDK 58 + Expo Router + React Native Paper** y conectada a la API `Vento.Api` (.NET 8 / PostgreSQL / Raspberry Pi).

La lógica de negocio y validaciones del frontend web se adaptó a componentes nativos (`View`, `Text`, `TextInput`, `FlatList`, `KeyboardAvoidingView`, `StyleSheet`) y a los requisitos de la guía **React Native con Expo para Android** y **Errores comunes de validación en React Native**.

---

## 1. Estructura del proyecto

```text
mobile/
├── app/                         # Rutas Expo Router (una pantalla por archivo)
│   ├── _layout.jsx              # Stack raíz + SafeAreaProvider + PaperProvider + AuthProvider
│   ├── index.jsx                # Inicio: estado de API y accesos
│   ├── login.jsx                # Inicio de sesión (RUT + contraseña)
│   ├── register.jsx             # Registro de comprador
│   ├── tienda.jsx               # Catálogo de productos (API real)
│   ├── servicios.jsx            # Directorio de servicios (API real)
│   ├── perfil.jsx               # Perfil protegido + cerrar sesión
│   └── cambiar-password.jsx     # Cambio de contraseña (protegido)
├── src/
│   ├── components/atoms/AppButton.jsx
│   ├── components/molecules/    # LoginForm, RegisterForm, ChangePasswordForm, SessionErrorState
│   ├── context/AuthContext.jsx  # Sesión, registro, logout y expiración de token
│   ├── hooks/useRequireAuth.js  # Guardián de rutas privadas
│   ├── hooks/useUnsavedChangesGuard.js # Aviso al salir de un formulario con cambios
│   ├── services/api.js          # Cliente HTTP con contrato { success, message, data, errors }
│   ├── services/storage.js      # SecureStore (token) + AsyncStorage (RUT recordado)
│   ├── theme.js                 # Tema Paper y tokens Vento
│   └── utils/                   # roles.js, validadores QA y navegación (reset de historial)
├── assets/                      # Icono, icono adaptativo y splash
├── app.json                     # Configuración Expo/Android
├── eas.json                     # Perfil preview con buildType apk
└── .env.example                 # Plantilla de EXPO_PUBLIC_API_URL
```

---

## 2. Requisitos

- Node.js 18+ y npm (probado con Node 26 / npm 11).
- Expo Go en el teléfono o un emulador Android, para desarrollo.
- Cuenta gratuita de Expo y `eas-cli` para compilar el APK en la nube.
- Backend `Vento.Api` activo en el PC o Raspberry Pi (`http://<IP>:5000/api/health`).
- Teléfono y PC/Raspberry Pi en la **misma red Wi-Fi** para probar en dispositivo físico.

---

## 3. Instalación y ejecución local

```bash
cd mobile
npm install
# Si el proyecto base venía de una versión anterior de Expo:
# npm install expo@^58.0.0 && npx expo install --fix
# Verificar versiones compatibles con el SDK:
npx expo install --fix
npx expo start
```

- Escanea el QR con **Expo Go** (teléfono en la misma red) o presiona `a` para abrir un emulador Android.
- Los cambios de configuración nativa (HTTP sin cifrar, plugins, nueva arquitectura) **no** se ven en Expo Go: requieren un development build o el APK.

### 3.1 Variables de entorno

```bash
cp .env.example .env
```

Edita `mobile/.env` según dónde ejecutes la app:

| Entorno de prueba | `EXPO_PUBLIC_API_URL` |
| :--- | :--- |
| Navegador / PC local | `http://localhost:5000` |
| Emulador Android (AVD) | `http://10.0.2.2:5000` |
| Teléfono físico (misma Wi-Fi) | `http://<IP_DE_LA_RASPBERRY_O_PC>:5000` |

Notas:

- El archivo `.env` está en `.gitignore` y **no** se sube al repositorio; solo se versiona `.env.example`.
- En Expo se usa `process.env.EXPO_PUBLIC_API_URL` (no `VITE_API_URL` ni `import.meta.env`).
- El valor de `EXPO_PUBLIC_*` queda **embebido en el build**: si cambias la URL debes recompilar la app (no basta recargar Metro en el APK ya instalado).
- El valor es público (no pongas secretos ni credenciales de base de datos en variables `EXPO_PUBLIC_*`).

### 3.2 HTTP sin cifrar en Android (solo laboratorio)

`app.json` incluye el plugin `expo-build-properties` con:

```json
{
  "android": {
    "usesCleartextTraffic": true
  }
}
```

Esto permite que el APK de laboratorio se conecte por `http://` a la IP de la Raspberry Pi. **Solo debe usarse en laboratorio**: los datos viajan sin cifrar. Fuera del laboratorio se recomienda HTTPS en el backend y retirar esta opción (requiere recompilar el APK).

---

## 4. Generar el APK con EAS Build

```bash
# 1. Instalar EAS CLI (global o mediante npx)
npm install -g eas-cli
eas --version

# 2. Iniciar sesión con la cuenta de Expo
eas login
eas whoami

# 3. Vincular/configurar el proyecto (elige tu cuenta u organización como owner)
eas build:configure

# 4. Compilar el APK de laboratorio (perfil preview configurado en eas.json)
eas build -p android --profile preview
```

- `eas.json` ya define el perfil `preview` con `"android": { "buildType": "apk" }`.
- El build corre en la nube de Expo; al terminar entrega un enlace/QR de descarga del `.apk` (no `.aab`).
- Para instalar en teléfono físico: abre el enlace en el teléfono, autoriza la instalación de fuentes desconocidas e instala.
- Para emulador: `eas build:run -p android --latest` o `adb install <archivo>.apk`.
- Antes de compilar verifica que `mobile/.env` tenga la IP correcta de la Raspberry Pi. El APK debe probarse **instalado**, no solo en Expo Go.
- `app.json` define `android.package: "cl.vento.app"`, `versionCode: 1`, `newArchEnabled: true` e icono adaptativo. Incrementa `versionCode` en cada nueva entrega.
- La orientación está fijada en `portrait`; los formularios conservan su estado al cambiar de app y volver (la app no rota a horizontal).
- **Nota sobre la cuenta Expo:** este repositorio no incluye credenciales ni `owner` en `app.json`. Cada equipo debe iniciar sesión con su cuenta (`eas login`), vincular el proyecto con `eas build:configure` o agregar `"owner": "<cuenta-u-organización>"` en `app.json` antes de compilar.

---

## 5. Funcionalidades y criterios implementados

### 5.1 Pantallas

- **Inicio (`index`)**: ruta protegida; consulta real `GET /api/health`, muestra estado de API/PostgreSQL y accesos a Tienda, Servicios y Perfil.
- **Login (`login`)**: RUT chileno validado con Módulo 11, contraseña con reglas visibles, ojo de visibilidad, bloqueo de doble envío, conserva datos ante error y muestra mensajes del backend (incluida cuenta suspendida).
- **Registro (`register`)**: nombre, RUT, correo, teléfono, contraseña y confirmación; validación cliente + servidor, mensajes accionables, límites y conservación de datos.
- **Tienda (`tienda`)**: `GET /api/productos` con búsqueda, pull-to-refresh, estados de carga/vacío/error con reintento, grilla de 2 columnas en pantallas > 600 dp.
- **Servicios (`servicios`)**: `GET /api/servicios` con la misma experiencia que Tienda.
- **Perfil (`perfil`)**: ruta protegida (redirige a Login sin sesión), datos de cuenta, cambio de contraseña y cierre de sesión.
- **Cambiar contraseña (`cambiar-password`)**: ruta protegida, contraseña actual + nueva con las mismas reglas de registro/login; `POST /api/auth/cambiar-password` con Bearer token.

### 5.2 Seguridad y sesión

- El **token JWT** se guarda exclusivamente en `expo-secure-store` (`SecureStore.setItemAsync` / `getItemAsync`).
- La **contraseña nunca** se guarda en el dispositivo ni se imprime en logs. `AsyncStorage` solo almacena una preferencia no sensible: el RUT recordado para precargar el Login (sin token ni datos del usuario).
- Al reiniciar la app, la sesión solo se considera válida después de verificar el token con `GET /api/auth/me`. Si la API confirma que el token expiró o es inválido (`401`) o la cuenta no tiene acceso (`403`), se limpia la sesión y se muestra el aviso en Login.
- Si la verificación falla por corte de red, timeout o error `5xx`, **se conserva el token** en SecureStore y se muestra la pantalla `SessionErrorState` con **Reintentar** e **Ir a iniciar sesión** en todas las rutas privadas; no se redirige ni se borra la sesión automáticamente.
- Sesión expirada o token inválido (HTTP 401 en una petición autenticada): se limpia la sesión, se muestra un aviso en Login y se redirige a Login.
- La pantalla de Inicio, Perfil, Cambiar contraseña, Tienda y Servicios usan el guardián `useRequireAuth`; no muestran información privada sin sesión.
- Al iniciar sesión o registrarse se navega a la pantalla principal como raíz del historial. Al cerrar sesión se eliminan token y estado en memoria, se limpia el historial de navegación y se vuelve a Login; el botón atrás no puede reingresar a una pantalla privada.

### 5.3 Validación (cliente y servidor)

| Campo | Reglas implementadas |
| :--- | :--- |
| **Contraseña** | Mínimo 8 caracteres, máximo 128; mismas reglas en registro, login y cambio; no se recorta ni altera en silencio; acepta espacios, símbolos, ñ, tildes y emoji; permite pegar; 100 caracteres se aceptan; regla visible antes de escribir. |
| **Nombre** | Acepta tildes/ñ, apóstrofes, guiones, nombres compuestos y de 2 letras (`Li`); limpia espacios al inicio/fin y espacios dobles; solo espacios se rechaza; entre 2 y 100 caracteres. |
| **Correo** | Normaliza espacios del autocorrector y mayúsculas; acepta `+` (`ana+tienda@gmail.com`); rechaza formatos inválidos y dominios mal escritos frecuentes (`ana@gmail.con`); duplicado devuelve 409 con mensaje claro; teclado email sin autocorrector. |
| **Teléfono** | Acepta `+56 9 1234 5678`, `912345678`, `9-1234-5678`; normaliza a `56XXXXXXXXX`; rechaza letras con mensaje; teclado telefónico. |
| **RUT** | Acepta `12.345.678-5`, `12345678-5`, `123456785` y `k`/`K`; valida Módulo 11 en cliente y en la API (`RutValidator`); teclado permite K; error junto al campo. |
| **Búsqueda** | Máximo 100 caracteres con aviso visible; una búsqueda más larga se rechaza con mensaje y no llama a la API. |
| **Mensajes y formularios** | Mensajes accionables en español sin jerga técnica, junto al campo; al fallar se conserva lo escrito y solo se marca el campo con error; botones bloqueados durante el envío; errores del backend (`message` + `errors`) se muestran al usuario. |
| **Redacción/inyección** | Textos se renderizan como `Text` nativo (nunca HTML); el backend usa consultas parametrizadas; entradas extrañas no cierran la app ni generan errores técnicos. |
| **Teclado/Android** | `KeyboardAvoidingView` + `ScrollView` con `keyboardShouldPersistTaps="handled"` en Login, Registro y Cambio de contraseña; `useWindowDimensions` + safe areas; botón atrás nativo de Expo Router sin perder formularios. |

### 5.4 Alcance no incluido (N/A)

La aplicación móvil implementa autenticación, registro, catálogo de productos/servicios y perfil. **No** incluye carrito, checkout, pagos/tarjeta ni permisos de dispositivo; por lo tanto los criterios condicionales de compra, tarjeta y permisos se consideran **No Aplica** en esta entrega. Si se agregan en el futuro, deben cumplirse los criterios `CA-COMP-*`, `CA-VAL-CARD-*` y `CA-AND-07` del documento `CRITERIOS_ACEPTACION_MOVIL.md`.

---

## 6. Cuentas demo (backend Vento)

| Perfil | RUT | Contraseña |
| :--- | :--- | :--- |
| Administrador | `12.345.678-5` | `admin1234` |
| Vendedor Productos | `16.234.567-2` | `vento1234` |
| Proveedor Servicios | `18.345.678-4` | `servicio1234` |
| Comprador | `15.932.486-9` | `compra1234` |
| Vendedor pendiente de aprobación | `19.876.543-0` | `pendiente1234` |

---

## 7. Verificación rápida antes de entregar

```bash
# Compatibilidad de dependencias con el SDK
npx expo install --fix
npx expo-doctor

# Bundle de producción Android (debe terminar sin errores)
npx expo export --platform android
```

Checklist manual mínimo en teléfono real con el APK:

1. Configura `.env` con la IP de la Raspberry Pi y compila con `eas build -p android --profile preview`.
2. Instala el APK, inicia sesión con una cuenta demo y confirma que Inicio muestra “API y PostgreSQL conectados”.
3. Abre Tienda y Servicios: deben listar datos reales del backend (y mostrar error+reintento si apagas la API).
4. Prueba registro con nombre `Ñandú Pérez-O'Higgins`, teléfono `+56 9 1234 5678`, correo con `+` y contraseña con espacios/ñ/100 caracteres.
5. Prueba errores: RUT inválido, correo `ana@gmail.con`, contraseña corta, duplicado, API caída; verifica que no se borra lo escrito.
6. Prueba cerrar sesión y entrar a Perfil sin sesión (debe redirigir a Login); cierra sesión y usa atrás (no debe volver a Perfil).
7. Con teclado abierto recorre Login/Registro/Cambio de contraseña y verifica que el botón responde al primer toque.
8. Cambia de app y vuelve con un formulario a medio llenar: los datos deben permanecer.
9. En tablet o pantalla > 600 dp, Tienda/Servicios deben mostrar 2 columnas sin desbordes.
