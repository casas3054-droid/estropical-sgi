const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');
const { audit } = require('../utils/audit');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Correo y contraseña son obligatorios.' });

  const { rows } = await pool.query(
    `SELECT u.id_usuario,u.nombre,u.email,u.password_hash,u.estado,r.nombre AS rol,
            c.id_cliente
     FROM usuario u
     JOIN rol r ON r.id_rol=u.id_rol
     LEFT JOIN cliente c ON c.id_usuario=u.id_usuario
     WHERE LOWER(u.email)=LOWER($1)`,
    [email]
  );
  const user = rows[0];
  if (!user || user.estado !== 'ACTIVO' || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Credenciales inválidas.' });
  }

  const payload = {
    id_usuario: user.id_usuario,
    id_cliente: user.id_cliente || null,
    nombre: user.nombre,
    email: user.email,
    rol: user.rol,
  };
  const token = jwt.sign(payload, process.env.JWT_SECRET || 'dev-secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
  req.user = payload;
  await audit(req, 'USUARIO', user.id_usuario, 'LOGIN');
  res.json({ token, user: payload });
});

router.get('/me', authRequired, (req, res) => res.json({ user: req.user }));

module.exports = router;
