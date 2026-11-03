const express=require('express');
const {pool}=require('../db');
const {authRequired,allowRoles}=require('../middleware/auth');
const {audit}=require('../utils/audit');
const router=express.Router();

router.get('/',authRequired,async(req,res)=>{
  if(req.user.rol==='CLIENTE' && !req.user.id_cliente) return res.json([]);
  const params=[];let where='';
  if(req.user.rol==='CLIENTE'){params.push(req.user.id_cliente);where='WHERE r.id_cliente=$1';}
  const {rows}=await pool.query(`SELECT p.*,r.codigo,c.nombre AS cliente FROM pago p JOIN reserva r USING(id_reserva) JOIN cliente c USING(id_cliente) ${where} ORDER BY p.fecha DESC LIMIT 150`,params);
  res.json(rows);
});
router.post('/',authRequired,allowRoles('ADMIN','AGENTE'),async(req,res)=>{
  const {id_reserva,monto,metodo,estado='PENDIENTE',referencia}=req.body;
  if(!id_reserva||monto===undefined) return res.status(400).json({error:'Reserva y monto son obligatorios.'});
  const {rows}=await pool.query(`INSERT INTO pago(id_reserva,monto,metodo,estado,referencia) VALUES($1,$2,$3,$4,$5) RETURNING *`,[id_reserva,monto,metodo||null,estado,referencia||null]);
  await audit(req,'PAGO',rows[0].id_pago,'REGISTRAR',{id_reserva,monto,estado});
  res.status(201).json(rows[0]);
});
router.put('/:id/status',authRequired,allowRoles('ADMIN','AGENTE'),async(req,res)=>{
  const allowed=['PENDIENTE','PAGADO','ANULADO'];
  if(!allowed.includes(req.body.estado)) return res.status(400).json({error:'Estado inválido.'});
  const {rows}=await pool.query('UPDATE pago SET estado=$1 WHERE id_pago=$2 RETURNING *',[req.body.estado,req.params.id]);
  if(!rows[0]) return res.status(404).json({error:'Pago no encontrado.'});
  await audit(req,'PAGO',req.params.id,'CAMBIO_ESTADO',{estado:req.body.estado});
  res.json(rows[0]);
});
module.exports=router;
