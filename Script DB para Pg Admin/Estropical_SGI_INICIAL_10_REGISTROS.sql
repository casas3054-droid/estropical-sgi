-- ESTROPICAL SGI: BASE LOCAL LIMPIA (PostgreSQL 17)
-- Proyecto MVC: Node.js/Express + PostgreSQL + pgAdmin 4
-- Ejecutar EN UNA BASE VACIA llamada estropical_sgi, desde pgAdmin -> Query Tool.
-- No ejecutar en una base con datos. No ejecutar npm run db:init después.
-- Datos SIMULADOS para pruebas; NO usar estas credenciales en producción.
-- Contraseña DEMO: Demo1234! (hash bcrypt, coste 12; NO se almacena en texto plano).
-- Codificación: UTF-8.

BEGIN;
SET LOCAL search_path TO public;

-- Seguridad: evitar sobrescribir o combinar registros con una base anterior.
DO $$
BEGIN
  IF to_regclass('public.cliente') IS NOT NULL
     OR to_regclass('public.usuario') IS NOT NULL
     OR to_regclass('public.reserva') IS NOT NULL THEN
    RAISE EXCEPTION 'La base NO está vacía. Crea una base nueva estropical_sgi antes de ejecutar este archivo.';
  END IF;
END;
$$;

-- 1) TABLAS, RELACIONES, RESTRICCIONES E ÍNDICES
-- Esquema original del proyecto: db/schema.sql, SIN cambios.
CREATE TABLE IF NOT EXISTS rol (
  id_rol SERIAL PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS usuario (
  id_usuario SERIAL PRIMARY KEY,
  id_rol INTEGER NOT NULL REFERENCES rol(id_rol),
  nombre VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO','INACTIVO','BLOQUEADO')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cliente (
  id_cliente SERIAL PRIMARY KEY,
  id_usuario INTEGER UNIQUE REFERENCES usuario(id_usuario) ON DELETE SET NULL,
  documento VARCHAR(40) UNIQUE,
  nombre VARCHAR(140) NOT NULL,
  genero VARCHAR(20),
  fecha_nacimiento DATE,
  telefono VARCHAR(50),
  email VARCHAR(160),
  estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO','INACTIVO')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS preferencia (
  id_preferencia SERIAL PRIMARY KEY,
  id_cliente INTEGER NOT NULL UNIQUE REFERENCES cliente(id_cliente) ON DELETE CASCADE,
  presupuesto NUMERIC(12,2),
  destinos TEXT,
  actividades TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS proveedor (
  id_proveedor SERIAL PRIMARY KEY,
  tipo VARCHAR(40) NOT NULL,
  nombre VARCHAR(140) NOT NULL,
  contacto VARCHAR(140),
  email VARCHAR(160),
  telefono VARCHAR(50),
  estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO','INACTIVO')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS servicio (
  id_servicio SERIAL PRIMARY KEY,
  id_proveedor INTEGER NOT NULL REFERENCES proveedor(id_proveedor),
  nombre VARCHAR(180) NOT NULL,
  tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('VUELO','HOTEL','PAQUETE','ACTIVIDAD','TRASLADO','SEGURO')),
  descripcion TEXT,
  destino VARCHAR(120),
  precio_base NUMERIC(12,2) NOT NULL CHECK (precio_base >= 0),
  fecha_inicio TIMESTAMPTZ,
  fecha_fin TIMESTAMPTZ,
  estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO','INACTIVO')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cotizacion (
  id_cotizacion SERIAL PRIMARY KEY,
  id_cliente INTEGER NOT NULL REFERENCES cliente(id_cliente),
  id_agente INTEGER NOT NULL REFERENCES usuario(id_usuario),
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  estado VARCHAR(20) NOT NULL DEFAULT 'BORRADOR' CHECK (estado IN ('BORRADOR','ENVIADA','ACEPTADA','RECHAZADA','VENCIDA')),
  observaciones TEXT
);

CREATE TABLE IF NOT EXISTS cotizacion_det (
  id_detalle SERIAL PRIMARY KEY,
  id_cotizacion INTEGER NOT NULL REFERENCES cotizacion(id_cotizacion) ON DELETE CASCADE,
  id_servicio INTEGER NOT NULL REFERENCES servicio(id_servicio),
  cantidad INTEGER NOT NULL DEFAULT 1 CHECK (cantidad > 0),
  precio NUMERIC(12,2) NOT NULL CHECK (precio >= 0)
);

CREATE TABLE IF NOT EXISTS itinerario (
  id_itinerario SERIAL PRIMARY KEY,
  id_cotizacion INTEGER NOT NULL UNIQUE REFERENCES cotizacion(id_cotizacion) ON DELETE CASCADE,
  fecha_inicio TIMESTAMPTZ,
  fecha_fin TIMESTAMPTZ,
  detalle TEXT,
  estado VARCHAR(20) NOT NULL DEFAULT 'BORRADOR' CHECK (estado IN ('BORRADOR','CONFIRMADO','CANCELADO'))
);

CREATE TABLE IF NOT EXISTS reserva (
  id_reserva SERIAL PRIMARY KEY,
  id_cliente INTEGER NOT NULL REFERENCES cliente(id_cliente),
  id_itinerario INTEGER UNIQUE REFERENCES itinerario(id_itinerario),
  id_cotizacion INTEGER REFERENCES cotizacion(id_cotizacion),
  codigo VARCHAR(30) NOT NULL UNIQUE,
  fecha_reserva TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE','CONFIRMADA','CANCELADA','FINALIZADA'))
);

CREATE TABLE IF NOT EXISTS pago (
  id_pago SERIAL PRIMARY KEY,
  id_reserva INTEGER NOT NULL REFERENCES reserva(id_reserva) ON DELETE CASCADE,
  monto NUMERIC(12,2) NOT NULL CHECK (monto >= 0),
  metodo VARCHAR(40),
  estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE','PAGADO','ANULADO')),
  referencia VARCHAR(120),
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recomendacion (
  id_recomendacion SERIAL PRIMARY KEY,
  id_cliente INTEGER NOT NULL REFERENCES cliente(id_cliente) ON DELETE CASCADE,
  id_servicio INTEGER NOT NULL REFERENCES servicio(id_servicio),
  puntaje NUMERIC(5,2) NOT NULL CHECK (puntaje >= 0 AND puntaje <= 100),
  motivo TEXT,
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auditoria (
  id_auditoria BIGSERIAL PRIMARY KEY,
  id_usuario INTEGER REFERENCES usuario(id_usuario) ON DELETE SET NULL,
  entidad VARCHAR(60) NOT NULL,
  entidad_id VARCHAR(60),
  accion VARCHAR(80) NOT NULL,
  detalle JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip VARCHAR(64),
  fecha_hora TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cliente_nombre ON cliente (LOWER(nombre));
CREATE INDEX IF NOT EXISTS idx_servicio_tipo_destino ON servicio (tipo, LOWER(destino));
CREATE INDEX IF NOT EXISTS idx_cotizacion_cliente ON cotizacion (id_cliente, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_reserva_estado ON reserva (estado, fecha_reserva DESC);
CREATE INDEX IF NOT EXISTS idx_pago_reserva_estado ON pago (id_reserva, estado);
CREATE INDEX IF NOT EXISTS idx_auditoria_fecha ON auditoria (fecha_hora DESC);

-- 2) ROLES: SOLO 3 (los únicos que admite la aplicación).
INSERT INTO rol (id_rol,nombre) VALUES
(1,'ADMIN'), (2,'AGENTE'), (3,'CLIENTE');

-- 3) USUARIOS DE DEMOSTRACIÓN: 3 cuentas para los 3 logins.
-- Hash bcrypt compatible con la comprobación bcryptjs del backend.
INSERT INTO usuario (id_usuario,id_rol,nombre,email,password_hash) VALUES
(1,1,'Administrador Demo','admin@estropical.local','$2b$12$tiQB4EbBlGYw/SWBVXpkSehKRScvknuvwb7C/3YRJUpUPNhPxeL4y'),
(2,2,'Agente Demo','agente@estropical.local','$2b$12$tiQB4EbBlGYw/SWBVXpkSehKRScvknuvwb7C/3YRJUpUPNhPxeL4y'),
(3,3,'Ana Rodríguez (Demo)','cliente@estropical.local','$2b$12$tiQB4EbBlGYw/SWBVXpkSehKRScvknuvwb7C/3YRJUpUPNhPxeL4y');

-- 4) CLIENTES FICTICIOS: exactamente 10; el cliente 1 pertenece al login CLIENTE.
INSERT INTO cliente (id_cliente,id_usuario,documento,nombre,genero,telefono,email,estado) VALUES
(1,3,'DEMO-CI-001','Ana Rodríguez','F','70000001','cliente@estropical.local','ACTIVO'),
(2,NULL,'DEMO-CI-002','Carlos Pérez','M','70000002','carlos@ejemplo.test','ACTIVO'),
(3,NULL,'DEMO-CI-003','María Flores','F','70000003','maria@ejemplo.test','ACTIVO'),
(4,NULL,'DEMO-CI-004','Diego Vargas','M','70000004','diego@ejemplo.test','ACTIVO'),
(5,NULL,'DEMO-CI-005','Lucía Medina','F','70000005','lucia@ejemplo.test','ACTIVO'),
(6,NULL,'DEMO-CI-006','Jorge Quispe','M','70000006','jorge@ejemplo.test','ACTIVO'),
(7,NULL,'DEMO-CI-007','Sofía Rojas','F','70000007','sofia@ejemplo.test','ACTIVO'),
(8,NULL,'DEMO-CI-008','Mateo Herrera','M','70000008','mateo@ejemplo.test','ACTIVO'),
(9,NULL,'DEMO-CI-009','Elena Torres','F','70000009','elena@ejemplo.test','ACTIVO'),
(10,NULL,'DEMO-CI-010','Daniel Molina','M','70000010','daniel@ejemplo.test','ACTIVO');

-- 5) PREFERENCIAS: una por cada cliente (10).
INSERT INTO preferencia (id_preferencia,id_cliente,presupuesto,destinos,actividades)
SELECT id_cliente,id_cliente,
       (650 + id_cliente * 180)::numeric(12,2),
       CASE WHEN id_cliente % 3=0 THEN 'Lima, Cusco' WHEN id_cliente % 3=1 THEN 'Santa Cruz, La Paz' ELSE 'Buenos Aires, Salta' END,
       CASE WHEN id_cliente % 2=0 THEN 'Cultura, gastronomía' ELSE 'Turismo, aventura' END
FROM cliente;

-- 6) PROVEEDORES FICTICIOS: 10.
INSERT INTO proveedor (id_proveedor,tipo,nombre,contacto,email,telefono) VALUES
(1,'AEROLÍNEA','Andes Air Demo','Ventas','p01@ejemplo.test','22000001'),
(2,'HOTEL','Hotel Centro Demo','Reservas','p02@ejemplo.test','22000002'),
(3,'OPERADOR','Perú Travel Demo','Operaciones','p03@ejemplo.test','22000003'),
(4,'AEROLÍNEA','Líneas Sur Demo','Ventas','p04@ejemplo.test','22000004'),
(5,'HOTEL','Hotel Cordillera Demo','Reservas','p05@ejemplo.test','22000005'),
(6,'OPERADOR','Rutas Bolivia Demo','Operaciones','p06@ejemplo.test','22000006'),
(7,'AEROLÍNEA','Aero Pacífico Demo','Ventas','p07@ejemplo.test','22000007'),
(8,'HOTEL','Hotel Jardines Demo','Reservas','p08@ejemplo.test','22000008'),
(9,'OPERADOR','Aventura Andina Demo','Operaciones','p09@ejemplo.test','22000009'),
(10,'TRANSPORTE','Traslados Demo','Coordinación','p10@ejemplo.test','22000010');

-- 7) SERVICIOS: 10, cada uno enlazado a un proveedor existente.
INSERT INTO servicio (id_servicio,id_proveedor,nombre,tipo,descripcion,destino,precio_base,fecha_inicio,fecha_fin) VALUES
(1,1,'Vuelo La Paz - Lima','VUELO','Solo demostración; sin inventario en tiempo real','Lima',420.00,NOW()+INTERVAL '15 days',NOW()+INTERVAL '15 days'),
(2,2,'Hotel Centro 3 noches','HOTEL','Habitación doble de demostración','Lima',280.00,NOW()+INTERVAL '15 days',NOW()+INTERVAL '18 days'),
(3,3,'Paquete Cusco 5 días','PAQUETE','Paquete turístico de prueba','Cusco',890.00,NOW()+INTERVAL '16 days',NOW()+INTERVAL '21 days'),
(4,4,'Vuelo La Paz - Buenos Aires','VUELO','Tarifa ficticia para pruebas','Buenos Aires',510.00,NOW()+INTERVAL '19 days',NOW()+INTERVAL '19 days'),
(5,5,'Hotel Cordillera 2 noches','HOTEL','Alojamiento de demostración','La Paz',160.00,NOW()+INTERVAL '17 days',NOW()+INTERVAL '19 days'),
(6,6,'Paquete Uyuni 3 días','PAQUETE','Tour de demostración','Uyuni',360.00,NOW()+INTERVAL '20 days',NOW()+INTERVAL '23 days'),
(7,7,'Vuelo Santa Cruz - Lima','VUELO','Ruta de ejemplo','Lima',390.00,NOW()+INTERVAL '22 days',NOW()+INTERVAL '22 days'),
(8,8,'Hotel Jardines 4 noches','HOTEL','Hotel de demostración','Santa Cruz',320.00,NOW()+INTERVAL '25 days',NOW()+INTERVAL '29 days'),
(9,9,'City Tour Cultural','ACTIVIDAD','Visita guiada de demostración','Sucre',65.00,NOW()+INTERVAL '27 days',NOW()+INTERVAL '27 days'),
(10,10,'Traslado Aeropuerto - Hotel','TRASLADO','Transporte terrestre de prueba','La Paz',45.00,NOW()+INTERVAL '28 days',NOW()+INTERVAL '28 days');

-- 8) COTIZACIONES: 10, una por cliente, con su agente y total enlazado.
INSERT INTO cotizacion (id_cotizacion,id_cliente,id_agente,total,estado,observaciones)
SELECT c.id_cliente,c.id_cliente,2,s.precio_base,
       CASE WHEN c.id_cliente <= 8 THEN 'ACEPTADA' ELSE 'ENVIADA' END,
       'Cotización inicial de demostración'
FROM cliente c JOIN servicio s ON s.id_servicio=c.id_cliente;

-- 9) DETALLES: 10, un servicio por cotización; no quedan cotizaciones vacías.
INSERT INTO cotizacion_det (id_detalle,id_cotizacion,id_servicio,cantidad,precio)
SELECT q.id_cotizacion,q.id_cotizacion,s.id_servicio,1,s.precio_base
FROM cotizacion q JOIN servicio s ON s.id_servicio=q.id_cotizacion;

-- 10) ITINERARIOS: 10, todos vinculados a cotizaciones.
INSERT INTO itinerario (id_itinerario,id_cotizacion,fecha_inicio,fecha_fin,detalle,estado)
SELECT q.id_cotizacion,q.id_cotizacion,
       NOW() + (10+q.id_cotizacion)*INTERVAL '1 day',
       NOW() + (13+q.id_cotizacion)*INTERVAL '1 day',
       'Itinerario de demostración para cotización '||q.id_cotizacion,
       CASE WHEN q.id_cotizacion <= 8 THEN 'CONFIRMADO' ELSE 'CANCELADO' END
FROM cotizacion q;

-- 11) RESERVAS: 10, vinculadas a cliente, cotización e itinerario.
INSERT INTO reserva (id_reserva,id_cliente,id_itinerario,id_cotizacion,codigo,fecha_reserva,estado)
SELECT q.id_cotizacion,q.id_cliente,i.id_itinerario,q.id_cotizacion,
       'R-DEMO-'||LPAD(q.id_cotizacion::text,3,'0'),
       NOW()-(q.id_cotizacion % 4)*INTERVAL '1 day',
       CASE WHEN q.id_cotizacion <= 3 THEN 'PENDIENTE'
            WHEN q.id_cotizacion <= 8 THEN 'CONFIRMADA'
            ELSE 'CANCELADA' END
FROM cotizacion q JOIN itinerario i USING (id_cotizacion);

-- 12) PAGOS: 10; pagos ficticios sin transacciones bancarias.
INSERT INTO pago (id_pago,id_reserva,monto,metodo,estado,referencia)
SELECT r.id_reserva,r.id_reserva,q.total,
       CASE WHEN r.id_reserva % 2 = 0 THEN 'QR' ELSE 'TRANSFERENCIA' END,
       CASE WHEN r.id_reserva <= 3 THEN 'PENDIENTE'
            WHEN r.id_reserva <= 8 THEN 'PAGADO'
            ELSE 'ANULADO' END,
       'PAGO-DEMO-'||LPAD(r.id_reserva::text,3,'0')
FROM reserva r JOIN cotizacion q USING (id_cotizacion);

-- 13) RECOMENDACIONES: 10 registros iniciales, uno por cliente.
INSERT INTO recomendacion (id_recomendacion,id_cliente,id_servicio,puntaje,motivo)
SELECT c.id_cliente,c.id_cliente,(c.id_cliente % 10)+1,
       (72 + c.id_cliente)::numeric(5,2),
       'Recomendación inicial de demostración'
FROM cliente c;

-- 14) AUDITORÍA: 10 eventos reales de ESTA carga de datos, marcados como DEMO.
INSERT INTO auditoria (id_auditoria,id_usuario,entidad,entidad_id,accion,detalle)
SELECT gs,1,'CLIENTE',gs::text,'CARGA_DEMO',
       jsonb_build_object('origen','Estropical_SGI_Base_Limpia_10.sql','tipo','Datos de prueba')
FROM generate_series(1,10) gs;

-- 15) AJUSTAR SECUENCIAS PARA QUE NUEVOS REGISTROS NO DUPLIQUEN IDs.
SELECT setval(pg_get_serial_sequence('public.rol','id_rol'), (SELECT MAX(id_rol) FROM public.rol), true);
SELECT setval(pg_get_serial_sequence('public.usuario','id_usuario'), (SELECT MAX(id_usuario) FROM public.usuario), true);
SELECT setval(pg_get_serial_sequence('public.cliente','id_cliente'), (SELECT MAX(id_cliente) FROM public.cliente), true);
SELECT setval(pg_get_serial_sequence('public.preferencia','id_preferencia'), (SELECT MAX(id_preferencia) FROM public.preferencia), true);
SELECT setval(pg_get_serial_sequence('public.proveedor','id_proveedor'), (SELECT MAX(id_proveedor) FROM public.proveedor), true);
SELECT setval(pg_get_serial_sequence('public.servicio','id_servicio'), (SELECT MAX(id_servicio) FROM public.servicio), true);
SELECT setval(pg_get_serial_sequence('public.cotizacion','id_cotizacion'), (SELECT MAX(id_cotizacion) FROM public.cotizacion), true);
SELECT setval(pg_get_serial_sequence('public.cotizacion_det','id_detalle'), (SELECT MAX(id_detalle) FROM public.cotizacion_det), true);
SELECT setval(pg_get_serial_sequence('public.itinerario','id_itinerario'), (SELECT MAX(id_itinerario) FROM public.itinerario), true);
SELECT setval(pg_get_serial_sequence('public.reserva','id_reserva'), (SELECT MAX(id_reserva) FROM public.reserva), true);
SELECT setval(pg_get_serial_sequence('public.pago','id_pago'), (SELECT MAX(id_pago) FROM public.pago), true);
SELECT setval(pg_get_serial_sequence('public.recomendacion','id_recomendacion'), (SELECT MAX(id_recomendacion) FROM public.recomendacion), true);
SELECT setval(pg_get_serial_sequence('public.auditoria','id_auditoria'), (SELECT MAX(id_auditoria) FROM public.auditoria), true);

COMMIT;

-- RESUMEN DE LA CARGA: revisar la pestaña Data Output de pgAdmin.
SELECT 'rol' AS tabla, COUNT(*)::integer AS registros FROM public.rol
UNION ALL
SELECT 'usuario' AS tabla, COUNT(*)::integer AS registros FROM public.usuario
UNION ALL
SELECT 'cliente' AS tabla, COUNT(*)::integer AS registros FROM public.cliente
UNION ALL
SELECT 'preferencia' AS tabla, COUNT(*)::integer AS registros FROM public.preferencia
UNION ALL
SELECT 'proveedor' AS tabla, COUNT(*)::integer AS registros FROM public.proveedor
UNION ALL
SELECT 'servicio' AS tabla, COUNT(*)::integer AS registros FROM public.servicio
UNION ALL
SELECT 'cotizacion' AS tabla, COUNT(*)::integer AS registros FROM public.cotizacion
UNION ALL
SELECT 'cotizacion_det' AS tabla, COUNT(*)::integer AS registros FROM public.cotizacion_det
UNION ALL
SELECT 'itinerario' AS tabla, COUNT(*)::integer AS registros FROM public.itinerario
UNION ALL
SELECT 'reserva' AS tabla, COUNT(*)::integer AS registros FROM public.reserva
UNION ALL
SELECT 'pago' AS tabla, COUNT(*)::integer AS registros FROM public.pago
UNION ALL
SELECT 'recomendacion' AS tabla, COUNT(*)::integer AS registros FROM public.recomendacion
UNION ALL
SELECT 'auditoria' AS tabla, COUNT(*)::integer AS registros FROM public.auditoria
ORDER BY tabla;
