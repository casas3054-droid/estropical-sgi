// Controlador MVC: reglas HTTP, validaciones y respuestas del módulo auth.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authModel = require('../modelos/usuarios');
const { authRequired } = require('./seguridad');
const { audit } = require('../modelos/auditoria');

exports.post_login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Correo y contraseña son obligatorios.' });

  const user = await authModel.findByEmail(email);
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
};

exports.get_me = (req, res) => res.json({ user: req.user });
