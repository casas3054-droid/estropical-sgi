# Sistema de Gestión Integral — estropical.com

MVP académico del **Sistema de Gestión Integral para estropical.com**. Implementa el flujo definido en el Capítulo III: autenticación y roles, clientes y preferencias, proveedores y servicios turísticos, cotizaciones y detalle, itinerarios, reservas, pagos, recomendaciones, reportes y auditoría.

## Arquitectura elegida

- **Frontend:** HTML5 + CSS3 + JavaScript (SPA ligera, sin framework externo).
- **Backend:** Node.js + Express, API REST.
- **Base de datos:** PostgreSQL.
- **Seguridad:** JWT, hash bcrypt, RBAC y bitácora de auditoría.
- **Estructura:** presentación → API/controladores → lógica → PostgreSQL.

El mismo servidor Express publica el frontend y la API. Esto simplifica la ejecución local y evita configurar CORS entre dos servidores.

## Pantallas incluidas

1. Inicio / panel principal.
2. Clientes y preferencias.
3. Servicios turísticos y proveedores.
4. Cotizaciones + detalle + itinerario.
5. Reservas.
6. Pagos.
7. Recomendaciones.
8. Reportes y exportación CSV.
9. Administración de usuarios y auditoría.

El seed inicial crea datos de demostración para que el panel muestre **248 clientes activos, 12 reservas pendientes, 5 pagos pendientes y 3 alertas**, reproduciendo el bosquejo del proyecto.

## Opción A — ejecutar con Docker Desktop (más sencilla)

Requisitos: Docker Desktop.

Desde esta carpeta:

```powershell
docker compose up --build
```

Luego abrir:

```text
http://localhost:3000
```

La primera ejecución crea las tablas y carga los datos de demostración automáticamente.

Para detener:

```powershell
docker compose down
```

Para borrar también la base de datos de demostración y empezar desde cero:

```powershell
docker compose down -v
```

## Opción B — PostgreSQL + Node.js instalados en Windows

Requisitos:

- Node.js 20 o superior.
- PostgreSQL 15/16 o superior.
- Opcional: pgAdmin 4.

### 1. Crear la base de datos

En pgAdmin:

1. Conectarse al servidor PostgreSQL.
2. Clic derecho en **Databases** → **Create** → **Database**.
3. Nombre: `estropical_sgi`.

También se incluye `db/create_database.sql`.

### 2. Configurar variables

En PowerShell:

```powershell
Copy-Item .env.example .env
notepad .env
```

Ajustar principalmente:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=estropical_sgi
DB_USER=postgres
DB_PASSWORD=TU_CONTRASEÑA_DE_POSTGRES
JWT_SECRET=UNA_CLAVE_LARGA_Y_ALEATORIA
```

### 3. Instalar dependencias

```powershell
npm install
```

### 4. Crear tablas y cargar datos demo

```powershell
npm run db:init
```

### 5. Iniciar el sistema

```powershell
npm start
```

Abrir `http://localhost:3000`.

También puede ejecutarse `START_WINDOWS.ps1` después de crear la base de datos.

## Usuarios demo

| Perfil | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@estropical.local` | `Demo1234!` |
| Agente | `agente@estropical.local` | `Demo1234!` |
| Cliente | `cliente@estropical.local` | `Demo1234!` |

Cambiar estas credenciales antes de un despliegue real.

## Flujo de prueba recomendado

1. Ingresar como **Agente**.
2. Revisar **Clientes**.
3. Abrir **Servicios** y registrar proveedor/servicio si se desea.
4. Crear una **Cotización** seleccionando cliente y servicios.
5. Desde Cotizaciones, usar **Reservar** para convertirla en reserva.
6. Entrar a **Pagos** y registrar/actualizar el estado.
7. Entrar a **Recomendaciones**, seleccionar un cliente y generar sugerencias.
8. Ingresar como **Administrador** para ver **Reportes** y **Auditoría**.

## Relación con el modelo E-R

Las tablas principales implementadas son:

- `rol` — `usuario`
- `cliente` — `preferencia`
- `proveedor` — `servicio`
- `cotizacion` — `cotizacion_det`
- `cotizacion` — `itinerario`
- `itinerario/cotizacion` — `reserva`
- `reserva` — `pago`
- `cliente/servicio` — `recomendacion`
- `usuario` — `auditoria`

## Comandos útiles

```powershell
npm run db:init   # crea/actualiza esquema y seed sin borrar datos existentes
npm start         # inicia servidor normal
npm run dev       # reinicia servidor al modificar backend
npm test          # pruebas del motor de recomendación
npm run check     # comprobación sintáctica
```

## Puertos

- Aplicación: `3000`
- PostgreSQL: `5432`

Si alguno está ocupado, cambie `PORT` o el mapeo de puertos en `docker-compose.yml`.

## Seguridad y alcance del piloto

- El sistema **registra estados de pago**, pero no procesa transacciones bancarias reales.
- El usuario cliente solo consulta su información vinculada.
- Administrador y agente operan según RBAC.
- Los cambios críticos se almacenan en `auditoria`.
- En producción se debe usar HTTPS, un `JWT_SECRET` fuerte, rotación de credenciales, respaldo real de PostgreSQL y configuración segura del servidor.

## Estructura

```text
estropical-sgi/
├─ db/
│  ├─ schema.sql
│  └─ create_database.sql
├─ public/
│  ├─ index.html
│  ├─ styles.css
│  └─ app.js
├─ src/
│  ├─ middleware/auth.js
│  ├─ routes/
│  ├─ services/recommendation.js
│  ├─ utils/audit.js
│  ├─ app.js
│  ├─ db.js
│  └─ init-db.js
├─ tests/
├─ .env.example
├─ docker-compose.yml
├─ Dockerfile
└─ package.json
```

## Problemas comunes

**`password authentication failed for user postgres`**  
La contraseña de `.env` no coincide con la configurada en PostgreSQL.

**`database estropical_sgi does not exist`**  
Crear primero la base desde pgAdmin o ejecutar `db/create_database.sql` conectado a `postgres`.

**`ECONNREFUSED 127.0.0.1:5432`**  
El servicio PostgreSQL no está iniciado o usa otro puerto.

**Puerto 3000 ocupado**  
Cambiar `PORT=3001` en `.env` y abrir `http://localhost:3001`.
