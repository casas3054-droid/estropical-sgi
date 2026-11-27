// Modelo MVC: consultas de identidad y persistencia de usuarios.
const { pool } = require('./conexion');

async function findByEmail(email) {
  const { rows } = await pool.query(
    `SELECT u.id_usuario,u.nombre,u.email,u.password_hash,u.estado,r.nombre AS rol,
            c.id_cliente
     FROM usuario u
     JOIN rol r ON r.id_rol=u.id_rol
     LEFT JOIN cliente c ON c.id_usuario=u.id_usuario
     WHERE LOWER(u.email)=LOWER($1)`,
    [email]
  );
  return rows[0] || null;
}

module.exports = { pool, findByEmail };
