const express=require('express');
const crypto=require('crypto');
const {pool}=require('../db');
const {authRequired,allowRoles}=require('../middleware/auth');
const {audit}=require('../utils/audit');
const router=express.Router();

router.get('/',authRequired,async(req,res)=>{
  if(req.user.rol==='CLIENTE' && !req.user.id_cliente) return res.json([]);
  const params=[]; let where='';
  if(req.user.rol==='CLIENTE'){params.push(req.user.id_cliente);where='WHERE r.id_cliente=$1';}
  const {rows}=await pool.query(`SELECT r.*,c.nombre AS cliente,q.total,
    COALESCE((SELECT p.estado FROM pago p WHERE p.id_reserva=r.id_reserva ORDER BY p.fecha DESC LIMIT 1),'SIN REGISTRO') AS pago_estado
    FROM reserva r JOIN cliente c USING(id_cliente) LEFT JOIN cotizacion q USING(id_cotizacion)
    ${where} ORDER BY r.fecha_reserva DESC LIMIT 150`,params);
  res.json(rows);
});

router.post('/from-quotation/:id',authRequired,allowRoles('ADMIN','AGENTE'),async(req,res)=>{
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    const q=(await c.query(`SELECT q.*,i.id_itinerario FROM cotizacion q JOIN itinerario i USING(id_cotizacion) WHERE q.id_cotizacion=$1 FOR UPDATE`,[req.params.id])).rows[0];
    if(!q){await c.query('ROLLBACK');return res.status(404).json({error:'Cotización o itinerario no encontrado.'});}
    const exists=(await c.query('SELECT id_reserva FROM reserva WHERE id_cotizacion=$1',[q.id_cotizacion])).rows[0];
    if(exists){await c.query('ROLLBACK');return res.status(409).json({error:'La cotización ya tiene una reserva.'});}
    const code=`R-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const r=await c.query(`INSERT INTO reserva(id_cliente,id_itinerario,id_cotizacion,codigo,estado) VALUES($1,$2,$3,$4,'PENDIENTE') RETURNING *`,[q.id_cliente,q.id_itinerario,q.id_cotizacion,code]);
    await c.query("UPDATE cotizacion SET estado='ACEPTADA' WHERE id_cotizacion=$1",[q.id_cotizacion]);
    await c.query("UPDATE itinerario SET estado='CONFIRMADO' WHERE id_itinerario=$1",[q.id_itinerario]);
    await c.query('COMMIT');
    await audit(req,'RESERVA',r.rows[0].id_reserva,'CREAR',{codigo:code,cotizacion:q.id_cotizacion});
    res.status(201).json(r.rows[0]);
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
});

router.put('/:id/status',authRequired,allowRoles('ADMIN','AGENTE'),async(req,res)=>{
  const allowed=['PENDIENTE','CONFIRMADA','CANCELADA','FINALIZADA'];
  if(!allowed.includes(req.body.estado)) return res.status(400).json({error:'Estado inválido.'});
  const {rows}=await pool.query('UPDATE reserva SET estado=$1 WHERE id_reserva=$2 RETURNING *',[req.body.estado,req.params.id]);
  if(!rows[0]) return res.status(404).json({error:'Reserva no encontrada.'});
  await audit(req,'RESERVA',req.params.id,'CAMBIO_ESTADO',{estado:req.body.estado});
  res.json(rows[0]);
});
module.exports=router;
