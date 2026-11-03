const express=require('express');
const {pool}=require('../db');
const {authRequired,allowRoles}=require('../middleware/auth');
const router=express.Router();

router.get('/summary',authRequired,allowRoles('ADMIN','AGENTE'),async(_req,res)=>{
  const [resv,pay,quotes,services]=await Promise.all([
    pool.query(`SELECT estado,COUNT(*)::int AS cantidad FROM reserva GROUP BY estado ORDER BY estado`),
    pool.query(`SELECT estado,COUNT(*)::int AS cantidad,COALESCE(SUM(monto),0)::numeric AS monto FROM pago GROUP BY estado ORDER BY estado`),
    pool.query(`SELECT estado,COUNT(*)::int AS cantidad,COALESCE(SUM(total),0)::numeric AS total FROM cotizacion GROUP BY estado ORDER BY estado`),
    pool.query(`SELECT tipo,COUNT(*)::int AS cantidad FROM servicio WHERE estado='ACTIVO' GROUP BY tipo ORDER BY tipo`)
  ]);
  res.json({reservas:resv.rows,pagos:pay.rows,cotizaciones:quotes.rows,servicios:services.rows});
});

router.get('/reservations.csv',authRequired,allowRoles('ADMIN','AGENTE'),async(_req,res)=>{
  const {rows}=await pool.query(`SELECT r.codigo,c.nombre AS cliente,r.estado,r.fecha_reserva,q.total,COALESCE((SELECT p.estado FROM pago p WHERE p.id_reserva=r.id_reserva ORDER BY p.fecha DESC LIMIT 1),'SIN REGISTRO') AS pago FROM reserva r JOIN cliente c USING(id_cliente) LEFT JOIN cotizacion q USING(id_cotizacion) ORDER BY r.fecha_reserva DESC`);
  const esc=v=>`"${String(v??'').replaceAll('"','""')}"`;
  const csv=['codigo,cliente,estado,fecha,total,pago',...rows.map(r=>[r.codigo,r.cliente,r.estado,r.fecha_reserva?.toISOString?.()||r.fecha_reserva,r.total,r.pago].map(esc).join(','))].join('\n');
  res.setHeader('Content-Type','text/csv; charset=utf-8');
  res.setHeader('Content-Disposition','attachment; filename="reporte_reservas.csv"');
  res.send('\uFEFF'+csv);
});
module.exports=router;
