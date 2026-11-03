require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('./db');

async function seedBase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    await client.query(schema);

    for (const role of ['ADMIN', 'AGENTE', 'CLIENTE']) {
      await client.query('INSERT INTO rol(nombre) VALUES($1) ON CONFLICT(nombre) DO NOTHING', [role]);
    }

    const roleRows = await client.query('SELECT id_rol, nombre FROM rol');
    const roles = Object.fromEntries(roleRows.rows.map(r => [r.nombre, r.id_rol]));
    const passwordHash = await bcrypt.hash('Demo1234!', 12);

    const demoUsers = [
      [roles.ADMIN, 'Administrador Demo', 'admin@estropical.local'],
      [roles.AGENTE, 'Agente Demo', 'agente@estropical.local'],
      [roles.CLIENTE, 'Ana Rodríguez', 'cliente@estropical.local'],
    ];
    for (const [idRol, nombre, email] of demoUsers) {
      await client.query(
        `INSERT INTO usuario(id_rol,nombre,email,password_hash)
         VALUES($1,$2,$3,$4)
         ON CONFLICT(email) DO UPDATE SET nombre=EXCLUDED.nombre, id_rol=EXCLUDED.id_rol`,
        [idRol, nombre, email, passwordHash]
      );
    }

    const countClients = Number((await client.query('SELECT COUNT(*)::int AS n FROM cliente')).rows[0].n);
    if (countClients === 0) {
      const clientUserId = (await client.query("SELECT id_usuario FROM usuario WHERE email='cliente@estropical.local'")).rows[0].id_usuario;
      await client.query(
        `INSERT INTO cliente(id_usuario,documento,nombre,genero,telefono,email)
         VALUES($1,'CI-1001','Ana Rodríguez','F','70000001','cliente@estropical.local')`,
        [clientUserId]
      );
      await client.query(
        `INSERT INTO cliente(documento,nombre,genero,telefono,email)
         SELECT 'CI-' || (1000 + gs)::text,
                'Cliente ' || LPAD(gs::text,3,'0'),
                CASE WHEN gs % 2 = 0 THEN 'F' ELSE 'M' END,
                '7' || LPAD((1000000 + gs)::text,7,'0'),
                'cliente' || gs || '@demo.local'
         FROM generate_series(2,248) gs`
      );
      const anaId = (await client.query("SELECT id_cliente FROM cliente WHERE documento='CI-1001'")).rows[0].id_cliente;
      await client.query(
        `INSERT INTO preferencia(id_cliente,presupuesto,destinos,actividades)
         VALUES($1,2500,'Lima, Cusco, Santa Cruz','Gastronomía, Cultura, City tour')`,
        [anaId]
      );
    }

    const countProviders = Number((await client.query('SELECT COUNT(*)::int AS n FROM proveedor')).rows[0].n);
    if (countProviders === 0) {
      await client.query(`INSERT INTO proveedor(tipo,nombre,contacto,email,telefono) VALUES
        ('AEROLÍNEA','Aerolínea Andina','Mesa comercial','ventas@andina.demo','22110001'),
        ('HOTEL','Hotel Miraflores','Reservas','reservas@miraflores.demo','22110002'),
        ('OPERADOR','Perú Experience','Operaciones','ops@peruexperience.demo','22110003')`);

      const prov = await client.query('SELECT id_proveedor,nombre FROM proveedor');
      const p = Object.fromEntries(prov.rows.map(x => [x.nombre, x.id_proveedor]));
      await client.query(`INSERT INTO servicio(id_proveedor,nombre,tipo,descripcion,destino,precio_base,fecha_inicio,fecha_fin,metadata) VALUES
        ($1,'Vuelo La Paz - Lima','VUELO','Vuelo ida directa','Lima',420.00,NOW()+INTERVAL '14 days',NOW()+INTERVAL '14 days', '{"aeropuerto":"LIM","clase":"Económica"}'),
        ($2,'Hotel 4★ Miraflores','HOTEL','Habitación doble con desayuno','Lima',95.00,NOW()+INTERVAL '14 days',NOW()+INTERVAL '18 days', '{"categoria":"4 estrellas"}'),
        ($3,'Paquete Perú 5 días','PAQUETE','Lima + Cusco con tours','Perú',890.00,NOW()+INTERVAL '14 days',NOW()+INTERVAL '19 days', '{"dias":5}'),
        ($3,'City Tour Cusco','ACTIVIDAD','Recorrido guiado por Cusco','Cusco',55.00,NOW()+INTERVAL '17 days',NOW()+INTERVAL '17 days', '{}')`,
        [p['Aerolínea Andina'], p['Hotel Miraflores'], p['Perú Experience']]
      );
    }

    const countQuotes = Number((await client.query('SELECT COUNT(*)::int AS n FROM cotizacion')).rows[0].n);
    if (countQuotes === 0) {
      const agentId = (await client.query("SELECT id_usuario FROM usuario WHERE email='agente@estropical.local'")).rows[0].id_usuario;
      const clients = await client.query('SELECT id_cliente FROM cliente ORDER BY id_cliente LIMIT 15');
      const services = await client.query('SELECT id_servicio,precio_base FROM servicio ORDER BY id_servicio');
      for (let i = 0; i < 15; i++) {
        const cId = clients.rows[i].id_cliente;
        const q = await client.query(
          `INSERT INTO cotizacion(id_cliente,id_agente,total,estado,observaciones)
           VALUES($1,$2,0,$3,'Cotización de demostración') RETURNING id_cotizacion`,
          [cId, agentId, i < 12 ? 'ACEPTADA' : 'ENVIADA']
        );
        let total = 0;
        for (const s of services.rows.slice(0, i % 3 + 1)) {
          await client.query(
            'INSERT INTO cotizacion_det(id_cotizacion,id_servicio,cantidad,precio) VALUES($1,$2,1,$3)',
            [q.rows[0].id_cotizacion, s.id_servicio, s.precio_base]
          );
          total += Number(s.precio_base);
        }
        await client.query('UPDATE cotizacion SET total=$1 WHERE id_cotizacion=$2', [total, q.rows[0].id_cotizacion]);
        const it = await client.query(
          `INSERT INTO itinerario(id_cotizacion,fecha_inicio,fecha_fin,detalle,estado)
           VALUES($1,NOW()+INTERVAL '14 days',NOW()+INTERVAL '19 days','Itinerario demo','CONFIRMADO') RETURNING id_itinerario`,
          [q.rows[0].id_cotizacion]
        );
        if (i < 12) {
          const r = await client.query(
            `INSERT INTO reserva(id_cliente,id_itinerario,id_cotizacion,codigo,estado,fecha_reserva)
             VALUES($1,$2,$3,$4,'PENDIENTE',NOW()-($5::text || ' days')::interval) RETURNING id_reserva`,
            [cId, it.rows[0].id_itinerario, q.rows[0].id_cotizacion, `R-${String(i+1).padStart(3,'0')}`, i % 4]
          );
          if (i < 5) {
            await client.query(
              `INSERT INTO pago(id_reserva,monto,metodo,estado,referencia)
               VALUES($1,$2,'TRANSFERENCIA','PENDIENTE',$3)`,
              [r.rows[0].id_reserva, total, `REF-PEND-${i+1}`]
            );
          } else if (i < 9) {
            await client.query(
              `INSERT INTO pago(id_reserva,monto,metodo,estado,referencia)
               VALUES($1,$2,'QR','PAGADO',$3)`,
              [r.rows[0].id_reserva, total, `REF-OK-${i+1}`]
            );
          }
        }
      }
    }

    await client.query('COMMIT');
    console.log('Base de datos inicializada correctamente.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedBase().then(() => pool.end()).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { seedBase };
