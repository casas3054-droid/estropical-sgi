# Estropical SGI — MVC simplificado en español

Esta edición mantiene el sistema de viajes local con **Node.js, Express y PostgreSQL 17**.  
La base de datos ya debe existir en el servidor PostgreSQL local y se administra mediante pgAdmin 4. **pgAdmin es el administrador, no el almacén de las tablas.**

## Estructura

```
estropical-sgi/
├── vistas/              # HTML, CSS y JavaScript del navegador
│   ├── index.html
│   ├── estilos.css
│   ├── interfaz.js
│   ├── api.js
│   ├── componentes.js
│   └── recarga.js
├── controladores/       # API, endpoints, autenticación y lógica HTTP
│   ├── rutas.js          # Todas las rutas HTTP en un solo archivo
│   ├── seguridad.js      # JWT y control de acceso por roles
│   ├── recarga.js        # Notificación de recarga local
│   ├── acceso.js, inicio.js, clientes.js, proveedores.js
│   ├── servicios.js, cotizaciones.js, reservas.js, pagos.js
│   └── recomendaciones.js, reportes.js, administracion.js
├── modelos/             # Conexión DB, consultas de identidad, auditoría y recomendación
│   ├── conexion.js
│   ├── usuarios.js
│   ├── auditoria.js
│   └── motor-recomendaciones.js
├── pruebas/             # Pruebas unitarias del recomendador
├── .vscode/             # Configuración para depurar desde VS Code
├── servidor.js          # Arranque de Express y montaje de rutas/vistas
├── .env.example         # Plantilla local, SIN credenciales reales
├── .gitignore
├── package.json
└── README.md
```

## Configuración inicial en Windows y VS Code

1. Haz un **respaldo de la carpeta anterior** y una copia de seguridad de `estropical_sgi` desde pgAdmin antes de cambiar archivos.
2. Abre **esta carpeta nueva** en VS Code. No sobrescribas el proyecto anterior hasta validar los módulos.
3. Copia el `.env` de tu proyecto anterior **solo a esta carpeta local** (sin subirlo a GitHub). Si no tienes `.env`, ejecuta `Copy-Item .env.example .env` y configura `DB_PASSWORD` y `JWT_SECRET`.
4. Confirma que PostgreSQL local está iniciado y que `estropical_sgi` contiene las tablas.
5. En terminal PowerShell, ejecuta:

```powershell
npm.cmd install
npm.cmd run check
npm.cmd test
npm.cmd run dev
```

6. Abre http://localhost:3000/api/health: debe aparecer `"ok":true` y `"database":true`.
7. Abre http://localhost:3000. Prueba accesos, clientes, cotizaciones, reservas, pagos, recomendaciones y administración.

**No ejecutes `npm run db:init`**: fue retirado para preservar tus 10 registros de prueba en PostgreSQL. Tampoco hace falta Docker.

## ¿Dónde modifico cada cosa?

| Necesidad | Archivo | 
|---|---|
| Diseño/colores | `vistas/estilos.css` |
| Estructura del login y panel | `vistas/index.html` |
| Pantallas y formularios dinámicos | `vistas/interfaz.js` |
| Llamadas HTTP del navegador | `vistas/api.js` |
| Utilidades de presentación | `vistas/componentes.js` |
| API y endpoints | `controladores/rutas.js` |
| Lógica de clientes | `controladores/clientes.js` |
| Lógica de cotizaciones | `controladores/cotizaciones.js` |
| Autenticación/autorización | `controladores/acceso.js`, `controladores/seguridad.js` |
| Conexión a PostgreSQL | `modelos/conexion.js` y `.env` |
| Consultas de usuarios | `modelos/usuarios.js` |
| Auditoría | `modelos/auditoria.js` |
| Recomendador | `modelos/motor-recomendaciones.js` |

## Sobre MVC

Esta es una **organización MVC simplificada**, sin renombrar los endpoints (`/api/clients`, `/api/auth` etc.) ni cambiar la base. El frontend se encuentra agrupado en `vistas`. La lógica HTTP y los permisos están en `controladores`. La conexión PostgreSQL, autenticación del modelo y servicios de datos reutilizables están en `modelos`.

**Nota técnica:** algunas consultas SQL de la versión inicial aún permanecen en controladores. La reorganización no cambia sus reglas de negocio; una futura mejora será extraer esas consultas a los modelos para alcanzar un MVC más estricto.

## Respaldo de la base de datos

No se incluye la carpeta `db/`: **no elimina tablas existentes**. Al no incluir `schema.sql`, se requiere un respaldo/exportación de esquema independiente si deseas instalar este proyecto en otra computadora. En pgAdmin puedes hacer un Backup del esquema y datos.

## Problemas frecuentes

- `password authentication failed`: revisar `.env` y la contraseña del servidor PostgreSQL (no necesariamente la contraseña maestra de pgAdmin).
- `ECONNREFUSED` puerto 5432: iniciar el servicio PostgreSQL o verificar el puerto en pgAdmin.
- `relation ... does not exist`: este proyecto ya no crea tablas; restaurar o importar un esquema de base de datos válido.
- `Cannot find module`: ejecutar `npm.cmd install` desde la carpeta raíz de esta versión.
- Para conservar cambios locales no presentes en la versión anterior, comparar y migrar manualmente antes de sustituir.
