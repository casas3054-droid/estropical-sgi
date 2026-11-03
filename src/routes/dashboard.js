const express = require('express');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');
const router = express.Router();

router.get('/', authRequired, async (req, res) => {
  if (req.user.rol === 'CLIENTE' && !req.user.id_cliente) {
    return res.json({ stats: { reservasPendientes: 0, pagosPorVerificar: 0, clientesActivos: 0, alertas: 0 }, recentReservations: [], recommendations: [] });
  }
  const clientFilter = req.user.rol === 'CLIENTE' && req.user.id_cliente ? 'AND r.id_cliente=$1' : '';
  const params = clientFilter ? [req.user.id_cliente] : [];
  const [pendingReservations, pendingPayments, activeClients, recentReservations, recommendations] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS n FROM reserva r WHERE estado='PENDIENTE' ${clientFilter}`, params),
    pool.query(`SELECT COUNT(*)::int AS n FROM pago p JOIN reserva r ON r.id_reserva=p.id_reserva WHERE p.estado='PENDIENTE' ${clientFilter}`, params),
    req.user.rol === 'CLIENTE'
      ? Promise.resolve({ rows: [{ n: 1 }] })
      : pool.query("SELECT COUNT(*)::int AS n FROM cliente WHERE estado='ACTIVO'"),
    pool.query(
      `SELECT r.id_reserva,r.codigo,c.nombre AS cliente,r.estado,
              COALESCE((SELECT p.estado FROM pago p WHERE p.id_reserva=r.id_reserva ORDER BY p.fecha DESC LIMIT 1),'SIN REGISTRO') AS pago
       FROM reserva r JOIN cliente c ON c.id_cliente=r.id_cliente
       WHERE 1=1 ${clientFilter}
       ORDER BY r.fecha_reserva DESC LIMIT 6`, params
    ),
    req.user.rol === 'CLIENTE' && req.user.id_cliente
      ? pool.query(`SELECT rec.puntaje,rec.motivo,s.nombre,s.destino FROM recomendacion rec JOIN servicio s ON s.id_servicio=rec.id_servicio WHERE rec.id_cliente=$1 ORDER BY rec.puntaje DESC,rec.fecha DESC LIMIT 4`, [req.user.id_cliente])
      : pool.query(`SELECT rec.puntaje,rec.motivo,s.nombre,s.destino FROM recomendacion rec JOIN servicio s ON s.id_servicio=rec.id_servicio ORDER BY rec.fecha DESC,rec.puntaje DESC LIMIT 4`)
  ]);

  const alerts = await pool.query(
    `SELECT COUNT(*)::int AS n FROM reserva r
     WHERE r.estado='PENDIENTE' AND r.fecha_reserva < NOW()-INTERVAL '2 days' ${clientFilter}`,
    params
  );

  res.json({
    stats: {
      reservasPendientes: pendingReservations.rows[0].n,
      pagosPorVerificar: pendingPayments.rows[0].n,
      clientesActivos: activeClients.rows[0].n,
      alertas: alerts.rows[0].n,
    },
    recentReservations: recentReservations.rows,
    recommendations: recommendations.rows,
  });
});

router.get('/search', authRequired, async (req, res) => {
  const q = `%${String(req.query.q || '').trim()}%`;
  if (q === '%%') return res.json({ clients: [], services: [], reservations: [] });
  const [clients, services, reservations] = await Promise.all([
    req.user.rol === 'CLIENTE'
      ? Promise.resolve({ rows: [] })
      : pool.query(`SELECT id_cliente,nombre,documento FROM cliente WHERE nombre ILIKE $1 OR documento ILIKE $1 LIMIT 5`, [q]),
    pool.query(`SELECT id_servicio,nombre,tipo,destino FROM servicio WHERE estado='ACTIVO' AND (nombre ILIKE $1 OR destino ILIKE $1) LIMIT 5`, [q]),
    req.user.rol === 'CLIENTE'
      ? pool.query(`SELECT id_reserva,codigo,estado FROM reserva WHERE id_cliente=$1 AND codigo ILIKE $2 LIMIT 5`, [req.user.id_cliente, q])
      : pool.query(`SELECT id_reserva,codigo,estado FROM reserva WHERE codigo ILIKE $1 LIMIT 5`, [q])
  ]);
  res.json({ clients: clients.rows, services: services.rows, reservations: reservations.rows });
});

module.exports = router;
