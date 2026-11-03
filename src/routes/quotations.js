const express = require('express');
const { pool } = require('../db');
const { authRequired, allowRoles } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const router = express.Router();

router.get('/', authRequired, async (req,res) => {
  if(req.user.rol==='CLIENTE' && !req.user.id_cliente) return res.json([]);
  const params=[]; let extra='';
  if(req.user.rol==='CLIENTE') { params.push(req.user.id_cliente); extra=`WHERE q.id_cliente=$1`; }
  const {rows}=await pool.query(`
    SELECT q.id_cotizacion,q.fecha,q.total,q.estado,q.observaciones,
           c.id_cliente,c.nombre AS cliente,u.nombre AS agente,
           COUNT(d.id_detalle)::int AS items
    FROM cotizacion q
    JOIN cliente c USING(id_cliente)
    JOIN usuario u ON u.id_usuario=q.id_agente
    LEFT JOIN cotizacion_det d USING(id_cotizacion)
    ${extra}
    GROUP BY q.id_cotizacion,c.id_cliente,c.nombre,u.nombre
    ORDER BY q.fecha DESC LIMIT 100`,params);
  res.json(rows);
});

router.get('/:id', authRequired, async (req,res)=>{
  const {rows}=await pool.query(`SELECT q.*,c.nombre AS cliente,u.nombre AS agente FROM cotizacion q JOIN cliente c USING(id_cliente) JOIN usuario u ON u.id_usuario=q.id_agente WHERE q.id_cotizacion=$1`,[req.params.id]);
  if(!rows[0]) return res.status(404).json({error:'Cotización no encontrada.'});
  if(req.user.rol==='CLIENTE' && rows[0].id_cliente!==req.user.id_cliente) return res.status(403).json({error:'Acceso denegado.'});
  const det=await pool.query(`SELECT d.*,s.nombre AS servicio,s.tipo,s.destino FROM cotizacion_det d JOIN servicio s USING(id_servicio) WHERE d.id_cotizacion=$1`,[req.params.id]);
  const it=await pool.query(`SELECT * FROM itinerario WHERE id_cotizacion=$1`,[req.params.id]);
  res.json({...rows[0],detalles:det.rows,itinerario:it.rows[0]||null});
});

router.post('/', authRequired, allowRoles('ADMIN','AGENTE'), async (req,res)=>{
  const {id_cliente,items,observaciones,estado='BORRADOR',fecha_inicio,fecha_fin,detalle_itinerario}=req.body;
  if(!id_cliente||!Array.isArray(items)||items.length===0) return res.status(400).json({error:'Cliente e items son obligatorios.'});
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    const ids=items.map(i=>Number(i.id_servicio));
    const services=await c.query('SELECT id_servicio,precio_base FROM servicio WHERE id_servicio=ANY($1::int[]) AND estado=\'ACTIVO\'',[ids]);
    const priceMap=new Map(services.rows.map(s=>[s.id_servicio,Number(s.precio_base)]));
    if(priceMap.size!==new Set(ids).size) throw Object.assign(new Error('Uno o más servicios no existen o están inactivos.'),{status:400});
    let total=0;
    for(const item of items){ total += priceMap.get(Number(item.id_servicio))*Number(item.cantidad||1); }
    const q=await c.query(`INSERT INTO cotizacion(id_cliente,id_agente,total,estado,observaciones) VALUES($1,$2,$3,$4,$5) RETURNING *`,[id_cliente,req.user.id_usuario,total,estado,observaciones||null]);
    for(const item of items){
      const price=priceMap.get(Number(item.id_servicio));
      await c.query(`INSERT INTO cotizacion_det(id_cotizacion,id_servicio,cantidad,precio) VALUES($1,$2,$3,$4)`,[q.rows[0].id_cotizacion,item.id_servicio,Number(item.cantidad||1),price]);
    }
    const it=await c.query(`INSERT INTO itinerario(id_cotizacion,fecha_inicio,fecha_fin,detalle) VALUES($1,$2,$3,$4) RETURNING *`,[q.rows[0].id_cotizacion,fecha_inicio||null,fecha_fin||null,detalle_itinerario||null]);
    await c.query('COMMIT');
    await audit(req,'COTIZACION',q.rows[0].id_cotizacion,'CREAR',{total,items:items.length});
    res.status(201).json({...q.rows[0],itinerario:it.rows[0]});
  }catch(e){ await c.query('ROLLBACK'); if(e.status) return res.status(e.status).json({error:e.message}); throw e; }
  finally{ c.release(); }
});

router.put('/:id/status', authRequired, allowRoles('ADMIN','AGENTE'), async (req,res)=>{
  const allowed=['BORRADOR','ENVIADA','ACEPTADA','RECHAZADA','VENCIDA'];
  if(!allowed.includes(req.body.estado)) return res.status(400).json({error:'Estado inválido.'});
  const {rows}=await pool.query('UPDATE cotizacion SET estado=$1 WHERE id_cotizacion=$2 RETURNING *',[req.body.estado,req.params.id]);
  if(!rows[0]) return res.status(404).json({error:'Cotización no encontrada.'});
  await audit(req,'COTIZACION',req.params.id,'CAMBIO_ESTADO',{estado:req.body.estado});
  res.json(rows[0]);
});
module.exports=router;
