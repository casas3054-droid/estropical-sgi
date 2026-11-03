require('dotenv').config();
const path = require('path');
const express = require('express');
const { pool } = require('./db');
const { seedBase } = require('./init-db');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', async (_req, res) => {
  try {
    const r = await pool.query('SELECT NOW() AS now');
    res.json({ ok: true, database: true, now: r.rows[0].now });
  } catch (error) {
    res.status(503).json({ ok: false, database: false, error: error.message });
  }
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/clients', require('./routes/clients'));
app.use('/api/providers', require('./routes/providers'));
app.use('/api/services', require('./routes/services'));
app.use('/api/quotations', require('./routes/quotations'));
app.use('/api/reservations', require('./routes/reservations'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/admin', require('./routes/admin'));

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint no encontrado.' }));
app.get('*path', (_req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === '23503') return res.status(409).json({ error: 'La operación viola una relación de datos existente.' });
  if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un registro con esos datos.' });
  if (err.code === '23514') return res.status(400).json({ error: 'Uno de los valores no cumple las reglas del sistema.' });
  res.status(500).json({ error: 'Error interno del servidor.' });
});

const port = Number(process.env.PORT || 3000);
async function start() {
  if (String(process.env.AUTO_INIT_DB).toLowerCase() === 'true') await seedBase();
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
