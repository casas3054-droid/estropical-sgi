require('dotenv').config();
const path = require('path');
const express = require('express');
const { pool } = require('./modelos/conexion');
const { enableLiveReload } = require('./controladores/recarga');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.DEV_LIVE_RELOAD === 'true' && process.env.NODE_ENV !== 'production') {
  enableLiveReload(app);
}
app.use(express.static(path.join(__dirname, 'vistas')));

app.get('/api/health', async (_req, res) => {
  try {
    const r = await pool.query('SELECT NOW() AS now');
    res.json({ ok: true, database: true, now: r.rows[0].now });
  } catch (error) {
    res.status(503).json({ ok: false, database: false, error: error.message });
  }
});

const { registrarRutas } = require('./controladores/rutas');
registrarRutas(app);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint no encontrado.' }));
app.get('*path', (_req, res) => res.sendFile(path.join(__dirname, 'vistas', 'index.html')));

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === '23503') return res.status(409).json({ error: 'La operación viola una relación de datos existente.' });
  if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un registro con esos datos.' });
  if (err.code === '23514') return res.status(400).json({ error: 'Uno de los valores no cumple las reglas del sistema.' });
  res.status(500).json({ error: 'Error interno del servidor.' });
});

const port = Number(process.env.PORT || 3000);
async function start() {
  await pool.query('SELECT 1');
  app.listen(port, () => console.log(`Estropical SGI disponible en http://localhost:${port}`));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('No se pudo iniciar la aplicación:', err);
    process.exit(1);
  });
}

module.exports = { app, start };
