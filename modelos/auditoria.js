const { pool } = require('./conexion');

async function audit(req, entidad, entidadId, accion, detalle = {}) {
  try {
    await pool.query(
      `INSERT INTO auditoria(id_usuario,entidad,entidad_id,accion,detalle,ip)
       VALUES($1,$2,$3,$4,$5::jsonb,$6)`,
      [req.user?.id_usuario || null, entidad, entidadId ? String(entidadId) : null, accion, JSON.stringify(detalle), req.ip]
    );
  } catch (err) {
    console.error('No se pudo registrar auditoría:', err.message);
  }
}

module.exports = { audit };
