--
-- PostgreSQL database dump
--

\restrict k4pq5BTz6OfMiCQCEarmgQSryBUV4XcF9pnge5O11MKffAxbF4HZP2IZ70UBmd8

-- Dumped from database version 17.10
-- Dumped by pg_dump version 17.10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: auditoria; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auditoria (
    id_auditoria bigint NOT NULL,
    id_usuario integer,
    entidad character varying(60) NOT NULL,
    entidad_id character varying(60),
    accion character varying(80) NOT NULL,
    detalle jsonb DEFAULT '{}'::jsonb NOT NULL,
    ip character varying(64),
    fecha_hora timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: auditoria_id_auditoria_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.auditoria_id_auditoria_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: auditoria_id_auditoria_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.auditoria_id_auditoria_seq OWNED BY public.auditoria.id_auditoria;


--
-- Name: cliente; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cliente (
    id_cliente integer NOT NULL,
    id_usuario integer,
    documento character varying(40),
    nombre character varying(140) NOT NULL,
    genero character varying(20),
    fecha_nacimiento date,
    telefono character varying(50),
    email character varying(160),
    estado character varying(20) DEFAULT 'ACTIVO'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cliente_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[])))
);


--
-- Name: cliente_id_cliente_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cliente_id_cliente_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cliente_id_cliente_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cliente_id_cliente_seq OWNED BY public.cliente.id_cliente;


--
-- Name: cotizacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cotizacion (
    id_cotizacion integer NOT NULL,
    id_cliente integer NOT NULL,
    id_agente integer NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    total numeric(12,2) DEFAULT 0 NOT NULL,
    estado character varying(20) DEFAULT 'BORRADOR'::character varying NOT NULL,
    observaciones text,
    CONSTRAINT cotizacion_estado_check CHECK (((estado)::text = ANY ((ARRAY['BORRADOR'::character varying, 'ENVIADA'::character varying, 'ACEPTADA'::character varying, 'RECHAZADA'::character varying, 'VENCIDA'::character varying])::text[]))),
    CONSTRAINT cotizacion_total_check CHECK ((total >= (0)::numeric))
);


--
-- Name: cotizacion_det; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cotizacion_det (
    id_detalle integer NOT NULL,
    id_cotizacion integer NOT NULL,
    id_servicio integer NOT NULL,
    cantidad integer DEFAULT 1 NOT NULL,
    precio numeric(12,2) NOT NULL,
    CONSTRAINT cotizacion_det_cantidad_check CHECK ((cantidad > 0)),
    CONSTRAINT cotizacion_det_precio_check CHECK ((precio >= (0)::numeric))
);


--
-- Name: cotizacion_det_id_detalle_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cotizacion_det_id_detalle_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cotizacion_det_id_detalle_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cotizacion_det_id_detalle_seq OWNED BY public.cotizacion_det.id_detalle;


--
-- Name: cotizacion_id_cotizacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cotizacion_id_cotizacion_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cotizacion_id_cotizacion_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cotizacion_id_cotizacion_seq OWNED BY public.cotizacion.id_cotizacion;


--
-- Name: itinerario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.itinerario (
    id_itinerario integer NOT NULL,
    id_cotizacion integer NOT NULL,
    fecha_inicio timestamp with time zone,
    fecha_fin timestamp with time zone,
    detalle text,
    estado character varying(20) DEFAULT 'BORRADOR'::character varying NOT NULL,
    CONSTRAINT itinerario_estado_check CHECK (((estado)::text = ANY ((ARRAY['BORRADOR'::character varying, 'CONFIRMADO'::character varying, 'CANCELADO'::character varying])::text[])))
);


--
-- Name: itinerario_id_itinerario_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.itinerario_id_itinerario_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: itinerario_id_itinerario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.itinerario_id_itinerario_seq OWNED BY public.itinerario.id_itinerario;


--
-- Name: pago; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pago (
    id_pago integer NOT NULL,
    id_reserva integer NOT NULL,
    monto numeric(12,2) NOT NULL,
    metodo character varying(40),
    estado character varying(20) DEFAULT 'PENDIENTE'::character varying NOT NULL,
    referencia character varying(120),
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT pago_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'PAGADO'::character varying, 'ANULADO'::character varying])::text[]))),
    CONSTRAINT pago_monto_check CHECK ((monto >= (0)::numeric))
);


--
-- Name: pago_id_pago_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pago_id_pago_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pago_id_pago_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pago_id_pago_seq OWNED BY public.pago.id_pago;


--
-- Name: preferencia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.preferencia (
    id_preferencia integer NOT NULL,
    id_cliente integer NOT NULL,
    presupuesto numeric(12,2),
    destinos text,
    actividades text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: preferencia_id_preferencia_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.preferencia_id_preferencia_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: preferencia_id_preferencia_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.preferencia_id_preferencia_seq OWNED BY public.preferencia.id_preferencia;


--
-- Name: proveedor; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proveedor (
    id_proveedor integer NOT NULL,
    tipo character varying(40) NOT NULL,
    nombre character varying(140) NOT NULL,
    contacto character varying(140),
    email character varying(160),
    telefono character varying(50),
    estado character varying(20) DEFAULT 'ACTIVO'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT proveedor_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[])))
);


--
-- Name: proveedor_id_proveedor_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.proveedor_id_proveedor_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: proveedor_id_proveedor_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.proveedor_id_proveedor_seq OWNED BY public.proveedor.id_proveedor;


--
-- Name: recomendacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recomendacion (
    id_recomendacion integer NOT NULL,
    id_cliente integer NOT NULL,
    id_servicio integer NOT NULL,
    puntaje numeric(5,2) NOT NULL,
    motivo text,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT recomendacion_puntaje_check CHECK (((puntaje >= (0)::numeric) AND (puntaje <= (100)::numeric)))
);


--
-- Name: recomendacion_id_recomendacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.recomendacion_id_recomendacion_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: recomendacion_id_recomendacion_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.recomendacion_id_recomendacion_seq OWNED BY public.recomendacion.id_recomendacion;


--
-- Name: reserva; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reserva (
    id_reserva integer NOT NULL,
    id_cliente integer NOT NULL,
    id_itinerario integer,
    id_cotizacion integer,
    codigo character varying(30) NOT NULL,
    fecha_reserva timestamp with time zone DEFAULT now() NOT NULL,
    estado character varying(20) DEFAULT 'PENDIENTE'::character varying NOT NULL,
    CONSTRAINT reserva_estado_check CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'CONFIRMADA'::character varying, 'CANCELADA'::character varying, 'FINALIZADA'::character varying])::text[])))
);


--
-- Name: reserva_id_reserva_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reserva_id_reserva_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reserva_id_reserva_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reserva_id_reserva_seq OWNED BY public.reserva.id_reserva;


--
-- Name: rol; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rol (
    id_rol integer NOT NULL,
    nombre character varying(30) NOT NULL
);


--
-- Name: rol_id_rol_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.rol_id_rol_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: rol_id_rol_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.rol_id_rol_seq OWNED BY public.rol.id_rol;


--
-- Name: servicio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.servicio (
    id_servicio integer NOT NULL,
    id_proveedor integer NOT NULL,
    nombre character varying(180) NOT NULL,
    tipo character varying(30) NOT NULL,
    descripcion text,
    destino character varying(120),
    precio_base numeric(12,2) NOT NULL,
    fecha_inicio timestamp with time zone,
    fecha_fin timestamp with time zone,
    estado character varying(20) DEFAULT 'ACTIVO'::character varying NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT servicio_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[]))),
    CONSTRAINT servicio_precio_base_check CHECK ((precio_base >= (0)::numeric)),
    CONSTRAINT servicio_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['VUELO'::character varying, 'HOTEL'::character varying, 'PAQUETE'::character varying, 'ACTIVIDAD'::character varying, 'TRASLADO'::character varying, 'SEGURO'::character varying])::text[])))
);


--
-- Name: servicio_id_servicio_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.servicio_id_servicio_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: servicio_id_servicio_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.servicio_id_servicio_seq OWNED BY public.servicio.id_servicio;


--
-- Name: usuario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuario (
    id_usuario integer NOT NULL,
    id_rol integer NOT NULL,
    nombre character varying(120) NOT NULL,
    email character varying(160) NOT NULL,
    password_hash character varying(255) NOT NULL,
    estado character varying(20) DEFAULT 'ACTIVO'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT usuario_estado_check CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying, 'BLOQUEADO'::character varying])::text[])))
);


--
-- Name: usuario_id_usuario_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.usuario_id_usuario_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: usuario_id_usuario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.usuario_id_usuario_seq OWNED BY public.usuario.id_usuario;


--
-- Name: auditoria id_auditoria; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria ALTER COLUMN id_auditoria SET DEFAULT nextval('public.auditoria_id_auditoria_seq'::regclass);


--
-- Name: cliente id_cliente; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cliente ALTER COLUMN id_cliente SET DEFAULT nextval('public.cliente_id_cliente_seq'::regclass);


--
-- Name: cotizacion id_cotizacion; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizacion ALTER COLUMN id_cotizacion SET DEFAULT nextval('public.cotizacion_id_cotizacion_seq'::regclass);


--
-- Name: cotizacion_det id_detalle; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizacion_det ALTER COLUMN id_detalle SET DEFAULT nextval('public.cotizacion_det_id_detalle_seq'::regclass);


--
-- Name: itinerario id_itinerario; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.itinerario ALTER COLUMN id_itinerario SET DEFAULT nextval('public.itinerario_id_itinerario_seq'::regclass);


--
-- Name: pago id_pago; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pago ALTER COLUMN id_pago SET DEFAULT nextval('public.pago_id_pago_seq'::regclass);


--
-- Name: preferencia id_preferencia; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preferencia ALTER COLUMN id_preferencia SET DEFAULT nextval('public.preferencia_id_preferencia_seq'::regclass);


--
-- Name: proveedor id_proveedor; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proveedor ALTER COLUMN id_proveedor SET DEFAULT nextval('public.proveedor_id_proveedor_seq'::regclass);


--
-- Name: recomendacion id_recomendacion; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recomendacion ALTER COLUMN id_recomendacion SET DEFAULT nextval('public.recomendacion_id_recomendacion_seq'::regclass);


--
-- Name: reserva id_reserva; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserva ALTER COLUMN id_reserva SET DEFAULT nextval('public.reserva_id_reserva_seq'::regclass);


--
-- Name: rol id_rol; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol ALTER COLUMN id_rol SET DEFAULT nextval('public.rol_id_rol_seq'::regclass);


--
-- Name: servicio id_servicio; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.servicio ALTER COLUMN id_servicio SET DEFAULT nextval('public.servicio_id_servicio_seq'::regclass);


--
-- Name: usuario id_usuario; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario ALTER COLUMN id_usuario SET DEFAULT nextval('public.usuario_id_usuario_seq'::regclass);


--
-- Data for Name: auditoria; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auditoria (id_auditoria, id_usuario, entidad, entidad_id, accion, detalle, ip, fecha_hora) FROM stdin;
1	1	CLIENTE	1	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
2	1	CLIENTE	2	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
3	1	CLIENTE	3	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
4	1	CLIENTE	4	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
5	1	CLIENTE	5	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
6	1	CLIENTE	6	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
7	1	CLIENTE	7	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
8	1	CLIENTE	8	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
9	1	CLIENTE	9	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
10	1	CLIENTE	10	CARGA_DEMO	{"tipo": "Datos de prueba", "origen": "Estropical_SGI_Base_Limpia_10.sql"}	\N	2026-11-10 11:28:04.45554-04
11	1	USUARIO	1	LOGIN	{}	::1	2026-11-10 11:29:45.723611-04
12	1	CLIENTE	11	CREAR	{"nombre": "Andres Erick"}	::1	2026-11-10 11:32:20.563388-04
13	1	USUARIO	1	LOGIN	{}	::1	2026-11-10 12:23:45.438554-04
14	3	USUARIO	3	LOGIN	{}	::1	2026-11-10 12:43:15.39432-04
15	1	USUARIO	1	LOGIN	{}	::1	2026-11-10 15:21:43.118688-04
16	1	RESERVA	8	CAMBIO_ESTADO	{"estado": "FINALIZADA"}	::1	2026-11-10 15:22:14.970345-04
17	1	RESERVA	1	CAMBIO_ESTADO	{"estado": "CONFIRMADA"}	::1	2026-11-10 15:22:27.588411-04
18	1	PAGO	2	CAMBIO_ESTADO	{"estado": "ANULADO"}	::1	2026-11-10 15:22:39.256624-04
19	1	USUARIO	1	LOGIN	{}	::1	2026-11-26 23:15:59.252562-04
20	3	USUARIO	3	LOGIN	{}	::1	2026-11-26 23:16:53.051495-04
21	1	USUARIO	1	LOGIN	{}	::1	2026-11-26 23:20:30.788723-04
22	1	USUARIO	1	LOGIN	{}	::1	2026-11-27 14:45:15.55467-04
\.


--
-- Data for Name: cliente; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.cliente (id_cliente, id_usuario, documento, nombre, genero, fecha_nacimiento, telefono, email, estado, created_at, updated_at) FROM stdin;
1	3	DEMO-CI-001	Ana Rodríguez	F	\N	70000001	cliente@estropical.local	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
2	\N	DEMO-CI-002	Carlos Pérez	M	\N	70000002	carlos@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
3	\N	DEMO-CI-003	María Flores	F	\N	70000003	maria@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
4	\N	DEMO-CI-004	Diego Vargas	M	\N	70000004	diego@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
5	\N	DEMO-CI-005	Lucía Medina	F	\N	70000005	lucia@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
6	\N	DEMO-CI-006	Jorge Quispe	M	\N	70000006	jorge@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
7	\N	DEMO-CI-007	Sofía Rojas	F	\N	70000007	sofia@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
8	\N	DEMO-CI-008	Mateo Herrera	M	\N	70000008	mateo@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
9	\N	DEMO-CI-009	Elena Torres	F	\N	70000009	elena@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
10	\N	DEMO-CI-010	Daniel Molina	M	\N	70000010	daniel@ejemplo.test	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
11	\N	13373547	Andres Erick	M	2001-05-30	64131619	casas3054@gmail.com	ACTIVO	2026-11-10 11:32:20.526412-04	2026-11-10 11:32:20.526412-04
\.


--
-- Data for Name: cotizacion; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.cotizacion (id_cotizacion, id_cliente, id_agente, fecha, total, estado, observaciones) FROM stdin;
1	1	2	2026-11-10 11:28:04.45554-04	420.00	ACEPTADA	Cotización inicial de demostración
2	2	2	2026-11-10 11:28:04.45554-04	280.00	ACEPTADA	Cotización inicial de demostración
3	3	2	2026-11-10 11:28:04.45554-04	890.00	ACEPTADA	Cotización inicial de demostración
4	4	2	2026-11-10 11:28:04.45554-04	510.00	ACEPTADA	Cotización inicial de demostración
5	5	2	2026-11-10 11:28:04.45554-04	160.00	ACEPTADA	Cotización inicial de demostración
6	6	2	2026-11-10 11:28:04.45554-04	360.00	ACEPTADA	Cotización inicial de demostración
7	7	2	2026-11-10 11:28:04.45554-04	390.00	ACEPTADA	Cotización inicial de demostración
8	8	2	2026-11-10 11:28:04.45554-04	320.00	ACEPTADA	Cotización inicial de demostración
9	9	2	2026-11-10 11:28:04.45554-04	65.00	ENVIADA	Cotización inicial de demostración
10	10	2	2026-11-10 11:28:04.45554-04	45.00	ENVIADA	Cotización inicial de demostración
\.


--
-- Data for Name: cotizacion_det; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.cotizacion_det (id_detalle, id_cotizacion, id_servicio, cantidad, precio) FROM stdin;
1	1	1	1	420.00
2	2	2	1	280.00
3	3	3	1	890.00
4	4	4	1	510.00
5	5	5	1	160.00
6	6	6	1	360.00
7	7	7	1	390.00
8	8	8	1	320.00
9	9	9	1	65.00
10	10	10	1	45.00
\.


--
-- Data for Name: itinerario; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.itinerario (id_itinerario, id_cotizacion, fecha_inicio, fecha_fin, detalle, estado) FROM stdin;
1	1	2026-11-21 11:28:04.45554-04	2026-11-24 11:28:04.45554-04	Itinerario de demostración para cotización 1	CONFIRMADO
2	2	2026-11-22 11:28:04.45554-04	2026-11-25 11:28:04.45554-04	Itinerario de demostración para cotización 2	CONFIRMADO
3	3	2026-11-23 11:28:04.45554-04	2026-11-26 11:28:04.45554-04	Itinerario de demostración para cotización 3	CONFIRMADO
4	4	2026-11-24 11:28:04.45554-04	2026-11-27 11:28:04.45554-04	Itinerario de demostración para cotización 4	CONFIRMADO
5	5	2026-11-25 11:28:04.45554-04	2026-11-28 11:28:04.45554-04	Itinerario de demostración para cotización 5	CONFIRMADO
6	6	2026-11-26 11:28:04.45554-04	2026-11-29 11:28:04.45554-04	Itinerario de demostración para cotización 6	CONFIRMADO
7	7	2026-11-27 11:28:04.45554-04	2026-11-30 11:28:04.45554-04	Itinerario de demostración para cotización 7	CONFIRMADO
8	8	2026-11-28 11:28:04.45554-04	2026-12-01 11:28:04.45554-04	Itinerario de demostración para cotización 8	CONFIRMADO
9	9	2026-11-29 11:28:04.45554-04	2026-12-02 11:28:04.45554-04	Itinerario de demostración para cotización 9	CANCELADO
10	10	2026-11-30 11:28:04.45554-04	2026-12-03 11:28:04.45554-04	Itinerario de demostración para cotización 10	CANCELADO
\.


--
-- Data for Name: pago; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pago (id_pago, id_reserva, monto, metodo, estado, referencia, fecha) FROM stdin;
1	1	420.00	TRANSFERENCIA	PENDIENTE	PAGO-DEMO-001	2026-11-10 11:28:04.45554-04
3	3	890.00	TRANSFERENCIA	PENDIENTE	PAGO-DEMO-003	2026-11-10 11:28:04.45554-04
4	4	510.00	QR	PAGADO	PAGO-DEMO-004	2026-11-10 11:28:04.45554-04
5	5	160.00	TRANSFERENCIA	PAGADO	PAGO-DEMO-005	2026-11-10 11:28:04.45554-04
6	6	360.00	QR	PAGADO	PAGO-DEMO-006	2026-11-10 11:28:04.45554-04
7	7	390.00	TRANSFERENCIA	PAGADO	PAGO-DEMO-007	2026-11-10 11:28:04.45554-04
8	8	320.00	QR	PAGADO	PAGO-DEMO-008	2026-11-10 11:28:04.45554-04
9	9	65.00	TRANSFERENCIA	ANULADO	PAGO-DEMO-009	2026-11-10 11:28:04.45554-04
10	10	45.00	QR	ANULADO	PAGO-DEMO-010	2026-11-10 11:28:04.45554-04
2	2	280.00	QR	ANULADO	PAGO-DEMO-002	2026-11-10 11:28:04.45554-04
\.


--
-- Data for Name: preferencia; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.preferencia (id_preferencia, id_cliente, presupuesto, destinos, actividades, updated_at) FROM stdin;
1	1	830.00	Santa Cruz, La Paz	Turismo, aventura	2026-11-10 11:28:04.45554-04
2	2	1010.00	Buenos Aires, Salta	Cultura, gastronomía	2026-11-10 11:28:04.45554-04
3	3	1190.00	Lima, Cusco	Turismo, aventura	2026-11-10 11:28:04.45554-04
4	4	1370.00	Santa Cruz, La Paz	Cultura, gastronomía	2026-11-10 11:28:04.45554-04
5	5	1550.00	Buenos Aires, Salta	Turismo, aventura	2026-11-10 11:28:04.45554-04
6	6	1730.00	Lima, Cusco	Cultura, gastronomía	2026-11-10 11:28:04.45554-04
7	7	1910.00	Santa Cruz, La Paz	Turismo, aventura	2026-11-10 11:28:04.45554-04
8	8	2090.00	Buenos Aires, Salta	Cultura, gastronomía	2026-11-10 11:28:04.45554-04
9	9	2270.00	Lima, Cusco	Turismo, aventura	2026-11-10 11:28:04.45554-04
10	10	2450.00	Santa Cruz, La Paz	Cultura, gastronomía	2026-11-10 11:28:04.45554-04
11	11	50000.00	chile	salto en paracaidas 	2026-11-10 11:32:20.526412-04
\.


--
-- Data for Name: proveedor; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.proveedor (id_proveedor, tipo, nombre, contacto, email, telefono, estado, created_at) FROM stdin;
1	AEROLÍNEA	Andes Air Demo	Ventas	p01@ejemplo.test	22000001	ACTIVO	2026-11-10 11:28:04.45554-04
2	HOTEL	Hotel Centro Demo	Reservas	p02@ejemplo.test	22000002	ACTIVO	2026-11-10 11:28:04.45554-04
3	OPERADOR	Perú Travel Demo	Operaciones	p03@ejemplo.test	22000003	ACTIVO	2026-11-10 11:28:04.45554-04
4	AEROLÍNEA	Líneas Sur Demo	Ventas	p04@ejemplo.test	22000004	ACTIVO	2026-11-10 11:28:04.45554-04
5	HOTEL	Hotel Cordillera Demo	Reservas	p05@ejemplo.test	22000005	ACTIVO	2026-11-10 11:28:04.45554-04
6	OPERADOR	Rutas Bolivia Demo	Operaciones	p06@ejemplo.test	22000006	ACTIVO	2026-11-10 11:28:04.45554-04
7	AEROLÍNEA	Aero Pacífico Demo	Ventas	p07@ejemplo.test	22000007	ACTIVO	2026-11-10 11:28:04.45554-04
8	HOTEL	Hotel Jardines Demo	Reservas	p08@ejemplo.test	22000008	ACTIVO	2026-11-10 11:28:04.45554-04
9	OPERADOR	Aventura Andina Demo	Operaciones	p09@ejemplo.test	22000009	ACTIVO	2026-11-10 11:28:04.45554-04
10	TRANSPORTE	Traslados Demo	Coordinación	p10@ejemplo.test	22000010	ACTIVO	2026-11-10 11:28:04.45554-04
\.


--
-- Data for Name: recomendacion; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recomendacion (id_recomendacion, id_cliente, id_servicio, puntaje, motivo, fecha) FROM stdin;
1	1	2	73.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
2	2	3	74.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
3	3	4	75.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
4	4	5	76.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
5	5	6	77.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
6	6	7	78.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
7	7	8	79.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
8	8	9	80.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
9	9	10	81.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
10	10	1	82.00	Recomendación inicial de demostración	2026-11-10 11:28:04.45554-04
\.


--
-- Data for Name: reserva; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reserva (id_reserva, id_cliente, id_itinerario, id_cotizacion, codigo, fecha_reserva, estado) FROM stdin;
2	2	2	2	R-DEMO-002	2026-11-08 11:28:04.45554-04	PENDIENTE
3	3	3	3	R-DEMO-003	2026-11-07 11:28:04.45554-04	PENDIENTE
4	4	4	4	R-DEMO-004	2026-11-10 11:28:04.45554-04	CONFIRMADA
5	5	5	5	R-DEMO-005	2026-11-09 11:28:04.45554-04	CONFIRMADA
6	6	6	6	R-DEMO-006	2026-11-08 11:28:04.45554-04	CONFIRMADA
7	7	7	7	R-DEMO-007	2026-11-07 11:28:04.45554-04	CONFIRMADA
9	9	9	9	R-DEMO-009	2026-11-09 11:28:04.45554-04	CANCELADA
10	10	10	10	R-DEMO-010	2026-11-08 11:28:04.45554-04	CANCELADA
8	8	8	8	R-DEMO-008	2026-11-10 11:28:04.45554-04	FINALIZADA
1	1	1	1	R-DEMO-001	2026-11-09 11:28:04.45554-04	CONFIRMADA
\.


--
-- Data for Name: rol; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.rol (id_rol, nombre) FROM stdin;
1	ADMIN
2	AGENTE
3	CLIENTE
\.


--
-- Data for Name: servicio; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.servicio (id_servicio, id_proveedor, nombre, tipo, descripcion, destino, precio_base, fecha_inicio, fecha_fin, estado, metadata, created_at) FROM stdin;
1	1	Vuelo La Paz - Lima	VUELO	Solo demostración; sin inventario en tiempo real	Lima	420.00	2026-11-25 11:28:04.45554-04	2026-11-25 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
2	2	Hotel Centro 3 noches	HOTEL	Habitación doble de demostración	Lima	280.00	2026-11-25 11:28:04.45554-04	2026-11-28 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
3	3	Paquete Cusco 5 días	PAQUETE	Paquete turístico de prueba	Cusco	890.00	2026-11-26 11:28:04.45554-04	2026-12-01 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
4	4	Vuelo La Paz - Buenos Aires	VUELO	Tarifa ficticia para pruebas	Buenos Aires	510.00	2026-11-29 11:28:04.45554-04	2026-11-29 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
5	5	Hotel Cordillera 2 noches	HOTEL	Alojamiento de demostración	La Paz	160.00	2026-11-27 11:28:04.45554-04	2026-11-29 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
6	6	Paquete Uyuni 3 días	PAQUETE	Tour de demostración	Uyuni	360.00	2026-11-30 11:28:04.45554-04	2026-12-03 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
7	7	Vuelo Santa Cruz - Lima	VUELO	Ruta de ejemplo	Lima	390.00	2026-12-02 11:28:04.45554-04	2026-12-02 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
8	8	Hotel Jardines 4 noches	HOTEL	Hotel de demostración	Santa Cruz	320.00	2026-12-05 11:28:04.45554-04	2026-12-09 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
9	9	City Tour Cultural	ACTIVIDAD	Visita guiada de demostración	Sucre	65.00	2026-12-07 11:28:04.45554-04	2026-12-07 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
10	10	Traslado Aeropuerto - Hotel	TRASLADO	Transporte terrestre de prueba	La Paz	45.00	2026-12-08 11:28:04.45554-04	2026-12-08 11:28:04.45554-04	ACTIVO	{}	2026-11-10 11:28:04.45554-04
\.


--
-- Data for Name: usuario; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.usuario (id_usuario, id_rol, nombre, email, password_hash, estado, created_at, updated_at) FROM stdin;
1	1	Administrador Demo	admin@estropical.local	$2b$12$tiQB4EbBlGYw/SWBVXpkSehKRScvknuvwb7C/3YRJUpUPNhPxeL4y	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
2	2	Agente Demo	agente@estropical.local	$2b$12$tiQB4EbBlGYw/SWBVXpkSehKRScvknuvwb7C/3YRJUpUPNhPxeL4y	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
3	3	Ana Rodríguez (Demo)	cliente@estropical.local	$2b$12$tiQB4EbBlGYw/SWBVXpkSehKRScvknuvwb7C/3YRJUpUPNhPxeL4y	ACTIVO	2026-11-10 11:28:04.45554-04	2026-11-10 11:28:04.45554-04
\.


--
-- Name: auditoria_id_auditoria_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auditoria_id_auditoria_seq', 22, true);


--
-- Name: cliente_id_cliente_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cliente_id_cliente_seq', 11, true);


--
-- Name: cotizacion_det_id_detalle_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cotizacion_det_id_detalle_seq', 10, true);


--
-- Name: cotizacion_id_cotizacion_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cotizacion_id_cotizacion_seq', 10, true);


--
-- Name: itinerario_id_itinerario_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.itinerario_id_itinerario_seq', 10, true);


--
-- Name: pago_id_pago_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pago_id_pago_seq', 10, true);


--
-- Name: preferencia_id_preferencia_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.preferencia_id_preferencia_seq', 11, true);


--
-- Name: proveedor_id_proveedor_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.proveedor_id_proveedor_seq', 10, true);


--
-- Name: recomendacion_id_recomendacion_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recomendacion_id_recomendacion_seq', 10, true);


--
-- Name: reserva_id_reserva_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.reserva_id_reserva_seq', 10, true);


--
-- Name: rol_id_rol_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.rol_id_rol_seq', 3, true);


--
-- Name: servicio_id_servicio_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.servicio_id_servicio_seq', 10, true);


--
-- Name: usuario_id_usuario_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.usuario_id_usuario_seq', 3, true);


--
-- Name: auditoria auditoria_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_pkey PRIMARY KEY (id_auditoria);


--
-- Name: cliente cliente_documento_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_documento_key UNIQUE (documento);


--
-- Name: cliente cliente_id_usuario_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_id_usuario_key UNIQUE (id_usuario);


--
-- Name: cliente cliente_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_pkey PRIMARY KEY (id_cliente);


--
-- Name: cotizacion_det cotizacion_det_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizacion_det
    ADD CONSTRAINT cotizacion_det_pkey PRIMARY KEY (id_detalle);


--
-- Name: cotizacion cotizacion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizacion
    ADD CONSTRAINT cotizacion_pkey PRIMARY KEY (id_cotizacion);


--
-- Name: itinerario itinerario_id_cotizacion_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.itinerario
    ADD CONSTRAINT itinerario_id_cotizacion_key UNIQUE (id_cotizacion);


--
-- Name: itinerario itinerario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.itinerario
    ADD CONSTRAINT itinerario_pkey PRIMARY KEY (id_itinerario);


--
-- Name: pago pago_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pago
    ADD CONSTRAINT pago_pkey PRIMARY KEY (id_pago);


--
-- Name: preferencia preferencia_id_cliente_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preferencia
    ADD CONSTRAINT preferencia_id_cliente_key UNIQUE (id_cliente);


--
-- Name: preferencia preferencia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preferencia
    ADD CONSTRAINT preferencia_pkey PRIMARY KEY (id_preferencia);


--
-- Name: proveedor proveedor_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proveedor
    ADD CONSTRAINT proveedor_pkey PRIMARY KEY (id_proveedor);


--
-- Name: recomendacion recomendacion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recomendacion
    ADD CONSTRAINT recomendacion_pkey PRIMARY KEY (id_recomendacion);


--
-- Name: reserva reserva_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT reserva_codigo_key UNIQUE (codigo);


--
-- Name: reserva reserva_id_itinerario_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT reserva_id_itinerario_key UNIQUE (id_itinerario);


--
-- Name: reserva reserva_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT reserva_pkey PRIMARY KEY (id_reserva);


--
-- Name: rol rol_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol
    ADD CONSTRAINT rol_nombre_key UNIQUE (nombre);


--
-- Name: rol rol_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol
    ADD CONSTRAINT rol_pkey PRIMARY KEY (id_rol);


--
-- Name: servicio servicio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.servicio
    ADD CONSTRAINT servicio_pkey PRIMARY KEY (id_servicio);


--
-- Name: usuario usuario_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_email_key UNIQUE (email);


--
-- Name: usuario usuario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (id_usuario);


--
-- Name: idx_auditoria_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auditoria_fecha ON public.auditoria USING btree (fecha_hora DESC);


--
-- Name: idx_cliente_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cliente_nombre ON public.cliente USING btree (lower((nombre)::text));


--
-- Name: idx_cotizacion_cliente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cotizacion_cliente ON public.cotizacion USING btree (id_cliente, fecha DESC);


--
-- Name: idx_pago_reserva_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pago_reserva_estado ON public.pago USING btree (id_reserva, estado);


--
-- Name: idx_reserva_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reserva_estado ON public.reserva USING btree (estado, fecha_reserva DESC);


--
-- Name: idx_servicio_tipo_destino; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_servicio_tipo_destino ON public.servicio USING btree (tipo, lower((destino)::text));


--
-- Name: auditoria auditoria_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario) ON DELETE SET NULL;


--
-- Name: cliente cliente_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario) ON DELETE SET NULL;


--
-- Name: cotizacion_det cotizacion_det_id_cotizacion_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizacion_det
    ADD CONSTRAINT cotizacion_det_id_cotizacion_fkey FOREIGN KEY (id_cotizacion) REFERENCES public.cotizacion(id_cotizacion) ON DELETE CASCADE;


--
-- Name: cotizacion_det cotizacion_det_id_servicio_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizacion_det
    ADD CONSTRAINT cotizacion_det_id_servicio_fkey FOREIGN KEY (id_servicio) REFERENCES public.servicio(id_servicio);


--
-- Name: cotizacion cotizacion_id_agente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizacion
    ADD CONSTRAINT cotizacion_id_agente_fkey FOREIGN KEY (id_agente) REFERENCES public.usuario(id_usuario);


--
-- Name: cotizacion cotizacion_id_cliente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cotizacion
    ADD CONSTRAINT cotizacion_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente);


--
-- Name: itinerario itinerario_id_cotizacion_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.itinerario
    ADD CONSTRAINT itinerario_id_cotizacion_fkey FOREIGN KEY (id_cotizacion) REFERENCES public.cotizacion(id_cotizacion) ON DELETE CASCADE;


--
-- Name: pago pago_id_reserva_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pago
    ADD CONSTRAINT pago_id_reserva_fkey FOREIGN KEY (id_reserva) REFERENCES public.reserva(id_reserva) ON DELETE CASCADE;


--
-- Name: preferencia preferencia_id_cliente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preferencia
    ADD CONSTRAINT preferencia_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente) ON DELETE CASCADE;


--
-- Name: recomendacion recomendacion_id_cliente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recomendacion
    ADD CONSTRAINT recomendacion_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente) ON DELETE CASCADE;


--
-- Name: recomendacion recomendacion_id_servicio_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recomendacion
    ADD CONSTRAINT recomendacion_id_servicio_fkey FOREIGN KEY (id_servicio) REFERENCES public.servicio(id_servicio);


--
-- Name: reserva reserva_id_cliente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT reserva_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente);


--
-- Name: reserva reserva_id_cotizacion_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT reserva_id_cotizacion_fkey FOREIGN KEY (id_cotizacion) REFERENCES public.cotizacion(id_cotizacion);


--
-- Name: reserva reserva_id_itinerario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserva
    ADD CONSTRAINT reserva_id_itinerario_fkey FOREIGN KEY (id_itinerario) REFERENCES public.itinerario(id_itinerario);


--
-- Name: servicio servicio_id_proveedor_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.servicio
    ADD CONSTRAINT servicio_id_proveedor_fkey FOREIGN KEY (id_proveedor) REFERENCES public.proveedor(id_proveedor);


--
-- Name: usuario usuario_id_rol_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_id_rol_fkey FOREIGN KEY (id_rol) REFERENCES public.rol(id_rol);


--
-- PostgreSQL database dump complete
--

\unrestrict k4pq5BTz6OfMiCQCEarmgQSryBUV4XcF9pnge5O11MKffAxbF4HZP2IZ70UBmd8

