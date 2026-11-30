# Sistema de Diagnóstico de Equipo Tecnológico — CGTI

Aplicación web para que el personal de la Universidad de Colima solicite el diagnóstico de equipos de cómputo, redes, periféricos y equipo de oficina. El personal de la CGTI (Coordinación General de TI) revisa cada solicitud, registra el diagnóstico, firma la aceptación y genera una hoja imprimible.

Originalmente el sistema funcionaba como un único `index.html` que guardaba todo en `localStorage`. Ahora usa un backend PHP con MySQL/MariaDB, sesiones y contraseñas cifradas, conservando el mismo diseño y comportamiento visual.

## Propósito

- Centralizar las solicitudes de diagnóstico en una base de datos real.
- Permitir que cada usuario consulte únicamente sus propias solicitudes.
- Dar al administrador una bandeja con filtros, estadísticas y gestión de estados.
- Capturar las firmas del solicitante y del especialista directamente en pantalla.
- Emitir una hoja de diagnóstico imprimible una vez aceptada la solicitud.

## Funcionalidades

- Registro e inicio de sesión con roles `user` y `admin`.
- Selección de municipio y plantel/dependencia.
- Nueva solicitud con datos del equipo, descripción del problema y firma en canvas.
- Folio generado en el servidor con el formato `CGTI-AÑO-NNNN`.
- Estados: `Pendiente`, `En revisión`, `Diagnóstico listo`, `Aceptada`.
- Panel de usuario con el avance de cada solicitud.
- Panel de administrador con totales, filtros por municipio, plantel, estado y fechas.
- Guardado de borrador, aceptación y firma del especialista.
- Impresión de la hoja de diagnóstico con ambas firmas.
- Notificaciones tipo toast y manejo de errores de la API.

## Tecnologías

- **Frontend:** HTML5, CSS3 y JavaScript vanilla (sin frameworks).
- **Backend:** PHP 8 con PDO y sentencias preparadas.
- **Base de datos:** MySQL/MariaDB (`utf8mb4`).
- **Servidor local:** XAMPP (Apache + MySQL + phpMyAdmin).
- **Autenticación:** sesiones nativas de PHP y `password_hash` / `password_verify`.

## Estructura de la carpeta

```text
basexd/
├── index.html                  Interfaz completa: login, panel de usuario, panel admin, modales y hoja imprimible
├── assets/
│   ├── css/styles.css          Estilos originales extraídos del HTML
│   └── js/app.js               Lógica del frontend: vistas, canvas de firma, fetch a la API, filtros y toasts
├── api/
│   ├── config.php              Conexión PDO, cabeceras JSON, sesiones y utilidades comunes
│   ├── auth.php                Registro, login, logout y consulta de la sesión actual
│   └── solicitudes.php         Listado, detalle, creación, borrador y aceptación de solicitudes
├── database/
│   ├── schema.sql              Creación de la base, tablas, admin semilla y 3 solicitudes de ejemplo
│   └── .htaccess               Bloquea el acceso web al archivo SQL
└── README.md
```

## Cómo funciona

1. **Registro / login:** el formulario envía los datos a `api/auth.php`. El backend valida las credenciales con `password_verify`, crea la sesión PHP y devuelve el usuario en formato JSON. El frontend guarda el usuario solo en memoria (`currentUser`), no en `localStorage`.
2. **Sesión persistente:** al recargar la página, `app.js` llama a `auth.php?action=me`; si la sesión sigue activa, abre directamente el panel correspondiente.
3. **Nueva solicitud:** el usuario llena el formulario y firma en un canvas. `submitNewRequest()` envía los datos y la firma como dataURL PNG a `api/solicitudes.php` con `action=create`.
4. **Folio:** el servidor abre una transacción, calcula `MAX(id) + 1`, arma el folio `CGTI-AÑO-NNNN` e inserta la solicitud con estado `Pendiente`.
5. **Panel del usuario:** `renderUserRequests()` solicita `GET api/solicitudes.php`; el backend devuelve únicamente las solicitudes del usuario autenticado. El detalle muestra el avance del estado y el diagnóstico cuando existe.
6. **Panel del administrador:** el backend devuelve todas las solicitudes. El frontend calcula estadísticas y filtros en memoria. El admin puede guardar un borrador (`action=draft`) o aceptar y firmar (`action=accept`).
7. **Aceptación:** para aceptar se exige diagnóstico y firma del especialista. El servidor cambia el estado a `Aceptada` y registra `fecha_aceptacion`.
8. **Impresión:** la hoja se arma en el frontend con los datos, el diagnóstico y ambas firmas. El usuario solo puede imprimir solicitudes en estado `Aceptada`; el backend lo valida con `GET solicitudes.php?id=...&print=1`.
9. **Permisos:** las reglas se validan en el servidor, no solo en la interfaz. Un usuario no puede ver solicitudes ajenas, aceptar, cambiar estados ni firmar como especialista.

## Base de datos

Base: `diagnostico_cgti` (InnoDB, `utf8mb4_unicode_ci`).

### `usuarios`

| Campo | Descripción |
|---|---|
| `id` | Identificador autoincremental |
| `nombre` | Nombre completo |
| `email` | Correo único |
| `password_hash` | Contraseña cifrada con `password_hash` |
| `rol` | `user` o `admin` |
| `municipio`, `campus` | Ubicación del usuario |
| `created_at` | Fecha de alta |

### `solicitudes`

| Campo | Descripción |
|---|---|
| `id`, `folio` | Identificador y folio único |
| `usuario_id` | FK a `usuarios` |
| `solicitante`, `municipio`, `campus`, `lugar`, `fecha` | Datos de la solicitud |
| `categoria`, `tipo_equipo`, `marca`, `modelo` | Datos del equipo |
| `numero_serie`, `numero_inventario` | Identificadores opcionales |
| `descripcion_problema` | Texto del problema reportado |
| `firma_solicitante` | Firma en dataURL PNG |
| `status` | `Pendiente`, `En revisión`, `Diagnóstico listo`, `Aceptada` |
| `diagnostico` | Diagnóstico técnico |
| `firma_admin` | Firma del especialista |
| `fecha_aceptacion` | Fecha en que se aceptó |
| `created_at`, `updated_at` | Auditoría |

## Endpoints de la API

| Método | Ruta | Acción | Permisos |
|---|---|---|---|
| `POST` | `api/auth.php?action=login` | Iniciar sesión | Público |
| `POST` | `api/auth.php?action=register` | Crear cuenta de usuario | Público |
| `POST` | `api/auth.php?action=logout` | Cerrar sesión | Autenticado |
| `GET` | `api/auth.php?action=me` | Usuario de la sesión | Público (devuelve `null` sin sesión) |
| `GET` | `api/solicitudes.php` | Listar solicitudes propias o todas (admin) | Autenticado |
| `GET` | `api/solicitudes.php?id=N` | Ver detalle | Dueño o admin |
| `GET` | `api/solicitudes.php?id=N&print=1` | Datos para imprimir | Dueño con estado `Aceptada` o admin |
| `POST` | `api/solicitudes.php` con `action=create` | Crear solicitud | Autenticado |
| `POST` | `api/solicitudes.php` con `action=draft` | Guardar borrador | Solo admin |
| `POST` | `api/solicitudes.php` con `action=accept` | Aceptar y firmar | Solo admin |

## Instalación en XAMPP

1. Inicia **Apache** y **MySQL** desde el panel de XAMPP.
2. Copia la carpeta del proyecto a `C:\xampp\htdocs\basexd`.
3. Abre `http://localhost/phpmyadmin`.
4. Importa `database/schema.sql` (crea la base `diagnostico_cgti`, las tablas y los datos de ejemplo).
5. Abre `http://localhost/basexd/`.

La conexión está configurada en `api/config.php` para `127.0.0.1:3306`, usuario `root` y contraseña vacía (valores por defecto de XAMPP). Si tu instalación usa otra contraseña, ajústala ahí.

## Credenciales de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@ucol.mx` | `admin123` |
| Usuario | `arturo@ucol.mx` | `123456` |
| Usuario | `sofia@ucol.mx` | `123456` |
| Usuario | `carlos@ucol.mx` | `123456` |

Al iniciar sesión como administrador hay que seleccionar el rol **Administrador** en la pantalla de acceso.

## Seguridad

- Contraseñas almacenadas con `password_hash`; nunca en texto plano ni en el frontend.
- Consultas con PDO y sentencias preparadas.
- Sesiones PHP con cookie `HttpOnly` y `SameSite=Lax`.
- Validación de permisos y de estados en el servidor.
- El folio se genera en el servidor dentro de una transacción.
- `database/.htaccess` impide descargar el archivo SQL desde el navegador.
