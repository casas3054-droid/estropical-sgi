const express=require('express');
const bcrypt=require('bcryptjs');
const {pool}=require('../db');
const {authRequired,allowRoles}=require('../middleware/auth');
const {audit}=require('../utils/audit');
const router=express.Router();

router.use(authRequired,allowRoles('ADMIN'));
router.get('/roles',async(_req,res)=>{res.json((await pool.query('SELECT * FROM rol ORDER BY id_rol')).rows);});
router.get('/users',async(_req,res)=>{
  const {rows}=await pool.query(`SELECT u.id_usuario,u.nombre,u.email,u.estado,u.created_at,r.nombre AS rol FROM usuario u JOIN rol r USING(id_rol) ORDER BY u.id_usuario`);
  res.json(rows);
});
router.post('/users',async(req,res)=>{
  const {nombre,email,password,rol}=req.body;
  if(!nombre||!email||!password||!rol) return res.status(400).json({error:'Nombre, correo, contraseña y rol son obligatorios.'});
  if(!['ADMIN','AGENTE'].includes(rol)) return res.status(400).json({error:'En este piloto, las cuentas CLIENTE se vinculan desde el módulo de clientes; cree solo ADMIN o AGENTE aquí.'});
  const role=(await pool.query('SELECT id_rol FROM rol WHERE nombre=$1',[rol])).rows[0];
  if(!role) return res.status(400).json({error:'Rol inválido.'});
  try{
    const hash=await bcrypt.hash(password,12);
    const {rows}=await pool.query(`INSERT INTO usuario(id_rol,nombre,email,password_hash) VALUES($1,$2,$3,$4) RETURNING id_usuario,nombre,email,estado`,[role.id_rol,nombre,email,hash]);
    await audit(req,'USUARIO',rows[0].id_usuario,'CREAR',{email,rol});
    res.status(201).json({...rows[0],rol});
  }catch(e){if(e.code==='23505')return res.status(409).json({error:'El correo ya está registrado.'});throw e;}
});
router.put('/users/:id/status',async(req,res)=>{
  const allowed=['ACTIVO','INACTIVO','BLOQUEADO'];
  if(!allowed.includes(req.body.estado)) return res.status(400).json({error:'Estado inválido.'});
  const {rows}=await pool.query('UPDATE usuario SET estado=$1,updated_at=NOW() WHERE id_usuario=$2 RETURNING id_usuario,nombre,email,estado',[req.body.estado,req.params.id]);
  if(!rows[0]) return res.status(404).json({error:'Usuario no encontrado.'});
  await audit(req,'USUARIO',req.params.id,'CAMBIO_ESTADO',{estado:req.body.estado});
  res.json(rows[0]);
});
router.get('/audit',async(req,res)=>{
  const limit=Math.min(Number(req.query.limit||100),300);
  const {rows}=await pool.query(`SELECT a.*,u.nombre AS usuario FROM auditoria a LEFT JOIN usuario u USING(id_usuario) ORDER BY a.fecha_hora DESC LIMIT $1`,[limit]);
  res.json(rows);
});
module.exports=router;
