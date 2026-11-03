const express = require('express');
const { pool } = require('../db');
const { authRequired, allowRoles } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const router = express.Router();

router.get('/', authRequired, async (_req,res) => {
  const { rows } = await pool.query('SELECT * FROM proveedor ORDER BY estado DESC,nombre');
  res.json(rows);
});
router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), async (req,res) => {
  const { tipo,nombre,contacto,email,telefono } = req.body;
  if (!tipo || !nombre) return res.status(400).json({ error:'Tipo y nombre son obligatorios.' });
  const { rows } = await pool.query(`INSERT INTO proveedor(tipo,nombre,contacto,email,telefono) VALUES($1,$2,$3,$4,$5) RETURNING *`,[tipo,nombre,contacto||null,email||null,telefono||null]);
  await audit(req,'PROVEEDOR',rows[0].id_proveedor,'CREAR',{nombre});
  res.status(201).json(rows[0]);
});
router.put('/:id', authRequired, allowRoles('ADMIN','AGENTE'), async (req,res) => {
  const { tipo,nombre,contacto,email,telefono,estado } = req.body;
  const { rows } = await pool.query(`UPDATE proveedor SET tipo=$1,nombre=$2,contacto=$3,email=$4,telefono=$5,estado=$6 WHERE id_proveedor=$7 RETURNING *`,[tipo,nombre,contacto||null,email||null,telefono||null,estado||'ACTIVO',req.params.id]);
  if (!rows[0]) return res.status(404).json({error:'Proveedor no encontrado.'});
  await audit(req,'PROVEEDOR',req.params.id,'ACTUALIZAR',{nombre});
  res.json(rows[0]);
});
module.exports = router;
