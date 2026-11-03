const express = require('express');
const { pool } = require('../db');
const { authRequired, allowRoles } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const router = express.Router();

router.get('/', authRequired, async (req, res) => {
  if (req.user.rol === 'CLIENTE') {
    const { rows } = await pool.query(
      `SELECT c.*,p.presupuesto,p.destinos,p.actividades FROM cliente c LEFT JOIN preferencia p USING(id_cliente) WHERE c.id_cliente=$1`,
      [req.user.id_cliente]
    );
    return res.json(rows);
  }
  const search = String(req.query.search || '').trim();
  const { rows } = search
    ? await pool.query(`SELECT c.*,p.presupuesto,p.destinos,p.actividades FROM cliente c LEFT JOIN preferencia p USING(id_cliente) WHERE c.nombre ILIKE $1 OR c.documento ILIKE $1 OR c.email ILIKE $1 ORDER BY c.id_cliente DESC LIMIT 150`, [`%${search}%`])
    : await pool.query(`SELECT c.*,p.presupuesto,p.destinos,p.actividades FROM cliente c LEFT JOIN preferencia p USING(id_cliente) ORDER BY c.id_cliente DESC LIMIT 150`);
  res.json(rows);
});

router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), async (req, res) => {
  const { documento,nombre,genero,fecha_nacimiento,telefono,email,presupuesto,destinos,actividades } = req.body;
  if (!nombre) return res.status(400).json({ error: 'El nombre es obligatorio.' });
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const result = await c.query(
      `INSERT INTO cliente(documento,nombre,genero,fecha_nacimiento,telefono,email)
       VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
      [documento || null,nombre,genero || null,fecha_nacimiento || null,telefono || null,email || null]
    );
    if (presupuesto || destinos || actividades) {
      await c.query(`INSERT INTO preferencia(id_cliente,presupuesto,destinos,actividades) VALUES($1,$2,$3,$4)`, [result.rows[0].id_cliente,presupuesto || null,destinos || null,actividades || null]);
    }
    await c.query('COMMIT');
    await audit(req,'CLIENTE',result.rows[0].id_cliente,'CREAR',{nombre});
    res.status(201).json(result.rows[0]);
  } catch (e) {
    await c.query('ROLLBACK');
    if (e.code === '23505') return res.status(409).json({ error: 'Documento o dato único duplicado.' });
    throw e;
  } finally { c.release(); }
});

router.put('/:id', authRequired, async (req, res) => {
  const id = Number(req.params.id);
  if (req.user.rol === 'CLIENTE' && id !== Number(req.user.id_cliente)) return res.status(403).json({ error: 'Solo puede editar su propio perfil.' });
  const { documento,nombre,genero,fecha_nacimiento,telefono,email,estado,presupuesto,destinos,actividades } = req.body;
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const result = await c.query(
      `UPDATE cliente SET documento=$1,nombre=$2,genero=$3,fecha_nacimiento=$4,telefono=$5,email=$6,
       estado=COALESCE($7,estado),updated_at=NOW() WHERE id_cliente=$8 RETURNING *`,
      [documento || null,nombre,genero || null,fecha_nacimiento || null,telefono || null,email || null,estado || null,id]
    );
    if (!result.rows[0]) { await c.query('ROLLBACK'); return res.status(404).json({ error: 'Cliente no encontrado.' }); }
    await c.query(
      `INSERT INTO preferencia(id_cliente,presupuesto,destinos,actividades) VALUES($1,$2,$3,$4)
       ON CONFLICT(id_cliente) DO UPDATE SET presupuesto=EXCLUDED.presupuesto,destinos=EXCLUDED.destinos,actividades=EXCLUDED.actividades,updated_at=NOW()`,
      [id,presupuesto || null,destinos || null,actividades || null]
    );
    await c.query('COMMIT');
    await audit(req,'CLIENTE',id,'ACTUALIZAR',{nombre});
    res.json(result.rows[0]);
  } catch(e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
});

module.exports = router;
