const express=require('express');
const {pool}=require('../db');
const {authRequired,allowRoles}=require('../middleware/auth');
const {audit}=require('../utils/audit');
const {scoreService}=require('../services/recommendation');
const router=express.Router();

router.get('/',authRequired,async(req,res)=>{
  if(req.user.rol==='CLIENTE' && !req.user.id_cliente) return res.json([]);
  const requested=Number(req.query.id_cliente||0);
  const clientId=req.user.rol==='CLIENTE'?req.user.id_cliente:requested||null;
  const params=[];let where='';
  if(clientId){params.push(clientId);where='WHERE rec.id_cliente=$1';}
  const {rows}=await pool.query(`SELECT rec.*,c.nombre AS cliente,s.nombre AS servicio,s.tipo,s.destino,s.precio_base FROM recomendacion rec JOIN cliente c USING(id_cliente) JOIN servicio s USING(id_servicio) ${where} ORDER BY rec.fecha DESC,rec.puntaje DESC LIMIT 100`,params);
  res.json(rows);
});

router.post('/generate/:clientId',authRequired,allowRoles('ADMIN','AGENTE'),async(req,res)=>{
  const id=Number(req.params.clientId);
  const pref=(await pool.query('SELECT * FROM preferencia WHERE id_cliente=$1',[id])).rows[0]||{};
  const services=(await pool.query("SELECT * FROM servicio WHERE estado='ACTIVO' ORDER BY id_servicio")).rows;
  if(!services.length) return res.status(400).json({error:'No existen servicios activos.'});
  const scored=services.map(s=>({...s,...scoreService(pref,s)})).sort((a,b)=>b.score-a.score).slice(0,5);
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    await c.query('DELETE FROM recomendacion WHERE id_cliente=$1',[id]);
    for(const s of scored){
      await c.query(`INSERT INTO recomendacion(id_cliente,id_servicio,puntaje,motivo) VALUES($1,$2,$3,$4)`,[id,s.id_servicio,s.score,s.reason]);
    }
    await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
  await audit(req,'RECOMENDACION',id,'GENERAR',{cantidad:scored.length});
  res.status(201).json(scored.map(s=>({id_servicio:s.id_servicio,servicio:s.nombre,destino:s.destino,puntaje:s.score,motivo:s.reason})));
});
module.exports=router;
