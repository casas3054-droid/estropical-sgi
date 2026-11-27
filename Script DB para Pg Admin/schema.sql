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
