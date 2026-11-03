const express = require('express');
const { pool } = require('../db');
const { authRequired, allowRoles } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const router = express.Router();

router.get('/', authRequired, async (req,res) => {
  const params=[]; const where=[];
  if(req.query.tipo){ params.push(req.query.tipo); where.push(`s.tipo=$${params.length}`); }
  if(req.query.search){ params.push(`%${req.query.search}%`); where.push(`(s.nombre ILIKE $${params.length} OR s.destino ILIKE $${params.length})`); }
  const { rows } = await pool.query(`SELECT s.*,p.nombre AS proveedor FROM servicio s JOIN proveedor p USING(id_proveedor) ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY s.estado DESC,s.id_servicio DESC`,params);
  res.json(rows);
});
router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), async (req,res) => {
  const { id_proveedor,nombre,tipo,descripcion,destino,precio_base,fecha_inicio,fecha_fin,metadata }=req.body;
  if(!id_proveedor||!nombre||!tipo||precio_base===undefined) return res.status(400).json({error:'Proveedor, nombre, tipo y precio son obligatorios.'});
  const {rows}=await pool.query(`INSERT INTO servicio(id_proveedor,nombre,tipo,descripcion,destino,precio_base,fecha_inicio,fecha_fin,metadata) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) RETURNING *`,[id_proveedor,nombre,tipo,descripcion||null,destino||null,precio_base,fecha_inicio||null,fecha_fin||null,JSON.stringify(metadata||{})]);
  await audit(req,'SERVICIO',rows[0].id_servicio,'CREAR',{nombre,tipo});
  res.status(201).json(rows[0]);
});
router.put('/:id', authRequired, allowRoles('ADMIN','AGENTE'), async (req,res)=>{
  const { id_proveedor,nombre,tipo,descripcion,destino,precio_base,fecha_inicio,fecha_fin,estado,metadata }=req.body;
  const {rows}=await pool.query(`UPDATE servicio SET id_proveedor=$1,nombre=$2,tipo=$3,descripcion=$4,destino=$5,precio_base=$6,fecha_inicio=$7,fecha_fin=$8,estado=$9,metadata=$10::jsonb WHERE id_servicio=$11 RETURNING *`,[id_proveedor,nombre,tipo,descripcion||null,destino||null,precio_base,fecha_inicio||null,fecha_fin||null,estado||'ACTIVO',JSON.stringify(metadata||{}),req.params.id]);
  if(!rows[0]) return res.status(404).json({error:'Servicio no encontrado.'});
  await audit(req,'SERVICIO',req.params.id,'ACTUALIZAR',{nombre,tipo});
  res.json(rows[0]);
});
module.exports=router;
